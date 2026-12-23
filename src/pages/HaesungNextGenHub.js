// src/pages/HaesungNextGenHub.js
// 해성교회 교회학교 통합 컨트롤 타워 v1.0 (유아부 0~4세 · 유치부 5~7세 · 유초등부 초1~6)
// - 1단계 기반 정비: 부서 네임스페이스 분리 · Supabase shared_qt 실시간 동기화 · 교사 PIN 잠금 · 멀티 이벤트 슬러그
// - 2단계 현장 시너지: 주일 1-패스 통합 동기화 · 본당 보호자 호출 · 알레르기 경고 · 안전 하원 · 생일자 · 장기결석 심방
// - 3단계 킬러 확장: 디지털 달란트 통장 & A4 QR 카드 인쇄 · 달란트 시장 QR POS · 연령별 인터랙티브 송출 · 노로그인 학부모 미션 & 포토월
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Bell,
  BellOff,
  Cake,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cloud,
  Copy,
  Film,
  Heart,
  Lock,
  Menu,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  Tv,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  X
} from 'lucide-react';
import {
  ACTIVE_DEPT_STORAGE_KEY,
  ACTIVE_INVITE_SLUG_KEY,
  ALLERGY_PRESETS,
  HAESUNG_DEPARTMENTS,
  TALENT_RULES,
  clearParentCallFromWorshipLive,
  discoverLegacyAttendanceChildren,
  fetchCloudDeptState,
  getChildTalentBalance,
  getConsecutiveAbsentChildren,
  getDeptMeta,
  getMonthBirthdays,
  getNearestSundayStr,
  hashTeacherPin,
  loadLocalDeptState,
  playKidsSfx,
  pushCloudDeptState,
  pushInteractiveSlideToWorshipLive,
  qrMatrixToSvgMarkup,
  saveLocalDeptState,
  sendParentCallToWorshipLive,
  syncWeeklyOnePassToAllModules
} from '../lib/haesungCore';

// 인라인 QR SVG 컴포넌트 (0-의존성 오프라인 100%)
function InlineQrCode({ value, size = 112, className = '' }) {
  const svgHtml = useMemo(() => qrMatrixToSvgMarkup(value || 'HAESUNG', size), [value, size]);
  return (
    <div
      className={`inline-block rounded-lg overflow-hidden bg-white p-1 border border-slate-200 ${className}`}
      dangerouslySetInnerHTML={{ __html: svgHtml }}
    />
  );
}

// 이미지 자동 압축 유틸 (학부모 미션 사진 용량 최적화)
function compressImageFileToDataUrl(file, maxSide = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(im.width || 1, im.height || 1));
        const c = document.createElement('canvas');
        c.width = Math.max(80, Math.round(im.width * scale));
        c.height = Math.max(80, Math.round(im.height * scale));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      im.onerror = reject;
      im.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// =====================================================================
