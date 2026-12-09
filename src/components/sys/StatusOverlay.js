// src/components/sys/StatusOverlay.js
// 서버 검증 세션 전용 실시간 상태 알림 모달
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import {
  usePrivateVault,
  encVault as encryptSecret,
  decVault as decryptSecret,
  fetchEncryptedPreset
} from '../../lib/privateVault';

const parseMissionIdFromDb = (rawId) => {
  if (!rawId) return 1;
  const str = String(rawId).trim();
  if (str.startsWith('00000000-0000-4000-a000-')) {
    const hexTail = str.replace('00000000-0000-4000-a000-', '');
    const num = parseInt(hexTail, 16);
    return isNaN(num) ? 1 : num;
  }
  if (str.startsWith('00000000-0000-0000-0000-')) {
    const tail = str.replace('00000000-0000-0000-0000-', '');
    const num = parseInt(tail, 10);
    return isNaN(num) ? 1 : num;
  }
  const num = parseInt(str, 10);
  return isNaN(num) ? 1 : num;
};

const IconCamera = () => <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" /></svg>;

export default function StatusOverlay() {
  const vault = usePrivateVault();
  const manifest = vault.manifest;
  const tbl = manifest?.tables || {};
  const sk = manifest?.syncKeys || {};
  const bkt = manifest?.buckets || {};
  const lk = manifest?.leaderKeys || {};
  const isPartner = Boolean(vault.authorized && vault.role === 'target' && manifest);
  const ownerName = vault.ownerName || 'ADMIN';
  const targetName = vault.targetName || 'USER';

  const [fallbackTemplates, setFallbackTemplates] = useState([]);
  const [quickReplies, setQuickReplies] = useState([]);

  useEffect(() => {
    if (!isPartner) return;
    let alive = true;
    fetchEncryptedPreset(sk.positionPresets, null).then((presets) => {
      if (!alive || !presets) return;
      if (Array.isArray(presets.templates)) setFallbackTemplates(presets.templates);
      if (Array.isArray(presets.quickReplies)) setQuickReplies(presets.quickReplies);
    });
    return () => { alive = false; };
  }, [isPartner, sk.positionPresets]);

  const [showModal, setShowModal] = useState(false);
  const [session, setSession] = useState(null);
  const [missionData, setMissionData] = useState(null);
  const [steps, setSteps] = useState([]);

  const [isAccepted, setIsAccepted] = useState(false);
  const [selectedQuickReply, setSelectedQuickReply] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [panicMode, setPanicMode] = useState(false);

  const wakeLockRef = useRef(null);
  const timerRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastSessionTimestampRef = useRef(null);
  const manuallyDismissedAtRef = useRef(null);

  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch (err) {}
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  };

  const reportStatusToOwner = useCallback(async (status, quickReplyText = null) => {
    if (!supabase || !isPartner) return;
    try {
      const updatePayload = {
        partner_status: status,
        updated_at: new Date().toISOString()
      };
      if (quickReplyText) {
        updatePayload.partner_quick_reply = encryptSecret(quickReplyText);
        await supabase.from('private_sync_store').upsert([{
          key: sk.pulse,
          payload: encryptSecret(JSON.stringify({
            sender: targetName,
            message: `[${targetName} 응답] ${quickReplyText}`,
            temp: 39.8,
            timestamp: Date.now()
          }))
        }], { onConflict: 'key' });
      }
      await supabase
        .from(tbl.missionStatus)
        .upsert({ id: 1, ...updatePayload }, { onConflict: 'id' });
    } catch (e) {}
  }, [isPartner]);

  // 활성 세션 실시간 동기화
  const fetchSessionData = useCallback(async (forceOpen = false) => {
    if (!supabase || !isPartner) return;
    try {
      const { data: sessionData, error: sessionErr } = await supabase
        .from(tbl.missionSession)
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      // 비활성화 시 모달 즉시 초기화
      if (sessionErr || !sessionData || !sessionData.is_active) {
        setShowModal(false);
        setPanicMode(false);
        setSession(null);
        setIsAccepted(false);
        setTimeLeft(null);
        lastSessionTimestampRef.current = null;
        manuallyDismissedAtRef.current = null;
        releaseWakeLock();
        return;
      }

      // 만료 시간 체크
      if (sessionData.expires_at) {
        const expTime = new Date(sessionData.expires_at).getTime();
        if (expTime > 0 && expTime + (10 * 60 * 1000) < Date.now()) {
          setShowModal(false);
          setSession(null);
          return;
        }
      }

      // 신규 항목 수신 시 닫힘 상태 해제
      const sessionStamp = `${sessionData.current_mission_id}_${sessionData.step_status}_${sessionData.current_step_order}`;
      if (lastSessionTimestampRef.current !== sessionStamp) {
        lastSessionTimestampRef.current = sessionStamp;
        if (sessionData.step_status === 'reading') {
          setIsAccepted(false);
          setTimeLeft(null);
          manuallyDismissedAtRef.current = null;
        }
      }

      const currentMissionId = parseMissionIdFromDb(sessionData.current_mission_id);

      // 1. 기본 프리셋 매칭
      let templatePayload = fallbackTemplates.find(t => t.id === currentMissionId) || fallbackTemplates[0] || { id: currentMissionId, leader_type: lk.primary, title: '안내 항목', space: '', leader_guide: '', partner_mission: '', time_limit_sec: 120, steps: [], penalty: { title: '', description: '' } };

      // 2. DB 커스텀 프리셋 복호화
      try {
        const { data: mData } = await supabase
          .from(tbl.missionTemplates)
          .select('*')
          .eq('id', currentMissionId)
          .maybeSingle();

        if (mData) {
          templatePayload = {
            ...templatePayload,
            ...mData,
            title: decryptSecret(mData.title) || templatePayload.title,
            space: decryptSecret(mData.space) || templatePayload.space,
            leader_guide: decryptSecret(mData.leader_guide) || templatePayload.leader_guide,
            partner_mission: decryptSecret(mData.partner_mission) || templatePayload.partner_mission
          };
        }
      } catch (e) {}

      // 스텝 정보 복호화 조회
      let decryptedSteps = [];
      try {
        const { data: sData } = await supabase
          .from(tbl.missionSteps)
          .select('*')
          .eq('mission_id', currentMissionId)
          .order('step_order', { ascending: true });

        if (sData && sData.length > 0) {
          decryptedSteps = sData.map(s => ({
            ...s,
            instruction: decryptSecret(s.instruction)
          }));
        }
      } catch (e) {}

      if (decryptedSteps.length === 0) {
        decryptedSteps = templatePayload.steps || [
          { id: 999, step_order: 1, instruction: '지시에 따라 준비하세요.', requires_photo_auth: false }
        ];
      }

      // 추가 안내 항목 복호화 조회
      let penaltyPayload = templatePayload.penalty || { title: '추가 안내', description: '지정된 항목을 확인하세요.' };
      try {
        const { data: pData } = await supabase
          .from(tbl.penalty)
          .select('*')
          .eq('mission_id', currentMissionId)
          .maybeSingle();

        if (pData) {
          penaltyPayload = {
            title: decryptSecret(pData.title),
            description: decryptSecret(pData.description)
          };
        }
      } catch (e) {}

      setSession(sessionData);
      setMissionData({
        ...templatePayload,
        title: decryptSecret(templatePayload.title),
        space: decryptSecret(templatePayload.space),
        leader_guide: decryptSecret(templatePayload.leader_guide),
        partner_mission: decryptSecret(templatePayload.partner_mission),
        time_limit_sec: templatePayload.time_limit_sec || 120,
        penalty: penaltyPayload
      });

      setSteps(decryptedSteps);

      if (forceOpen || !manuallyDismissedAtRef.current) {
        setShowModal(true);
        requestWakeLock();
      }

      if (sessionData.step_status === 'reading' || sessionData.step_status === 'idle') {
        reportStatusToOwner('read');
      } else if (sessionData.step_status === 'acting') {
        setIsAccepted(true);
      }
    } catch (e) {
      console.error("[StatusOverlay] Sync Error:", e);
    }
  }, [isPartner, reportStatusToOwner, fallbackTemplates, tbl.missionSession, tbl.missionTemplates, tbl.missionSteps, tbl.penalty, lk.primary]);

  // 실시간 수신 및 이벤트 동기화
  useEffect(() => {
    if (!isPartner) return;

    fetchSessionData();

    const handleTriggerEvent = () => {
      manuallyDismissedAtRef.current = null;
      fetchSessionData(true);
    };
    window.addEventListener('gtc_sys_open_overlay', handleTriggerEvent);

    const pollingTimer = setInterval(() => fetchSessionData(false), 2500);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchSessionData(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);

    const subChannel = supabase.channel('gtc_overlay_stream')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: tbl.missionSession 
      }, (payload) => {
        if (payload.eventType === 'DELETE' || (payload.new && payload.new.is_active === false)) {
          setShowModal(false);
          setPanicMode(false);
          setSession(null);
          setIsAccepted(false);
          setTimeLeft(null);
          lastSessionTimestampRef.current = null;
          manuallyDismissedAtRef.current = null;
          releaseWakeLock();
        } else {
          manuallyDismissedAtRef.current = null;
          fetchSessionData(true);
        }
      }).subscribe();

    return () => {
      window.removeEventListener('gtc_sys_open_overlay', handleTriggerEvent);
      clearInterval(pollingTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
      supabase.removeChannel(subChannel);
      releaseWakeLock();
    };
  }, [isPartner, fetchSessionData, tbl.missionSession]);

  // 카운트다운 타이머
  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && session?.step_status !== 'completed' && session?.step_status !== 'failed') {
      if (timeLeft <= 10 && navigator.vibrate) {
        try { navigator.vibrate(80); } catch (e) {}
      }
      timerRef.current = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0 && session?.step_status !== 'completed' && session?.step_status !== 'failed') {
      handleTimeOver();
    }
    return () => clearTimeout(timerRef.current);
  }, [timeLeft, session]);

  const handleTimeOver = async () => {
    if (!session || session.step_status === 'failed') return;
    try {
      await supabase
        .from(tbl.missionSession)
        .update({ step_status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', 1);

      if (navigator.vibrate) {
        try { navigator.vibrate([300, 100, 300, 100, 500]); } catch (e) {}
      }
    } catch (e) {}
  };

  const handleAcceptMission = async () => {
    setIsAccepted(true);
    const limit = missionData?.time_limit_sec || 120;
    setTimeLeft(limit);

    reportStatusToOwner('acting', selectedQuickReply || '항목을 확인하고 진행을 시작했습니다.');

    if (supabase) {
      await supabase.from(tbl.missionSession).update({
        step_status: 'acting',
        updated_at: new Date().toISOString()
      }).eq('id', 1);
    }

    if (navigator.vibrate) {
      try { navigator.vibrate([120, 80, 250, 80, 400]); } catch (e) {}
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !session) return;

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `auth_${Date.now()}_step${session.current_step_order}.${fileExt}`;

      let uploadRes = await supabase.storage.from(bkt.auth).upload(fileName, file, { upsert: true });
      let bucketName = bkt.auth;

      if (uploadRes.error) {
        uploadRes = await supabase.storage.from(bkt.mission).upload(fileName, file, { upsert: true });
        bucketName = bkt.mission;
      }
      if (uploadRes.error) {
        uploadRes = await supabase.storage.from(bkt.chat).upload(fileName, file, { upsert: true });
        bucketName = bkt.chat;
      }
      if (uploadRes.error) throw uploadRes.error;

      const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(fileName);

      await supabase.from(tbl.missionSession).update({
        step_status: 'pending_approval',
        auth_photo_url: encryptSecret(publicUrl),
        updated_at: new Date().toISOString()
      }).eq('id', 1);

      reportStatusToOwner('pending_approval', '첨부 이미지를 전송했습니다.');
    } catch (err) {
      alert("파일 업로드에 실패했습니다. 다시 시도해 주세요: " + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleNextStepWithoutAuth = async () => {
    if (!session || !steps) return;
    const isLastStep = session.current_step_order >= steps.length;

    await supabase.from(tbl.missionSession).update({
      step_status: isLastStep ? 'completed' : 'acting',
      current_step_order: isLastStep ? session.current_step_order : session.current_step_order + 1,
      updated_at: new Date().toISOString()
    }).eq('id', 1);
  };

  const handleSendQuickReply = (replyText) => {
    setSelectedQuickReply(replyText);
    reportStatusToOwner(isAccepted ? 'acting' : 'read', replyText);
    if (navigator.vibrate) {
      try { navigator.vibrate(50); } catch (e) {}
    }
  };

  if (!isPartner || !showModal || !session || !missionData) {
    return null;
  }

  const isPrimaryLeader = missionData.leader_type === lk.primary;
  const currentStep = steps.find(s => s.step_order === session.current_step_order) || steps[0];
  const isFailed = session.step_status === 'failed';
  const isCompleted = session.step_status === 'completed';
  const isPending = session.step_status === 'pending_approval';

  if (panicMode) {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-2xl select-none animate-fade-in font-sans text-xs">
        <div className="w-full max-w-[380px] rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 text-zinc-800 dark:text-zinc-200 shadow-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1.5">
              <span>📖</span> 오늘의 말씀 묵상 일지
            </span>
            <button
              onClick={() => setPanicMode(false)}
              className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-500 font-mono text-[10px] cursor-pointer"
            >
              확인 (복귀)
            </button>
          </div>

          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 space-y-1">
            <span className="font-bold text-[11px] text-emerald-800 dark:text-emerald-300 block">
              시편 23편 1-2절
            </span>
            <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              "여호와는 나의 목자시니 내게 부족함이 없으리로다 그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다"
            </p>
          </div>

          <button
            onClick={() => {
              setPanicMode(false);
              manuallyDismissedAtRef.current = Date.now();
              setShowModal(false);
              releaseWakeLock();
            }}
            className="w-full py-2.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 rounded-xl font-bold text-xs cursor-pointer"
          >
            묵상 닫기
          </button>
        </div>
      </div>
    );
  }

  if (isFailed) {
    const penalty = missionData.penalty;
    return (
      <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-6 bg-red-950/95 backdrop-blur-3xl animate-fade-in select-none">
        <h1 className="text-4xl font-black text-red-500 mb-2 animate-pulse">TIME OVER</h1>
        <p className="text-red-300 font-bold mb-8">제한 시간 초과 · 재확인 필요</p>
        
        <div className="w-full max-w-sm bg-black/70 border border-red-600/60 rounded-2xl p-6 shadow-[0_0_50px_rgba(220,38,38,0.5)]">
          <h2 className="text-red-400 font-black text-lg mb-3">추가 확인 안내</h2>
          {penalty && (penalty.title || penalty.description) ? (
            <>
              <p className="text-white font-bold text-base bg-red-900/50 p-3 rounded-xl border border-red-500/40 mb-3">
                {penalty.title}
              </p>
              <p className="text-red-200 leading-relaxed text-sm whitespace-pre-wrap">
                {penalty.description}
              </p>
            </>
          ) : (
            <p className="text-red-200 text-sm leading-relaxed">
              추가 안내를 확인해 주세요.
            </p>
          )}
          <button
            onClick={() => {
              manuallyDismissedAtRef.current = Date.now();
              setShowModal(false);
              releaseWakeLock();
            }}
            className="w-full mt-5 py-3 bg-red-700 hover:bg-red-600 text-white font-black rounded-xl text-xs cursor-pointer"
          >
            확인 및 창 닫기
          </button>
        </div>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-6 bg-emerald-950/95 backdrop-blur-3xl animate-fade-in select-none">
        <h1 className="text-4xl font-black text-emerald-400 mb-2">COMPLETE</h1>
        <p className="text-emerald-200 font-bold mb-8">모든 단계 확인 완료</p>
        <button 
          onClick={() => {
            manuallyDismissedAtRef.current = Date.now();
            setShowModal(false);
            releaseWakeLock();
          }} 
          className="px-8 py-3.5 bg-emerald-600 text-white font-black rounded-xl hover:bg-emerald-500 shadow-lg cursor-pointer"
        >
          창 닫기
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl animate-fade-in select-none font-sans text-xs">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[90vw] max-w-[420px] h-[300px] rounded-full bg-rose-600/25 blur-[100px] animate-pulse" />
      </div>

      <div className="relative w-full max-w-[410px] h-[88dvh] max-h-[760px] rounded-[28px] bg-gradient-to-b from-[#160408] via-[#0A0204] to-[#050102] border-2 border-rose-600 shadow-[0_0_60px_rgba(244,63,94,0.6)] flex flex-col gap-3.5 animate-fade-in-up overflow-hidden">
        
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between border-b border-rose-900/60 pb-3 p-6 shrink-0 bg-black/50 z-20">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono text-rose-500 font-bold tracking-widest uppercase mb-1">
              STEP {session.current_step_order} / {steps.length || 1}
            </span>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
              <span className="text-[14px] font-mono font-black tracking-widest text-rose-400 uppercase truncate max-w-[200px]">
                {isPrimaryLeader ? `${ownerName} 안내` : `${targetName} 안내`}
              </span>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPanicMode(true)}
                className="px-2 py-0.5 rounded-lg bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 font-bold text-[10px] cursor-pointer hover:bg-emerald-900"
                title="묵상 보기 전환"
              >
                묵상보기
              </button>
              <button
                onClick={() => {
                  manuallyDismissedAtRef.current = Date.now();
                  setShowModal(false);
                }}
                className="px-2 py-0.5 rounded-lg bg-white/10 text-zinc-300 font-bold text-[10px] cursor-pointer"
                title="잠시 창 접어두기"
              >
                _ 접기
              </button>
            </div>
            {timeLeft !== null && (
              <span className={`font-mono font-black text-[11px] px-2 py-0.5 rounded ${timeLeft <= 10 ? 'bg-red-600 text-white animate-pulse' : 'bg-zinc-900 text-rose-400'}`}>
                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </span>
            )}
          </div>
        </div>

        {/* 미션 카드 본문 영역 */}
        <div className="flex-1 relative overflow-y-auto hide-scrollbar flex flex-col px-6 pb-6">
          <div className="space-y-4 pb-20">
            <div className="space-y-1 mt-2">
              <h3 className="text-[18px] font-black text-white leading-tight break-keep">
                {missionData.title}
              </h3>
              <div className="flex items-center gap-1.5 pt-0.5">
                <span className="px-2 py-0.5 rounded-md bg-rose-950/90 border border-rose-600/60 text-rose-300 font-mono text-[10.5px] font-bold">
                  📍 {missionData.space}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-zinc-300 font-mono text-[10px]">
                  ⏳ 제한시간 {missionData.time_limit_sec}초
                </span>
              </div>
            </div>

            {missionData.reference_image_url && (
              <img src={missionData.reference_image_url} alt="가이드" className="w-full rounded-2xl border border-white/10 shadow-lg object-contain bg-zinc-900" />
            )}

            {currentStep && (
              <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 shadow-md">
                <span className="text-[10px] text-rose-400 font-black mb-1 block">현재 단계 지시사항</span>
                <p className="text-white text-[14px] leading-relaxed whitespace-pre-wrap font-bold">{currentStep.instruction}</p>
              </div>
            )}

            <div className="space-y-2.5 py-1">
              <div className="p-3.5 rounded-2xl bg-rose-950/50 border border-rose-500/60 shadow-inner">
                <span className="text-[10.5px] font-black text-rose-300 font-mono tracking-wider block mb-1">
                  {isPrimaryLeader ? `${targetName} 항목` : `${targetName} 가이드`}
                </span>
                <p className="text-[13px] text-rose-100 font-black leading-relaxed whitespace-pre-wrap break-keep">
                  {isPrimaryLeader ? missionData.partner_mission : missionData.leader_guide}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-black/70 border border-white/15">
                <span className="text-[10.5px] font-black text-zinc-400 font-mono tracking-wider block mb-1">
                  {isPrimaryLeader ? `${ownerName} 가이드` : `${ownerName} 항목`}
                </span>
                <p className="text-[12px] text-zinc-300 leading-relaxed whitespace-pre-wrap break-keep">
                  {isPrimaryLeader ? missionData.leader_guide : missionData.partner_mission}
                </p>
              </div>
            </div>

            <div className="space-y-1 pt-3 border-t border-rose-950/80">
              <span className="text-[10px] font-mono text-zinc-400 block font-bold mb-2">
                {ownerName}에게 즉시 보낼 시그널:
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {quickReplies.map((reply) => (
                  <button
                    key={reply}
                    onClick={() => handleSendQuickReply(reply)}
                    className={`py-2 px-2 rounded-xl text-[10.5px] font-bold border transition-all text-center truncate cursor-pointer ${
                      selectedQuickReply === reply
                        ? 'bg-rose-600 text-white border-rose-400 shadow-sm'
                        : 'bg-black/60 border-white/10 text-zinc-400 hover:text-white hover:border-rose-900'
                    }`}
                  >
                    {reply}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 하단 제어 버튼 */}
        <div className="p-4 pb-[max(16px,env(safe-area-inset-bottom))] bg-black border-t border-white/10 shrink-0 flex items-center justify-between z-20">
          {!isAccepted ? (
            <button
              onClick={handleAcceptMission}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:opacity-90 text-white font-black text-[14px] shadow-[0_0_25px_rgba(244,63,94,0.6)] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              확인 및 진행 시작
            </button>
          ) : isPending ? (
            <div className="w-full py-3.5 text-center bg-amber-950/50 border border-amber-600/50 rounded-2xl text-amber-400 font-bold animate-pulse text-sm">
              {ownerName} 인증샷 컨펌 대기 중...
            </div>
          ) : currentStep?.requires_photo_auth ? (
            <label className="w-full py-4 flex items-center justify-center gap-2 rounded-2xl font-black text-sm transition-all bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(225,29,72,0.6)] cursor-pointer active:scale-95">
              <IconCamera />
              {isUploading ? '암호화 전송 중...' : '사진 첨부 및 전송'}
              <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" disabled={isUploading} onChange={handlePhotoUpload} />
            </label>
          ) : (
            <button 
              onClick={handleNextStepWithoutAuth} 
              className="w-full py-4 rounded-2xl font-black text-sm transition-all cursor-pointer bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(225,29,72,0.6)] active:scale-95"
            >
              현재 단계 완료
            </button>
          )}
        </div>

      </div>
    </div>
  );
}