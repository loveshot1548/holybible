// src/components/sys/PresetManager.js
// 서버 검증 세션(owner) 전용 프리셋 관리 패널
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import {
  usePrivateVault,
  encVault as encryptSecret,
  decVault as decryptSecret,
  fetchEncryptedPreset
} from '../../lib/privateVault';

const LOCAL_STORAGE_KEY = 'gtc_cfg_presets_v4';

// Supabase UUID(RFC 4122) 100% 규격 자동 변환 헬퍼
const toValidUUID = (rawId) => {
  if (!rawId) return '00000000-0000-4000-a000-000000000001';
  const str = String(rawId).trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)) {
    return str;
  }
  const hexNum = Number(str.replace(/[^0-9]/g, '')) || 1;
  const padded = hexNum.toString(16).padStart(12, '0');
  return `00000000-0000-4000-a000-${padded}`;
};

const mergeWithDefaults = (loadedList, baseDefaults = []) => {
  const map = new Map();
  (Array.isArray(baseDefaults) ? baseDefaults : []).forEach(t => map.set(t.id, { ...t }));

  if (Array.isArray(loadedList) && loadedList.length > 0) {
    loadedList.forEach(item => {
      if (!item || !item.id) return;
      const existing = map.get(item.id) || {};
      map.set(item.id, {
        ...existing,
        ...item,
        uuid: item.uuid || existing.uuid || toValidUUID(item.id),
        leader_guide: item.leader_guide || existing.leader_guide || '',
        partner_mission: item.partner_mission || existing.partner_mission || '',
        steps: (item.steps && item.steps.length > 0) ? item.steps : existing.steps || [],
        penalty: (item.penalty && item.penalty.title) ? item.penalty : existing.penalty || { title: '', description: '' }
      });
    });
  }

  return Array.from(map.values()).sort((a, b) => a.id - b.id);
};

