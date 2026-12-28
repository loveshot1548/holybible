// src/components/sys/SecretEncryptedAlbum.js
// 양방향 AES-256 암호화 시크릿 공유 사진첩
// - 반응 시스템: 좋아요 · 기뻐요 · 행복해요 (카드 즉시 반응 + 뷰어 상세 반응 + 실시간 알림)
// - 업로드 조르기: 사진 / 영상 / 전체 업로드 조르기 (AES-256 동기화 + 즉시 올리기 + 자동 응답 완료)
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { encVault, decVault, encBroadcast } from '../../lib/privateVault';

const CLOUD_ALBUM_INDEX_KEY = 'gtc_shared_album_index_v1';
const CLOUD_ALBUM_ITEM_PREFIX = 'gtc_shared_album_item_';
const CLOUD_ALBUM_NUDGE_KEY = 'gtc_shared_album_nudge_v1';

const CATEGORIES = [
  { id: 'all', label: '전체' },
  { id: 'mission', label: '미션 인증' },
  { id: 'chat', label: '시크릿채팅' },
  { id: 'video', label: '영상' },
  { id: 'upload', label: '직접 업로드' }
];

const REACTION_DEFS = [
  {
    id: 'like',
    label: '좋아요',
    activeCls: 'bg-rose-500/25 border-rose-400/70 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.28)]',
    idleCls: 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-rose-400/40 hover:text-rose-200',
    badgeCls: 'bg-rose-500/25 text-rose-200 border-rose-400/40'
  },
  {
    id: 'joy',
    label: '기뻐요',
    activeCls: 'bg-amber-500/25 border-amber-400/70 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.28)]',
    idleCls: 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
    badgeCls: 'bg-amber-500/25 text-amber-200 border-amber-400/40'
  },
  {
    id: 'happy',
    label: '행복해요',
    activeCls: 'bg-fuchsia-500/25 border-fuchsia-400/70 text-fuchsia-200 shadow-[0_0_12px_rgba(217,70,239,0.28)]',
    idleCls: 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-fuchsia-400/40 hover:text-fuchsia-200',
    badgeCls: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/40'
  }
];

const NUDGE_KINDS = [
  { id: 'photo', label: '사진 조르기', accept: 'image/*' },
  { id: 'video', label: '영상 조르기', accept: 'video/*' },
  { id: 'any', label: '사진·영상 조르기', accept: 'image/*,video/*' }
];

const NUDGE_PRESETS = [
  { kind: 'photo', text: '지금 모습 사진 한 장만 올려줘' },
  { kind: 'photo', text: '오늘 예쁜 사진 보고 싶어' },
  { kind: 'video', text: '짧은 영상 하나만 찍어서 올려줘' },
  { kind: 'any', text: '방금 미션 인증샷·영상 올려줘' }
];

function ReactionSvg({ id, filled = false, className = 'w-3.5 h-3.5' }) {
  if (id === 'like') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    );
  }
  if (id === 'joy') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? '0.18' : '0'} />
        <path d="M8 14s1.5 2.5 4 2.5 4-2.5 4-2.5" />
        <path d="M8.5 9.5l1 1 1-1" />
        <path d="M13.5 9.5l1 1 1-1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9.5" fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? '0.18' : '0'} />
      <path d="M8 13.5c1 2.2 2.4 3.2 4 3.2s3-1 4-3.2" />
      <path d="M8 9.2c.6-.9 1.8-.9 2.4 0" />
      <path d="M13.6 9.2c.6-.9 1.8-.9 2.4 0" />
    </svg>
  );
}

function normalizeReactions(item) {
  const raw = item?.reactions && typeof item.reactions === 'object' ? item.reactions : {};
  const normOne = (key, fallbackCount = 0) => {
    const entry = raw[key];
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const users = Array.isArray(entry.users) ? Array.from(new Set(entry.users.filter(Boolean))) : [];
      const count = Math.max(users.length, Number(entry.count) || 0);
      return { count, users };
    }
    if (Array.isArray(entry)) {
      const users = Array.from(new Set(entry.filter(Boolean)));
      return { count: users.length, users };
    }
    const n = Number(entry) || Number(fallbackCount) || 0;
    return { count: Math.max(0, n), users: [] };
  };
  return {
    like: normOne('like', item?.hearts || 0),
    joy: normOne('joy', 0),
    happy: normOne('happy', 0)
  };
}

