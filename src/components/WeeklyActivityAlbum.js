// src/components/WeeklyActivityAlbum.js
// 해성유치부 주간 활동내역 · 모바일 현장 업로드 · 반별/계정별 클라우드 앨범 · PC 고정 폴더 영구 매핑 자동 백업
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Camera,
  FolderOpen,
  FolderCheck,
  HardDriveDownload,
  RefreshCw,
  Upload,
  CheckCircle2,
  Trash2,
  Download,
  Eye,
  EyeOff,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Image as ImageIcon,
  Cloud,
  User,
  Calendar,
  Send,
  Edit3
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  WEEKLY_ALBUM_EVENT,
  readLocalWeeklyPhotos,
  getSundayOfWeek,
  getRecentSundays,
  formatWeekLabel,
  fetchWeeklyActivityPhotos,
  uploadWeeklyActivityPhotos,
  updateWeeklyActivityPhoto,
  deleteWeeklyActivityPhoto,
  isPcFolderSyncSupported,
  loadPcSyncFolderHandle,
  pickAndBindPcSyncFolder,
  clearPcSyncFolderHandle,
  getPcFolderPrefs,
  savePcFolderPrefs,
  getPcSyncedPhotoIdSet,
  resetPcSyncedPhotoIds,
  syncPhotosToBoundPcFolder,
  downloadPhotoDirectly
} from '../lib/weeklyActivitySync';

const DEFAULT_CLASS_LIST = ['유치부 전체', '믿음반', '소망반', '사랑반', '기쁨반', '화평반', '온유반'];