export default function PresetManager() {
  const vault = usePrivateVault();
  const manifest = vault.manifest;
  const tbl = manifest?.tables || {};
  const sk = manifest?.syncKeys || {};
  const bkt = manifest?.buckets || {};
  const lk = manifest?.leaderKeys || {};
  const isOwner = Boolean(vault.authorized && vault.role === 'owner' && manifest);
  const ownerName = vault.ownerName || 'ADMIN';
  const targetName = vault.targetName || 'USER';
  const currentUserName = vault.userName || ownerName;

  const [activeLeaderTab, setActiveLeaderTab] = useState('primary');
  const [defaultTemplates, setDefaultTemplates] = useState([]);
  const [roulettePools, setRoulettePools] = useState({});
  const [instantCmdPresets, setInstantCmdPresets] = useState({});

  const [missions, setMissions] = useState(() => {
    try {
      const encryptedSaved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (encryptedSaved) {
        const decryptedStr = decryptSecret(encryptedSaved);
        if (decryptedStr) {
          const parsed = JSON.parse(decryptedStr);
          if (Array.isArray(parsed)) return parsed;
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // 서버 검증 owner 세션에서만 암호화된 20종 기본 템플릿·룰렛·즉석명령 복호화 로드
  useEffect(() => {
    if (!isOwner) return;
    let alive = true;
    fetchEncryptedPreset(sk.positionPresets, null).then((presets) => {
      if (!alive || !presets) return;
      const baseList = Array.isArray(presets.templates) ? presets.templates : [];
      setDefaultTemplates(baseList);
      if (presets.roulettePools) setRoulettePools(presets.roulettePools);
      if (presets.instantCommands) setInstantCmdPresets(presets.instantCommands);
      setMissions((prev) => mergeWithDefaults(prev, baseList));
    });
    return () => { alive = false; };
  }, [isOwner, sk.positionPresets]);

  const resolvedLeaderKey = activeLeaderTab === 'primary' ? (lk.primary || 'primary') : (lk.secondary || 'secondary');
  const [selectedMissionId, setSelectedMissionId] = useState(1);

  // 폼 편집 상태 (모든 항목 실시간 수정 가능)
  const [editTitle, setEditTitle] = useState('');
  const [editSpace, setEditSpace] = useState('');
  const [editLeaderGuide, setEditLeaderGuide] = useState('');
  const [editPartnerMission, setEditPartnerMission] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editTimeLimit, setEditTimeLimit] = useState(120);
  const [editSteps, setEditSteps] = useState([{ id: Date.now(), step_order: 1, instruction: '', requires_photo_auth: false }]);
  const [editPenalty, setEditPenalty] = useState({ title: '', description: '' });
  const [customInstantCommand, setCustomInstantCommand] = useState('');

  const [isMissionActiveOnPartnerPhone, setIsMissionActiveOnPartnerPhone] = useState(false);
  const [testPreviewActive, setTestPreviewActive] = useState(false);

  const [panicMode, setPanicMode] = useState(false);
  const [missionTtlHours, setMissionTtlHours] = useState(3);
  const [partnerStatus, setPartnerStatus] = useState('unread');
  const [partnerAuthPhoto, setPartnerAuthPhoto] = useState(null);
  const [inspectPhotoModal, setInspectPhotoModal] = useState(false);
  const [rouletteResultBanner, setRouletteResultBanner] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setPanicMode(prev => !prev);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const syncFormToMission = useCallback((missionId, missionList) => {
    const target = missionList.find(m => m.id === missionId);
    if (target) {
      setEditTitle(target.title || '');
      setEditSpace(target.space || '');
      setEditLeaderGuide(target.leader_guide || '');
      setEditPartnerMission(target.partner_mission || '');
      setEditImageUrl(target.reference_image_url || '');
      setEditTimeLimit(target.time_limit_sec || 120);
      setEditSteps(
        target.steps && target.steps.length > 0
          ? target.steps.map((s, idx) => ({ ...s, step_order: idx + 1 }))
          : [{ id: Date.now(), step_order: 1, instruction: '', requires_photo_auth: false }]
      );
      setEditPenalty(target.penalty || { title: '', description: '' });
    }
  }, []);

  useEffect(() => {
    syncFormToMission(selectedMissionId, missions);
  }, [selectedMissionId, missions, syncFormToMission]);

  const saveEncryptedLocal = (data) => {
    localStorage.setItem(LOCAL_STORAGE_KEY, encryptSecret(JSON.stringify(data)));
  };

  const fetchTemplates = useCallback(async () => {
    if (!supabase || !tbl.missionSession) return;
    try {
      const { data: sessionData } = await supabase
        .from(tbl.missionSession)
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (sessionData) {
        if (sessionData.expires_at && new Date(sessionData.expires_at) < new Date()) {
          setIsMissionActiveOnPartnerPhone(false);
        } else {
          setIsMissionActiveOnPartnerPhone(!!sessionData.is_active);
          setPartnerStatus(sessionData.step_status || 'unread');
          setPartnerAuthPhoto(sessionData.auth_photo_url ? decryptSecret(sessionData.auth_photo_url) : null);
        }
      }
    } catch (e) {}
  }, [tbl.missionSession]);

  useEffect(() => {
    fetchTemplates();
    if (!supabase || !tbl.missionSession) return;

    const channel = supabase.channel('gtc_preset_stream')
      .on('postgres_changes', { event: '*', schema: 'public', table: tbl.missionSession }, (payload) => {
        if (payload.new) {
          setIsMissionActiveOnPartnerPhone(!!payload.new.is_active);
          if (payload.new.step_status) {
            setPartnerStatus(payload.new.step_status);
          }
          setPartnerAuthPhoto(payload.new.auth_photo_url ? decryptSecret(payload.new.auth_photo_url) : null);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTemplates, tbl.missionSession]);

  // 랜덤 조합 생성기 (DB 복호화 풀 기반)
  const handleSpinRandomPreset = () => {
    const isPrimary = activeLeaderTab === 'primary';
    const prefix = isPrimary ? lk.primary : lk.secondary;
    const poolKeys = Object.keys(roulettePools || {});
    const places = roulettePools.places || [];
    const poseKey = poolKeys.find((k) => k.startsWith(prefix) && k.endsWith('Poses'));
    const ruleKey = poolKeys.find((k) => k.startsWith(prefix) && k.endsWith('es') && k !== poseKey && !k.endsWith('ties'));
    const extraKey = poolKeys.find((k) => k.startsWith(prefix) && k.endsWith('ties'));
    const posePool = (poseKey && roulettePools[poseKey]) || [];
    const rulePool = (ruleKey && roulettePools[ruleKey]) || [];
    const extraPool = (extraKey && roulettePools[extraKey]) || [];
    if (!places.length || !posePool.length || !rulePool.length || !extraPool.length) {
      return alert('프리셋을 불러오는 중입니다. 잠시 후 다시 시도하세요.');
    }

    const randPlace = places[Math.floor(Math.random() * places.length)];
    const randPose = posePool[Math.floor(Math.random() * posePool.length)];
    const randRule = rulePool[Math.floor(Math.random() * rulePool.length)];
    const randExtra = extraPool[Math.floor(Math.random() * extraPool.length)];

    const generatedTitle = isPrimary
      ? `[${ownerName} 랜덤] ${randPlace}`
      : `[${targetName} 랜덤] ${randPlace}`;

    setEditTitle(generatedTitle);
    setEditSpace(randPlace);
    setEditLeaderGuide(`[장소: ${randPlace}] ${randPose}`);
    setEditPartnerMission(`[핵심 수칙] ${randRule}`);
    setEditSteps([
      { id: Date.now() + 1, step_order: 1, instruction: `${randPlace}에서 '${randPose}' 상태를 준비한다.`, requires_photo_auth: false },
      { id: Date.now() + 2, step_order: 2, instruction: `수칙(${randRule})을 지키며 사진을 전송한다.`, requires_photo_auth: true }
    ]);
    setEditPenalty({ title: randExtra.title, description: randExtra.desc });
    setRouletteResultBanner({ place: randPlace, pose: randPose, rule: randRule });

    if (navigator.vibrate) {
      try { navigator.vibrate([80, 60, 140]); } catch (_) {}
    }
  };

  // 실시간 퀵 메시지 발송기
  const handleSendQuickSignal = async (commandMsg) => {
    const trimmed = (commandMsg || '').trim();
    if (!trimmed) return alert('전송할 문구를 입력하거나 선택해주세요.');
    if (!supabase) return;
    try {
      await supabase.from('private_sync_store').upsert([{
        key: sk.pulse,
        payload: encryptSecret(JSON.stringify({
          sender: currentUserName,
          message: `[실시간 알림] ${trimmed}`,
          temp: 40.5,
          timestamp: Date.now()
        }))
      }], { onConflict: 'key' });
      if (navigator.vibrate) try { navigator.vibrate([100, 80, 150]); } catch (_) {}
      setCustomInstantCommand('');
      alert(`상대방 화면에 [${trimmed}] 알림이 전송되었습니다.`);
    } catch (_) {}
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `mission_${Date.now()}.${fileExt}`;
      const { error } = await supabase.storage.from(bkt.mission).upload(fileName, file);
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from(bkt.mission).getPublicUrl(fileName);
      setEditImageUrl(publicUrl);
    } catch (err) { alert('이미지 업로드에 실패했습니다: ' + err.message); }
  };

  const handleSaveMission = async () => {
    if (!editTitle.trim()) return alert('제목을 입력해주세요.');

    const targetUUID = toValidUUID(selectedMissionId);

    const updated = missions.map(m => {
      if (m.id === selectedMissionId) {
        return {
          ...m,
          uuid: m.uuid || targetUUID,
          leader_type: resolvedLeaderKey,
          title: editTitle.trim(),
          space: editSpace.trim(),
          leader_guide: editLeaderGuide.trim(),
          partner_mission: editPartnerMission.trim(),
          reference_image_url: editImageUrl,
          time_limit_sec: editTimeLimit,
          steps: editSteps.map((s, idx) => ({ ...s, step_order: idx + 1 })),
          penalty: editPenalty
        };
      }
      return m;
    });

    setMissions(updated);
    saveEncryptedLocal(updated);

    if (supabase) {
      try {
        const payload = {
          id: selectedMissionId,
          leader_type: resolvedLeaderKey,
          title: encryptSecret(editTitle.trim()),
          space: encryptSecret(editSpace.trim()),
          leader_guide: encryptSecret(editLeaderGuide.trim()),
          partner_mission: encryptSecret(editPartnerMission.trim()),
          reference_image_url: editImageUrl,
          time_limit_sec: editTimeLimit
        };

        await supabase.from(tbl.missionTemplates).upsert([payload], { onConflict: 'id' });

        await supabase.from(tbl.missionSteps).delete().eq('mission_id', selectedMissionId);
        const stepsPayload = editSteps.map((s, i) => ({
          mission_id: selectedMissionId,
          step_order: i + 1,
          instruction: encryptSecret(s.instruction),
          requires_photo_auth: !!s.requires_photo_auth
        }));
        await supabase.from(tbl.missionSteps).insert(stepsPayload);

        if (editPenalty.title) {
          await supabase.from(tbl.penalty).delete().eq('mission_id', selectedMissionId);
          await supabase.from(tbl.penalty).insert([{
            mission_id: selectedMissionId,
            title: encryptSecret(editPenalty.title),
            description: encryptSecret(editPenalty.description)
          }]);
        }
      } catch (e) {}
    }

    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    alert('수정사항이 암호화 저장되었습니다.');
  };

  const handleCreateNewMission = async () => {
    const newId = Date.now();
    const isPrimaryLead = activeLeaderTab === 'primary';
    const newMission = {
      id: newId,
      uuid: toValidUUID(newId),
      leader_type: resolvedLeaderKey,
      title: isPrimaryLead ? `${ownerName} 신규 프리셋` : `${targetName} 신규 프리셋`,
      space: '기본',
      leader_guide: '',
      partner_mission: '',
      reference_image_url: '',
      time_limit_sec: 120,
      steps: [{ id: Date.now(), step_order: 1, instruction: '지정된 항목을 확인합니다.', requires_photo_auth: true }],
      penalty: { title: '시간 초과 안내', description: '' }
    };

    const nextMissions = [...missions, newMission];
    setMissions(nextMissions);
    setSelectedMissionId(newId);
    saveEncryptedLocal(nextMissions);
  };

  const handleDuplicateMission = async (sourceMission) => {
    const newId = Date.now();
    const duplicated = {
      ...sourceMission,
      id: newId,
      uuid: toValidUUID(newId),
      title: `${sourceMission.title} (복제)`
    };

    const nextMissions = [...missions, duplicated];
    setMissions(nextMissions);
    setSelectedMissionId(newId);
    saveEncryptedLocal(nextMissions);
    alert('항목이 복제되었습니다.');
  };

  // 현재 선택된 미션 1개만 기본값으로 되돌리기
  const handleResetSingleMission = () => {
    const defaultTarget = defaultTemplates.find(t => t.id === selectedMissionId);
    if (!defaultTarget) {
      return alert('사용자 추가 항목입니다. 기본 20종만 개별 복원이 가능합니다.');
    }
    if (!window.confirm(`[${defaultTarget.title}] 미션을 기본값으로 되돌리시겠습니까?`)) return;
    const updated = missions.map(m => (m.id === selectedMissionId ? { ...defaultTarget } : m));
    setMissions(updated);
    saveEncryptedLocal(updated);
    syncFormToMission(selectedMissionId, updated);
  };

  const handleResetToDefaultTemplates = async () => {
    if (!window.confirm('20종 기본 템플릿 원문을 DB 및 로컬에 다시 동기화하시겠습니까?')) return;
    setMissions(defaultTemplates);
    saveEncryptedLocal(defaultTemplates);
    const nextId = activeLeaderTab === 'primary' ? 1 : 101;
    setSelectedMissionId(nextId);
    syncFormToMission(nextId, defaultTemplates);

    if (supabase) {
      try {
        for (const t of defaultTemplates) {
          await supabase.from(tbl.missionTemplates).upsert([{
            id: t.id,
            leader_type: t.leader_type,
            title: encryptSecret(t.title),
            space: encryptSecret(t.space),
            leader_guide: encryptSecret(t.leader_guide),
            partner_mission: encryptSecret(t.partner_mission),
            reference_image_url: t.reference_image_url || '',
            time_limit_sec: t.time_limit_sec || 120
          }], { onConflict: 'id' });

          if (t.steps && t.steps.length > 0) {
            await supabase.from(tbl.missionSteps).delete().eq('mission_id', t.id);
            await supabase.from(tbl.missionSteps).insert(
              t.steps.map((s, i) => ({
                mission_id: t.id,
                step_order: i + 1,
                instruction: encryptSecret(s.instruction),
                requires_photo_auth: !!s.requires_photo_auth
              }))
            );
          }

          if (t.penalty && t.penalty.title) {
            await supabase.from(tbl.penalty).delete().eq('mission_id', t.id);
            await supabase.from(tbl.penalty).insert([{
              mission_id: t.id,
              title: encryptSecret(t.penalty.title),
              description: encryptSecret(t.penalty.description)
            }]);
          }
        }
      } catch (e) {
        console.error('기본 템플릿 DB 복원 오류:', e);
      }
    }
    alert('기본 20종 프리셋이 DB와 로컬에 동기화되었습니다.');
  };

  const handleDeleteMission = async (idToDelete) => {
    if (!window.confirm('이 프리셋을 삭제하시겠습니까?')) return;
    const filtered = missions.filter(m => m.id !== idToDelete);
    const finalMissions = filtered.length > 0 ? filtered : defaultTemplates;
    setMissions(finalMissions);
    saveEncryptedLocal(finalMissions);

    const nextCandidates = finalMissions.filter(m => m.leader_type === resolvedLeaderKey);
    if (nextCandidates.length > 0) {
      setSelectedMissionId(nextCandidates[0].id);
    }
  };

  // 스텝 삭제 헬퍼
  const handleRemoveStep = (idxToRemove) => {
    if (editSteps.length <= 1) return alert('최소 1개의 수행 스텝이 필요합니다.');
    const nextSteps = editSteps
      .filter((_, idx) => idx !== idxToRemove)
      .map((s, i) => ({ ...s, step_order: i + 1 }));
    setEditSteps(nextSteps);
  };

  const handleToggleDispatch = async () => {
    const nextStatus = !isMissionActiveOnPartnerPhone;
    const targetMission = {
      id: selectedMissionId,
      uuid: toValidUUID(selectedMissionId),
      leader_type: resolvedLeaderKey,
      title: editTitle.trim() || '프리셋 알림',
      space: editSpace.trim() || '기본',
      leader_guide: editLeaderGuide.trim(),
      partner_mission: editPartnerMission.trim(),
      reference_image_url: editImageUrl,
      time_limit_sec: editTimeLimit || 120,
      steps: editSteps.map((s, idx) => ({ ...s, step_order: idx + 1 })),
      penalty: editPenalty
    };

    // 발령 시 현재 폼에서 수정한 내용도 로컬에 자동 저장
    const updatedList = missions.map(m => (m.id === selectedMissionId ? targetMission : m));
    setMissions(updatedList);
    saveEncryptedLocal(updatedList);

    setIsMissionActiveOnPartnerPhone(nextStatus);

    const validUUID = toValidUUID(targetMission.uuid || targetMission.id);
    const expiresAt = nextStatus && missionTtlHours > 0
      ? new Date(Date.now() + missionTtlHours * 60 * 60 * 1000).toISOString()
      : null;

    if (navigator.vibrate) {
      try { navigator.vibrate([100, 50, 150]); } catch (e) {}
    }

    if (supabase) {
      try {
        if (nextStatus && targetMission) {
          await supabase.from(tbl.missionTemplates).upsert([{
            id: targetMission.id,
            leader_type: targetMission.leader_type || resolvedLeaderKey,
            title: encryptSecret(targetMission.title),
            space: encryptSecret(targetMission.space),
            leader_guide: encryptSecret(targetMission.leader_guide),
            partner_mission: encryptSecret(targetMission.partner_mission),
            reference_image_url: targetMission.reference_image_url || '',
            time_limit_sec: targetMission.time_limit_sec || 120
          }], { onConflict: 'id' });

          if (targetMission.steps && targetMission.steps.length > 0) {
            await supabase.from(tbl.missionSteps).delete().eq('mission_id', targetMission.id);
            const stepsPayload = targetMission.steps.map((s, i) => ({
              mission_id: targetMission.id,
              step_order: i + 1,
              instruction: encryptSecret(s.instruction),
              requires_photo_auth: !!s.requires_photo_auth
            }));
            await supabase.from(tbl.missionSteps).insert(stepsPayload);
          }

          if (targetMission.penalty && targetMission.penalty.title) {
            await supabase.from(tbl.penalty).delete().eq('mission_id', targetMission.id);
            await supabase.from(tbl.penalty).insert([{
              mission_id: targetMission.id,
              title: encryptSecret(targetMission.penalty.title),
              description: encryptSecret(targetMission.penalty.description)
            }]);
          }
        }

        const sessionPayload = {
          id: 1,
          is_active: nextStatus,
          current_mission_id: nextStatus ? validUUID : null,
          step_status: nextStatus ? 'reading' : 'idle',
          current_step_order: 1,
          auth_photo_url: null,
          expires_at: expiresAt,
          updated_at: new Date().toISOString()
        };

        const { error: sessionError } = await supabase
          .from(tbl.missionSession)
          .upsert(sessionPayload, { onConflict: 'id' });

        if (!nextStatus) {
          if (tbl.missionStatus) {
            try {
              await supabase.from(tbl.missionStatus).upsert({
                id: 1,
                partner_status: 'idle',
                partner_quick_reply: null,
                updated_at: new Date().toISOString()
              }, { onConflict: 'id' });
            } catch (_) {}
          }
          setPartnerStatus('unread');
          setPartnerAuthPhoto(null);
        }

        if (sessionError) {
          alert('발령 상태 저장 오류: ' + sessionError.message);
          setIsMissionActiveOnPartnerPhone(!nextStatus);
        } else {
          alert(nextStatus ? `[${targetMission.title}] 프리셋이 활성화되었습니다.` : `프리셋이 회수되어 ${targetName} 화면에서도 닫혔습니다.`);
        }
      } catch (e) {
        alert('상태 반영 오류: ' + e.message);
      }
    }
  };

  const handleApprovePhoto = async (isApproved) => {
    if (!supabase) return;
    try {
      const { data: session } = await supabase.from(tbl.missionSession).select('*').eq('id', 1).single();
      if (!session) return;

      const rawUuid = String(session.current_mission_id || '');
      const numericMissionId = rawUuid.startsWith('00000000-0000-4000-a000-')
        ? parseInt(rawUuid.replace('00000000-0000-4000-a000-', ''), 16)
        : Number(rawUuid) || selectedMissionId;

      const activeMissionObj = missions.find(m => m.id === numericMissionId) || missions.find(m => m.id === selectedMissionId);
      const totalStepsCount = activeMissionObj?.steps?.length || 2;

      const nextStep = (session.current_step_order || 1) + 1;
      const isLast = nextStep > totalStepsCount;

      if (isApproved && session.auth_photo_url) {
        const decUrl = decryptSecret(session.auth_photo_url);
        const fileNameMatch = decUrl.match(/\/([^/?#]+)(?:\?|#|$)/);
        if (fileNameMatch && fileNameMatch[1]) {
          const targetFile = fileNameMatch[1];
          [bkt.auth, bkt.mission, bkt.chat].filter(Boolean).forEach(bName => {
            Promise.resolve(supabase.storage.from(bName).remove([targetFile])).catch(() => {});
          });
        }
      }

      await supabase.from(tbl.missionSession).update({
        step_status: isApproved ? (isLast ? 'completed' : 'acting') : 'failed',
        current_step_order: isApproved && !isLast ? nextStep : session.current_step_order,
        auth_photo_url: isApproved ? null : session.auth_photo_url,
        updated_at: new Date().toISOString()
      }).eq('id', 1);

      if (isApproved) {
        setPartnerAuthPhoto(null);
        alert(isLast ? "모든 단계 확인이 완료되었습니다." : `Step ${session.current_step_order} 인증을 승인했습니다. 다음 단계(Step ${nextStep})로 넘어갑니다.`);
      } else {
        alert("재확인(반려) 처리되었습니다.");
      }
    } catch (e) {
      alert("승인 처리 중 오류 발생: " + e.message);
    }
  };

  const handleTabSwitch = (newTab) => {
    setActiveLeaderTab(newTab);
    const firstTarget = missions.find(m => m.leader_type === (newTab === 'primary' ? lk.primary : lk.secondary));
    if (firstTarget) {
      setSelectedMissionId(firstTarget.id);
      syncFormToMission(firstTarget.id, missions);
    }
  };

  const filteredMissions = useMemo(() => {
    return missions.filter(m => m.leader_type === resolvedLeaderKey);
  }, [missions, resolvedLeaderKey]);

  const instantCommandsList = useMemo(() => {
    return activeLeaderTab === 'primary'
      ? (instantCmdPresets[lk.primary] || [])
      : (instantCmdPresets[lk.secondary] || []);
  }, [activeLeaderTab, instantCmdPresets, lk.primary, lk.secondary]);

  // 서버 검증 owner 세션 전용 렌더링
  if (!isOwner) {
    return null;
  }

  if (panicMode) {
    return (
      <div className="w-full max-w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 text-zinc-800 dark:text-zinc-200 shadow-xl select-none font-sans text-xs box-border overflow-hidden">
        <div className="flex justify-between items-center border-b border-zinc-200 dark:border-zinc-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-base">📖</span>
            <h2 className="text-sm font-black text-zinc-900 dark:text-white">
              매일 성경 묵상 및 기도 일지
            </h2>
          </div>
          <button
            onClick={() => setPanicMode(false)}
            className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-500 text-[11px] font-mono cursor-pointer"
          >
            복귀 (ESC)
          </button>
        </div>

        <div className="space-y-3">
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-800/40">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
              [오늘의 말씀] 시편 23편 1절
            </span>
            <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              "여호와는 나의 목자시니 내게 부족함이 없으리로다."
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full bg-[#07080B] border border-rose-950/80 rounded-2xl sm:rounded-3xl p-3 sm:p-5 text-zinc-200 shadow-2xl select-none font-sans text-xs box-border overflow-x-hidden animate-fade-in">

      {/* 상단 헤더 & 발령 스위치 */}
      <div className="flex flex-col gap-3 border-b border-rose-950/60 pb-3.5 mb-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e] shrink-0 animate-ping" />
              <span className="font-mono font-black text-xs sm:text-sm text-rose-500 tracking-wider truncate">
                ENCRYPTED PRESET & SYNC MANAGER
              </span>
            </div>
            <span className="text-[10.5px] text-zinc-400 block mt-0.5">
              {ownerName} 타입 10종 & {targetName} 타입 10종 · 실시간 커스텀 편집 지원
            </span>
          </div>

          <button
            onClick={handleSpinRandomPreset}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-rose-600 to-amber-600 hover:from-fuchsia-500 hover:to-rose-500 text-white font-black text-[11.5px] shadow-[0_0_20px_rgba(225,29,72,0.5)] cursor-pointer active:scale-95 transition-all shrink-0"
          >
            🎲 {activeLeaderTab === 'primary' ? `${ownerName} 타입` : `${targetName} 타입`} 랜덤 조합 생성
          </button>
        </div>

        {/* 랜덤 주사위 결과 배너 */}
        {rouletteResultBanner && (
          <div className="p-3 rounded-xl bg-gradient-to-r from-fuchsia-950/60 via-rose-950/60 to-black border border-fuchsia-500/50 flex flex-col gap-1 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-black text-fuchsia-300">랜덤 조합이 아래 편집창에 입력되었습니다.</span>
              <button onClick={() => setRouletteResultBanner(null)} className="text-[10px] text-zinc-400 hover:text-white cursor-pointer">✕</button>
            </div>
            <p className="text-[11px] text-white font-bold">• 장소: <span className="text-amber-300">{rouletteResultBanner.place}</span> / 유형: <span className="text-rose-300">{rouletteResultBanner.pose}</span></p>
            <p className="text-[10.5px] text-fuchsia-200">• 핵심 수칙: {rouletteResultBanner.rule}</p>
          </div>
        )}

        {/* 실시간 퀵 메시지 발송 바 */}
        <div className="flex flex-col gap-1.5 bg-black/50 p-2.5 rounded-xl border border-rose-950/60">
          <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar py-0.5">
            <span className="text-[10px] font-mono font-black text-rose-400 shrink-0 mr-1">
              ⚡ {activeLeaderTab === 'primary' ? `${ownerName}➔${targetName}` : `${targetName}➔${ownerName}`} 퀵 메시지:
            </span>
            {instantCommandsList.map((cmd, cIdx) => (
              <button
                key={cIdx}
                onClick={() => handleSendQuickSignal(cmd)}
                className="px-2.5 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-600 border border-rose-500/40 text-rose-200 hover:text-white text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                "{cmd}"
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 pt-1 border-t border-white/5">
            <input
              type="text"
              value={customInstantCommand}
              onChange={(e) => setCustomInstantCommand(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendQuickSignal(customInstantCommand);
              }}
              placeholder="상대방 화면 상단에 보낼 퀵 메시지를 입력하세요..."
              className="flex-1 bg-black border border-rose-900/60 rounded-lg px-2.5 py-1 text-[11px] text-white outline-none focus:border-rose-500"
            />
            <button
              onClick={() => handleSendQuickSignal(customInstantCommand)}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] shrink-0 cursor-pointer"
            >
              즉시 발송 ⚡
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 w-full">
          <button
            onClick={() => setPanicMode(true)}
            className="py-2 px-2.5 rounded-xl border border-emerald-900/60 bg-emerald-950/40 hover:bg-emerald-900/80 text-emerald-300 font-bold text-[11px] cursor-pointer text-center truncate"
            title="묵상 화면으로 전환 (ESC)"
          >
            화면 전환 (ESC)
          </button>

          <button
            onClick={() => setTestPreviewActive(!testPreviewActive)}
            className="py-2 px-2.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-[11px] cursor-pointer text-center truncate"
          >
            {testPreviewActive ? '✕ 시뮬 닫기' : '📱 수신 화면 미리보기'}
          </button>

          <button
            onClick={handleToggleDispatch}
            className={`col-span-2 sm:col-auto flex-1 py-2.5 px-4 rounded-xl font-black text-[11.5px] transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5 ${
              isMissionActiveOnPartnerPhone
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.8)] animate-pulse'
                : 'bg-gradient-to-r from-rose-700 to-red-700 hover:from-rose-600 text-white border border-rose-500/50'
            }`}
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${isMissionActiveOnPartnerPhone ? 'bg-white' : 'bg-rose-300'}`} />
            {isMissionActiveOnPartnerPhone
              ? '활성화 중 (클릭 시 즉시 회수)'
              : `[${editTitle.slice(0, 18)}...] 활성화`}
          </button>
        </div>
      </div>

      {isMissionActiveOnPartnerPhone && (
        <div className="mb-3.5 p-4 rounded-xl border border-rose-600 bg-rose-950/20 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <span className="font-black text-rose-400 uppercase">PARTNER LIVE STATUS</span>
            <span className={`px-2 py-1 rounded font-bold ${partnerStatus === 'pending_approval' ? 'bg-amber-600 text-white animate-bounce' : 'bg-zinc-800 text-zinc-400'}`}>
              {partnerStatus === 'pending_approval' ? '첨부 사진 도착 (확인 필요)' : partnerStatus === 'completed' ? '완료됨' : partnerStatus === 'failed' ? '시간 초과 / 재확인' : '진행 중'}
            </span>
          </div>

          {partnerAuthPhoto && partnerStatus === 'pending_approval' && (
            <div className="flex flex-col gap-2">
              <img
                src={partnerAuthPhoto}
                alt="첨부 사진"
                onClick={() => setInspectPhotoModal(true)}
                className="w-full h-48 object-cover rounded-lg border border-white/20 cursor-pointer hover:opacity-90"
                title="클릭하여 확대 확인"
              />
              <span className="text-[10px] text-zinc-400 text-center">* 사진을 클릭하면 원본 크기로 확대 감상할 수 있습니다.</span>
              <div className="flex gap-2">
                <button onClick={() => handleApprovePhoto(true)} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-[0_0_15px_rgba(5,150,105,0.5)] cursor-pointer">승인 (다음 단계)</button>
                <button onClick={() => handleApprovePhoto(false)} className="flex-1 py-2 bg-red-800 hover:bg-red-700 text-white font-bold rounded-lg border border-red-500 cursor-pointer">재확인 요청</button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-[10px] mt-1 border-t border-rose-900/40 pt-2">
            <span className="text-zinc-400 font-mono">자동 만료 시간:</span>
            <select
              value={missionTtlHours}
              onChange={e => setMissionTtlHours(Number(e.target.value))}
              className="bg-black border border-rose-900/60 rounded px-1.5 py-0.5 text-rose-300 font-mono outline-none cursor-pointer"
            >
              <option value="1">1시간 후</option>
              <option value="3">3시간 후</option>
              <option value="6">6시간 후</option>
              <option value="0">무제한</option>
            </select>
          </div>
        </div>
      )}

      {inspectPhotoModal && partnerAuthPhoto && (
        <div className="fixed inset-0 z-[100000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setInspectPhotoModal(false)}>
          <div className="relative max-w-3xl max-h-[90vh] flex flex-col items-center">
            <img src={partnerAuthPhoto} alt="첨부 사진 원본" className="max-h-[80vh] w-auto rounded-xl object-contain border border-white/20" />
            <button onClick={() => setInspectPhotoModal(false)} className="mt-3 px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl text-xs cursor-pointer">
              확대창 닫기
            </button>
          </div>
        </div>
      )}

      {testPreviewActive && (
        <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/80 via-black to-slate-900 border border-rose-500/60 shadow-lg animate-fade-in box-border">
          <div className="flex items-center justify-between border-b border-rose-800/40 pb-1.5 mb-2">
            <span className="text-[10.5px] font-black text-rose-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
              실제 휴대폰 수신 화면 시뮬레이션 ({activeLeaderTab === 'primary' ? `${ownerName} 주도` : `${targetName} 주도`})
            </span>
            <span className="text-[9.5px] font-mono text-zinc-400">PREVIEW</span>
          </div>
          <h4 className="text-xs font-black text-white truncate">{editTitle || '제목 없음'}</h4>
          <span className="text-[10px] font-mono text-rose-400 block mb-2">{editSpace || '장소 미지정'}</span>
          <div className="p-2.5 bg-black/60 rounded-xl border border-white/10 space-y-1.5">
            <div>
              <span className="text-[10px] font-bold text-rose-400 block">
                {activeLeaderTab === 'primary' ? `🔥 ${ownerName} 메인 안내:` : `👑 ${targetName} 메인 안내:`}
              </span>
              <p className="text-[11px] text-zinc-200 leading-relaxed whitespace-pre-wrap">{editLeaderGuide || '내용 없음'}</p>
            </div>
            <div className="pt-1.5 border-t border-white/5">
              <span className="text-[10px] font-bold text-indigo-400 block">
                {activeLeaderTab === 'primary' ? `🙇‍♀️ ${targetName} 보조 안내:` : `🙇‍♂️ ${ownerName} 보조 안내:`}
              </span>
              <p className="text-[11px] text-zinc-300 leading-relaxed whitespace-pre-wrap">{editPartnerMission || '내용 없음'}</p>
            </div>
          </div>
        </div>
      )}

      {/* 타입 주체 탭 스위치 */}
      <div className="grid grid-cols-2 gap-1.5 mb-3 w-full">
        <button
          onClick={() => handleTabSwitch('primary')}
          className={`py-2.5 px-2 rounded-xl font-black text-[11px] sm:text-xs transition-all cursor-pointer border text-center truncate ${
            activeLeaderTab === 'primary'
              ? 'bg-rose-950 text-white border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.35)]'
              : 'bg-[#101217] text-zinc-500 border-zinc-900 hover:text-zinc-300'
          }`}
        >
          🔥 {ownerName} 프리셋 A (10종)
        </button>

        <button
          onClick={() => handleTabSwitch('secondary')}
          className={`py-2.5 px-2 rounded-xl font-black text-[11px] sm:text-xs transition-all cursor-pointer border text-center truncate ${
            activeLeaderTab === 'secondary'
              ? 'bg-fuchsia-950 text-white border-fuchsia-500 shadow-[0_0_15px_rgba(217,70,239,0.35)]'
              : 'bg-[#101217] text-zinc-500 border-zinc-900 hover:text-zinc-300'
          }`}
        >
          👑 {targetName} 프리셋 A (10종)
        </button>
      </div>

      {/* 번호 빠른 점프 바 */}
      <div className="w-full bg-[#0D1017] p-2 rounded-xl border border-white/5 mb-3 flex items-center justify-between gap-1 overflow-x-auto hide-scrollbar">
        <span className="text-[10px] font-mono text-zinc-500 font-bold shrink-0 ml-1">QUICK JUMP:</span>
        <div className="flex gap-1.5 shrink-0">
          {filteredMissions.map((m, idx) => (
            <button
              key={m.id}
              onClick={() => {
                setSelectedMissionId(m.id);
                syncFormToMission(m.id, missions);
              }}
              className={`w-8 h-8 rounded-lg font-mono font-black text-xs flex items-center justify-center transition-all cursor-pointer ${
                selectedMissionId === m.id
                  ? 'bg-rose-600 text-white shadow-md scale-105 border border-rose-400'
                  : 'bg-black/60 text-zinc-400 border border-white/5 hover:text-white'
              }`}
            >
              #{idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full box-border">
        {/* 좌측: 미션 목록 */}
        <div className="space-y-2 w-full min-w-0">
          <div className="flex justify-between items-center px-1">
            <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase">
              프리셋 목록 ({filteredMissions.length}개)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleResetToDefaultTemplates}
                className="text-[10px] text-amber-400 hover:text-white cursor-pointer underline font-bold"
                title="기본 20종 프리셋 복원"
              >
                20종 복원
              </button>
              <button
                onClick={handleCreateNewMission}
                className="text-[10px] text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
              >
                + 새 항목 추가
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[240px] sm:max-h-[540px] overflow-y-auto hide-scrollbar w-full">
            {filteredMissions.map(m => {
              const isSelected = selectedMissionId === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => {
                    setSelectedMissionId(m.id);
                    syncFormToMission(m.id, missions);
                  }}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex justify-between items-center w-full box-border ${
                    isSelected
                      ? 'bg-rose-950/60 border-rose-500 text-white shadow-md'
                      : 'bg-[#0E1015] border-zinc-900 text-zinc-400 hover:border-zinc-800'
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-1.5">
                    <span className="font-bold text-xs truncate block">{m.title}</span>
                    <span className="text-[9.5px] font-mono text-zinc-500 truncate block">{m.space || '장소 미정'}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDuplicateMission(m); }}
                      className="text-zinc-500 hover:text-white text-xs px-1 cursor-pointer"
                      title="항목 복제"
                    >
                      📋
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteMission(m.id); }}
                      className="text-zinc-500 hover:text-red-400 text-xs px-1 cursor-pointer"
                      title="삭제"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 우측: 전 항목 실시간 커스텀 편집기 */}
        <div className="md:col-span-2 bg-[#090A0E] border border-rose-950/80 rounded-2xl p-3.5 sm:p-4 flex flex-col gap-2.5 w-full min-w-0 box-border overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-[11px] font-black text-rose-400">
              선택된 프리셋 편집기 ({activeLeaderTab === 'primary' ? `${ownerName} 주도` : `${targetName} 주도`})
            </span>
            <button
              onClick={handleResetSingleMission}
              className="text-[10px] text-zinc-400 hover:text-amber-300 underline cursor-pointer"
            >
              ↺ 기본값 복원
            </button>
          </div>

          <div className="flex flex-col gap-2 p-3 bg-rose-950/20 border border-rose-900/50 rounded-xl w-full box-border">
            <div className="flex items-center justify-between">
              <span className="font-bold text-rose-400 text-[11px]">참고 이미지 (선택)</span>
              <div className="flex items-center gap-1.5">
                {editImageUrl && (
                  <button
                    onClick={() => setEditImageUrl('')}
                    className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                  >
                    사진 삭제
                  </button>
                )}
                <label className="bg-rose-900 hover:bg-rose-800 text-white px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer">
                  이미지 업로드 <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>
            {editImageUrl && (
              <img src={editImageUrl} alt="가이드" className="h-28 w-auto object-cover rounded border border-rose-500/50" />
            )}

            <div className="flex items-center justify-between mt-1 pt-2 border-t border-rose-900/30">
              <span className="font-bold text-rose-400 text-[11px]">제한시간 설정 (초)</span>
              <input
                type="number"
                value={editTimeLimit}
                onChange={e => setEditTimeLimit(Number(e.target.value))}
                className="w-24 px-2.5 py-1 bg-black border border-rose-500 text-white rounded outline-none text-right font-mono font-bold"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full min-w-0 box-border mt-1">
            <input
              type="text"
              placeholder="제목 입력..."
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full flex-1 min-w-0 px-3 py-2 rounded-xl bg-black border border-white/15 text-white text-xs font-bold outline-none focus:border-rose-500 box-border"
            />
            <input
              type="text"
              placeholder="장소 설정..."
              value={editSpace}
              onChange={(e) => setEditSpace(e.target.value)}
              className="w-full sm:w-48 shrink-0 min-w-0 px-3 py-2 rounded-xl bg-black border border-white/15 text-white text-xs outline-none focus:border-rose-500 box-border"
            />
          </div>

          <div className="flex flex-col gap-1 w-full min-w-0">
            <label className="text-[10.5px] font-black text-rose-400 font-mono tracking-tight">
              {activeLeaderTab === 'primary'
                ? `🔥 [${ownerName} 메인 항목] 메인 내용`
                : `👑 [${targetName} 메인 항목] 메인 내용`}
            </label>
            <textarea
              rows={4}
              placeholder="메인 안내 내용을 입력하세요..."
              value={editLeaderGuide}
              onChange={(e) => setEditLeaderGuide(e.target.value)}
              className="w-full min-w-0 p-2.5 rounded-xl bg-black border border-white/15 text-zinc-100 text-xs leading-relaxed outline-none resize-y focus:border-rose-500 box-border"
            />
          </div>

          <div className="flex flex-col gap-1 w-full min-w-0">
            <label className="text-[10.5px] font-black text-indigo-400 font-mono tracking-tight">
              {activeLeaderTab === 'primary'
                ? `🙇‍♀️ [${targetName} 보조 항목] 보조 내용`
                : `🙇‍♂️ [${ownerName} 보조 항목] 보조 내용`}
            </label>
            <textarea
              rows={4}
              placeholder="보조 안내 내용을 입력하세요..."
              value={editPartnerMission}
              onChange={(e) => setEditPartnerMission(e.target.value)}
              className="w-full min-w-0 p-2.5 rounded-xl bg-black border border-white/15 text-zinc-100 text-xs leading-relaxed outline-none resize-y focus:border-indigo-500 box-border"
            />
          </div>

          <div className="flex flex-col gap-2 p-3 bg-zinc-900/90 border border-zinc-700 rounded-xl w-full box-border mt-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-indigo-400 text-[11px]">단계별 체크 항목 (수정/추가/삭제)</span>
              <button
                onClick={() => setEditSteps([...editSteps, { id: Date.now(), step_order: editSteps.length + 1, instruction: '', requires_photo_auth: true }])}
                className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white font-bold text-[10px] cursor-pointer transition-colors"
              >
                + 스텝 추가
              </button>
            </div>

            {editSteps.map((step, idx) => (
              <div key={step.id || idx} className="flex flex-col gap-1.5 p-2.5 bg-black rounded-lg border border-white/10">
                <div className="flex justify-between items-center">
                  <span className="text-rose-400 font-mono font-black text-[10.5px]">STEP {idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1 text-[10px] text-amber-300 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!step.requires_photo_auth}
                        onChange={e => {
                          const newSteps = [...editSteps];
                          newSteps[idx].requires_photo_auth = e.target.checked;
                          setEditSteps(newSteps);
                        }}
                      /> 사진 첨부 필수
                    </label>
                    {editSteps.length > 1 && (
                      <button
                        onClick={() => handleRemoveStep(idx)}
                        className="text-[10px] text-zinc-500 hover:text-red-400 font-bold cursor-pointer"
                      >
                        삭제 ✕
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={step.instruction}
                  placeholder="이 단계의 안내 문구를 입력하세요..."
                  onChange={e => {
                    const newSteps = [...editSteps];
                    newSteps[idx].instruction = e.target.value;
                    setEditSteps(newSteps);
                  }}
                  className="bg-zinc-950/80 border border-zinc-800 focus:border-indigo-500 rounded p-2 text-white outline-none resize-y text-[11px]"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1.5 p-3 bg-red-950/25 border border-red-900/60 rounded-xl w-full box-border mt-1">
            <span className="font-bold text-red-400 text-[11px]">시간 초과 시 추가 안내 문구</span>
            <input
              type="text"
              placeholder="안내 제목 입력..."
              value={editPenalty.title}
              onChange={e => setEditPenalty({ ...editPenalty, title: e.target.value })}
              className="bg-black border border-red-900/80 focus:border-red-500 px-2.5 py-1.5 text-white font-bold rounded outline-none text-[11px]"
            />
            <textarea
              rows={2}
              placeholder="상세 내용 입력..."
              value={editPenalty.description}
              onChange={e => setEditPenalty({ ...editPenalty, description: e.target.value })}
              className="bg-black border border-red-900/80 focus:border-red-500 px-2.5 py-1.5 text-white rounded outline-none resize-y text-[11px]"
            />
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-zinc-900 w-full mt-2 gap-2">
            <span className="text-[9.5px] font-mono text-zinc-500 truncate">
              AES-256 E2EE · SYSTEM CONSOLE
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleSaveMission}
                className="px-5 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 text-white font-black text-xs rounded-xl shadow-md active:scale-95 transition-all cursor-pointer"
              >
                수정사항 암호화 저장 💾
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}