// src/metaverse/useMetaversePresence.js (10~20명 동시접속 최적화 · Broadcast 기반)
import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const CHANNEL_MAP = {
  '1F': 'metaverse_lobby_1f',
  '2F': 'metaverse_cafe_2f',
  '3F': 'metaverse_sanctuary_3f',
  '4F': 'metaverse_parents_4f',
  '5F': 'metaverse_dining_5f',
  '6F': 'metaverse_edu_6f',
  '7F': 'metaverse_skygarden_7f'
};

export function useMetaversePresence(floor, playerName, myPos = [0, 0, 0], seatedInfo = null, extraState = {}) {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const channelRef = useRef(null);
  const peersMapRef = useRef({});
  const syncTimerRef = useRef(null);
  const lastSendRef = useRef(0);
  const clientIdRef = useRef(`peer_${floor}_${playerName || 'guest'}_${Math.random().toString(36).slice(2, 8)}`);

  const getSavedAvatar = useCallback(() => {
    try {
      const raw = localStorage.getItem('gtc_metaverse_avatar_v1');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);

  const flushPeers = useCallback(() => {
    if (syncTimerRef.current) return;
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      const now = Date.now();
      setOnlineUsers(
        Object.values(peersMapRef.current)
          .filter((u) => u && u.clientId !== clientIdRef.current && now - (u.ts || now) < 20000)
          .slice(0, 25)
      );
    }, 240);
  }, []);

  useEffect(() => {
    if (!supabase || !playerName) return;
    peersMapRef.current = {};

    const channelName = CHANNEL_MAP[floor] || `metaverse_${floor}`;
    const channel = supabase.channel(channelName, {
      config: { presence: { key: clientIdRef.current }, broadcast: { self: false } }
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        Object.keys(state).forEach((key) => {
          if (key === clientIdRef.current) return;
          const items = state[key];
          if (items && items.length > 0) peersMapRef.current[key] = { ...items[items.length - 1], clientId: key, ts: Date.now() };
        });
        flushPeers();
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        if (key && peersMapRef.current[key]) { delete peersMapRef.current[key]; flushPeers(); }
      })
      .on('broadcast', { event: 'player_sync' }, ({ payload }) => {
        if (payload && payload.clientId !== clientIdRef.current) {
          peersMapRef.current[payload.clientId] = { ...payload, ts: Date.now() };
          flushPeers();
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            clientId: clientIdRef.current,
            name: playerName,
            office: extraState.office || localStorage.getItem('login_user_office') || '성도',
            floor,
            x: Number((myPos?.[0] || 0).toFixed(2)),
            z: Number((myPos?.[2] || 0).toFixed(2)),
            rotY: Number((extraState.rotY || 0).toFixed(2)),
            seated: Boolean(seatedInfo),
            emote: extraState.emote || null,
            chatMsg: extraState.chatMsg || '',
            avatar: extraState.avatar || getSavedAvatar(),
            ts: Date.now()
          });
        }
      });

    channelRef.current = channel;
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [floor, playerName, getSavedAvatar, flushPeers]);

  // 이동·상태 변경은 가벼운 broadcast로 280ms 쓰로틀링 전송
  useEffect(() => {
    if (!channelRef.current) return;
    const now = Date.now();
    const isUrgent = Boolean(extraState.emote || extraState.chatMsg || seatedInfo);
    if (!isUrgent && now - lastSendRef.current < 280) return;
    lastSendRef.current = now;

    channelRef.current
      .send({
        type: 'broadcast',
        event: 'player_sync',
        payload: {
          clientId: clientIdRef.current,
          name: playerName,
          office: extraState.office || localStorage.getItem('login_user_office') || '성도',
          floor,
          x: Number((myPos?.[0] || 0).toFixed(2)),
          z: Number((myPos?.[2] || 0).toFixed(2)),
          rotY: Number((extraState.rotY || 0).toFixed(2)),
          seated: Boolean(seatedInfo),
          emote: extraState.emote || null,
          chatMsg: extraState.chatMsg || '',
          avatar: extraState.avatar || getSavedAvatar(),
          ts: now
        }
      })
      .catch(() => {});
  }, [myPos?.[0], myPos?.[2], seatedInfo, floor, playerName, extraState.rotY, extraState.emote, extraState.chatMsg, extraState.office, extraState.avatar, getSavedAvatar]);

  return onlineUsers;
}