export default function WeeklyActivityAlbum({
  isDark = false,
  authUser = null,
  teacherRows = [],
  classList = [],
  onToast,
  onOpenParentReport
}) {
  const notify = useCallback((msg) => {
    if (typeof onToast === 'function') onToast(msg);
  }, [onToast]);

  // 로그인 계정 + 출석부 교사 담당 반 자동 매칭
  const currentUserName = useMemo(() => {
    if (authUser?.name) return String(authUser.name).trim();
    try {
      const stored = JSON.parse(localStorage.getItem('church_auth_user') || 'null');
      if (stored?.name) return String(stored.name).trim();
    } catch (_) {}
    return '선생님';
  }, [authUser]);

  const currentUserRole = useMemo(() => {
    if (authUser?.role) return String(authUser.role).trim();
    try {
      const stored = JSON.parse(localStorage.getItem('church_auth_user') || 'null');
      if (stored?.role) return String(stored.role).trim();
    } catch (_) {}
    return '';
  }, [authUser]);

  const matchedTeacher = useMemo(() => {
    if (!currentUserName || !Array.isArray(teacherRows)) return null;
    const base = currentUserName.replace(/\([^)]*\)$/, '').trim();
    return teacherRows.find((t) => t.name === currentUserName || t.name === base) || null;
  }, [currentUserName, teacherRows]);

  const availableClasses = useMemo(() => {
    const merged = ['유치부 전체', ...classList, ...DEFAULT_CLASS_LIST]
      .map((c) => String(c || '').trim())
      .filter((c) => c && c !== '전체');
    return Array.from(new Set(merged));
  }, [classList]);

  const recentSundays = useMemo(() => getRecentSundays(12), []);
  const thisSundayIso = useMemo(() => getSundayOfWeek(new Date()), []);

  // 업로드 폼 상태
  const [uploadWeek, setUploadWeek] = useState(thisSundayIso);
  const [uploadClass, setUploadClass] = useState(() => matchedTeacher?.assignedClass || '유치부 전체');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadIncludeParent, setUploadIncludeParent] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // 담당 반이 나중에 로드되면 자동 적용
  useEffect(() => {
    if (matchedTeacher?.assignedClass && uploadClass === '유치부 전체') {
      setUploadClass(matchedTeacher.assignedClass);
    }
  }, [matchedTeacher?.assignedClass]);

  // 앨범 목록 & 필터 상태
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncSource, setSyncSource] = useState('local');
  const [filterWeek, setFilterWeek] = useState(thisSundayIso); // 'ALL' | 'YYYY-MM-DD'
  const [filterClass, setFilterClass] = useState('전체');
  const [onlyMyUploads, setOnlyMyUploads] = useState(false);
  const [onlyUnsyncedPc, setOnlyUnsyncedPc] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(-1);
  const [editingCaptionId, setEditingCaptionId] = useState('');
  const [editingCaptionVal, setEditingCaptionVal] = useState('');

  // PC 고정 폴더 매핑 & 동기화 상태
  const pcApiSupported = useMemo(() => isPcFolderSyncSupported(), []);
  const [pcDirHandle, setPcDirHandle] = useState(null);
  const [pcPrefs, setPcPrefs] = useState(() => getPcFolderPrefs());
  const [subfolderMode, setSubfolderMode] = useState(() => getPcFolderPrefs().subfolderMode || 'week_class');
  const [pcSyncScope, setPcSyncScope] = useState('all_unsynced'); // 'all_unsynced' | 'current_week'
  const [pcSyncedIds, setPcSyncedIds] = useState(() => getPcSyncedPhotoIdSet());
  const [isPcSyncing, setIsPcSyncing] = useState(false);
  const [pcSyncProgress, setPcSyncProgress] = useState({ current: 0, total: 0, fileName: '' });
  const [showPcOptions, setShowPcOptions] = useState(false);

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const reloadPhotos = useCallback(async (silent = false, force = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetchWeeklyActivityPhotos({ force });
      setPhotos(res.photos || []);
      setSyncSource(res.source || 'local');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // 초기 로드 + IndexedDB 영구 PC 폴더 핸들 복원 + Supabase 실시간 구독 (무한루프 완전 차단)
  useEffect(() => {
    reloadPhotos(false, false);
    loadPcSyncFolderHandle().then((h) => {
      if (h) {
        setPcDirHandle(h);
        setPcPrefs((prev) => ({ ...prev, folderName: h.name || prev.folderName }));
      }
    });

    // 로컬 이벤트 수신 시 Supabase 재조회 금지 -> 로컬 캐시만 즉시 반영
    const onLocalSync = () => {
      setPhotos(readLocalWeeklyPhotos());
    };
    window.addEventListener(WEEKLY_ALBUM_EVENT, onLocalSync);

    let rtDebounceTimer = null;
    const scheduleCloudReload = () => {
      if (rtDebounceTimer) clearTimeout(rtDebounceTimer);
      rtDebounceTimer = setTimeout(() => {
        reloadPhotos(true, true);
      }, 1500);
    };

    let rtChannel = null;
    if (supabase) {
      try {
        rtChannel = supabase
          .channel('haesung_weekly_activity_rt')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'haesung_weekly_activity_photos' }, scheduleCloudReload)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'haesung_mobile_invites', filter: 'slug=eq.haesung_weekly_activity_album_v1' },
            scheduleCloudReload
          )
          .subscribe();
      } catch (_) {}
    }

    return () => {
      if (rtDebounceTimer) clearTimeout(rtDebounceTimer);
      window.removeEventListener(WEEKLY_ALBUM_EVENT, onLocalSync);
      if (rtChannel && supabase) {
        try { supabase.removeChannel(rtChannel); } catch (_) {}
      }
    };
  }, [reloadPhotos]);

  // 사진 업로드 처리
  const handleFilesSelected = async (fileList) => {
    const imgs = Array.from(fileList || []).filter((f) => f && f.type && f.type.startsWith('image/'));
    if (!imgs.length) return;
    setUploading(true);
    setUploadProgress({ current: 0, total: imgs.length });
    try {
      const res = await uploadWeeklyActivityPhotos({
        files: imgs,
        weekDate: uploadWeek,
        className: uploadClass,
        uploaderName: currentUserName,
        uploaderRole: matchedTeacher?.role || currentUserRole,
        caption: uploadCaption,
        includeInParentNotice: uploadIncludeParent,
        onProgress: (p) => setUploadProgress(p)
      });
      setPhotos(res.allPhotos || []);
      setFilterWeek(uploadWeek);
      setUploadCaption('');
      notify(
        `${uploadClass} 활동 사진 ${res.uploaded.length}장 업로드 완료!` +
          (uploadIncludeParent ? ' (학부모 알림장 자동 첨부됨)' : '') +
          (res.cloudSynced ? ' · 클라우드 동기화 OK' : '')
      );
    } catch (err) {
      notify(err?.message || '사진 업로드 중 오류가 발생했습니다.');
    } finally {
      setUploading(false);
      setUploadProgress({ current: 0, total: 0 });
    }
  };

  // [폴더 지정하기] 버튼 핸들러
  const handlePickPcFolder = async () => {
    try {
      const handle = await pickAndBindPcSyncFolder();
      setPcDirHandle(handle);
      setPcPrefs(getPcFolderPrefs());
      notify(`PC 백업 폴더가 [${handle.name}]으로 영구 매핑되었습니다!`);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      notify(err?.message || '폴더 지정에 실패했습니다.');
    }
  };

  // [PC 동기화] 버튼 핸들러
  const handleRunPcSync = async (forceRedownload = false) => {
    const targetList =
      pcSyncScope === 'current_week' && filterWeek !== 'ALL'
        ? photos.filter((p) => p.week_date === filterWeek)
        : photos;

    if (targetList.length === 0) {
      notify('동기화할 활동 사진이 없습니다.');
      return;
    }

    if (!pcApiSupported) {
      // 모바일/Safari 등 File System Access API 미지원 환경 폴백
      const unsynced = targetList.filter((p) => forceRedownload || !pcSyncedIds.has(p.id));
      if (!unsynced.length) {
        notify('이미 모든 사진이 다운로드되었습니다.');
        return;
      }
      unsynced.slice(0, 10).forEach((p, idx) => {
        setTimeout(() => downloadPhotoDirectly(p), idx * 300);
      });
      notify(`이 브라우저는 직접 폴더 매핑이 제한되어 사진 ${Math.min(unsynced.length, 10)}장을 기본 다운로드 폴더로 저장합니다. (PC Chrome/Edge 권장)`);
      return;
    }

    let handleToUse = pcDirHandle || (await loadPcSyncFolderHandle());
    if (!handleToUse) {
      try {
        handleToUse = await pickAndBindPcSyncFolder();
        setPcDirHandle(handleToUse);
        setPcPrefs(getPcFolderPrefs());
      } catch (err) {
        if (err?.name !== 'AbortError') notify(err?.message || '먼저 [폴더 지정하기]로 PC 폴더를 선택해 주세요.');
        return;
      }
    }

    setIsPcSyncing(true);
    setPcSyncProgress({ current: 0, total: targetList.length, fileName: '' });
    try {
      const result = await syncPhotosToBoundPcFolder({
        photos: targetList,
        dirHandle: handleToUse,
        subfolderMode,
        forceRedownload,
        onProgress: (p) => setPcSyncProgress(p)
      });
      setPcSyncedIds(getPcSyncedPhotoIdSet());
      setPcPrefs(getPcFolderPrefs());
      if (result.savedCount === 0 && result.failedCount === 0) {
        notify(`이미 최신 상태입니다! (${handleToUse.name} · 기존 백업 ${result.skippedCount}장)`);
      } else {
        notify(
          `[${handleToUse.name}] PC 동기화 완료! 새 사진 ${result.savedCount}장 저장` +
            (result.skippedCount > 0 ? ` · 기존 ${result.skippedCount}장 스킵` : '') +
            (result.failedCount > 0 ? ` · 실패 ${result.failedCount}장` : '')
        );
      }
    } catch (err) {
      notify(err?.message || 'PC 동기화 중 오류가 발생했습니다.');
    } finally {
      setIsPcSyncing(false);
      setPcSyncProgress({ current: 0, total: 0, fileName: '' });
    }
  };

  // 주차 목록 (최근 주일 + 실제 사진이 존재하는 과거 주일 통합)
  const weekOptions = useMemo(() => {
    const map = new Map();
    recentSundays.forEach((s) => map.set(s.iso, s.label));
    photos.forEach((p) => {
      if (p.week_date && !map.has(p.week_date)) {
        map.set(p.week_date, formatWeekLabel(p.week_date));
      }
    });
    return Array.from(map.entries())
      .map(([iso, label]) => ({ iso, label }))
      .sort((a, b) => b.iso.localeCompare(a.iso));
  }, [recentSundays, photos]);

  // 필터링된 앨범
  const filteredPhotos = useMemo(() => {
    return photos.filter((p) => {
      if (filterWeek !== 'ALL' && p.week_date !== filterWeek) return false;
      if (filterClass !== '전체' && p.class_name !== filterClass) return false;
      if (onlyMyUploads && p.uploader_name !== currentUserName) return false;
      if (onlyUnsyncedPc && pcSyncedIds.has(p.id)) return false;
      return true;
    });
  }, [photos, filterWeek, filterClass, onlyMyUploads, onlyUnsyncedPc, currentUserName, pcSyncedIds]);

  const totalUnsyncedCount = useMemo(
    () => photos.filter((p) => !pcSyncedIds.has(p.id)).length,
    [photos, pcSyncedIds]
  );

  const currentWeekParentCount = useMemo(() => {
    const targetW = filterWeek === 'ALL' ? thisSundayIso : filterWeek;
    return photos.filter((p) => p.week_date === targetW && p.include_in_parent_notice).length;
  }, [photos, filterWeek, thisSundayIso]);

  const boundFolderName = pcDirHandle?.name || pcPrefs.folderName || '';

  // 포탈과 완벽히 통일된 소프트 파스텔/다크 토큰
  const ui = {
    card: isDark ? 'bg-[#141925] border-[#232A38] text-[#F1F5F9]' : 'bg-white border-[#E6DFD6] text-[#1F1C1A] shadow-[0_2px_8px_rgba(80,65,50,0.04)]',
    inset: isDark ? 'bg-[#1A202E] border-[#2A3344]' : 'bg-[#F7F4EF] border-[#E8E1D8]',
    border: isDark ? 'border-[#232A38]' : 'border-[#E6DFD6]',
    sub: isDark ? 'text-[#94A3B8]' : 'text-[#57514C]',
    muted: isDark ? 'text-[#64748B]' : 'text-[#7A736D]',
    input: isDark
      ? 'bg-[#0E121A] border-[#2D3648] text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#F2A68D]'
      : 'bg-white border-[#DDD5CA] text-[#1F1C1A] placeholder:text-[#8C847D] focus:border-[#292524]',
    primaryBtn: isDark ? 'bg-[#F8FAFC] hover:bg-white text-[#0B0E14]' : 'bg-[#292524] hover:bg-[#1C1917] text-white',
    accentBtn: isDark ? 'bg-[#F29E85] hover:bg-[#F5B5A1] text-[#1C1412]' : 'bg-[#C95C42] hover:bg-[#B44D35] text-white',
    emeraldBtn: isDark ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950' : 'bg-[#1E4D32] hover:bg-[#163B26] text-white',
    ghostBtn: isDark ? 'bg-[#141925] hover:bg-[#1C2230] text-[#E2E8F0] border-[#2B3345]' : 'bg-white hover:bg-[#F7F4EF] text-[#3D3733] border-[#DDD5CA]',
    softBtn: isDark ? 'bg-[#202736] hover:bg-[#2A3346] text-[#E2E8F0]' : 'bg-[#EFEAE3] hover:bg-[#E5DED4] text-[#3D3733]'
  };

  return (
    <div className="space-y-4">
      {/* 1. 상단 PC 동기화 & 폴더 지정 컨트롤 헤더 바 */}
      <section className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${ui.card}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[16px] font-black tracking-tight flex items-center gap-2">
                <Camera className="w-4.5 h-4.5 text-[#C95C42] dark:text-[#F29E85]" />
                <span>주간 활동내역 · 반별 사진 앨범</span>
              </h2>
              <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 ${ui.softBtn}`}>
                <User className="w-3 h-3" /> {currentUserName} ({matchedTeacher?.assignedClass || '전체'})
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                <Cloud className="w-3 h-3" /> {syncSource.startsWith('supabase') ? '클라우드 동기화 연결' : '로컬 캐시'}
              </span>
            </div>
            <p className={`text-[12px] ${ui.sub}`}>
              핸드폰으로 찍어 올리면 각 교사 계정과 학부모 알림장에 자동 반영되며, PC에서는 지정 폴더로 1클릭 백업됩니다.
            </p>
          </div>

          {/* 핵심 PC 액션 버튼: [폴더 지정하기] + [PC 동기화] + [알림장 열기] */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePickPcFolder}
              className={`h-9 px-3.5 rounded-xl border text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                boundFolderName
                  ? isDark
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : ui.ghostBtn
              }`}
              title="PC에서 사진이 자동 저장될 로컬 폴더를 직접 지정합니다"
            >
              {boundFolderName ? <FolderCheck className="w-4 h-4 shrink-0" /> : <FolderOpen className="w-4 h-4 shrink-0" />}
              <span>{boundFolderName ? `폴더: ${boundFolderName}` : '폴더 지정하기'}</span>
            </button>

            <button
              type="button"
              disabled={isPcSyncing}
              onClick={() => handleRunPcSync(false)}
              className={`h-9 px-3.5 rounded-xl text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.emeraldBtn}`}
              title="지정된 PC 폴더로 미백업 활동 사진을 자동 다운로드합니다"
            >
              {isPcSyncing ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <HardDriveDownload className="w-4 h-4 shrink-0" />}
              <span>PC 동기화</span>
              {totalUnsyncedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-mono font-black leading-none">
                  {totalUnsyncedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowPcOptions((v) => !v)}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${showPcOptions ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn}`}
              title="PC 폴더 정리 규칙 및 동기화 옵션"
            >
              <Settings2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => reloadPhotos(false)}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${ui.ghostBtn}`}
              title="클라우드 최신 사진 새로고침"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* PC 동기화 진행 바 */}
        {isPcSyncing && (
          <div className={`p-3 rounded-xl border space-y-1.5 ${ui.inset}`}>
            <div className="flex items-center justify-between text-[11.5px] font-bold">
              <span>PC 폴더로 자동 백업 중... ({pcSyncProgress.current}/{pcSyncProgress.total})</span>
              <span className={`font-mono text-[10.5px] truncate max-w-[50%] ${ui.sub}`}>{pcSyncProgress.fileName}</span>
            </div>
            <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-200"
                style={{ width: `${pcSyncProgress.total ? Math.round((pcSyncProgress.current / pcSyncProgress.total) * 100) : 0}%` }}
              />
            </div>
          </div>
        )}

        {/* PC 폴더 매핑 상세 설정 패널 (접이식) */}
        {showPcOptions && (
          <div className={`p-3.5 rounded-xl border space-y-3 text-[12px] ${ui.inset}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-black">PC 고정 폴더 자동 매핑 설정</div>
                <div className={`text-[11px] ${ui.sub}`}>
                  {boundFolderName
                    ? `현재 연결된 폴더: [${boundFolderName}]${pcPrefs.lastSyncedAt ? ` · 마지막 백업: ${pcPrefs.lastSyncedAt}` : ''}`
                    : '아직 PC 폴더가 지정되지 않았습니다. [폴더 지정하기] 버튼을 눌러 원하는 PC 폴더를 연결하세요.'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button type="button" onClick={handlePickPcFolder} className={`h-8 px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.ghostBtn}`}>
                  폴더 변경
                </button>
                <button
                  type="button"
                  onClick={() => handleRunPcSync(true)}
                  disabled={isPcSyncing}
                  className={`h-8 px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.ghostBtn}`}
                >
                  전체 다시 받기
                </button>
                {boundFolderName && (
                  <button
                    type="button"
                    onClick={async () => {
                      await clearPcSyncFolderHandle();
                      resetPcSyncedPhotoIds();
                      setPcDirHandle(null);
                      setPcPrefs({});
                      setPcSyncedIds(new Set());
                      notify('PC 폴더 매핑과 동기화 기록을 초기화했습니다.');
                    }}
                    className="h-8 px-2.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[11px] font-bold cursor-pointer"
                  >
                    매핑 해제
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-black/5 dark:border-white/10">
              <div className="space-y-1">
                <span className={`text-[11px] font-bold ${ui.sub}`}>다운로드 폴더 정리 방식</span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'week_class', label: '주차/반별' },
                    { id: 'week_only', label: '주차별만' },
                    { id: 'flat', label: '폴더에 바로' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSubfolderMode(m.id);
                        savePcFolderPrefs({ subfolderMode: m.id });
                      }}
                      className={`h-8 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        subfolderMode === m.id ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className={`text-[11px] font-bold ${ui.sub}`}>PC 동기화 대상 범위</span>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { id: 'all_unsynced', label: `미백업 전체 (${totalUnsyncedCount}장)` },
                    { id: 'current_week', label: '선택한 주차만' }
                  ].map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setPcSyncScope(sc.id)}
                      className={`h-8 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        pcSyncScope === sc.id ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 부모님 알림장 자동 연동 요약 스트립 */}
        <div className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11.5px] ${ui.inset}`}>
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="font-bold truncate">
              {filterWeek === 'ALL' ? '이번 주' : formatWeekLabel(filterWeek)} 학부모 알림장 자동 첨부 사진: <b className="text-emerald-600 dark:text-emerald-400">{currentWeekParentCount}장</b>
            </span>
          </div>
          {typeof onOpenParentReport === 'function' && (
            <button
              type="button"
              onClick={() => onOpenParentReport(filterWeek === 'ALL' ? thisSundayIso : filterWeek)}
              className={`h-7 px-3 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 ${ui.primaryBtn}`}
            >
              <Send className="w-3 h-3" /> 학부모 알림장에서 확인
            </button>
          )}
        </div>
      </section>

      {/* 2. 현장 즉시 사진 업로드 카드 (모바일 카메라 촬영 + 다중 선택 + PC 드래그 앤 드롭) */}
      <section
        onDragOver={(e) => { e.preventDefault(); setIsDraggingFiles(true); }}
        onDragLeave={() => setIsDraggingFiles(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFiles(false);
          handleFilesSelected(e.dataTransfer?.files);
        }}
        className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-3 ${ui.card} ${
          isDraggingFiles ? 'ring-2 ring-emerald-500 border-emerald-500' : ''
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-3">
            <label className={`block text-[10.5px] font-bold mb-1 ${ui.sub}`}>활동 주일 (주차)</label>
            <input
              type="date"
              value={uploadWeek}
              onChange={(e) => setUploadWeek(getSundayOfWeek(e.target.value))}
              className={`w-full h-9 px-2.5 rounded-xl text-[12px] font-mono font-bold border outline-none ${ui.input}`}
            />
          </div>

          <div className="sm:col-span-3">
            <label className={`block text-[10.5px] font-bold mb-1 ${ui.sub}`}>담당 반 선택</label>
            <select
              value={uploadClass}
              onChange={(e) => setUploadClass(e.target.value)}
              className={`w-full h-9 px-2.5 rounded-xl text-[12px] font-bold border outline-none cursor-pointer ${ui.input}`}
            >
              {availableClasses.map((cl) => (
                <option key={cl} value={cl}>{cl}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-6">
            <label className={`block text-[10.5px] font-bold mb-1 ${ui.sub}`}>활동 한 줄 설명 (선택 · 일괄 적용)</label>
            <input
              type="text"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              placeholder="예: 공과 만들기 시간 / 신나는 찬양 율동 / 생일 축하"
              className={`w-full h-9 px-3 rounded-xl text-[12px] border outline-none ${ui.input}`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <label className="inline-flex items-center gap-2 text-[12px] font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={uploadIncludeParent}
              onChange={(e) => setUploadIncludeParent(e.target.checked)}
              className="w-4 h-4 accent-emerald-600 rounded"
            />
            <span>업로드 즉시 해당 주 학부모 알림장 사진 목록에 자동 첨부</span>
          </label>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => { handleFilesSelected(e.target.files); e.target.value = ''; }}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => { handleFilesSelected(e.target.files); e.target.value = ''; }}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => cameraInputRef.current?.click()}
              className={`flex-1 sm:flex-none h-10 px-4 rounded-xl text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.accentBtn}`}
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
              <span>{uploading ? `올리는 중 (${uploadProgress.current}/${uploadProgress.total})` : '사진 찍기'}</span>
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={() => galleryInputRef.current?.click()}
              className={`flex-1 sm:flex-none h-10 px-4 rounded-xl text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
            >
              <Upload className="w-4 h-4" />
              <span>사진 여러 장 올리기</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. 앨범 필터 바 + 사진 그리드 */}
      <section className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${ui.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5">
              <Calendar className={`w-3.5 h-3.5 ${ui.muted}`} />
              <select
                value={filterWeek}
                onChange={(e) => setFilterWeek(e.target.value)}
                className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold border outline-none cursor-pointer ${ui.input}`}
              >
                <option value="ALL">전체 주차 ({photos.length}장)</option>
                {weekOptions.map((w) => (
                  <option key={w.iso} value={w.iso}>
                    {w.label} ({photos.filter((p) => p.week_date === w.iso).length}장)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto hp4-no-scroll">
              {['전체', ...availableClasses].map((cl) => (
                <button
                  key={cl}
                  type="button"
                  onClick={() => setFilterClass(cl)}
                  className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border whitespace-nowrap cursor-pointer ${
                    filterClass === cl ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn
                  }`}
                >
                  {cl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOnlyMyUploads((v) => !v)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                onlyMyUploads ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn
              }`}
            >
              내 업로드만
            </button>
            <button
              type="button"
              onClick={() => setOnlyUnsyncedPc((v) => !v)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                onlyUnsyncedPc ? 'bg-amber-500 text-white border-amber-500' : ui.ghostBtn
              }`}
            >
              PC 미백업만
            </button>
          </div>
        </div>

        {/* 사진 그리드 */}
        {loading && photos.length === 0 ? (
          <div className={`py-14 text-center text-[12.5px] font-bold flex flex-col items-center gap-2 ${ui.sub}`}>
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>주간 활동 앨범을 불러오는 중...</span>
          </div>
        ) : filteredPhotos.length === 0 ? (
          <div className={`py-14 px-4 rounded-2xl border border-dashed text-center space-y-2 ${ui.inset}`}>
            <ImageIcon className={`w-8 h-8 mx-auto opacity-45 ${ui.muted}`} />
            <div className="text-[13.5px] font-black">등록된 활동 사진이 없습니다</div>
            <p className={`text-[12px] ${ui.sub}`}>
              위 [사진 찍기] 또는 [사진 여러 장 올리기] 버튼으로 반 활동 사진을 올려보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredPhotos.map((p, idx) => {
              const isSyncedPc = pcSyncedIds.has(p.id);
              const isEd = editingCaptionId === p.id;
              return (
                <div key={p.id} className={`rounded-2xl border overflow-hidden flex flex-col ${ui.inset}`}>
                  <div
                    onClick={() => setLightboxIdx(idx)}
                    className="relative aspect-[4/3] bg-black/5 overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={p.image_url}
                      alt={p.caption || p.class_name}
                      loading="lazy"
                      className="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-1 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-xs text-white text-[10px] font-black">
                        {p.class_name}
                      </span>
                      {isSyncedPc && (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-600/90 text-white text-[9.5px] font-bold inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" /> PC백업
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateWeeklyActivityPhoto(p.id, { include_in_parent_notice: !p.include_in_parent_notice }).then((next) => {
                          setPhotos(next);
                          notify(!p.include_in_parent_notice ? '학부모 알림장에 자동 첨부 ON' : '학부모 알림장에서 숨김 처리');
                        });
                      }}
                      className={`absolute top-2 right-2 px-2 py-0.5 rounded-md text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer ${
                        p.include_in_parent_notice
                          ? 'bg-amber-400 text-slate-950 shadow-xs'
                          : 'bg-black/60 text-white/80'
                      }`}
                      title="학부모 알림장 자동 첨부 켜기/끄기"
                    >
                      {p.include_in_parent_notice ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{p.include_in_parent_notice ? '알림장' : '비공개'}</span>
                    </button>
                  </div>

                  <div className="p-2.5 space-y-2 flex-1 flex flex-col justify-between">
                    {isEd ? (
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={editingCaptionVal}
                          onChange={(e) => setEditingCaptionVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              updateWeeklyActivityPhoto(p.id, { caption: editingCaptionVal.trim() }).then((next) => {
                                setPhotos(next);
                                setEditingCaptionId('');
                                notify('사진 설명 수정 완료');
                              });
                            }
                          }}
                          className={`flex-1 min-w-0 h-7 px-2 rounded-md text-[11px] border outline-none ${ui.input}`}
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateWeeklyActivityPhoto(p.id, { caption: editingCaptionVal.trim() }).then((next) => {
                              setPhotos(next);
                              setEditingCaptionId('');
                              notify('사진 설명 수정 완료');
                            });
                          }}
                          className={`h-7 px-2 rounded-md text-[10.5px] font-bold cursor-pointer ${ui.primaryBtn}`}
                        >
                          저장
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-1">
                        <p className="text-[11.5px] font-bold leading-snug line-clamp-2 min-w-0">
                          {p.caption || `${p.class_name} 주간 활동`}
                        </p>
                        <button
                          type="button"
                          onClick={() => { setEditingCaptionId(p.id); setEditingCaptionVal(p.caption || ''); }}
                          className={`p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer ${ui.muted}`}
                          title="설명 수정"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-black/5 dark:border-white/5 text-[10px]">
                      <span className={`truncate ${ui.muted}`}>
                        {p.uploader_name} · {p.week_date.slice(5)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => downloadPhotoDirectly(p)}
                          className={`p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ${ui.sub}`}
                          title="이 사진 저장"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('이 활동 사진을 삭제할까요?')) return;
                            const next = await deleteWeeklyActivityPhoto(p);
                            setPhotos(next);
                            notify('활동 사진을 삭제했습니다.');
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 풀스크린 라이트박스 */}
      {lightboxIdx >= 0 && filteredPhotos[lightboxIdx] && (
        <div
          onClick={() => setLightboxIdx(-1)}
          className="fixed inset-0 z-[420] bg-black/92 backdrop-blur-xs flex flex-col items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[900px] flex items-center justify-between gap-2 mb-3 text-white">
            <div className="min-w-0">
              <div className="text-[13px] font-black truncate">
                [{filteredPhotos[lightboxIdx].class_name}] {filteredPhotos[lightboxIdx].caption || '주간 활동 사진'}
              </div>
              <div className="text-[11px] text-white/65">
                {formatWeekLabel(filteredPhotos[lightboxIdx].week_date)} · 올린 사람: {filteredPhotos[lightboxIdx].uploader_name} ({lightboxIdx + 1}/{filteredPhotos.length})
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => downloadPhotoDirectly(filteredPhotos[lightboxIdx])}
                className="h-8 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> 저장
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx(-1)}
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div onClick={(e) => e.stopPropagation()} className="relative flex items-center justify-center w-full max-w-[900px] max-h-[76vh]">
            {filteredPhotos.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIdx((i) => (i - 1 + filteredPhotos.length) % filteredPhotos.length)}
                className="absolute left-2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <img
              src={filteredPhotos[lightboxIdx].image_url}
              alt=""
              className="max-w-full max-h-[75vh] rounded-xl object-contain shadow-2xl"
            />
            {filteredPhotos.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIdx((i) => (i + 1) % filteredPhotos.length)}
                className="absolute right-2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
