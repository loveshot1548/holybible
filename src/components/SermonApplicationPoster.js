// src/components/SermonApplicationPoster.js
// 주일설교 적용질문 에디토리얼 포스터 빌더 & 풀스크린 뷰어 (전체 로그인 성도 실시간 공유 · 모바일 최적화)
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  Edit3,
  Eye,
  Share2,
  Check,
  Plus,
  Trash2,
  Sparkles,
  BookOpen,
  ClipboardList,
  ArrowRight,
  Crown,
  Sprout,
  Upload,
  RefreshCw
} from 'lucide-react';
import { supabase } from '../lib/supabase';

// 실사 자연 햇살 나뭇잎 & 펼쳐진 성경 배경 (로드 실패 시 우아한 그라데이션 자동 폴백)
const DEFAULT_TOP_LEAF_IMG =
  'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=1000&q=80';
const DEFAULT_BOTTOM_BIBLE_IMG =
  'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=1000&q=80';

const DIAGRAM_TYPES = [
  { id: 'checklist', label: '실천 체크표' },
  { id: 'compare', label: 'Before → After' },
  { id: 'flow', label: '3단계 플로우' }
];

const formatMmDd = (ymd) => {
  if (!ymd || ymd.length < 10) return '주일';
  return `${ymd.slice(5, 7)}/${ymd.slice(8, 10)}`;
};

// 예배노트(safeDay) 데이터로 포스터 초기값 자동 생성
function buildPosterFromSermonDay(date, safeDay, globalSharedQt) {
  const sharedMeta = globalSharedQt?.[date]?.sermonData || {};
  const title = (safeDay?.sermonTitle || sharedMeta.title || '').trim() || '주일설교 말씀 제목을 입력하세요';
  const ref = (safeDay?.sermonReference || sharedMeta.reference || '').trim() || '성경 본문';
  const rawQuestions = Array.isArray(safeDay?.applyQuestions)
    ? safeDay.applyQuestions.map((q) => String(q || '').trim()).filter(Boolean)
    : [];

  const points = [safeDay?.sermonPoint1, safeDay?.sermonPoint2, safeDay?.sermonPoint3]
    .map((p) => String(p || '').trim())
    .filter(Boolean);

  const sections = [];
  if (points.length > 0) {
    const perSec = Math.max(1, Math.ceil(rawQuestions.length / points.length));
    points.forEach((pt, idx) => {
      const sliceQ = rawQuestions.slice(idx * perSec, (idx + 1) * perSec);
      sections.push({
        id: `sec_${idx + 1}`,
        pointTitle: pt,
        icon: idx === 0 ? 'sprout' : 'crown',
        questions: sliceQ.length > 0 ? sliceQ : ['오늘 말씀을 통해 나의 삶에 적용할 구체적인 결단은 무엇입니까?'],
        showDiagram: idx === 0,
        diagramType: 'checklist',
        diagramItems:
          idx === 0
            ? [
                '바꾸어야 할 나의 생각과 말 : (                    )',
                '누구에게 어떻게 실천하면 좋을까요?',
                '다음 주 목장 모임에서 임상을 나누어 봅니다^^'
              ]
            : ['이번 주 기억할 말씀 한 구절', '작은 자리에서 실천할 감사 표현']
      });
    });
  } else {
    sections.push({
      id: 'sec_1',
      pointTitle: safeDay?.sermonConviction || '말씀을 삶으로 살아내는 은혜의 한 주',
      icon: 'sprout',
      questions:
        rawQuestions.length > 0
          ? rawQuestions
          : [
              '오늘 말씀을 통해 하나님이 내게 깨닫게 하신 은혜는 무엇입니까?',
              '이번 한 주간 가정과 일터에서 구체적으로 실천할 한 가지는 무엇입니까?'
            ],
      showDiagram: true,
      diagramType: 'checklist',
      diagramItems: [
        '바꾸어야 할 나의 생각과 말 : (                    )',
        '누구에게 어떻게 실천하면 좋을까요?',
        '다음 주 목장 모임에서 함께 나누어 봅니다^^'
      ]
    });
  }

  return {
    date,
    badgeLabel: `(${formatMmDd(date)}) 주일설교 적용질문`,
    reference: ref.startsWith('(') ? ref : `(${ref})`,
    title,
    topBgImg: DEFAULT_TOP_LEAF_IMG,
    bottomBgImg: DEFAULT_BOTTOM_BIBLE_IMG,
    sections,
    updatedAt: new Date().toISOString()
  };
}