function compressImageToDataUrl(file, maxSide = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const sc = Math.min(1, maxSide / Math.max(1, img.width, img.height));
        const w = Math.max(1, Math.round(img.width * sc));
        const h = Math.max(1, Math.round(img.height * sc));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

export default function SecretEncryptedAlbum({
  myName = 'OWNER',
  partnerName = 'PARTNER',
  currentUserName = 'OWNER',
  liveBusChannelRef = null
}) {
  const otherUserName = currentUserName === myName ? partnerName : myName;

  const [items, setItems] = useState([]);
  const [mediaCache, setMediaCache] = useState({});
  const [activeCat, setActiveCat] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [uploadCat, setUploadCat] = useState('upload');
  const [uploadMemo, setUploadMemo] = useState('');
  const [viewerItemId, setViewerItemId] = useState('');
  const [loadingMediaId, setLoadingMediaId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // 사진/영상 업로드 조르기 상태
  const [nudges, setNudges] = useState([]);
  const [showNudgeComposer, setShowNudgeComposer] = useState(false);
  const [nudgeKind, setNudgeKind] = useState('photo');
  const [nudgeText, setNudgeText] = useState('');
  const [nudgeSending, setNudgeSending] = useState(false);

  const fileInputRef = useRef(null);
  const nudgeReplyInputRef = useRef(null);

  const viewerItem = viewerItemId ? items.find((x) => x.id === viewerItemId) || null : null;

  const incomingNudges = nudges.filter((n) => n.status === 'pending' && n.to === currentUserName);
  const outgoingNudges = nudges.filter((n) => n.status === 'pending' && n.from === currentUserName);
  const latestIncomingNudge = incomingNudges[0] || null;
  const latestOutgoingNudge = outgoingNudges[0] || null;

  const flashStatus = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3800);
  };

  const fetchIndex = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data } = await supabase
        .from('private_sync_store')
        .select('payload')
        .eq('key', CLOUD_ALBUM_INDEX_KEY)
        .maybeSingle();
      if (data?.payload) {
        const parsed = JSON.parse(decVault(data.payload));
        if (Array.isArray(parsed)) {
          setItems(parsed.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
        }
      }
    } catch (_) {}
  }, []);

  const fetchNudges = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data } = await supabase
        .from('private_sync_store')
        .select('payload')
        .eq('key', CLOUD_ALBUM_NUDGE_KEY)
        .maybeSingle();
      if (data?.payload) {
        const parsed = JSON.parse(decVault(data.payload));
        if (Array.isArray(parsed)) {
          setNudges(parsed.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
        }
      }
    } catch (_) {}
  }, []);

  const loadItemMedia = useCallback(async (itemId) => {
    if (!itemId || !supabase) return null;
    if (mediaCache[itemId]) return mediaCache[itemId];
    setLoadingMediaId(itemId);
    try {
      const { data } = await supabase
        .from('private_sync_store')
        .select('payload')
        .eq('key', `${CLOUD_ALBUM_ITEM_PREFIX}${itemId}`)
        .maybeSingle();
      if (data?.payload) {
        const decUrl = decVault(data.payload);
        if (decUrl) {
          setMediaCache((prev) => ({ ...prev, [itemId]: decUrl }));
          return decUrl;
        }
      }
    } catch (_) {} finally {
      setLoadingMediaId('');
    }
    return null;
  }, [mediaCache]);

  useEffect(() => {
    fetchIndex();
    fetchNudges();
    if (!supabase) return undefined;
    const ch = supabase
      .channel('gtc_shared_album_rt_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_ALBUM_INDEX_KEY}` }, () => {
        fetchIndex();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_ALBUM_NUDGE_KEY}` }, () => {
        fetchNudges();
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchIndex, fetchNudges]);

  useEffect(() => {
    items.slice(0, 12).forEach((it) => {
      if (it.mediaType === 'image' && !mediaCache[it.id]) {
        loadItemMedia(it.id);
      }
    });
  }, [items, mediaCache, loadItemMedia]);

  const persistIndex = async (nextItems) => {
    setItems(nextItems);
    if (!supabase) return;
    await supabase.from('private_sync_store').upsert([{
      key: CLOUD_ALBUM_INDEX_KEY,
      payload: encVault(JSON.stringify(nextItems))
    }], { onConflict: 'key' });
    if (liveBusChannelRef?.current) {
      liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_album_live',
        payload: encBroadcast({ updatedAt: Date.now(), count: nextItems.length })
      }).catch(() => {});
    }
  };

  const persistNudges = async (nextNudges) => {
    const trimmed = nextNudges.slice(0, 20);
    setNudges(trimmed);
    if (!supabase) return;
    await supabase.from('private_sync_store').upsert([{
      key: CLOUD_ALBUM_NUDGE_KEY,
      payload: encVault(JSON.stringify(trimmed))
    }], { onConflict: 'key' });
  };

  // 업로드 조르기 발송
  const handleSendNudge = async (customKind = null, customMessage = null) => {
    if (nudgeSending || !supabase) return;
    const useKind = customKind || nudgeKind;
    const kindMeta = NUDGE_KINDS.find((k) => k.id === useKind) || NUDGE_KINDS[0];
    const msg = String(customMessage !== null ? customMessage : nudgeText).trim()
      || (useKind === 'video' ? '짧은 영상 하나만 올려줘' : useKind === 'photo' ? '사진 한 장만 올려줘' : '새 사진이나 영상 올려줘');

    setNudgeSending(true);
    try {
      const now = Date.now();
      const entry = {
        id: `ndg_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        from: currentUserName,
        to: otherUserName,
        kind: useKind,
        kindLabel: kindMeta.label,
        message: msg,
        status: 'pending',
        createdAt: now,
        fulfilledAt: 0
      };
      // 같은 방향으로 이미 대기 중인 이전 조르기는 최신으로 교체
      const cleaned = nudges.filter((n) => !(n.status === 'pending' && n.from === currentUserName && n.to === otherUserName));
      await persistNudges([entry, ...cleaned]);

      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_album_nudge',
          payload: encBroadcast({
            sender: currentUserName,
            targetUser: otherUserName,
            kind: useKind,
            kindLabel: kindMeta.label,
            message: msg,
            ts: now
          })
        }).catch(() => {});
      }
      setNudgeText('');
      setShowNudgeComposer(false);
      flashStatus(`${otherUserName}님에게 [${kindMeta.label}] 알림을 암호화 전송했습니다.`);
    } catch (e) {
      alert('조르기 전송 오류: ' + (e?.message || String(e)));
    } finally {
      setNudgeSending(false);
    }
  };

  const handleDismissNudge = async (nudgeId) => {
    const next = nudges.map((n) => (n.id === nudgeId ? { ...n, status: 'dismissed', fulfilledAt: Date.now() } : n));
    await persistNudges(next);
  };

  const handleUploadFiles = async (fileList, forcedCategory = null) => {
    const files = Array.from(fileList || []);
    if (!files.length || !supabase) return;
    setUploading(true);
    try {
      let currentList = [...items];
      let addedCount = 0;
      let hasVideo = false;
      let hasImage = false;
      for (const f of files) {
        const isVideo = f.type.startsWith('video/');
        const isImage = f.type.startsWith('image/');
        if (!isImage && !isVideo) continue;
        if (isVideo && f.size > 12 * 1024 * 1024) {
          alert(`영상 파일 [${f.name}]이 12MB를 초과합니다. 12MB 이하 짧은 클립으로 올려주세요.`);
          continue;
        }
        const dataUrl = isImage
          ? await compressImageToDataUrl(f, 1280, 0.82)
          : await readFileAsDataUrl(f);

        const id = `alb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const { error: itemErr } = await supabase.from('private_sync_store').upsert([{
          key: `${CLOUD_ALBUM_ITEM_PREFIX}${id}`,
          payload: encVault(dataUrl)
        }], { onConflict: 'key' });
        if (itemErr) throw new Error(itemErr.message);

        setMediaCache((prev) => ({ ...prev, [id]: dataUrl }));
        const meta = {
          id,
          mediaType: isVideo ? 'video' : 'image',
          category: isVideo ? 'video' : (forcedCategory || uploadCat),
          memo: uploadMemo.trim() || f.name.replace(/\.[^.]+$/, ''),
          uploader: currentUserName,
          hearts: 0,
          reactions: {
            like: { count: 0, users: [] },
            joy: { count: 0, users: [] },
            happy: { count: 0, users: [] }
          },
          createdAt: Date.now()
        };
        currentList = [meta, ...currentList];
        addedCount++;
        if (isVideo) hasVideo = true;
        if (isImage) hasImage = true;
      }

      if (addedCount > 0) {
        await persistIndex(currentList);
        setUploadMemo('');

        // 내게 온 대기 중 조르기가 있으면 자동 응답 완료 처리 + 상대방에게 실시간 알림!
        if (incomingNudges.length > 0) {
          const now = Date.now();
          const nextNudges = nudges.map((n) =>
            n.status === 'pending' && n.to === currentUserName
              ? { ...n, status: 'fulfilled', fulfilledAt: now }
              : n
          );
          await persistNudges(nextNudges);
          if (liveBusChannelRef?.current) {
            const mediaLabel = hasVideo && hasImage ? '사진·영상' : hasVideo ? '영상' : '사진';
            liveBusChannelRef.current.send({
              type: 'broadcast',
              event: 'vault_album_nudge_fulfilled',
              payload: encBroadcast({
                sender: currentUserName,
                targetUser: otherUserName,
                mediaLabel,
                count: addedCount,
                ts: now
              })
            }).catch(() => {});
          }
          flashStatus(`${addedCount}건 암호화 저장 완료! ${otherUserName}님의 업로드 조르기에 자동 응답했습니다.`);
        } else {
          flashStatus(`${addedCount}건 AES-256 암호화 후 양방향 사진첩에 저장 완료!`);
        }
      }
    } catch (e) {
      alert('사진첩 암호화 업로드 오류: ' + (e?.message || String(e)));
    } finally {
      setUploading(false);
    }
  };

  // 반응 토글: 좋아요 / 기뻐요 / 행복해요
  const handleToggleReaction = async (it, reactionId, e = null) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    const def = REACTION_DEFS.find((r) => r.id === reactionId);
    if (!def) return;

    let addedNow = false;
    const next = items.map((x) => {
      if (x.id !== it.id) return x;
      const cur = normalizeReactions(x);
      const bucket = cur[reactionId];
      const already = bucket.users.includes(currentUserName);
      let nextUsers;
      let nextCount;
      if (already) {
        nextUsers = bucket.users.filter((u) => u !== currentUserName);
        nextCount = Math.max(nextUsers.length, bucket.count - 1);
        addedNow = false;
      } else {
        nextUsers = [...bucket.users, currentUserName];
        nextCount = Math.max(nextUsers.length, bucket.count + 1);
        addedNow = true;
      }
      const nextReactions = {
        ...cur,
        [reactionId]: { count: nextCount, users: nextUsers }
      };
      return {
        ...x,
        hearts: nextReactions.like.count,
        reactions: nextReactions
      };
    });

    await persistIndex(next);

    if (addedNow && liveBusChannelRef?.current) {
      liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_album_react',
        payload: encBroadcast({
          sender: currentUserName,
          targetUser: otherUserName,
          itemId: it.id,
          memo: it.memo || '시크릿 미디어',
          reactionId,
          reactionLabel: def.label,
          ts: Date.now()
        })
      }).catch(() => {});
    }
  };

  const handleDeleteItem = async (it) => {
    if (!window.confirm('이 항목을 공유 사진첩에서 영구 삭제하시겠습니까?')) return;
    const next = items.filter((x) => x.id !== it.id);
    await persistIndex(next);
    if (supabase) {
      supabase.from('private_sync_store').delete().eq('key', `${CLOUD_ALBUM_ITEM_PREFIX}${it.id}`).then(() => {}).catch(() => {});
    }
    if (viewerItemId === it.id) setViewerItemId('');
    flashStatus('항목이 영구 삭제되었습니다.');
  };

  const filtered = activeCat === 'all'
    ? items
    : items.filter((x) => x.category === activeCat || (activeCat === 'video' && x.mediaType === 'video'));

  const activeIncomingAccept = latestIncomingNudge
    ? (NUDGE_KINDS.find((k) => k.id === latestIncomingNudge.kind)?.accept || 'image/*,video/*')
    : 'image/*,video/*';

  return (
    <div className="space-y-4 w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => { handleUploadFiles(e.target.files); e.target.value = ''; }}
      />
      <input
        ref={nudgeReplyInputRef}
        type="file"
        accept={activeIncomingAccept}
        multiple
        className="hidden"
        onChange={(e) => {
          const forcedCat = latestIncomingNudge?.kind === 'video' ? 'video' : 'upload';
          handleUploadFiles(e.target.files, forcedCat);
          e.target.value = '';
        }}
      />

      {/* 수신된 사진·영상 업로드 조르기 배너 */}
      {latestIncomingNudge && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-fuchsia-600/20 border border-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.18)] space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/50 text-amber-200 text-[10px] font-black">
                  <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {latestIncomingNudge.kindLabel || '업로드 조르기'}
                </span>
                <span className="text-[11px] font-bold text-slate-300">
                  {latestIncomingNudge.from}님의 요청 · {new Date(latestIncomingNudge.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="text-[13.5px] font-black text-white break-keep">
                “{latestIncomingNudge.message}”
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={uploading}
                onClick={() => nudgeReplyInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 hover:brightness-110 text-slate-950 font-black text-[12px] cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {uploading ? '올리는 중...' : '지금 바로 올리기'}
              </button>
              <button
                type="button"
                onClick={() => handleDismissNudge(latestIncomingNudge.id)}
                className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 font-bold text-[11px] cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 상단 업로드 & 조르기 액션 바 */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-950/50 via-slate-900/70 to-black border border-rose-500/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[14px] font-black text-white flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-rose-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              양방향 시크릿 공유 사진첩 ({items.length})
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              {myName} ↔ {partnerName} 실시간 공유 · AES-256 암호화 보관 · 좋아요/기뻐요/행복해요 반응
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowNudgeComposer((v) => !v)}
              className={`px-3 py-2 rounded-xl border font-black text-[12px] cursor-pointer active:scale-95 inline-flex items-center gap-1.5 transition-all ${
                showNudgeComposer
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-white/10 hover:bg-white/15 border-white/15 text-amber-200'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              업로드 조르기
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-600 hover:brightness-110 text-white font-black text-[12px] cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {uploading ? '암호화 업로드 중...' : '+ 사진 · 영상 올리기'}
            </button>
          </div>
        </div>

        {/* 사진·영상 업로드 조르기 작성 패널 */}
        {showNudgeComposer && (
          <div className="p-3.5 rounded-xl bg-black/55 border border-amber-400/35 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-black text-amber-200">
                {otherUserName}님에게 사진 · 영상 업로드 조르기
              </span>
              <div className="flex items-center gap-1">
                {NUDGE_KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setNudgeKind(k.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer transition-all ${
                      nudgeKind === k.id
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {NUDGE_PRESETS.map((pr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setNudgeKind(pr.kind);
                    setNudgeText(pr.text);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/10 text-[11px] text-slate-200 font-medium cursor-pointer"
                >
                  {pr.text}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={nudgeText}
                onChange={(e) => setNudgeText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSendNudge(); }}
                placeholder={`${otherUserName}님에게 보낼 조르기 멘트 입력...`}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white text-[12px] outline-none focus:border-amber-400"
              />
              <button
                type="button"
                disabled={nudgeSending}
                onClick={() => handleSendNudge()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 hover:brightness-110 text-slate-950 font-black text-[12px] cursor-pointer active:scale-95 shrink-0 disabled:opacity-50"
              >
                {nudgeSending ? '전송 중...' : '조르기 보내기'}
              </button>
            </div>
          </div>
        )}

        {/* 내가 보낸 대기 중 조르기 표시 */}
        {latestOutgoingNudge && (
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 text-[11px]">
            <div className="text-slate-300 truncate">
              <span className="text-amber-300 font-bold mr-1.5">[{latestOutgoingNudge.kindLabel}]</span>
              {otherUserName}님 응답 대기 중 · “{latestOutgoingNudge.message}”
            </div>
            <button
              type="button"
              onClick={() => handleDismissNudge(latestOutgoingNudge.id)}
              className="text-slate-400 hover:text-rose-300 font-bold shrink-0 cursor-pointer"
            >
              취소
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <select
            value={uploadCat}
            onChange={(e) => setUploadCat(e.target.value)}
            className="sm:col-span-4 px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-white text-[11.5px] font-bold outline-none"
          >
            <option value="upload">직접 업로드</option>
            <option value="mission">미션 인증샷</option>
            <option value="chat">시크릿채팅 보관</option>
            <option value="video">영상 클립</option>
          </select>
          <input
            type="text"
            value={uploadMemo}
            onChange={(e) => setUploadMemo(e.target.value)}
            placeholder="사진/영상 한 줄 메모 (선택)..."
            className="sm:col-span-8 px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-white text-[11.5px] outline-none"
          />
        </div>
        {statusMsg && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold">
            {statusMsg}
          </div>
        )}
      </div>

      {/* 카테고리 필터 */}
      <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActiveCat(c.id)}
            className={`px-3 py-1.5 rounded-xl text-[11.5px] font-bold border shrink-0 cursor-pointer transition-all ${
              activeCat === c.id
                ? 'bg-rose-600/30 border-rose-400 text-white'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* 갤러리 그리드 */}
      {filtered.length === 0 ? (
        <div className="py-12 rounded-2xl border border-dashed border-white/15 bg-black/30 text-center space-y-2">
          <div className="text-[13px] font-bold text-slate-300">아직 보관된 사진이나 영상이 없습니다.</div>
          <div className="text-[11px] text-slate-500">상단 [+ 사진 · 영상 올리기] 또는 [업로드 조르기]를 이용해 보세요.</div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {filtered.map((it) => {
            const mediaUrl = mediaCache[it.id] || '';
            const rx = normalizeReactions(it);
            return (
              <div
                key={it.id}
                onClick={async () => {
                  setViewerItemId(it.id);
                  if (!mediaCache[it.id]) await loadItemMedia(it.id);
                }}
                className="group rounded-2xl overflow-hidden bg-black/60 border border-white/10 hover:border-rose-400/60 cursor-pointer transition-all flex flex-col"
              >
                <div className="aspect-square bg-slate-950 relative overflow-hidden flex items-center justify-center">
                  {it.mediaType === 'video' ? (
                    <div className="flex flex-col items-center gap-1.5 text-rose-300">
                      <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="5 3 19 12 5 21 5 3" fill="currentColor" fillOpacity="0.2" />
                      </svg>
                      <span className="text-[10px] font-black">암호화 영상 재생</span>
                    </div>
                  ) : mediaUrl ? (
                    <img src={mediaUrl} alt={it.memo} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <span className="text-[10px] font-mono text-slate-500 animate-pulse">복호화 중...</span>
                  )}
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/75 text-[9px] font-black text-amber-300">
                    {it.uploader}
                  </span>
                </div>

                <div className="p-2 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] font-bold text-white truncate">{it.memo || '시크릿 미디어'}</div>
                    <div className="text-[9.5px] font-mono text-slate-400">
                      {new Date(it.createdAt || Date.now()).toLocaleDateString('ko-KR')}
                    </div>
                  </div>

                  {/* 카드 하단 3종 반응 바 (좋아요 · 기뻐요 · 행복해요) */}
                  <div className="grid grid-cols-3 gap-1 pt-1 border-t border-white/[0.07]">
                    {REACTION_DEFS.map((rd) => {
                      const bucket = rx[rd.id];
                      const active = bucket.users.includes(currentUserName);
                      return (
                        <button
                          key={rd.id}
                          type="button"
                          onClick={(e) => handleToggleReaction(it, rd.id, e)}
                          title={rd.label}
                          className={`py-1 px-1 rounded-lg border text-[9.5px] font-bold flex items-center justify-center gap-0.5 cursor-pointer transition-all active:scale-95 ${
                            active ? rd.activeCls : rd.idleCls
                          }`}
                        >
                          <ReactionSvg id={rd.id} filled={active} className="w-3 h-3 shrink-0" />
                          <span className="truncate">{bucket.count > 0 ? bucket.count : rd.label.slice(0, 2)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 풀스크린 라이트박스 뷰어 */}
      {viewerItem && (() => {
        const rx = normalizeReactions(viewerItem);
        const totalReactors = REACTION_DEFS
          .map((rd) => ({ label: rd.label, users: rx[rd.id].users, count: rx[rd.id].count }))
          .filter((x) => x.count > 0);
        return (
          <div
            onClick={() => setViewerItemId('')}
            className="fixed inset-0 z-[100050] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl bg-[#11141C] border border-white/15 overflow-hidden shadow-2xl flex flex-col max-h-[92dvh]"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-black text-white truncate">{viewerItem.memo}</div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {viewerItem.uploader} · {new Date(viewerItem.createdAt || Date.now()).toLocaleString('ko-KR')}
                  </div>
                </div>
                <button type="button" onClick={() => setViewerItemId('')} className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[12px] font-bold cursor-pointer">
                  닫기
                </button>
              </div>

              <div className="flex-1 min-h-[240px] bg-black flex items-center justify-center overflow-hidden p-2">
                {loadingMediaId === viewerItem.id || !mediaCache[viewerItem.id] ? (
                  <div className="text-slate-400 text-[12px] font-mono animate-pulse">AES-256 복호화 로딩 중...</div>
                ) : viewerItem.mediaType === 'video' ? (
                  <video src={mediaCache[viewerItem.id]} controls autoPlay className="max-w-full max-h-[58dvh] rounded-lg" />
                ) : (
                  <img src={mediaCache[viewerItem.id]} alt={viewerItem.memo} className="max-w-full max-h-[58dvh] object-contain rounded-lg" />
                )}
              </div>

              {/* 뷰어 하단 3종 반응 + 삭제 */}
              <div className="px-4 py-3 border-t border-white/10 space-y-2.5 bg-[#0D1017]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {REACTION_DEFS.map((rd) => {
                      const bucket = rx[rd.id];
                      const active = bucket.users.includes(currentUserName);
                      return (
                        <button
                          key={rd.id}
                          type="button"
                          onClick={(e) => handleToggleReaction(viewerItem, rd.id, e)}
                          className={`px-3 py-1.5 rounded-xl border text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 ${
                            active ? rd.activeCls : rd.idleCls
                          }`}
                        >
                          <ReactionSvg id={rd.id} filled={active} className="w-3.5 h-3.5" />
                          <span>{rd.label}</span>
                          <span className="font-mono text-[11px] opacity-90">{bucket.count}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(viewerItem)}
                    className="px-3 py-1.5 rounded-xl bg-red-950/70 hover:bg-red-900/70 border border-red-700/60 text-red-300 font-bold text-[11.5px] cursor-pointer"
                  >
                    영구 삭제
                  </button>
                </div>

                {totalReactors.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-[10.5px] text-slate-300">
                    {totalReactors.map((r) => (
                      <span key={r.label} className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10">
                        <b className="text-white">{r.label}</b> {r.users.length > 0 ? r.users.join(', ') : `${r.count}명`}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