// 노로그인 학부모 주중 미션 공개 페이지 (?haesung_mission=kinder&week=...)
// =====================================================================
function StandaloneParentMissionPage({ deptId = 'kinder', weekParam = '' }) {
  const meta = getDeptMeta(deptId);
  const weekKey = weekParam || getNearestSundayStr();
  const [deptState, setDeptState] = useState(() => loadLocalDeptState(deptId));
  const [loading, setLoading] = useState(true);
  const [childName, setChildName] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [parentName, setParentName] = useState('');
  const [memoryDone, setMemoryDone] = useState(true);
  const [prayerLine, setPrayerLine] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchCloudDeptState(deptId).then((cloud) => {
      if (!alive) return;
      if (cloud) {
        saveLocalDeptState(deptId, cloud);
        setDeptState(cloud);
      }
      setLoading(false);
    });
    return () => { alive = false; };
  }, [deptId]);

  const handlePhotoChange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const url = await compressImageFileToDataUrl(f, 840, 0.74);
      setPhotoDataUrl(url);
    } catch (_) {}
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalName = childName.trim() || deptState.children.find((c) => c.id === selectedChildId)?.name || '';
    if (!finalName) return alert('자녀 이름을 선택하거나 입력해 주세요.');
    setSubmitting(true);

    const latest = (await fetchCloudDeptState(deptId)) || loadLocalDeptState(deptId);
    const missionEntry = {
      id: `pm_${Date.now()}`,
      week: weekKey,
      childId: selectedChildId || latest.children.find((c) => c.name === finalName)?.id || '',
      childName: finalName,
      parentName: parentName.trim() || `${finalName} 보호자`,
      memoryDone,
      prayerLine: prayerLine.trim(),
      photoDataUrl,
      approved: false,
      createdAt: new Date().toISOString()
    };

    const nextState = {
      ...latest,
      updatedAt: new Date().toISOString(),
      parentMissions: [missionEntry, ...(latest.parentMissions || [])].slice(0, 30)
    };
    saveLocalDeptState(deptId, nextState);
    await pushCloudDeptState(deptId, nextState);
    setDeptState(nextState);
    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div className="min-h-[100dvh] bg-[#FAF9F6] text-slate-900 flex flex-col items-center py-6 px-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-amber-300">
            <span>HAESUNG CHURCH · {meta.name}</span>
            <span>{weekKey}</span>
          </div>
          <h1 className="text-[18px] font-black tracking-tight">{meta.name} 주중 가정 연계 미션</h1>
          {deptState.weekly?.title && (
            <p className="text-[12.5px] text-slate-300">
              이번 주 말씀: <b className="text-white">{deptState.weekly.title}</b>
              {deptState.weekly.scripture ? ` (${deptState.weekly.scripture})` : ''}
            </p>
          )}
        </div>

        <div className="p-5 space-y-4">
          {deptState.weekly?.memoryVerse && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="text-[11px] font-black text-amber-800 block">이달의 암송 말씀</span>
              <p className="text-[13.5px] font-bold text-slate-900 leading-relaxed">{deptState.weekly.memoryVerse}</p>
            </div>
          )}

          {deptState.weekly?.familyQuestion && (
            <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
              <span className="text-[11px] font-black text-teal-800 block">가정에서 함께 나눠요</span>
              <p className="text-[13px] font-semibold text-slate-800">{deptState.weekly.familyQuestion}</p>
            </div>
          )}

          {loading ? (
            <div className="py-8 text-center text-[13px] text-slate-500">부서 데이터를 불러오는 중...</div>
          ) : submitted ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-teal-600 mx-auto" />
              <h2 className="text-[16px] font-black">가정 미션이 선생님께 전달되었습니다!</h2>
              <p className="text-[12.5px] text-slate-600 leading-relaxed">
                선생님 확인 후 달란트 +10이 자동 적립되며,<br />올려주신 사진은 주일 예배 전 대기 포토월에 함께 소개됩니다.
              </p>
              <button
                type="button"
                onClick={() => { setSubmitted(false); setPrayerLine(''); setPhotoDataUrl(''); }}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-[12.5px] font-bold cursor-pointer"
              >
                추가 제출하기
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {deptState.children.length > 0 && (
                <label className="block space-y-1">
                  <span className="text-[11.5px] font-bold text-slate-600">자녀 선택</span>
                  <select
                    value={selectedChildId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedChildId(id);
                      const found = deptState.children.find((c) => c.id === id);
                      if (found) setChildName(found.name);
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-[13.5px] font-semibold outline-none focus:border-teal-600"
                  >
                    <option value="">직접 입력하거나 목록에서 선택</option>
                    {deptState.children.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.className})</option>
                    ))}
                  </select>
                </label>
              )}

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11.5px] font-bold text-slate-600">어린이 이름 *</span>
                  <input
                    type="text"
                    required
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="예: 김하늘"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-[13.5px] outline-none focus:border-teal-600"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11.5px] font-bold text-slate-600">보호자 성함</span>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="예: 엄마 / 아빠"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-[13.5px] outline-none focus:border-teal-600"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={memoryDone}
                  onChange={(e) => setMemoryDone(e.target.checked)}
                  className="w-4 h-4 accent-teal-600"
                />
                <span className="text-[13px] font-bold text-slate-800">이번 주 암송 말씀을 가정에서 함께 읽고 외웠어요!</span>
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold text-slate-600">가정 한 줄 기도 · 나눔</span>
                <textarea
                  rows={2}
                  value={prayerLine}
                  onChange={(e) => setPrayerLine(e.target.value)}
                  placeholder="아이와 함께 나눈 감사나 기도제목을 한 줄 적어주세요"
                  className="w-full p-3 rounded-xl border border-slate-300 text-[13px] outline-none focus:border-teal-600 resize-none"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-[11.5px] font-bold text-slate-600 block">가정 활동 사진 1장 (선택 · 예배 전 포토월 소개)</span>
                <label className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 flex items-center justify-center gap-1.5 text-[12.5px] font-bold text-slate-700 cursor-pointer">
                  <Camera className="w-4 h-4 text-teal-600" />
                  <span>{photoDataUrl ? '다른 사진으로 변경' : '사진 촬영 또는 앨범에서 선택'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
                {photoDataUrl && (
                  <img src={photoDataUrl} alt="미션 사진" className="w-full max-h-52 object-cover rounded-xl border border-slate-200" />
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-[14px] font-black cursor-pointer disabled:opacity-50"
              >
                {submitting ? '전송 중...' : '가정 미션 제출하기 (+10 달란트)'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// 메인 컴포넌트: HaesungNextGenHub (유아부 · 유치부 · 유초등부 통합 운영 허브)
// =====================================================================
export default function HaesungNextGenHub(props) {
  if (props?.standalone) {
    return <StandaloneParentMissionPage deptId={props.missionDept || 'kinder'} weekParam={props.missionWeek || ''} />;
  }
  return <HaesungNextGenDashboard {...props} />;
}

function HaesungNextGenDashboard({
  isDarkMode = false,
  setActiveScreen,
  setIsSidebarOpen,
  authUser,
  onBack
}) {

  const [deptId, setDeptId] = useState(() => localStorage.getItem(ACTIVE_DEPT_STORAGE_KEY) || 'kinder');
  const [state, setState] = useState(() => loadLocalDeptState(localStorage.getItem(ACTIVE_DEPT_STORAGE_KEY) || 'kinder'));
  const [activeTab, setActiveTab] = useState('sunday'); // 'sunday' | 'talent' | 'stage' | 'mission' | 'events'
  const [cloudStatus, setCloudStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'offline'
  const [toast, setToast] = useState('');

  // 교사 PIN RBAC 잠금 상태
  const [isUnlocked, setIsUnlocked] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');

  // 탭 1 (출석 · 아동 등록 · 알레르기 · 심방) 상태
  const [selectedSunday, setSelectedSunday] = useState(() => getNearestSundayStr());
  const [childSearch, setChildSearch] = useState('');
  const [onlyAllergyFilter, setOnlyAllergyFilter] = useState(false);
  const [classFilter, setClassFilter] = useState('ALL');
  const [showAddChildModal, setShowAddChildModal] = useState(false);
  const [editingChild, setEditingChild] = useState(null);
  const [childForm, setChildForm] = useState({
    name: '',
    className: '',
    birthday: '',
    parentName: '',
    parentPhone: '',
    allergies: [],
    memo: '',
    talentBalance: 0
  });
  const [visitNoteMap, setVisitNoteMap] = useState({});

  // 탭 2 (달란트 통장 & 시장 POS) 상태
  const [talentSubMode, setTalentSubMode] = useState('pos'); // 'pos' | 'bank' | 'cards'
  const [selectedBoothId, setSelectedBoothId] = useState('booth_snack');
  const [posChildId, setPosChildId] = useState('');
  const [posCart, setPosCart] = useState([]); // [{ itemId, name, price, qty }]
  const [posSearch, setPosSearch] = useState('');
  const [manualDelta, setManualDelta] = useState(10);
  const [manualReason, setManualReason] = useState('선생님 칭찬 보너스');
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState(20);
  const [isScanningQr, setIsScanningQr] = useState(false);
  const qrVideoRef = useRef(null);
  const qrStreamRef = useRef(null);
  const qrRafRef = useRef(0);

  // 탭 3 (연령별 인터랙티브 송출) 상태
  const [activeQuizIdx, setActiveQuizIdx] = useState(0);
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [newQuizQ, setNewQuizQ] = useState('');
  const [newQuizOpts, setNewQuizOpts] = useState(['', '', '', '']);
  const [newQuizAns, setNewQuizAns] = useState(0);
  const [newQuizRef, setNewQuizRef] = useState('');
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteWinner, setRouletteWinner] = useState(null);
  const [rouletteRole, setRouletteRole] = useState('대표기도 어린이');
  const [timerSec, setTimerSec] = useState(30);
  const [timerRemain, setTimerRemain] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // 탭 5 (멀티 이벤트 · VBS) 상태
  const [selectedEventId, setSelectedEventId] = useState('');
  const [showNewEventForm, setShowNewEventForm] = useState(false);
  const [newEventForm, setNewEventForm] = useState({ title: '', slug: '', date: '', location: '', theme: '', budget: 500000 });
  const [regForm, setRegForm] = useState({ childName: '', parentPhone: '', allergy: '', shirtSize: 'M', team: '1조' });
  const [expForm, setExpForm] = useState({ title: '', amount: '' });

  const cloudTimerRef = useRef(null);
  const deptMeta = useMemo(() => getDeptMeta(deptId), [deptId]);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  // 부서 전환 시 로컬 로드 + 클라우드 최신 동기화
  useEffect(() => {
    localStorage.setItem(ACTIVE_DEPT_STORAGE_KEY, deptId);
    const local = loadLocalDeptState(deptId);
    setState(local);
    setIsUnlocked(!local.pinHash);
    setClassFilter('ALL');
    setSelectedEventId(local.events?.[0]?.id || '');

    let alive = true;
    setCloudStatus('syncing');
    fetchCloudDeptState(deptId).then((cloud) => {
      if (!alive) return;
      if (cloud && (!local.updatedAt || (cloud.updatedAt && cloud.updatedAt > local.updatedAt))) {
        const merged = { ...local, ...cloud, deptId };
        saveLocalDeptState(deptId, merged);
        setState(merged);
        setIsUnlocked(!merged.pinHash);
        setCloudStatus('synced');
      } else {
        setCloudStatus('synced');
      }
    }).catch(() => {
      if (alive) setCloudStatus('offline');
    });

    return () => { alive = false; };
  }, [deptId]);

  // 상태 변경 시 로컬 즉시 저장 + 600ms 디바운스 클라우드 동기화
  const commitState = useCallback((updater) => {
    setState((prev) => {
      const nextRaw = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      const next = { ...nextRaw, deptId, updatedAt: new Date().toISOString() };
      saveLocalDeptState(deptId, next);
      if (cloudTimerRef.current) clearTimeout(cloudTimerRef.current);
      setCloudStatus('syncing');
      cloudTimerRef.current = setTimeout(async () => {
        const ok = await pushCloudDeptState(deptId, next);
        setCloudStatus(ok ? 'synced' : 'offline');
      }, 600);
      return next;
    });
  }, [deptId]);

  useEffect(() => () => { if (cloudTimerRef.current) clearTimeout(cloudTimerRef.current); }, []);

  // 타이머 카운트다운 (유초등부 미션 타이머)
  useEffect(() => {
    if (!timerRunning || timerRemain <= 0) return undefined;
    const id = setInterval(() => {
      setTimerRemain((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playKidsSfx('fanfare');
          pushInteractiveSlideToWorshipLive({
            header: `${deptMeta.name} 미션 타임 종료!`,
            text: '시간 종료! 손을 번쩍 들어주세요!',
            sub: '성경책 빨리 찾기 · 말씀 미션 완료',
            accentColor: '#FDE047',
            bgGradStops: ['#7F1D1D', '#B91C1C', '#450A0A']
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerRemain, deptMeta.name]);

  // QR 카메라 스캐너 정리
  const stopQrScanner = useCallback(() => {
    cancelAnimationFrame(qrRafRef.current);
    if (qrStreamRef.current) {
      qrStreamRef.current.getTracks().forEach((t) => t.stop());
      qrStreamRef.current = null;
    }
    setIsScanningQr(false);
  }, []);

  useEffect(() => () => stopQrScanner(), [stopQrScanner]);

  const startQrScanner = async () => {
    if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
      notify('현재 브라우저는 카메라 QR 자동 인식을 지원하지 않아, 아래 이름·번호 검색을 이용해 주세요.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      qrStreamRef.current = stream;
      setIsScanningQr(true);
      setTimeout(() => {
        if (qrVideoRef.current) {
          qrVideoRef.current.srcObject = stream;
          qrVideoRef.current.play().catch(() => {});
        }
      }, 80);

      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const scanLoop = async () => {
        if (!qrStreamRef.current) return;
        const video = qrVideoRef.current;
        if (video && video.readyState >= 2) {
          try {
            const codes = await detector.detect(video);
            if (codes && codes.length > 0) {
              const raw = String(codes[0].rawValue || '');
              // Format: HS:<deptId>:<childId>
              const parts = raw.split(':');
              const scannedId = parts.length >= 3 ? parts[2] : raw;
              const matched = state.children.find((c) => c.id === scannedId || c.code === scannedId || c.name === scannedId);
              if (matched) {
                setPosChildId(matched.id);
                playKidsSfx('pos');
                notify(`[QR 스캔 완료] ${matched.name} (${matched.className}) 통장 연결됨!`);
                stopQrScanner();
                return;
              }
            }
          } catch (_) {}
        }
        qrRafRef.current = requestAnimationFrame(scanLoop);
      };
      qrRafRef.current = requestAnimationFrame(scanLoop);
    } catch (_) {
      notify('카메라 권한이 거부되었거나 장치를 찾을 수 없습니다.');
      stopQrScanner();
    }
  };

  // 파생 데이터
  const dayAttendance = state.attendance?.[selectedSunday] || {};
  const currentMonth = new Date(`${selectedSunday}T00:00:00`).getMonth() + 1;
  const monthBirthdays = useMemo(() => getMonthBirthdays(state.children, currentMonth), [state.children, currentMonth]);
  const absentAlertList = useMemo(
    () => getConsecutiveAbsentChildren(state.children, state.attendance, selectedSunday, 2),
    [state.children, state.attendance, selectedSunday]
  );

  const filteredChildren = useMemo(() => {
    const q = childSearch.trim().toLowerCase();
    return state.children.filter((c) => {
      if (classFilter !== 'ALL' && c.className !== classFilter) return false;
      if (onlyAllergyFilter && (!c.allergies || c.allergies.length === 0)) return false;
      if (q && !c.name.toLowerCase().includes(q) && !String(c.code || '').includes(q) && !String(c.parentName || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.children, classFilter, onlyAllergyFilter, childSearch]);

  const presentCount = useMemo(
    () => state.children.filter((c) => dayAttendance[c.id]?.present).length,
    [state.children, dayAttendance]
  );
  const allergyCount = useMemo(
    () => state.children.filter((c) => Array.isArray(c.allergies) && c.allergies.length > 0).length,
    [state.children]
  );

  // =====================================================================
  // 액션 핸들러들
  // =====================================================================
  const handleToggleAttendanceFlag = (child, flagKey) => {
    const prevRec = dayAttendance[child.id] || {};
    const nextVal = !prevRec[flagKey];
    const rule = TALENT_RULES.find((r) => (r.key === 'attend' && flagKey === 'present') || r.key === flagKey);
    const delta = rule ? (nextVal ? rule.amount : -rule.amount) : 0;

    commitState((prev) => {
      const prevDateMap = prev.attendance?.[selectedSunday] || {};
      const nextChildRec = { ...(prevDateMap[child.id] || {}), [flagKey]: nextVal };
      const nextLedger =
        delta !== 0
          ? [
              {
                id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                childId: child.id,
                childName: child.name,
                delta,
                reason: `${selectedSunday} ${rule.label}${nextVal ? '' : ' 취소'}`,
                boothName: deptMeta.name,
                date: selectedSunday,
                createdAt: new Date().toISOString()
              },
              ...(prev.talentLedger || [])
            ].slice(0, 600)
          : prev.talentLedger || [];

      return {
        ...prev,
        attendance: {
          ...(prev.attendance || {}),
          [selectedSunday]: { ...prevDateMap, [child.id]: nextChildRec }
        },
        talentLedger: nextLedger
      };
    });

    if (nextVal && flagKey === 'present') playKidsSfx('stamp');
  };

  const handleToggleSafePickup = (child) => {
    const prevRec = dayAttendance[child.id] || {};
    if (prevRec.pickupAt) {
      commitState((prev) => {
        const dMap = prev.attendance?.[selectedSunday] || {};
        return {
          ...prev,
          attendance: {
            ...(prev.attendance || {}),
            [selectedSunday]: { ...dMap, [child.id]: { ...(dMap[child.id] || {}), pickupAt: '', pickupBy: '' } }
          }
        };
      });
      notify(`${child.name} 하원 체크를 해제했습니다.`);
      return;
    }

    const defaultWho = child.parentName || `${child.name} 보호자`;
    const who = window.prompt(`${child.name} 어린이 픽업 보호자(또는 대리인) 확인:`, defaultWho);
    if (who === null) return;
    const nowTime = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    commitState((prev) => {
      const dMap = prev.attendance?.[selectedSunday] || {};
      return {
        ...prev,
        attendance: {
          ...(prev.attendance || {}),
          [selectedSunday]: {
            ...dMap,
            [child.id]: { ...(dMap[child.id] || {}), pickupAt: nowTime, pickupBy: who.trim() || defaultWho }
          }
        }
      };
    });
    notify(`${child.name} 안전 하원 완료 (${who.trim() || defaultWho} · ${nowTime})`);
  };

  const handleTriggerParentCall = (child) => {
    const existing = state.activeCalls.find((c) => c.childId === child.id);
    if (existing) {
      const remaining = state.activeCalls.filter((c) => c.childId !== child.id);
      commitState((prev) => ({ ...prev, activeCalls: remaining }));
      if (remaining.length === 0) {
        clearParentCallFromWorshipLive();
      } else {
        const nextTop = remaining[0];
        sendParentCallToWorshipLive({
          deptName: deptMeta.name,
          roomName: deptMeta.roomName,
          badgeNo: nextTop.badgeNo,
          childName: nextTop.childName
        });
      }
      notify(`${child.name} 본당 보호자 호출을 해제했습니다.`);
      return;
    }

    const msg = sendParentCallToWorshipLive({
      deptName: deptMeta.name,
      roomName: deptMeta.roomName,
      badgeNo: child.code,
      childName: child.name
    });
    playKidsSfx('alert');
    commitState((prev) => ({
      ...prev,
      activeCalls: [
        {
          id: `call_${Date.now()}`,
          childId: child.id,
          childName: child.name,
          badgeNo: child.code || '',
          roomName: deptMeta.roomName,
          msg,
          calledAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
        },
        ...(prev.activeCalls || [])
      ]
    }));
    notify(`본당 예배 자막·송출 화면에 [${child.name} 보호자 호출]을 전송했습니다!`);
  };

  const handleClearAllParentCalls = () => {
    clearParentCallFromWorshipLive();
    commitState((prev) => ({ ...prev, activeCalls: [] }));
    notify('본당 보호자 호출 배너를 모두 종료했습니다.');
  };

  const handleSaveChildForm = (e) => {
    e.preventDefault();
    if (!childForm.name.trim()) return notify('어린이 이름을 입력해 주세요.');
    const defaultClass = deptMeta.classes[0] || '믿음반';

    if (editingChild) {
      commitState((prev) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === editingChild.id
            ? { ...c, ...childForm, name: childForm.name.trim(), className: childForm.className || defaultClass }
            : c
        )
      }));
      notify(`${childForm.name.trim()} 정보가 수정되었습니다.`);
    } else {
      const nextNo = String(state.children.length + 1).padStart(2, '0');
      const newChild = {
        id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        code: nextNo,
        name: childForm.name.trim(),
        className: childForm.className || defaultClass,
        birthday: childForm.birthday.trim(),
        parentName: childForm.parentName.trim(),
        parentPhone: childForm.parentPhone.trim(),
        allergies: childForm.allergies || [],
        memo: childForm.memo.trim(),
        talentBalance: Number(childForm.talentBalance) || 0
      };
      commitState((prev) => ({ ...prev, children: [...prev.children, newChild] }));
      notify(`${newChild.name} 어린이가 ${deptMeta.name}에 등록되었습니다.`);
    }
    setShowAddChildModal(false);
    setEditingChild(null);
  };

  const handleImportLegacyStudents = () => {
    const legacy = discoverLegacyAttendanceChildren();
    if (legacy.length === 0) return notify('기존 출석부에서 가져올 아동 데이터를 찾지 못했습니다.');
    const existingNames = new Set(state.children.map((c) => c.name));
    const fresh = legacy.filter((x) => !existingNames.has(x.name));
    if (fresh.length === 0) return notify('이미 모든 아동이 등록되어 있습니다.');
    commitState((prev) => ({ ...prev, children: [...prev.children, ...fresh] }));
    notify(`기존 출석부에서 ${fresh.length}명을 가져왔습니다.`);
  };

  const handleOnePassSyncAll = () => {
    const res = syncWeeklyOnePassToAllModules(deptId, state.weekly, monthBirthdays);
    commitState((prev) => ({ ...prev, weekly: { ...prev.weekly, date: selectedSunday } }));
    notify(`주일 1-패스 동기화 완료! (주보 반영 + 송출 슬라이드 ${res.syncedSlides}장 전송)`);
  };

  const handleAddVisitation = (child) => {
    const note = String(visitNoteMap[child.id] || '').trim();
    if (!note) return notify('심방 메모를 입력해 주세요.');
    commitState((prev) => ({
      ...prev,
      visitations: [
        {
          id: `vs_${Date.now()}`,
          childId: child.id,
          childName: child.name,
          date: selectedSunday,
          teacher: authUser?.name || '담임교사',
          note,
          createdAt: new Date().toISOString()
        },
        ...(prev.visitations || [])
      ]
    }));
    setVisitNoteMap((prev) => ({ ...prev, [child.id]: '' }));
    notify(`${child.name} 심방 기록이 저장되었습니다.`);
  };

  // 달란트 시장 POS 결제
  const selectedPosChild = useMemo(() => state.children.find((c) => c.id === posChildId) || null, [state.children, posChildId]);
  const selectedPosBalance = useMemo(
    () => (selectedPosChild ? getChildTalentBalance(selectedPosChild, state.talentLedger) : 0),
    [selectedPosChild, state.talentLedger]
  );
  const activeBooth = useMemo(
    () => state.posBooths.find((b) => b.id === selectedBoothId) || state.posBooths[0],
    [state.posBooths, selectedBoothId]
  );
  const cartTotal = useMemo(() => posCart.reduce((s, it) => s + it.price * it.qty, 0), [posCart]);

  const handleCheckoutPos = () => {
    if (!selectedPosChild) return notify('결제할 어린이를 먼저 선택(또는 QR 스캔)해 주세요.');
    if (posCart.length === 0) return notify('장바구니에 품목을 담아주세요.');
    if (cartTotal > selectedPosBalance) return notify(`잔액이 부족합니다! (보유 ${selectedPosBalance}T / 결제 ${cartTotal}T)`);

    const summary = posCart.map((x) => `${x.name}×${x.qty}`).join(', ');
    const remain = selectedPosBalance - cartTotal;

    commitState((prev) => ({
      ...prev,
      posBooths: prev.posBooths.map((b) =>
        b.id !== activeBooth.id
          ? b
          : {
              ...b,
              items: b.items.map((it) => {
                const bought = posCart.find((c) => c.itemId === it.id);
                return bought ? { ...it, stock: Math.max(0, (it.stock || 0) - bought.qty) } : it;
              })
            }
      ),
      talentLedger: [
        {
          id: `pos_${Date.now()}`,
          childId: selectedPosChild.id,
          childName: selectedPosChild.name,
          delta: -cartTotal,
          reason: `[달란트시장] ${summary}`,
          boothName: activeBooth.name,
          date: selectedSunday,
          createdAt: new Date().toISOString()
        },
        ...(prev.talentLedger || [])
      ]
    }));

    playKidsSfx('pos');
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(`${selectedPosChild.name} 어린이, ${cartTotal} 달란트 결제 완료. 남은 달란트는 ${remain} 달란트입니다.`);
        u.lang = 'ko-KR';
        u.rate = 1.05;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}

    setPosCart([]);
    notify(`${selectedPosChild.name} 결제 완료! (-${cartTotal}T · 잔액 ${remain}T)`);
  };

  // A4 9-up QR 달란트 통장 카드 인쇄 시트 열기
  const handlePrintQrTalentCards = () => {
    if (state.children.length === 0) return notify('인쇄할 어린이가 없습니다. 먼저 명단을 등록해 주세요.');
    const cardsHtml = state.children
      .map((c) => {
        const qrSvg = qrMatrixToSvgMarkup(`HS:${deptId}:${c.id}`, 96);
        const bal = getChildTalentBalance(c, state.talentLedger);
        return `
          <div class="card">
            <div class="top">
              <span class="dept">해성교회 ${deptMeta.name}</span>
              <span class="no">NO.${c.code || '00'}</span>
            </div>
            <div class="mid">
              <div class="qr">${qrSvg}</div>
              <div class="info">
                <div class="cls">${c.className || ''}</div>
                <div class="name">${c.name}</div>
                <div class="tag">디지털 달란트 통장</div>
                <div class="bal">현재 ${bal} T</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const w = window.open('', '_blank', 'width=960,height=780');
    if (!w) return notify('팝업 차단을 해제해 주세요.');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>해성교회 ${deptMeta.name} QR 달란트 통장 카드 (A4)</title>
      <style>
        @page { size: A4 portrait; margin: 10mm; }
        body { font-family: 'Malgun Gothic', sans-serif; margin: 0; background: #fff; color: #111827; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; }
        .card { border: 1.5px solid #0F766E; border-radius: 10px; padding: 10px; page-break-inside: avoid; display: flex; flex-direction: column; gap: 8px; }
        .top { display: flex; justify-content: space-between; font-size: 10px; font-weight: 800; color: #0F766E; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; }
        .mid { display: flex; align-items: center; gap: 8px; }
        .qr svg { width: 78px; height: 78px; display: block; }
        .cls { font-size: 10px; color: #64748B; font-weight: 700; }
        .name { font-size: 17px; font-weight: 900; margin: 2px 0; }
        .tag { font-size: 9px; color: #0F766E; font-weight: 700; }
        .bal { font-size: 11px; font-weight: 800; margin-top: 4px; color: #D97706; }
        .no-print { padding: 10px; text-align: center; background: #F1F5F9; margin-bottom: 10px; }
        @media print { .no-print { display: none; } }
      </style></head><body>
      <div class="no-print"><button onclick="window.print()" style="padding:8px 18px;font-weight:800;cursor:pointer;background:#0F766E;color:#fff;border:none;border-radius:8px;">A4 인쇄 / PDF 저장</button></div>
      <div class="grid">${cardsHtml}</div>
    </body></html>`);
    w.document.close();
  };

  // 랜덤 룰렛 실행 (출석 아동 우선, 없으면 전체 아동)
  const handleSpinRoulette = () => {
    const pool = state.children.filter((c) => dayAttendance[c.id]?.present);
    const candidates = pool.length > 0 ? pool : state.children;
    if (candidates.length === 0) return notify('룰렛에 넣을 어린이 명단을 먼저 등록해 주세요.');
    if (rouletteSpinning) return;

    setRouletteSpinning(true);
    playKidsSfx('drumroll');
    let ticks = 0;
    const iv = setInterval(() => {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      setRouletteWinner(pick);
      ticks += 1;
      if (ticks >= 14) {
        clearInterval(iv);
        setRouletteSpinning(false);
        playKidsSfx('fanfare');
        pushInteractiveSlideToWorshipLive({
          header: `${deptMeta.name} ${rouletteRole} 당첨!`,
          text: `${pick.name} 어린이 (${pick.className})`,
          sub: '큰 박수로 축복해 주세요!',
          accentColor: '#FDE047',
          bgGradStops: ['#1E1B4B', '#4338CA', '#0F172A']
        });
        notify(`[당첨!] ${pick.name} 어린이가 본당 화면에 송출되었습니다!`);
      }
    }, 85);
  };

  // 학부모 미션 승인 (+10 달란트 자동 적립)
  const handleApproveMission = (m) => {
    if (m.approved) return;
    commitState((prev) => {
      const matchedChild = prev.children.find((c) => c.id === m.childId || c.name === m.childName);
      const nextLedger = matchedChild
        ? [
            {
              id: `pm_tx_${Date.now()}`,
              childId: matchedChild.id,
              childName: matchedChild.name,
              delta: 10,
              reason: `[가정미션 승인] ${m.week}`,
              boothName: deptMeta.name,
              date: selectedSunday,
              createdAt: new Date().toISOString()
            },
            ...(prev.talentLedger || [])
          ]
        : prev.talentLedger || [];
      return {
        ...prev,
        parentMissions: prev.parentMissions.map((x) => (x.id === m.id ? { ...x, approved: true } : x)),
        talentLedger: nextLedger
      };
    });
    playKidsSfx('ding');
    notify(`${m.childName} 가정 미션 승인 완료! (+10 달란트 자동 적립)`);
  };

  // 멀티 이벤트 헬퍼
  const activeEvent = useMemo(
    () => state.events.find((e) => e.id === selectedEventId) || state.events[0] || null,
    [state.events, selectedEventId]
  );

  const originUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const parentMissionUrl = `${originUrl}?haesung_mission=${deptId}&week=${selectedSunday}`;

  const bgPage = isDarkMode ? 'bg-[#0D1017] text-slate-100' : 'bg-[#F4F6F8] text-slate-900';
  const cardBg = isDarkMode ? 'bg-[#151924] border-white/10' : 'bg-white border-slate-200';
  const subBg = isDarkMode ? 'bg-[#1E2433] border-white/10' : 'bg-slate-50 border-slate-200';
  const inputCls = isDarkMode
    ? 'w-full px-3 py-2 rounded-lg text-[12.5px] bg-[#0B0E14] border border-white/15 text-white placeholder:text-slate-500 outline-none focus:border-teal-400'
    : 'w-full px-3 py-2 rounded-lg text-[12.5px] bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600';

  // 교사 PIN 잠금 화면
  if (!isUnlocked && state.pinHash) {
    return (
      <div className={`h-[100dvh] w-full flex items-center justify-center p-4 ${bgPage}`}>
        <div className={`w-full max-w-sm rounded-2xl border p-6 shadow-xl space-y-4 text-center ${cardBg}`}>
          <div className="w-12 h-12 rounded-2xl bg-teal-600/15 text-teal-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-[17px] font-black">{deptMeta.name} 교사 전용 잠금</h2>
            <p className="text-[12px] opacity-70 mt-1">아동 연락처·알레르기·심방 기록 보호를 위해 PIN을 입력해 주세요.</p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (hashTeacherPin(pinInput) === state.pinHash) { setIsUnlocked(true); setPinInput(''); }
                else notify('PIN 번호가 일치하지 않습니다.');
              }
            }}
            placeholder="교사 PIN 4자리 입력"
            className={`${inputCls} text-center font-mono text-[16px] tracking-widest`}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => (onBack ? onBack() : setActiveScreen?.('haesungPlatform'))}
              className={`flex-1 py-2.5 rounded-xl border text-[12.5px] font-bold cursor-pointer ${subBg}`}
            >
              돌아가기
            </button>
            <button
              type="button"
              onClick={() => {
                if (hashTeacherPin(pinInput) === state.pinHash) { setIsUnlocked(true); setPinInput(''); }
                else notify('PIN 번호가 일치하지 않습니다.');
              }}
              className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-[12.5px] font-black cursor-pointer"
            >
              잠금 해제
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`h-[100dvh] w-full flex flex-col overflow-hidden select-none font-sans ${bgPage}`}>
      {/* 토스트 */}
      {toast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2 rounded-xl bg-slate-900 text-white text-[12px] font-bold shadow-2xl border border-white/15 flex items-center gap-2 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* 상단 글로벌 통합 컨트롤 헤더 */}
      <header className={`shrink-0 px-3 sm:px-5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'bg-[#111520] border-white/10' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => (onBack ? onBack() : setActiveScreen?.('haesungPlatform'))}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${subBg}`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-black tracking-tight truncate">해성 교회학교 통합 허브</h1>
              <span className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${deptMeta.badgeBg}`}>
                {deptMeta.name} ({deptMeta.ageLabel})
              </span>
            </div>
          </div>
        </div>

        {/* 3개 부서 네임스페이스 즉시 전환 스위처 */}
        <div className={`flex p-0.5 rounded-xl border ${subBg}`}>
          {HAESUNG_DEPARTMENTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDeptId(d.id)}
              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-black cursor-pointer transition-colors whitespace-nowrap ${
                deptId === d.id
                  ? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {d.name} <span className="hidden md:inline text-[10px] opacity-75">{d.ageLabel}</span>
            </button>
          ))}
        </div>

        {/* 우측 동기화 · 빠른 이동 · PIN · 사이드바 */}
        <div className="flex items-center gap-1.5">
          <span className={`hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-mono font-bold ${subBg}`}>
            <Cloud className={`w-3 h-3 ${cloudStatus === 'synced' ? 'text-emerald-500' : cloudStatus === 'syncing' ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`} />
            {cloudStatus === 'synced' ? 'CLOUD SYNC' : cloudStatus === 'syncing' ? 'SYNCING...' : 'LOCAL'}
          </span>

          <button
            type="button"
            onClick={() => setActiveScreen?.('haesungWorshipLive')}
            className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold hidden md:inline-flex items-center gap-1 cursor-pointer ${subBg}`}
          >
            <Tv className="w-3.5 h-3.5 text-teal-500" /> 송출창
          </button>

          <button
            type="button"
            onClick={() => setShowPinModal(true)}
            className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${subBg}`}
            title="교사 PIN 잠금 설정"
          >
            {state.pinHash ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5 opacity-60" />}
            <span className="hidden sm:inline">{state.pinHash ? 'PIN ON' : 'PIN'}</span>
          </button>

          {setIsSidebarOpen && (
            <button
              type="button"
              onClick={() => setIsSidebarOpen((v) => !v)}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${subBg}`}
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* 본당 긴급 호출 활성화 시 최상단 실시간 배너 */}
      {state.activeCalls.length > 0 && (
        <div className="shrink-0 px-4 py-2 bg-rose-600 text-white flex flex-wrap items-center justify-between gap-2 text-[12px] font-bold">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 animate-bounce shrink-0" />
            <span className="truncate">
              본당 송출 중 ({state.activeCalls.length}건): {state.activeCalls.map((c) => `${c.badgeNo ? `${c.badgeNo}번 ` : ''}${c.childName}`).join(', ')} 보호자 호출
            </span>
          </div>
          <button
            type="button"
            onClick={handleClearAllParentCalls}
            className="px-2.5 py-1 rounded-lg bg-white text-rose-700 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <BellOff className="w-3 h-3" /> 전체 호출 해제
          </button>
        </div>
      )}

      {/* 5대 기능 서브 탭 바 */}
      <nav className={`hidden md:flex shrink-0 px-3 sm:px-5 py-2 border-b items-center gap-1.5 overflow-x-auto hide-scrollbar ${isDarkMode ? 'bg-[#0F131C] border-white/10' : 'bg-white border-slate-200'}`}>
        {[
          { id: 'sunday', label: '주일 1-패스 · 출석·호출', icon: ClipboardCheck },
          { id: 'talent', label: '달란트 통장 · 시장 POS', icon: ShoppingBag },
          { id: 'stage', label: '연령별 예배 송출 리모컨', icon: Tv },
          { id: 'mission', label: '학부모 주중미션 · 포토월', icon: Heart },
          { id: 'events', label: '멀티 행사 · VBS 허브', icon: Calendar }
        ].map((tb) => {
          const IconC = tb.icon;
          const active = activeTab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setActiveTab(tb.id)}
              className={`h-8 px-3 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-teal-600 text-white shadow-sm'
                  : `${subBg} opacity-80 hover:opacity-100`
              }`}
            >
              <IconC className="w-3.5 h-3.5" />
              <span>{tb.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 메인 스크롤 콘텐츠 */}
      <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5">
        <div className="max-w-[1340px] mx-auto space-y-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-16">

          {/* =============================================================== */}
          {/* TAB 1: 주일 1-패스 통합 + 출석 · 알레르기 · 본당 호출 · 하원 · 생일 · 장기결석 */}
          {/* =============================================================== */}
          {activeTab === 'sunday' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 좌측 8컬럼: 주일 1-패스 + 아동 출석/안전/호출 보드 */}
              <div className="lg:col-span-8 space-y-4">
                {/* Single Source of Truth 주일 1-패스 입력 바 */}
                <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-teal-500" />
                      <h2 className="text-[14px] font-black">주일 1-패스 통합 입력 (Single Source of Truth)</h2>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <input
                        type="date"
                        value={selectedSunday}
                        onChange={(e) => {
                          setSelectedSunday(e.target.value);
                          commitState((prev) => ({ ...prev, weekly: { ...prev.weekly, date: e.target.value } }));
                        }}
                        className={`h-7 px-2 rounded-lg border text-[11.5px] font-mono font-bold outline-none ${subBg}`}
                      />
                      <button
                        type="button"
                        onClick={handleOnePassSyncAll}
                        className="h-7 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" /> 주보 · 송출 · 생일 일괄 반영
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={state.weekly.title || ''}
                      onChange={(e) => commitState((prev) => ({ ...prev, weekly: { ...prev.weekly, title: e.target.value } }))}
                      placeholder="이번 주 설교 제목 (예: 내 생명의 주인은 하나님이에요!)"
                      className={`${inputCls} sm:col-span-5 font-bold`}
                    />
                    <input
                      type="text"
                      value={state.weekly.scripture || ''}
                      onChange={(e) => commitState((prev) => ({ ...prev, weekly: { ...prev.weekly, scripture: e.target.value } }))}
                      placeholder="본문 (예: 예레미야 29:11)"
                      className={`${inputCls} sm:col-span-4`}
                    />
                    <input
                      type="text"
                      value={state.weekly.preacher || ''}
                      onChange={(e) => commitState((prev) => ({ ...prev, weekly: { ...prev.weekly, preacher: e.target.value } }))}
                      placeholder="설교자"
                      className={`${inputCls} sm:col-span-3`}
                    />
                    <input
                      type="text"
                      value={state.weekly.memoryVerse || ''}
                      onChange={(e) => commitState((prev) => ({ ...prev, weekly: { ...prev.weekly, memoryVerse: e.target.value } }))}
                      placeholder="이달의 암송 말씀 (주보 · 송출 · 학부모 미션 자동 연동)"
                      className={`${inputCls} sm:col-span-6`}
                    />
                    <input
                      type="text"
                      value={state.weekly.familyQuestion || ''}
                      onChange={(e) => commitState((prev) => ({ ...prev, weekly: { ...prev.weekly, familyQuestion: e.target.value } }))}
                      placeholder="가정 대화 질문 (주보 2면 · 학부모 알림장 자동 연동)"
                      className={`${inputCls} sm:col-span-6`}
                    />
                  </div>
                </section>

                {/* 실시간 출석 · 알레르기 · 본당 보호자 호출 · 안전 하원 보드 */}
                <section className={`rounded-2xl border overflow-hidden ${cardBg}`}>
                  <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-[14px] font-black">{deptMeta.name} 출석 · 안전 · 보호자 호출</h2>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-teal-500/15 text-teal-700 dark:text-emerald-300">
                        출석 {presentCount} / {state.children.length}명
                      </span>
                      {allergyCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setOnlyAllergyFilter((v) => !v)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border ${
                            onlyAllergyFilter
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/30'
                          }`}
                        >
                          <ShieldAlert className="w-3 h-3" /> 알레르기 주의 {allergyCount}명
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={handleImportLegacyStudents}
                        className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${subBg}`}
                      >
                        기존 출석부 가져오기
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChild(null);
                          setChildForm({ name: '', className: deptMeta.classes[0], birthday: '', parentName: '', parentPhone: '', allergies: [], memo: '', talentBalance: 0 });
                          setShowAddChildModal(true);
                        }}
                        className="h-7 px-2.5 rounded-lg bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> 어린이 등록
                      </button>
                    </div>
                  </div>

                  {/* 반 필터 & 검색 */}
                  <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'border-white/10 bg-[#111520]' : 'border-slate-100 bg-slate-50/70'}`}>
                    <div className="flex items-center gap-1 flex-wrap">
                      {['ALL', ...deptMeta.classes].map((cls) => (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => setClassFilter(cls)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                            classFilter === cls ? 'bg-teal-600 text-white' : `${cardBg} border`
                          }`}
                        >
                          {cls === 'ALL' ? '전체 반' : cls}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={childSearch}
                      onChange={(e) => setChildSearch(e.target.value)}
                      placeholder="이름 · 번호 · 보호자 검색"
                      className={`h-7 px-2.5 rounded-lg border text-[11.5px] w-44 outline-none ${isDarkMode ? 'bg-[#0B0E14] border-white/15 text-white' : 'bg-white border-slate-300'}`}
                    />
                  </div>

                  {/* 아동 리스트 */}
                  {filteredChildren.length === 0 ? (
                    <div className="p-10 text-center space-y-2.5">
                      <Users className="w-8 h-8 mx-auto opacity-30" />
                      <p className="text-[13.5px] font-bold">등록된 {deptMeta.name} 어린이가 없습니다.</p>
                      <p className="text-[12px] opacity-65">상단 [어린이 등록] 또는 [기존 출석부 가져오기]로 명단을 시작해 보세요.</p>
                    </div>
                  ) : (
                    <div className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-100'}`}>
                      {filteredChildren.map((child) => {
                        const rec = dayAttendance[child.id] || {};
                        const isCalling = state.activeCalls.some((c) => c.childId === child.id);
                        const bal = getChildTalentBalance(child, state.talentLedger);
                        const hasAllergy = Array.isArray(child.allergies) && child.allergies.length > 0;

                        return (
                          <div key={child.id} className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => handleToggleAttendanceFlag(child, 'present')}
                                className={`w-9 h-9 rounded-xl font-mono text-[12px] font-black flex items-center justify-center shrink-0 cursor-pointer border transition-colors ${
                                  rec.present
                                    ? 'bg-teal-600 text-white border-teal-600'
                                    : `${subBg} opacity-75 hover:opacity-100`
                                }`}
                                title="출석 체크 (+10 달란트)"
                              >
                                {rec.present ? <Check className="w-4 h-4" /> : child.code || '00'}
                              </button>

                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingChild(child);
                                      setChildForm({
                                        name: child.name,
                                        className: child.className,
                                        birthday: child.birthday || '',
                                        parentName: child.parentName || '',
                                        parentPhone: child.parentPhone || '',
                                        allergies: child.allergies || [],
                                        memo: child.memo || '',
                                        talentBalance: child.talentBalance || 0
                                      });
                                      setShowAddChildModal(true);
                                    }}
                                    className="text-[13.5px] font-black hover:underline cursor-pointer"
                                  >
                                    {child.name}
                                  </button>
                                  <span className={`text-[10.5px] px-1.5 py-0.5 rounded font-bold ${subBg}`}>{child.className}</span>
                                  <span className="text-[10.5px] font-mono font-bold text-amber-600 dark:text-amber-400">{bal}T</span>
                                  {hasAllergy && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                                      <AlertTriangle className="w-2.5 h-2.5" /> {child.allergies.join('·')}
                                    </span>
                                  )}
                                  {rec.pickupAt && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                      하원 {rec.pickupAt} ({rec.pickupBy})
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] opacity-65 flex items-center gap-2 flex-wrap">
                                  {child.parentName && <span>보호자: {child.parentName}</span>}
                                  {child.parentPhone && <span className="font-mono">{child.parentPhone}</span>}
                                  {child.birthday && <span>생일: {child.birthday}</span>}
                                </div>
                              </div>
                            </div>

                            {/* 우측 원클릭 체크 & 본당 호출 & 안전 하원 */}
                            <div className="flex items-center gap-1 flex-wrap shrink-0">
                              {[
                                { k: 'bible', lb: '성경+5' },
                                { k: 'memory', lb: '암송+10' },
                                { k: 'mission', lb: '미션+10' },
                                { k: 'friend', lb: '전도+30' }
                              ].map((fl) => (
                                <button
                                  key={fl.k}
                                  type="button"
                                  onClick={() => handleToggleAttendanceFlag(child, fl.k)}
                                  className={`h-7 px-2 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                                    rec[fl.k]
                                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                                      : `${subBg} opacity-70 hover:opacity-100`
                                  }`}
                                >
                                  {fl.lb}
                                </button>
                              ))}

                              <button
                                type="button"
                                onClick={() => handleToggleSafePickup(child)}
                                className={`h-7 px-2 rounded-lg text-[10.5px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
                                  rec.pickupAt ? 'bg-emerald-600 text-white border-emerald-600' : subBg
                                }`}
                              >
                                <UserCheck className="w-3 h-3" /> 하원
                              </button>

                              <button
                                type="button"
                                onClick={() => handleTriggerParentCall(child)}
                                className={`h-7 px-2.5 rounded-lg text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer ${
                                  isCalling
                                    ? 'bg-rose-600 text-white animate-pulse'
                                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-600 hover:text-white'
                                }`}
                              >
                                <Bell className="w-3 h-3" /> {isCalling ? '호출 해제' : '본당 호출'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* 우측 4컬럼: 이달의 생일자 + 2주 연속 결석 케어 & 심방 일지 */}
              <div className="lg:col-span-4 space-y-4">
                {/* 이달의 생일자 자동 연동 */}
                <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Cake className="w-4 h-4 text-rose-500" />
                      <h3 className="text-[13.5px] font-black">{currentMonth}월 생일 어린이 ({monthBirthdays.length})</h3>
                    </div>
                    {monthBirthdays.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          playKidsSfx('birthday');
                          pushInteractiveSlideToWorshipLive({
                            header: `${deptMeta.name} ${currentMonth}월 생일 축하해요!`,
                            text: monthBirthdays.map((b) => `${b.name} (${b.className})`).join(' · '),
                            sub: '하나님의 사랑 안에 건강하고 지혜롭게 자라나길 축복합니다!',
                            accentColor: '#FDE047',
                            bgGradStops: ['#831843', '#BE185D', '#4C0519']
                          });
                          notify('본당 송출 화면에 생일 축하 슬라이드를 띄웠습니다!');
                        }}
                        className="h-7 px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        본당 축하 송출
                      </button>
                    )}
                  </div>

                  {monthBirthdays.length === 0 ? (
                    <p className="text-[12px] opacity-65">생일(예: 2020-12-15)이 입력된 이달 생일자가 없습니다.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {monthBirthdays.map((b) => (
                        <div key={b.id} className={`px-3 py-2 rounded-xl border flex items-center justify-between text-[12px] ${subBg}`}>
                          <span className="font-bold">{b.name} <span className="opacity-65 text-[11px]">({b.className})</span></span>
                          <span className="font-mono text-[11px] text-rose-500 font-bold">{b.birthday}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 2~3주 연속 장기 결석 자동 탐지 & 심방 케어 */}
                <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      <h3 className="text-[13.5px] font-black">장기 결석 케어 · 심방 ({absentAlertList.length})</h3>
                    </div>
                    <span className="text-[10.5px] font-mono opacity-60">2주+ 자동탐지</span>
                  </div>

                  {absentAlertList.length === 0 ? (
                    <p className="text-[12px] opacity-65 leading-relaxed">
                      최근 2주 이상 연속 결석한 어린이가 없거나, 2주 이상의 출석 기록이 쌓이면 자동으로 표시됩니다.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {absentAlertList.map(({ child, absentWeeks }) => {
                        const kakaoMsg = `안녕하세요 ${child.parentName || `${child.name} 어머님`}! 해성교회 ${deptMeta.name}입니다. ${child.name} 어린이가 ${absentWeeks}주째 보이지 않아 보고 싶고 걱정되어 안부 인사드립니다. 가정에 평안이 가득하길 기도하며, 이번 주일에 반갑게 만나요!`;
                        return (
                          <div key={child.id} className={`p-3 rounded-xl border space-y-2 ${subBg}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] font-black">
                                {child.name} <span className="text-rose-500 font-mono text-[11px]">{absentWeeks}주 연속 결석</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(kakaoMsg);
                                  notify(`${child.name} 카톡 안부 문구가 복사되었습니다.`);
                                }}
                                className="px-2 py-1 rounded-md bg-amber-500 text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" /> 안부 복사
                              </button>
                            </div>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={visitNoteMap[child.id] || ''}
                                onChange={(e) => setVisitNoteMap((p) => ({ ...p, [child.id]: e.target.value }))}
                                placeholder="심방 메모 기록..."
                                className={`${inputCls} py-1 text-[11.5px]`}
                              />
                              <button
                                type="button"
                                onClick={() => handleAddVisitation(child)}
                                className="px-2.5 rounded-lg bg-teal-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                              >
                                기록
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {state.visitations.length > 0 && (
                    <div className={`pt-2.5 border-t space-y-1.5 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                      <span className="text-[11px] font-bold opacity-65 block">최근 심방 기록</span>
                      {state.visitations.slice(0, 5).map((v) => (
                        <div key={v.id} className="text-[11.5px] leading-snug">
                          <span className="font-bold text-teal-600 dark:text-emerald-400">[{v.date}] {v.childName}:</span> {v.note}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: 디지털 달란트 통장 & 달란트 시장 QR POS */}
          {/* =============================================================== */}
          {activeTab === 'talent' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`flex p-1 rounded-xl border ${subBg}`}>
                  {[
                    { id: 'pos', label: '달란트 시장 POS 결제', icon: ShoppingBag },
                    { id: 'bank', label: '아이별 달란트 통장 · 원장', icon: Award },
                    { id: 'cards', label: 'QR 통장 카드 A4 인쇄', icon: QrCode }
                  ].map((m) => {
                    const IC = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setTalentSubMode(m.id)}
                        className={`px-3 py-1.5 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                          talentSubMode === m.id ? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950' : 'opacity-70'
                        }`}
                      >
                        <IC className="w-3.5 h-3.5" /> {m.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handlePrintQrTalentCards}
                  className="h-9 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> 전체 QR 통장 카드 A4 인쇄
                </button>
              </div>

              {/* 2-A. 달란트 시장 당일 POS 모드 */}
              {talentSubMode === 'pos' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* 좌측 7컬럼: 부스 선택 & 품목 터치 그리드 */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {state.posBooths.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => setSelectedBoothId(b.id)}
                              className={`px-3 py-1.5 rounded-lg text-[12px] font-black cursor-pointer border ${
                                activeBooth?.id === b.id ? 'bg-teal-600 text-white border-teal-600' : subBg
                              }`}
                            >
                              {b.name}
                            </button>
                          ))}
                        </div>
                        <span className="text-[11px] font-mono opacity-65">품목 터치 시 장바구니 담기</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {(activeBooth?.items || []).map((it) => (
                          <button
                            key={it.id}
                            type="button"
                            disabled={it.stock <= 0}
                            onClick={() => {
                              setPosCart((prev) => {
                                const ex = prev.find((x) => x.itemId === it.id);
                                if (ex) return prev.map((x) => (x.itemId === it.id ? { ...x, qty: x.qty + 1 } : x));
                                return [...prev, { itemId: it.id, name: it.name, price: it.price, qty: 1 }];
                              });
                            }}
                            className={`p-3 rounded-xl border text-left cursor-pointer transition-all hover:border-teal-500 disabled:opacity-40 ${subBg}`}
                          >
                            <div className="text-[13px] font-black truncate">{it.name}</div>
                            <div className="flex items-center justify-between mt-1.5">
                              <span className="text-[13px] font-mono font-black text-amber-600 dark:text-amber-400">{it.price} T</span>
                              <span className={`text-[10.5px] font-mono font-bold ${it.stock <= 5 ? 'text-rose-500' : 'opacity-60'}`}>
                                재고 {it.stock}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* 부스 품목 빠른 추가 */}
                      <div className={`pt-3 border-t flex items-center gap-2 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                        <input
                          type="text"
                          value={newItemName}
                          onChange={(e) => setNewItemName(e.target.value)}
                          placeholder="새 품목명 (예: 츄러스)"
                          className={`${inputCls} flex-1`}
                        />
                        <input
                          type="number"
                          min={5}
                          step={5}
                          value={newItemPrice}
                          onChange={(e) => setNewItemPrice(Number(e.target.value))}
                          className={`${inputCls} w-20 font-mono text-right`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newItemName.trim()) return;
                            commitState((prev) => ({
                              ...prev,
                              posBooths: prev.posBooths.map((b) =>
                                b.id !== activeBooth.id
                                  ? b
                                  : { ...b, items: [...b.items, { id: `it_${Date.now()}`, name: newItemName.trim(), price: Number(newItemPrice) || 10, stock: 30 }] }
                              )
                            }));
                            setNewItemName('');
                            notify('부스 품목이 추가되었습니다.');
                          }}
                          className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 text-[11.5px] font-black shrink-0 cursor-pointer"
                        >
                          + 품목
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 우측 5컬럼: QR 스캔 / 어린이 선택 & 장바구니 결제 */}
                  <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[14px] font-black">결제 단말기 (QR · 이름)</h3>
                      <button
                        type="button"
                        onClick={isScanningQr ? stopQrScanner : startQrScanner}
                        className={`h-8 px-3 rounded-lg text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                          isScanningQr ? 'bg-rose-600 text-white' : 'bg-teal-600 text-white'
                        }`}
                      >
                        <Camera className="w-3.5 h-3.5" /> {isScanningQr ? '스캔 중지' : '카메라 QR 스캔'}
                      </button>
                    </div>

                    {isScanningQr && (
                      <div className="rounded-xl overflow-hidden bg-black aspect-video relative border border-teal-500">
                        <video ref={qrVideoRef} muted playsInline className="w-full h-full object-cover" />
                        <div className="absolute inset-0 border-2 border-teal-400/60 m-8 rounded-lg pointer-events-none" />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <input
                        type="text"
                        value={posSearch}
                        onChange={(e) => setPosSearch(e.target.value)}
                        placeholder="어린이 이름 또는 번호 검색..."
                        className={inputCls}
                      />
                      <select
                        value={posChildId}
                        onChange={(e) => setPosChildId(e.target.value)}
                        className={inputCls}
                      >
                        <option value="">결제할 어린이 선택 ({state.children.length}명)</option>
                        {state.children
                          .filter((c) => !posSearch.trim() || c.name.includes(posSearch.trim()) || String(c.code || '').includes(posSearch.trim()))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              [{c.code || '00'}] {c.name} ({c.className}) — 보유 {getChildTalentBalance(c, state.talentLedger)}T
                            </option>
                          ))}
                      </select>
                    </div>

                    {selectedPosChild && (
                      <div className={`p-3 rounded-xl border flex items-center justify-between ${subBg}`}>
                        <div>
                          <div className="text-[14px] font-black">{selectedPosChild.name} <span className="text-[11px] opacity-65">({selectedPosChild.className})</span></div>
                          <div className="text-[11px] opacity-65">현재 보유 달란트</div>
                        </div>
                        <div className="text-[22px] font-mono font-black text-amber-500">{selectedPosBalance} T</div>
                      </div>
                    )}

                    <div className={`p-3 rounded-xl border space-y-2 min-h-[110px] ${subBg}`}>
                      <div className="flex items-center justify-between text-[11px] font-bold opacity-70">
                        <span>장바구니 ({posCart.length})</span>
                        {posCart.length > 0 && (
                          <button type="button" onClick={() => setPosCart([])} className="text-rose-500 cursor-pointer">비우기</button>
                        )}
                      </div>
                      {posCart.length === 0 ? (
                        <div className="py-5 text-center text-[12px] opacity-55">좌측에서 구매할 품목을 터치하세요</div>
                      ) : (
                        posCart.map((c) => (
                          <div key={c.itemId} className="flex items-center justify-between text-[12.5px]">
                            <span className="font-bold">{c.name} × {c.qty}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{c.price * c.qty}T</span>
                              <button
                                type="button"
                                onClick={() => setPosCart((p) => p.filter((x) => x.itemId !== c.itemId))}
                                className="text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleCheckoutPos}
                      className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[14px] font-black cursor-pointer"
                    >
                      {cartTotal > 0 ? `${cartTotal} 달란트 즉시 결제 · 음성 안내` : '품목 선택 후 결제'}
                    </button>
                  </div>
                </div>
              )}

              {/* 2-B. 아이별 달란트 통장 & 수동 보너스 / 원장 */}
              {talentSubMode === 'bank' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[14px] font-black">어린이별 달란트 통장</h3>
                      <div className="flex items-center gap-1.5">
                        <input type="text" value={manualReason} onChange={(e) => setManualReason(e.target.value)} className={`${inputCls} w-36 py-1 text-[11.5px]`} />
                        <input type="number" value={manualDelta} onChange={(e) => setManualDelta(Number(e.target.value))} className={`${inputCls} w-16 py-1 font-mono text-right text-[11.5px]`} />
                      </div>
                    </div>
                    <div className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-100'}`}>
                      {state.children.map((c) => {
                        const bal = getChildTalentBalance(c, state.talentLedger);
                        return (
                          <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                            <div>
                              <span className="text-[13px] font-black">{c.name}</span>
                              <span className="text-[11px] opacity-65 ml-1.5">{c.className}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[14px] font-black text-amber-500">{bal} T</span>
                              <button
                                type="button"
                                onClick={() => {
                                  commitState((prev) => ({
                                    ...prev,
                                    talentLedger: [
                                      {
                                        id: `man_${Date.now()}`,
                                        childId: c.id,
                                        childName: c.name,
                                        delta: Number(manualDelta) || 10,
                                        reason: manualReason.trim() || '보너스 지급',
                                        boothName: deptMeta.name,
                                        date: selectedSunday,
                                        createdAt: new Date().toISOString()
                                      },
                                      ...(prev.talentLedger || [])
                                    ]
                                  }));
                                  playKidsSfx('ding');
                                  notify(`${c.name} +${manualDelta}T 지급 완료`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                +{manualDelta}T
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-2.5 ${cardBg}`}>
                    <h3 className="text-[14px] font-black">최근 달란트 입출금 원장 ({state.talentLedger.length})</h3>
                    <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                      {state.talentLedger.slice(0, 40).map((tx) => (
                        <div key={tx.id} className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-[11.5px] ${subBg}`}>
                          <div className="min-w-0">
                            <span className="font-black">{tx.childName}</span>
                            <span className="opacity-70 ml-1.5 truncate">{tx.reason}</span>
                          </div>
                          <span className={`font-mono font-black shrink-0 ${tx.delta >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {tx.delta >= 0 ? `+${tx.delta}T` : `${tx.delta}T`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 2-C. QR 통장 카드 미리보기 */}
              {talentSubMode === 'cards' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {state.children.map((c) => (
                    <div key={c.id} className={`p-3.5 rounded-2xl border flex items-center gap-3 ${cardBg}`}>
                      <InlineQrCode value={`HS:${deptId}:${c.id}`} size={86} />
                      <div className="min-w-0 space-y-0.5">
                        <span className="text-[10px] font-mono font-bold text-teal-600 dark:text-emerald-400">해성교회 {deptMeta.name} · NO.{c.code || '00'}</span>
                        <div className="text-[16px] font-black truncate">{c.name}</div>
                        <div className="text-[11.5px] opacity-65">{c.className}</div>
                        <div className="text-[12.5px] font-mono font-black text-amber-500 pt-0.5">
                          보유 {getChildTalentBalance(c, state.talentLedger)} T
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: 연령별 인터랙티브 예배 송출 리모컨 (유아·유치·유초등) */}
          {/* =============================================================== */}
          {activeTab === 'stage' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 좌측 7컬럼: 유초등부 성경 퀴즈쇼 + 유아부 빅 플래시카드 */}
              <div className="lg:col-span-7 space-y-4">
                {/* 성경 퀴즈쇼 라이브 송출 */}
                <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <h2 className="text-[14px] font-black">본당 송출 성경 퀴즈쇼 (유초등부 · 유치부)</h2>
                    </div>
                    <div className="flex items-center gap-1">
                      {state.quizzes.map((q, idx) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => { setActiveQuizIdx(idx); setQuizRevealed(false); }}
                          className={`w-7 h-7 rounded-lg font-mono text-[11px] font-black cursor-pointer ${
                            activeQuizIdx === idx ? 'bg-teal-600 text-white' : `${subBg} border`
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>

                  {state.quizzes[activeQuizIdx] && (() => {
                    const q = state.quizzes[activeQuizIdx];
                    return (
                      <div className={`p-4 rounded-xl border space-y-3 ${subBg}`}>
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-teal-600 dark:text-emerald-400 font-black">QUIZ #{activeQuizIdx + 1}</span>
                          <span className="opacity-70">{q.ref}</span>
                        </div>
                        <p className="text-[15px] font-black leading-snug">{q.question}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {q.options.map((opt, oi) => (
                            <div
                              key={oi}
                              className={`px-3 py-2 rounded-lg border text-[12.5px] font-bold ${
                                quizRevealed && oi === q.answerIdx
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : cardBg
                              }`}
                            >
                              {oi + 1}. {opt}
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setQuizRevealed(false);
                              playKidsSfx('ding');
                              pushInteractiveSlideToWorshipLive({
                                header: `${deptMeta.name} 성경 퀴즈쇼 · Q${activeQuizIdx + 1}`,
                                text: `${q.question}\n\n${q.options.map((o, i) => `${i + 1}) ${o}`).join('   ')}`,
                                sub: '정답을 아는 친구는 손을 번쩍 들어주세요!',
                                accentColor: '#7DD3FC',
                                bgGradStops: ['#0F172A', '#1D4ED8', '#0F172A']
                              });
                              notify('본당 송출 화면에 퀴즈 문제를 띄웠습니다!');
                            }}
                            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[12.5px] font-black cursor-pointer"
                          >
                            문제 본당 송출
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQuizRevealed(true);
                              playKidsSfx('fanfare');
                              pushInteractiveSlideToWorshipLive({
                                header: `정답 공개! (${q.ref})`,
                                text: `${q.answerIdx + 1}번 · ${q.options[q.answerIdx]}`,
                                sub: q.question,
                                accentColor: '#FDE047',
                                bgGradStops: ['#064E3B', '#047857', '#022C22']
                              });
                              notify('정답과 팡파르를 송출했습니다!');
                            }}
                            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[12.5px] font-black cursor-pointer"
                          >
                            정답 공개 + 팡파르
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* 새 퀴즈 추가 */}
                  <div className={`p-3 rounded-xl border space-y-2 ${subBg}`}>
                    <span className="text-[11px] font-black block">+ 새 성경 퀴즈 추가</span>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                      <input type="text" value={newQuizQ} onChange={(e) => setNewQuizQ(e.target.value)} placeholder="문제 입력" className={`${inputCls} sm:col-span-9`} />
                      <input type="text" value={newQuizRef} onChange={(e) => setNewQuizRef(e.target.value)} placeholder="근거 (예: 창 1:1)" className={`${inputCls} sm:col-span-3`} />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {newQuizOpts.map((op, i) => (
                        <input
                          key={i}
                          type="text"
                          value={op}
                          onChange={(e) => setNewQuizOpts((prev) => prev.map((x, idx) => (idx === i ? e.target.value : x)))}
                          placeholder={`보기 ${i + 1}`}
                          className={inputCls}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <select value={newQuizAns} onChange={(e) => setNewQuizAns(Number(e.target.value))} className={`${inputCls} w-36`}>
                        {[0, 1, 2, 3].map((i) => <option key={i} value={i}>정답: {i + 1}번</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newQuizQ.trim() || newQuizOpts.some((x) => !x.trim())) return notify('문제와 보기 4개를 모두 입력해 주세요.');
                          commitState((prev) => ({
                            ...prev,
                            quizzes: [...prev.quizzes, { id: `qz_${Date.now()}`, question: newQuizQ.trim(), options: newQuizOpts.map((x) => x.trim()), answerIdx: newQuizAns, ref: newQuizRef.trim() || '성경 말씀' }]
                          }));
                          setNewQuizQ(''); setNewQuizOpts(['', '', '', '']); setNewQuizRef('');
                          notify('새 성경 퀴즈가 추가되었습니다.');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-teal-600 text-white text-[11.5px] font-black cursor-pointer"
                      >
                        퀴즈 저장
                      </button>
                    </div>
                  </div>
                </section>

                {/* 유아부(0-4세) 빅 플래시카드 & 유치부 별도장판 송출 */}
                <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                  <h3 className="text-[14px] font-black">유아부 빅 플래시카드 · 유치부 별도장판 송출</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {state.flashcards.map((fc) => (
                      <button
                        key={fc.id}
                        type="button"
                        onClick={() => {
                          playKidsSfx('pop');
                          pushInteractiveSlideToWorshipLive({
                            header: fc.sub,
                            text: `${fc.emoji} ${fc.title}`,
                            sub: `${deptMeta.name} 함께 따라 말해봐요!`,
                            accentColor: '#FEF08A',
                            bgGradStops: [fc.bg, '#0F172A', fc.bg]
                          });
                          notify(`[${fc.title}] 플래시카드 송출됨!`);
                        }}
                        style={{ backgroundColor: fc.bg }}
                        className="p-3 rounded-xl text-white text-left space-y-1 cursor-pointer hover:opacity-95 shadow-sm"
                      >
                        <div className="text-[22px]">{fc.emoji}</div>
                        <div className="text-[12px] font-black leading-tight">{fc.title}</div>
                        <div className="text-[10px] opacity-80">{fc.sub}</div>
                      </button>
                    ))}
                  </div>

                  {/* 유치부 실시간 별도장판 */}
                  {state.children.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                      <span className="text-[11.5px] font-bold opacity-75 block">유치부 출석 별도장 쾅! (어린이 터치 시 프로젝터에 별도장 송출)</span>
                      <div className="flex flex-wrap gap-1.5">
                        {state.children.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              playKidsSfx('stamp');
                              pushInteractiveSlideToWorshipLive({
                                header: `${deptMeta.name} 출석 별도장 쾅!`,
                                text: `⭐ ${c.name} 어린이 (${c.className})`,
                                sub: '하나님이 기뻐하시는 멋진 예배자! 참 잘했어요!',
                                accentColor: '#FDE047',
                                bgGradStops: ['#0F766E', '#115E59', '#042F2E']
                              });
                              notify(`${c.name} 별도장이 프로젝터에 송출되었습니다!`);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:border-amber-500 ${subBg}`}
                          >
                            <Star className="w-3 h-3 text-amber-500" /> {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* 우측 5컬럼: 대표기도·헌금 랜덤 룰렛 + 미션 타이머 + 라이브 효과음 보드 */}
              <div className="lg:col-span-5 space-y-4">
                <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                  <div className="flex items-center gap-2">
                    <Shuffle className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-[14px] font-black">대표기도 · 헌금위원 랜덤 룰렛</h3>
                  </div>
                  <input
                    type="text"
                    value={rouletteRole}
                    onChange={(e) => setRouletteRole(e.target.value)}
                    placeholder="역할 (예: 대표기도 어린이, 헌금위원, 성경암송 대표)"
                    className={inputCls}
                  />
                  <div className={`p-5 rounded-2xl border text-center space-y-1 ${subBg}`}>
                    <span className="text-[10.5px] font-mono opacity-65 block">{rouletteRole}</span>
                    <div className={`text-[26px] font-black ${rouletteSpinning ? 'text-amber-500 animate-pulse' : 'text-teal-600 dark:text-emerald-400'}`}>
                      {rouletteWinner ? `${rouletteWinner.name} (${rouletteWinner.className})` : '룰렛 대기 중'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={rouletteSpinning}
                    onClick={handleSpinRoulette}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[13px] font-black cursor-pointer disabled:opacity-50"
                  >
                    {rouletteSpinning ? '룰렛 회전 중...' : '룰렛 돌리기 & 본당 화면 송출'}
                  </button>
                </section>

                {/* 성경책 빨리 찾기 / 미션 타이머 */}
                <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-rose-500" />
                      <h3 className="text-[14px] font-black">성경책 빨리 찾기 · 미션 타이머</h3>
                    </div>
                    <span className="font-mono text-[18px] font-black text-rose-500">{timerRemain > 0 ? `${timerRemain}초` : `${timerSec}초`}</span>
                  </div>
                  <div className="flex gap-1.5">
                    {[15, 30, 60, 120].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => { setTimerSec(s); setTimerRemain(s); setTimerRunning(false); }}
                        className={`flex-1 py-1.5 rounded-lg border text-[11.5px] font-mono font-bold cursor-pointer ${
                          timerSec === s ? 'bg-rose-600 text-white border-rose-600' : subBg
                        }`}
                      >
                        {s}초
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRemain(timerSec);
                      setTimerRunning(true);
                      playKidsSfx('ding');
                      pushInteractiveSlideToWorshipLive({
                        header: `${deptMeta.name} 미션 카운트다운!`,
                        text: `제한시간 ${timerSec}초 — 시작!`,
                        sub: state.weekly.scripture ? `오늘의 성경 말씀: ${state.weekly.scripture}` : '성경책을 펼쳐 찾아보세요!',
                        accentColor: '#FDE047',
                        bgGradStops: ['#1E293B', '#0F172A', '#020617']
                      });
                      notify(`${timerSec}초 미션 타이머가 시작 및 송출되었습니다!`);
                    }}
                    className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[12.5px] font-black cursor-pointer"
                  >
                    타이머 시작 + 본당 송출
                  </button>
                </section>

                {/* 라이브 효과음 패드 */}
                <section className={`rounded-2xl border p-4 space-y-2.5 ${cardBg}`}>
                  <div className="flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-teal-500" />
                    <h3 className="text-[13.5px] font-black">예배 라이브 효과음 패드</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { k: 'ding', lb: '딩동댕 (정답)' },
                      { k: 'fanfare', lb: '팡파르 (축하)' },
                      { k: 'stamp', lb: '별도장 쾅!' },
                      { k: 'drumroll', lb: '두구두구 드럼롤' }
                    ].map((s) => (
                      <button
                        key={s.k}
                        type="button"
                        onClick={() => playKidsSfx(s.k)}
                        className={`py-2.5 rounded-xl border text-[12px] font-black cursor-pointer hover:border-teal-500 ${subBg}`}
                      >
                        {s.lb}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: 학부모 주중 미션 (노로그인 링크) & 예배 전 포토월 */}
          {/* =============================================================== */}
          {activeTab === 'mission' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 text-center ${cardBg}`}>
                <h2 className="text-[14.5px] font-black">학부모 전용 노로그인 미션 링크</h2>
                <p className="text-[12px] opacity-70 leading-relaxed">
                  학부모가 앱 로그인 없이 카톡 링크를 열어 주중 암송 체크·가정기도·사진 1장을 올리면 이곳으로 실시간 집계됩니다.
                </p>
                <div className="flex justify-center">
                  <InlineQrCode value={parentMissionUrl} size={148} />
                </div>
                <div className={`p-2 rounded-lg border text-[10.5px] font-mono break-all ${subBg}`}>{parentMissionUrl}</div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(parentMissionUrl);
                      notify('학부모 미션 링크가 복사되었습니다.');
                    }}
                    className={`flex-1 py-2 rounded-xl border text-[12px] font-bold cursor-pointer ${subBg}`}
                  >
                    링크 복사
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const msg = `[해성교회 ${deptMeta.name} 주중 가정 미션]\n이번 주 말씀: ${state.weekly.title || '주일 말씀'}\n암송 말씀: ${state.weekly.memoryVerse || '주보 참고'}\n\n아래 링크에서 암송 체크와 가정 활동 사진 1장을 올려주시면 달란트 +10점이 적립됩니다!\n${parentMissionUrl}`;
                      navigator.clipboard?.writeText(msg);
                      notify('카톡방 공지 문구가 복사되었습니다.');
                    }}
                    className="flex-1 py-2 rounded-xl bg-teal-600 text-white text-[12px] font-black cursor-pointer"
                  >
                    카톡 공지 복사
                  </button>
                </div>
              </div>

              <div className={`lg:col-span-8 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-[14.5px] font-black">접수된 가정 미션 &amp; 포토월 ({state.parentMissions.length})</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      const cloud = await fetchCloudDeptState(deptId);
                      if (cloud) { saveLocalDeptState(deptId, cloud); setState(cloud); notify('클라우드 최신 미션을 불러왔습니다.'); }
                    }}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${subBg}`}
                  >
                    <RefreshCw className="w-3 h-3" /> 새로고침
                  </button>
                </div>

                {state.parentMissions.length === 0 ? (
                  <div className="py-12 text-center text-[12.5px] opacity-60">
                    아직 제출된 학부모 미션이 없습니다. 좌측 링크를 학부모 카톡방에 공유해 보세요!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {state.parentMissions.map((m) => (
                      <div key={m.id} className={`rounded-xl border overflow-hidden flex flex-col ${subBg}`}>
                        {m.photoDataUrl && (
                          <img src={m.photoDataUrl} alt={m.childName} className="w-full h-44 object-cover" />
                        )}
                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13.5px] font-black">{m.childName} <span className="text-[11px] opacity-65">({m.parentName})</span></span>
                              <span className="text-[10.5px] font-mono opacity-60">{m.week}</span>
                            </div>
                            {m.memoryDone && (
                              <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold">
                                암송 완료 체크됨
                              </span>
                            )}
                            {m.prayerLine && <p className="text-[12.5px] leading-snug">"{m.prayerLine}"</p>}
                          </div>

                          <div className="flex gap-1.5 pt-1">
                            <button
                              type="button"
                              disabled={m.approved}
                              onClick={() => handleApproveMission(m)}
                              className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-black cursor-pointer ${
                                m.approved ? 'bg-emerald-600/20 text-emerald-600 dark:text-emerald-300' : 'bg-teal-600 text-white'
                              }`}
                            >
                              {m.approved ? '승인 완료 (+10T)' : '승인 +10 달란트'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                pushInteractiveSlideToWorshipLive({
                                  header: `${deptMeta.name} 가정 미션 포토월 · ${m.childName}`,
                                  text: m.prayerLine || `${m.childName} 가정의 은혜로운 한 주!`,
                                  sub: `${m.parentName} · 암송 미션 완료`,
                                  image: m.photoDataUrl || '',
                                  accentColor: '#FDE68A',
                                  bgGradStops: ['#1E293B', '#0F172A', '#020617']
                                });
                                notify(`${m.childName} 미션 카드를 본당 대기 포토월로 송출했습니다!`);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11.5px] font-bold cursor-pointer"
                            >
                              포토월 송출
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 5: 멀티 이벤트 · 여름성경학교(VBS) 원스톱 허브 */}
          {/* =============================================================== */}
          {activeTab === 'events' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-black">멀티 이벤트 · 절기 목록</h2>
                  <button
                    type="button"
                    onClick={() => setShowNewEventForm((v) => !v)}
                    className="h-7 px-2.5 rounded-lg bg-teal-600 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 새 행사
                  </button>
                </div>

                {showNewEventForm && (
                  <div className={`p-3 rounded-xl border space-y-2 ${subBg}`}>
                    <input type="text" value={newEventForm.title} onChange={(e) => setNewEventForm((p) => ({ ...p, title: e.target.value }))} placeholder="행사명 (예: 2027 부활절 축제)" className={inputCls} />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input type="text" value={newEventForm.slug} onChange={(e) => setNewEventForm((p) => ({ ...p, slug: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') }))} placeholder="슬러그 (easter_2027)" className={inputCls} />
                      <input type="date" value={newEventForm.date} onChange={(e) => setNewEventForm((p) => ({ ...p, date: e.target.value }))} className={inputCls} />
                    </div>
                    <input type="text" value={newEventForm.theme} onChange={(e) => setNewEventForm((p) => ({ ...p, theme: e.target.value }))} placeholder="주제 문구" className={inputCls} />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newEventForm.title.trim()) return notify('행사명을 입력해 주세요.');
                        const ev = {
                          id: `ev_${Date.now()}`,
                          slug: newEventForm.slug.trim() || `event_${Date.now().toString().slice(-4)}`,
                          title: newEventForm.title.trim(),
                          date: newEventForm.date || selectedSunday,
                          location: newEventForm.location.trim() || deptMeta.roomName,
                          theme: newEventForm.theme.trim(),
                          budget: Number(newEventForm.budget) || 500000,
                          expenses: [],
                          registrations: []
                        };
                        commitState((prev) => ({ ...prev, events: [ev, ...prev.events] }));
                        setSelectedEventId(ev.id);
                        setShowNewEventForm(false);
                        setNewEventForm({ title: '', slug: '', date: '', location: '', theme: '', budget: 500000 });
                        notify(`[${ev.title}] 행사가 생성되었습니다.`);
                      }}
                      className="w-full py-2 rounded-lg bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 text-[12px] font-black cursor-pointer"
                    >
                      행사 등록
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  {state.events.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className={`w-full p-3 rounded-xl border text-left cursor-pointer space-y-0.5 ${
                        activeEvent?.id === ev.id ? 'bg-teal-600/15 border-teal-500' : subBg
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-black truncate">{ev.title}</span>
                        <span className="text-[10px] font-mono opacity-65 shrink-0">{ev.date}</span>
                      </div>
                      <div className="text-[11px] opacity-65 flex items-center justify-between">
                        <span>slug: {ev.slug}</span>
                        <span>신청 {ev.registrations?.length || 0}명</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {activeEvent && (
                <div className="lg:col-span-8 space-y-4">
                  {/* 행사 컨트롤 바 (초청장 멀티 슬러그 연동 + 릴스 3x3 회고영상 이동) */}
                  <section className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10.5px] font-mono font-bold text-teal-600 dark:text-emerald-400">?invite={activeEvent.slug}</span>
                        <h2 className="text-[16px] font-black">{activeEvent.title}</h2>
                        <p className="text-[12px] opacity-70">{activeEvent.date} · {activeEvent.location} · {activeEvent.theme}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            localStorage.setItem(ACTIVE_INVITE_SLUG_KEY, activeEvent.slug);
                            setActiveScreen?.('christmasInvite');
                          }}
                          className="h-8 px-3 rounded-lg bg-teal-600 text-white text-[11.5px] font-black cursor-pointer"
                        >
                          모바일 초청장 편집
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${originUrl}?invite=${activeEvent.slug}`;
                            navigator.clipboard?.writeText(url);
                            notify(`초청장 링크(${activeEvent.slug})가 복사되었습니다.`);
                          }}
                          className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold cursor-pointer ${subBg}`}
                        >
                          초청장 링크 복사
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveScreen?.('reelsStudio')}
                          className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Film className="w-3.5 h-3.5" /> 3×3 회고 릴스 제작
                        </button>
                      </div>
                    </div>

                    {/* VBS 참가 신청(티셔츠·알레르기·조 편성) */}
                    <div className={`p-3 rounded-xl border space-y-2 ${subBg}`}>
                      <span className="text-[11.5px] font-black block">참가 신청 &amp; 조 편성 (알레르기 · 티셔츠 사이즈 수집)</span>
                      <div className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
                        <input type="text" value={regForm.childName} onChange={(e) => setRegForm((p) => ({ ...p, childName: e.target.value }))} placeholder="어린이 이름" className={`${inputCls} sm:col-span-3`} />
                        <input type="text" value={regForm.parentPhone} onChange={(e) => setRegForm((p) => ({ ...p, parentPhone: e.target.value }))} placeholder="보호자 연락처" className={`${inputCls} sm:col-span-3`} />
                        <input type="text" value={regForm.allergy} onChange={(e) => setRegForm((p) => ({ ...p, allergy: e.target.value }))} placeholder="알레르기" className={`${inputCls} sm:col-span-2`} />
                        <select value={regForm.shirtSize} onChange={(e) => setRegForm((p) => ({ ...p, shirtSize: e.target.value }))} className={`${inputCls} sm:col-span-2`}>
                          {['XS(유아)', 'S(110)', 'M(130)', 'L(150)', 'XL(성인)'].map((sz) => <option key={sz} value={sz}>{sz}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (!regForm.childName.trim()) return notify('참가 어린이 이름을 입력하세요.');
                            const teamNo = ((activeEvent.registrations?.length || 0) % 4) + 1;
                            const entry = { id: `rg_${Date.now()}`, ...regForm, childName: regForm.childName.trim(), team: `${teamNo}조` };
                            commitState((prev) => ({
                              ...prev,
                              events: prev.events.map((e) => (e.id === activeEvent.id ? { ...e, registrations: [...(e.registrations || []), entry] } : e))
                            }));
                            setRegForm({ childName: '', parentPhone: '', allergy: '', shirtSize: 'M(130)', team: '1조' });
                            notify(`${entry.childName} 참가 등록 및 [${entry.team}] 자동 배정 완료!`);
                          }}
                          className="sm:col-span-2 rounded-lg bg-teal-600 text-white text-[11.5px] font-black cursor-pointer py-2"
                        >
                          등록·배정
                        </button>
                      </div>

                      {(activeEvent.registrations || []).length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          {activeEvent.registrations.map((rg) => (
                            <div key={rg.id} className={`px-3 py-1.5 rounded-lg border flex items-center justify-between text-[11.5px] ${cardBg}`}>
                              <span>
                                <b className="text-teal-600 dark:text-emerald-400">[{rg.team}]</b> {rg.childName} · {rg.shirtSize}
                                {rg.allergy && <span className="text-rose-500 font-bold ml-1">({rg.allergy})</span>}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  commitState((prev) => ({
                                    ...prev,
                                    events: prev.events.map((e) =>
                                      e.id === activeEvent.id ? { ...e, registrations: e.registrations.filter((x) => x.id !== rg.id) } : e
                                    )
                                  }))
                                }
                                className="opacity-50 hover:text-rose-500 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 예산 · 지출 정산 */}
                    {(() => {
                      const spent = (activeEvent.expenses || []).reduce((s, x) => s + (Number(x.amount) || 0), 0);
                      const remain = (Number(activeEvent.budget) || 0) - spent;
                      return (
                        <div className={`p-3 rounded-xl border space-y-2 ${subBg}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                            <span className="font-black">행사 예산 정산</span>
                            <span className="font-mono font-bold">
                              예산 {(Number(activeEvent.budget) || 0).toLocaleString()}원 · 집행 {spent.toLocaleString()}원 ·{' '}
                              <b className={remain >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                                잔액 {remain.toLocaleString()}원
                              </b>
                            </span>
                          </div>
                          <div className="flex gap-1.5">
                            <input type="text" value={expForm.title} onChange={(e) => setExpForm((p) => ({ ...p, title: e.target.value }))} placeholder="지출 항목 (예: 간식·현수막)" className={`${inputCls} flex-1`} />
                            <input type="number" value={expForm.amount} onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))} placeholder="금액(원)" className={`${inputCls} w-28 font-mono text-right`} />
                            <button
                              type="button"
                              onClick={() => {
                                if (!expForm.title.trim() || !expForm.amount) return;
                                commitState((prev) => ({
                                  ...prev,
                                  events: prev.events.map((e) =>
                                    e.id === activeEvent.id
                                      ? { ...e, expenses: [...(e.expenses || []), { id: `ex_${Date.now()}`, title: expForm.title.trim(), amount: Number(expForm.amount) }] }
                                      : e
                                  )
                                }));
                                setExpForm({ title: '', amount: '' });
                              }}
                              className="px-3 rounded-lg bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 text-[11.5px] font-black cursor-pointer"
                            >
                              + 지출
                            </button>
                          </div>
                          {(activeEvent.expenses || []).map((ex) => (
                            <div key={ex.id} className="flex items-center justify-between text-[11.5px] px-1">
                              <span>• {ex.title}</span>
                              <span className="font-mono font-bold">{Number(ex.amount).toLocaleString()}원</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </section>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* 어린이 등록 · 수정 모달 */}
      {showAddChildModal && (
        <div onClick={() => setShowAddChildModal(false)} className="fixed inset-0 z-[999] bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveChildForm} onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border p-5 space-y-3 shadow-2xl ${cardBg}`}>
            <div className="flex items-center justify-between border-b pb-2.5 border-slate-200 dark:border-white/10">
              <h3 className="text-[15px] font-black">{editingChild ? `${editingChild.name} 정보 수정` : `${deptMeta.name} 어린이 등록`}</h3>
              <button type="button" onClick={() => setShowAddChildModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] font-bold opacity-70">이름 *</span>
                <input type="text" required value={childForm.name} onChange={(e) => setChildForm((p) => ({ ...p, name: e.target.value }))} className={inputCls} />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold opacity-70">소속 반</span>
                <select value={childForm.className} onChange={(e) => setChildForm((p) => ({ ...p, className: e.target.value }))} className={inputCls}>
                  {deptMeta.classes.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold opacity-70">생년월일</span>
                <input type="text" value={childForm.birthday} onChange={(e) => setChildForm((p) => ({ ...p, birthday: e.target.value }))} placeholder="2020-12-15" className={inputCls} />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold opacity-70">초기 달란트</span>
                <input type="number" value={childForm.talentBalance} onChange={(e) => setChildForm((p) => ({ ...p, talentBalance: Number(e.target.value) }))} className={`${inputCls} font-mono`} />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold opacity-70">보호자 성함</span>
                <input type="text" value={childForm.parentName} onChange={(e) => setChildForm((p) => ({ ...p, parentName: e.target.value }))} className={inputCls} />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold opacity-70">보호자 연락처</span>
                <input type="text" value={childForm.parentPhone} onChange={(e) => setChildForm((p) => ({ ...p, parentPhone: e.target.value }))} placeholder="010-0000-0000" className={inputCls} />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-rose-500 block">식품 알레르기 · 주의사항 (간식 안전 배지 표시)</span>
              <div className="flex flex-wrap gap-1.5">
                {ALLERGY_PRESETS.map((al) => {
                  const sel = (childForm.allergies || []).includes(al);
                  return (
                    <button
                      key={al}
                      type="button"
                      onClick={() =>
                        setChildForm((p) => ({
                          ...p,
                          allergies: sel ? p.allergies.filter((x) => x !== al) : [...(p.allergies || []), al]
                        }))
                      }
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        sel ? 'bg-rose-600 text-white border-rose-600' : subBg
                      }`}
                    >
                      {al}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {editingChild && (
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`${editingChild.name} 어린이를 삭제하시겠습니까?`)) return;
                    commitState((prev) => ({ ...prev, children: prev.children.filter((c) => c.id !== editingChild.id) }));
                    setShowAddChildModal(false);
                    setEditingChild(null);
                    notify('삭제되었습니다.');
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-600/15 text-rose-600 text-[12px] font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> 삭제
                </button>
              )}
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-[13px] font-black cursor-pointer">
                {editingChild ? '수정 저장' : '등록 완료'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 교사 PIN 설정 모달 */}
      {showPinModal && (
        <div onClick={() => setShowPinModal(false)} className="fixed inset-0 z-[999] bg-black/70 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-xs rounded-2xl border p-5 space-y-3 shadow-2xl ${cardBg}`}>
            <h3 className="text-[14.5px] font-black">{deptMeta.name} 교사 PIN 잠금</h3>
            <p className="text-[11.5px] opacity-70">설정하면 부서 진입 시 PIN을 요구하여 아동 개인정보를 보호합니다.</p>
            <input
              type="password"
              inputMode="numeric"
              value={newPinInput}
              onChange={(e) => setNewPinInput(e.target.value)}
              placeholder="새 PIN 4자리 입력"
              className={`${inputCls} font-mono text-center tracking-widest`}
            />
            <div className="flex gap-2">
              {state.pinHash && (
                <button
                  type="button"
                  onClick={() => {
                    commitState((prev) => ({ ...prev, pinHash: '' }));
                    setShowPinModal(false);
                    notify('교사 PIN 잠금이 해제되었습니다.');
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-600 text-[11.5px] font-bold cursor-pointer"
                >
                  잠금 끄기
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (newPinInput.trim().length < 4) return notify('PIN은 4자리 이상 입력해 주세요.');
                  commitState((prev) => ({ ...prev, pinHash: hashTeacherPin(newPinInput) }));
                  setNewPinInput('');
                  setShowPinModal(false);
                  notify(`${deptMeta.name} 교사 PIN 잠금이 설정되었습니다.`);
                }}
                className="flex-1 py-2 rounded-xl bg-teal-600 text-white text-[12px] font-black cursor-pointer"
              >
                PIN 저장
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 모바일 전용 하단 5탭 네비게이션 바 (PC 화면 무영향 · 출결/POS/송출/미션/행사 원탭 전환) */}
      <nav className={`md:hidden shrink-0 border-t px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 z-40 backdrop-blur-lg ${isDarkMode ? 'bg-[#111520]/95 border-white/10' : 'bg-white/95 border-slate-200'}`}>
        {[
          { id: 'sunday', label: '출석·호출', icon: ClipboardCheck, badge: state.activeCalls?.length || 0 },
          { id: 'talent', label: '달란트·POS', icon: ShoppingBag },
          { id: 'stage', label: '송출리모컨', icon: Tv },
          { id: 'mission', label: '미션·포토', icon: Heart, badge: (state.parentMissions || []).filter((m) => !m.approved).length },
          { id: 'events', label: '행사·VBS', icon: Calendar }
        ].map((tb) => {
          const IconC = tb.icon;
          const act = activeTab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setActiveTab(tb.id)}
              className={`relative py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-black cursor-pointer transition-colors ${
                act
                  ? 'bg-teal-600/15 text-teal-700 dark:text-emerald-300'
                  : 'opacity-65'
              }`}
            >
              <IconC className="w-[18px] h-[18px]" />
              <span className="leading-tight whitespace-nowrap">{tb.label}</span>
              {tb.badge > 0 && (
                <span className="absolute top-1 right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[8.5px] font-mono font-black flex items-center justify-center">
                  {tb.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