export default function SermonApplicationPoster({
  isOpen,
  onClose,
  date,
  safeDay = {},
  globalSharedQt = {},
  handleUpdateSharedQt,
  authUser,
  isDarkMode
}) {
  const [poster, setPoster] = useState(() => buildPosterFromSermonDay(date, safeDay, globalSharedQt));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileMode, setMobileMode] = useState('preview'); // 'preview' | 'edit'
  const [isEditingDesktop, setIsEditingDesktop] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusToast, setStatusToast] = useState('');
  const [hasRemoteShared, setHasRemoteShared] = useState(false);

  const topImgInputRef = useRef(null);
  const bottomImgInputRef = useRef(null);

  const showNotice = useCallback((msg) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(''), 2400);
  }, []);

  // 모든 로그인 성도 공통 포스터 로드 (globalSharedQt -> Supabase -> localStorage -> 예배노트 자동 생성)
  useEffect(() => {
    if (!isOpen) return;
    let alive = true;

    const loadSharedPoster = async () => {
      // 1) globalSharedQt 우선 확인
      const fromQt = globalSharedQt?.[date]?.sermonPoster;
      if (fromQt && Array.isArray(fromQt.sections)) {
        if (alive) {
          setPoster(fromQt);
          setHasRemoteShared(true);
        }
        return;
      }

      // 2) Supabase 공통 테이블 조회 (모든 로그인 사용자 실시간 공유)
      if (supabase) {
        try {
          const { data } = await supabase
            .from('cell_groups')
            .select('data')
            .eq('group_name', `__sermon_poster_${date}__`)
            .maybeSingle();
          if (alive && data?.data && Array.isArray(data.data.sections)) {
            setPoster(data.data);
            setHasRemoteShared(true);
            return;
          }
        } catch (_) {}
      }

      // 3) 로컬 캐시 확인
      try {
        const localSaved = JSON.parse(localStorage.getItem(`sermon_poster_${date}`) || 'null');
        if (alive && localSaved && Array.isArray(localSaved.sections)) {
          setPoster(localSaved);
          setHasRemoteShared(false);
          return;
        }
      } catch (_) {}

      // 4) 없으면 현재 예배노트 입력값으로 자동 조립
      if (alive) {
        setPoster(buildPosterFromSermonDay(date, safeDay, globalSharedQt));
        setHasRemoteShared(false);
      }
    };

    loadSharedPoster();
    return () => {
      alive = false;
    };
  }, [isOpen, date, globalSharedQt]);

  // 현재 예배노트 입력값으로 다시 불러오기
  const handleSyncFromCurrentNote = () => {
    setPoster(buildPosterFromSermonDay(date, safeDay, globalSharedQt));
    showNotice('현재 예배노트의 본문·제목·적용질문을 불러왔습니다.');
  };

  // 전체 로그인 성도에게 저장 및 공유 등록
  const handlePublishToAllUsers = async () => {
    setIsSyncing(true);
    const payload = {
      ...poster,
      date,
      publishedBy: authUser?.name || '성도',
      updatedAt: new Date().toISOString()
    };

    try {
      localStorage.setItem(`sermon_poster_${date}`, JSON.stringify(payload));
    } catch (_) {}

    try {
      if (typeof handleUpdateSharedQt === 'function') {
        handleUpdateSharedQt(date, 'sermonPoster', payload);
      }
      if (supabase) {
        await supabase
          .from('cell_groups')
          .upsert([{ group_name: `__sermon_poster_${date}__`, data: payload }]);
      }
      setHasRemoteShared(true);
      setIsEditingDesktop(false);
      setMobileMode('preview');
      showNotice('전체 성도에게 적용질문 포스터가 공유 등록되었습니다!');
    } catch (_) {
      showNotice('로컬에 저장되었습니다. 네트워크 상태를 확인해주세요.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUploadCustomBg = (file, fieldKey) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPoster((prev) => ({ ...prev, [fieldKey]: ev.target.result }));
      showNotice('배경 이미지가 적용되었습니다.');
    };
    reader.readAsDataURL(file);
  };

  const updateSection = (secId, patch) => {
    setPoster((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === secId ? { ...s, ...patch } : s))
    }));
  };

  const addSection = () => {
    const nextIdx = poster.sections.length + 1;
    setPoster((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: `sec_${Date.now()}`,
          pointTitle: `${nextIdx}번째 대지 핵심 메시지를 입력하세요`,
          icon: nextIdx % 2 === 1 ? 'sprout' : 'crown',
          questions: ['적용질문을 입력하세요.'],
          showDiagram: false,
          diagramType: 'checklist',
          diagramItems: ['실천 항목 1', '실천 항목 2']
        }
      ]
    }));
  };

  const removeSection = (secId) => {
    if (poster.sections.length <= 1) return;
    setPoster((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== secId)
    }));
  };

  if (!isOpen) return null;

  // =====================================================================
  // 포스터 본체 렌더러 (일반 뷰 & 풀스크린 뷰 공용 · 모바일 최적화)
  // =====================================================================
  const renderPosterCanvas = () => (
    <div
      className="relative w-full max-w-[680px] mx-auto rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-[#DCE5E2] bg-[#FAF8F2] text-[#0E293D] select-text"
      style={{ fontFamily: "'Pretendard', 'Noto Sans KR', sans-serif" }}
    >
      {/* 상단 실사 푸르른 나뭇잎 햇살 배경 */}
      <div className="absolute top-0 right-0 w-[68%] sm:w-[58%] h-[210px] sm:h-[250px] pointer-events-none overflow-hidden">
        <img
          src={poster.topBgImg || DEFAULT_TOP_LEAF_IMG}
          alt=""
          className="w-full h-full object-cover object-center opacity-70 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(215deg, rgba(250,248,242,0.08) 0%, rgba(250,248,242,0.62) 48%, rgba(250,248,242,1) 82%)'
          }}
        />
      </div>

      {/* 하단 실사 펼쳐진 성경 배경 */}
      <div className="absolute bottom-0 inset-x-0 h-[155px] sm:h-[195px] pointer-events-none overflow-hidden">
        <img
          src={poster.bottomBgImg || DEFAULT_BOTTOM_BIBLE_IMG}
          alt=""
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(250,248,242,1) 0%, rgba(250,248,242,0.78) 38%, rgba(250,248,242,0.12) 100%)'
          }}
        />
      </div>

      {/* 실제 포스터 콘텐츠 */}
      <div className="relative z-10 px-4 sm:px-7 pt-5 sm:pt-7 pb-28 sm:pb-36 space-y-5 sm:space-y-6">
        {/* 1. 상단 날짜 배지 + 성경본문 + 설교 제목 */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-gradient-to-r from-[#0B2240] to-[#133A63] text-white shadow-md">
            <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#A7F3D0] shrink-0" />
            <span className="text-[12.5px] sm:text-[14px] font-extrabold tracking-tight">
              {poster.badgeLabel}
            </span>
          </div>

          <div className="pt-0.5">
            <p className="text-[13.5px] sm:text-[15.5px] font-extrabold text-[#12314A] tracking-tight">
              {poster.reference}
            </p>
            <h2 className="text-[22px] sm:text-[30px] font-black text-[#0B1F3A] leading-[1.22] tracking-tight break-keep mt-0.5">
              {poster.title}
            </h2>
            {/* 트렌디한 연두 브러시 밑줄 */}
            <div className="mt-1.5 h-[5px] w-44 sm:w-64 rounded-full bg-gradient-to-r from-[#84CC16] via-[#A3E635] to-transparent opacity-85" />
          </div>
        </div>

        {/* 2. 대지별 적용질문 + 도표 섹션 */}
        <div className="space-y-5 sm:space-y-6">
          {(poster.sections || []).map((sec, sIdx) => (
            <div key={sec.id || sIdx} className="space-y-2.5">
              {/* 딥 네이비 대지 캡슐 */}
              <div className="w-full px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-[#0B2447] via-[#0F335E] to-[#0B2447] text-white shadow-md flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[17px] sm:text-[20px] font-black text-[#FACC15] leading-none shrink-0">
                    {sIdx + 1}.
                  </span>
                  <span className="text-[13px] sm:text-[15.5px] font-extrabold leading-snug break-keep">
                    {sec.pointTitle}
                  </span>
                </div>
                <span className="shrink-0">
                  {sec.icon === 'crown' ? (
                    <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-[#FACC15] fill-[#FACC15]/30" />
                  ) : (
                    <Sprout className="w-4 h-4 sm:w-5 sm:h-5 text-[#86EFAC]" />
                  )}
                </span>
              </div>

              {/* 적용질문 미니 태그 */}
              <div className="pl-1">
                <span className="inline-block px-3 py-0.5 rounded-full bg-[#0B3B4C] text-white text-[11px] sm:text-[12px] font-extrabold tracking-wide shadow-xs">
                  적용질문
                </span>
              </div>

              {/* 글로시 에메랄드-틸 질문 카드 */}
              <div className="space-y-2">
                {(sec.questions || []).map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="relative overflow-hidden rounded-2xl px-4 sm:px-5 py-3 sm:py-3.5 text-white shadow-md border border-white/40"
                    style={{
                      background:
                        'linear-gradient(125deg, #0E8A8A 0%, #0A9AA5 48%, #077487 100%)'
                    }}
                  >
                    {/* 대각선 유리 광택 */}
                    <div
                      className="absolute inset-0 pointer-events-none opacity-25"
                      style={{
                        background:
                          'linear-gradient(112deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.06) 36%, transparent 55%, rgba(255,255,255,0.22) 100%)'
                      }}
                    />
                    <div className="relative z-10 flex items-start gap-2.5 sm:gap-3">
                      <span className="text-[16px] sm:text-[18px] font-black text-white/95 leading-snug shrink-0">
                        {qIdx + 1}.
                      </span>
                      <p className="text-[13.5px] sm:text-[15.5px] font-bold leading-[1.55] break-keep whitespace-pre-wrap">
                        {q}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* 3종 시각 도표 박스 */}
              {sec.showDiagram && (sec.diagramItems || []).length > 0 && (
                <div className="rounded-2xl bg-[#EBF9F5]/95 backdrop-blur-sm border border-[#BDE7DC] shadow-sm px-3.5 sm:px-4 py-3 text-[#0F2C38]">
                  {sec.diagramType === 'compare' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-xl bg-white/80 border border-[#D4E9E3]">
                        <span className="text-[10.5px] font-black text-[#B45309] block mb-1">BEFORE · 내려놓을 생각</span>
                        <p className="text-[12.5px] sm:text-[13.5px] font-bold break-keep">{sec.diagramItems[0] || ''}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/90 border border-[#99D5C9]">
                        <span className="text-[10.5px] font-black text-[#0F766E] block mb-1">AFTER · 말씀의 결단</span>
                        <p className="text-[12.5px] sm:text-[13.5px] font-bold break-keep">{sec.diagramItems[1] || ''}</p>
                      </div>
                    </div>
                  ) : sec.diagramType === 'flow' ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2">
                      {sec.diagramItems.slice(0, 3).map((item, dIdx) => (
                        <React.Fragment key={dIdx}>
                          <div className="flex-1 p-2.5 rounded-xl bg-white/90 border border-[#C6E8DF] flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-[#0F766E] text-white text-[11px] font-black flex items-center justify-center shrink-0">
                              {dIdx + 1}
                            </span>
                            <span className="text-[12.5px] font-bold leading-snug break-keep">{item}</span>
                          </div>
                          {dIdx < Math.min(2, sec.diagramItems.length - 1) && (
                            <ArrowRight className="w-4 h-4 text-[#0F766E] shrink-0 mx-auto rotate-90 sm:rotate-0" />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="hidden sm:flex w-11 h-11 rounded-xl bg-white/90 border border-[#C5E8DF] items-center justify-center shrink-0">
                        <ClipboardList className="w-6 h-6 text-[#0E8A8A]" />
                      </div>
                      <div className="flex-1 sm:border-l sm:border-dashed sm:border-[#8BCBC0] sm:pl-3.5 space-y-1">
                        {sec.diagramItems.map((item, dIdx) => (
                          <p key={dIdx} className="text-[12.5px] sm:text-[14px] font-extrabold leading-snug break-keep">
                            • {item}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // =====================================================================
  // 풀스크린 전용 뷰어 (예배 · 목장 나눔용)
  // =====================================================================
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[9999999] h-[100dvh] bg-[#0B1218] overflow-y-auto px-2.5 sm:px-6 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-30 max-w-[680px] mx-auto mb-3 flex items-center justify-between gap-2 px-3 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-white">
          <span className="text-[12px] font-bold truncate pl-1">
            {poster.badgeLabel} · 전체 성도 공유
          </span>
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="px-3 py-1 rounded-full bg-white text-[#0B1218] text-[11.5px] font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Minimize2 className="w-3.5 h-3.5" /> 닫기
          </button>
        </div>
        {renderPosterCanvas()}
      </div>
    );
  }

  // =====================================================================
  // 모달 빌더 & 뷰어 (모바일 탭 전환 / PC 2단 분할)
  // =====================================================================
  const showEditorPane = isEditingDesktop || mobileMode === 'edit';
  const showPreviewPane = !isEditingDesktop || mobileMode === 'preview';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[999998] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-[1100px] h-[94dvh] sm:h-[90dvh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
          isDarkMode ? 'bg-[#14171F] border-[#262B36] text-[#F8FAFC]' : 'bg-[#F5F6F8] border-[#E2E8F0] text-[#191F28]'
        }`}
      >
        <input ref={topImgInputRef} type="file" accept="image/*" onChange={(e) => handleUploadCustomBg(e.target.files?.[0], 'topBgImg')} className="hidden" />
        <input ref={bottomImgInputRef} type="file" accept="image/*" onChange={(e) => handleUploadCustomBg(e.target.files?.[0], 'bottomBgImg')} className="hidden" />

        {/* 상단 액션 바 */}
        <div className={`px-3.5 sm:px-5 py-3 border-b flex items-center justify-between gap-2 shrink-0 ${isDarkMode ? 'bg-[#171A21] border-[#262B36]' : 'bg-white border-[#E5E8EC]'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#0D9488] shrink-0" />
            <h3 className="text-[14.5px] sm:text-[16px] font-black truncate">주일설교 적용질문 포스터</h3>
            {hasRemoteShared && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0D9488]/15 text-[#0D9488] text-[11px] font-bold shrink-0">
                <Check className="w-3 h-3" /> 전체 공유됨
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* 데스크톱 편집 토글 */}
            <button
              type="button"
              onClick={() => setIsEditingDesktop((v) => !v)}
              className={`hidden lg:flex h-8 px-3 rounded-lg text-[12px] font-bold items-center gap-1 cursor-pointer ${
                isEditingDesktop ? 'bg-[#0D9488] text-white' : 'bg-black/5 dark:bg-white/10'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" /> {isEditingDesktop ? '편집 닫기' : '포스터 편집'}
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="h-8 px-2.5 sm:px-3 rounded-lg bg-[#0B2447] text-white text-[11.5px] sm:text-[12px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" /> <span>풀스크린</span>
            </button>

            <button
              type="button"
              onClick={handlePublishToAllUsers}
              disabled={isSyncing}
              className="h-8 px-2.5 sm:px-3 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11.5px] sm:text-[12px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Share2 className="w-3.5 h-3.5" /> <span>{isSyncing ? '등록 중...' : '전체 공유 등록'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 모바일 전용 탭 스위처 (미리보기 | 편집) */}
        <div className={`lg:hidden px-3.5 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${isDarkMode ? 'bg-[#171A21] border-[#262B36]' : 'bg-white border-[#E5E8EC]'}`}>
          <div className="grid grid-cols-2 p-0.5 rounded-xl bg-black/5 dark:bg-white/10 flex-1">
            <button
              type="button"
              onClick={() => setMobileMode('preview')}
              className={`py-1.5 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                mobileMode === 'preview' ? 'bg-white dark:bg-[#262B36] shadow-xs text-[#0D9488]' : 'opacity-65'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> 포스터 보기
            </button>
            <button
              type="button"
              onClick={() => setMobileMode('edit')}
              className={`py-1.5 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                mobileMode === 'edit' ? 'bg-white dark:bg-[#262B36] shadow-xs text-[#2563EB]' : 'opacity-65'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" /> 내용 편집
            </button>
          </div>
          <button
            type="button"
            onClick={handleSyncFromCurrentNote}
            className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
            title="현재 예배노트 내용 다시 불러오기"
          >
            <RefreshCw className="w-3.5 h-3.5" /> 노트 반영
          </button>
        </div>

        {statusToast && (
          <div className="px-4 py-2 bg-[#0D9488] text-white text-[12px] font-bold text-center shrink-0">
            {statusToast}
          </div>
        )}

        {/* 본문: PC 2단(편집 열렸을 때) / 모바일 탭 전환 */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* 편집 패널 */}
          <div
            className={`${showEditorPane ? 'flex' : 'hidden'} ${
              isEditingDesktop ? 'lg:flex lg:w-[400px] lg:border-r' : 'lg:hidden'
            } w-full flex-col overflow-y-auto p-4 space-y-4 shrink-0 ${
              isDarkMode ? 'bg-[#171A21] border-[#262B36]' : 'bg-white border-[#E5E8EC]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-black text-[#0D9488]">기본 정보 &amp; 실사 배경</span>
              <button
                type="button"
                onClick={handleSyncFromCurrentNote}
                className="text-[11.5px] font-bold text-[#2563EB] flex items-center gap-1 cursor-pointer hover:underline"
              >
                <RefreshCw className="w-3 h-3" /> 예배노트에서 다시 불러오기
              </button>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={poster.badgeLabel}
                onChange={(e) => setPoster((p) => ({ ...p, badgeLabel: e.target.value }))}
                placeholder="상단 날짜 배지 (예: (12/06) 주일설교 적용질문)"
                className="w-full px-3 py-2 rounded-xl text-[13px] font-bold bg-black/5 dark:bg-white/10 outline-none"
              />
              <input
                type="text"
                value={poster.reference}
                onChange={(e) => setPoster((p) => ({ ...p, reference: e.target.value }))}
                placeholder="성경 본문 (예: (미 5:2))"
                className="w-full px-3 py-2 rounded-xl text-[13px] font-bold bg-black/5 dark:bg-white/10 outline-none"
              />
              <input
                type="text"
                value={poster.title}
                onChange={(e) => setPoster((p) => ({ ...p, title: e.target.value }))}
                placeholder="설교 제목"
                className="w-full px-3 py-2 rounded-xl text-[14px] font-black bg-black/5 dark:bg-white/10 outline-none"
              />
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => topImgInputRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg bg-black/5 dark:bg-white/10 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3" /> 상단 배경 변경
                </button>
                <button
                  type="button"
                  onClick={() => bottomImgInputRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg bg-black/5 dark:bg-white/10 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3" /> 하단 배경 변경
                </button>
              </div>
            </div>

            {/* 대지 & 적용질문 편집 */}
            <div className="space-y-3 pt-2 border-t border-black/10 dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-black text-[#2563EB]">대지별 적용질문 &amp; 도표</span>
                <button
                  type="button"
                  onClick={addSection}
                  className="px-2.5 py-1 rounded-lg bg-[#2563EB]/15 text-[#2563EB] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> 대지 추가
                </button>
              </div>

              {poster.sections.map((sec, sIdx) => (
                <div key={sec.id} className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-black text-[#0D9488]">대지 {sIdx + 1}</span>
                    {poster.sections.length > 1 && (
                      <button type="button" onClick={() => removeSection(sec.id)} className="text-rose-500 text-[11px] font-bold cursor-pointer">
                        삭제
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={sec.pointTitle}
                    onChange={(e) => updateSection(sec.id, { pointTitle: e.target.value })}
                    placeholder="대지 제목 입력"
                    className="w-full px-2.5 py-1.5 rounded-lg text-[13px] font-bold bg-white dark:bg-[#20242E] border border-black/10 dark:border-white/10 outline-none"
                  />

                  <div className="space-y-1.5">
                    {sec.questions.map((q, qIdx) => (
                      <div key={qIdx} className="flex gap-1.5 items-start">
                        <textarea
                          rows={2}
                          value={q}
                          onChange={(e) => {
                            const nextQ = sec.questions.map((item, i) => (i === qIdx ? e.target.value : item));
                            updateSection(sec.id, { questions: nextQ });
                          }}
                          placeholder={`적용질문 ${qIdx + 1}`}
                          className="flex-1 p-2 rounded-lg text-[12.5px] bg-white dark:bg-[#20242E] border border-black/10 dark:border-white/10 outline-none resize-none"
                        />
                        {sec.questions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => updateSection(sec.id, { questions: sec.questions.filter((_, i) => i !== qIdx) })}
                            className="p-1.5 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => updateSection(sec.id, { questions: [...sec.questions, ''] })}
                      className="text-[11px] font-bold text-[#0D9488] cursor-pointer"
                    >
                      + 적용질문 추가
                    </button>
                  </div>

                  {/* 도표 토글 & 유형 */}
                  <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-2">
                    <label className="flex items-center gap-2 text-[11.5px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(sec.showDiagram)}
                        onChange={(e) => updateSection(sec.id, { showDiagram: e.target.checked })}
                        className="accent-[#0D9488]"
                      />
                      <span>실천 도표 박스 표시</span>
                    </label>

                    {sec.showDiagram && (
                      <>
                        <div className="grid grid-cols-3 gap-1">
                          {DIAGRAM_TYPES.map((dt) => (
                            <button
                              key={dt.id}
                              type="button"
                              onClick={() => updateSection(sec.id, { diagramType: dt.id })}
                              className={`py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                                sec.diagramType === dt.id ? 'bg-[#0D9488] text-white' : 'bg-black/5 dark:bg-white/10'
                              }`}
                            >
                              {dt.label}
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={3}
                          value={(sec.diagramItems || []).join('\n')}
                          onChange={(e) => updateSection(sec.id, { diagramItems: e.target.value.split('\n') })}
                          placeholder="한 줄에 하나씩 도표 항목을 입력하세요"
                          className="w-full p-2 rounded-lg text-[12px] bg-white dark:bg-[#20242E] border border-black/10 dark:border-white/10 outline-none resize-none"
                        />
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 실시간 포스터 프리뷰 */}
          <div className={`${showPreviewPane ? 'flex' : 'hidden'} lg:flex flex-1 overflow-y-auto p-3 sm:p-6 items-start justify-center`}>
            {renderPosterCanvas()}
          </div>
        </div>
      </div>
    </div>
  );
}