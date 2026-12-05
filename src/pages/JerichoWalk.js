// src/components/JerichoWalk.js — NRC/Strava급 클린 UI · 겹침 0% · GPS 필터 · PC 2단 분할 · GTC GRAM 공유
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Check,
  Crosshair,
  Flag,
  Flame,
  HandHeart,
  History,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Send,
  Share2,
  Target,
  Users
} from 'lucide-react';
import { supabase } from '../lib/supabase';

// =====================================================================
// 암호화 유틸리티 (기존 ENC_GTC_v1:: 스키마 100% 호환)
// =====================================================================
const ENCRYPT_PREFIX = 'ENC_GTC_v1::';

const encryptField = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  try {
    return `${ENCRYPT_PREFIX}${btoa(encodeURIComponent(plainText))}`;
  } catch {
    return plainText;
  }
};

const decryptField = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return cipherText;
  if (!cipherText.startsWith(ENCRYPT_PREFIX)) return cipherText;
  try {
    return decodeURIComponent(atob(cipherText.replace(ENCRYPT_PREFIX, '')));
  } catch {
    return cipherText;
  }
};

// Leaflet 전역 안전 로더 (완주 기록 탭 선진입 시에도 지도 정상 로드)
let leafletLoadPromise = null;
function ensureLeafletLoaded() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.L) return Promise.resolve(window.L);
  if (leafletLoadPromise) return leafletLoadPromise;

  leafletLoadPromise = new Promise((resolve) => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => resolve(window.L || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    } else {
      const timer = setInterval(() => {
        if (window.L) {
          clearInterval(timer);
          resolve(window.L);
        }
      }, 100);
      setTimeout(() => {
        clearInterval(timer);
        resolve(window.L || null);
      }, 6000);
    }
  });
  return leafletLoadPromise;
}

const calcSegmentKm = (p1, p2) => {
  const R = 6371;
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLon = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const calculatePathDistance = (pts) => {
  if (!pts || pts.length < 2) return 0;
  let totalKm = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    totalKm += calcSegmentKm(pts[i], pts[i + 1]);
  }
  return totalKm;
};

// =====================================================================
// 완주 기록 리프렛 지도 컴포넌트
// =====================================================================
const HistoryMap = ({ logs, isDark }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    let alive = true;
    ensureLeafletLoaded().then((L) => {
      if (!alive || !L || !mapRef.current) return;
      if (mapInstanceRef.current) {
        try { mapInstanceRef.current.remove(); } catch (_) {}
        mapInstanceRef.current = null;
      }
      if (mapRef.current._leaflet_id) mapRef.current._leaflet_id = null;

      const map = L.map(mapRef.current, { zoomControl: false, dragging: true, scrollWheelZoom: false });
      mapInstanceRef.current = map;
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '' }).addTo(map);

      const allLatLngs = [];
      (logs || []).forEach((log) => {
        if (log.path && log.path.length >= 2) {
          const pts = log.path.map((p) => [p.lat, p.lng]);
          L.polyline(pts, {
            color: isDark ? '#38BDF8' : '#111827',
            weight: 4,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);
          pts.forEach((pt) => allLatLngs.push(pt));
        }
      });

      if (allLatLngs.length > 0) map.fitBounds(allLatLngs, { padding: [24, 24] });
      else map.setView([37.6446, 126.6697], 15);
    });

    return () => {
      alive = false;
      if (mapInstanceRef.current) {
        try { mapInstanceRef.current.remove(); } catch (_) {}
        mapInstanceRef.current = null;
      }
    };
  }, [logs, isDark]);

  return <div ref={mapRef} className="w-full h-full touch-none overscroll-none" />;
};

// =====================================================================
// 메인 컴포넌트: JerichoWalk
// =====================================================================
export default function JerichoWalk({ t, isDarkMode, setActiveScreen, triggerConfetti, authUser }) {
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark =
    typeof isDarkMode === 'boolean'
      ? isDarkMode
      : Boolean(t?.appBg?.includes('dark') || t?.appBg?.includes('121212') || systemDark);

  const [activeTab, setActiveTab] = useState('myWalk'); // 'myWalk' | 'community' | 'history'
  const [walkMode, setWalkMode] = useState('jericho'); // 'jericho' | 'groundWalk'

  const [churchPos, setChurchPos] = useState(() => {
    try {
      const saved = localStorage.getItem('jericho_locked_church_pos');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeCampaign, setActiveCampaign] = useState(null);
  const [userName, setUserName] = useState(() => authUser?.name || localStorage.getItem('jericho_username') || '');
  const [mainPrayer, setMainPrayer] = useState('');
  const [dailyPrayer, setDailyPrayer] = useState('');

  const [startDate, setStartDate] = useState(() => {
    const local = new Date();
    const offset = local.getTimezoneOffset() * 60000;
    return new Date(local.getTime() - offset).toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState('');

  // 실시간 트래킹 상태
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [currentPos, setCurrentPos] = useState(churchPos || { lat: 37.6446, lng: 126.6697 });
  const [path, setPath] = useState([]);
  const [lapStartTime, setLapStartTime] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [gpsAccuracy, setGpsAccuracy] = useState('READY');

  const [communityData, setCommunityData] = useState([]);
  const [historyData, setHistoryData] = useState([]);
  const [cheerInputs, setCheerInputs] = useState({});
  const [toastMsg, setToastMsg] = useState(null);

  const isPausedRef = useRef(false);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const watchIdRef = useRef(null);
  const wakeLockRef = useRef(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const polylinesRef = useRef([]);
  const markerRef = useRef(null);
  const userMarkerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  }, []);

  // 컴포넌트 언마운트 시 GPS & WakeLock 안전 정리
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (wakeLockRef.current) {
        wakeLockRef.current.release?.().catch(() => {});
      }
    };
  }, []);

  // 초 단위 타이머
  useEffect(() => {
    let timer;
    if (isTracking && !isPaused) {
      timer = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isTracking, isPaused]);

  const getDday = (dateInput) => {
    if (!dateInput) return 1;
    const start = new Date(dateInput);
    const today = new Date();
    start.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diff = Math.floor((today - start) / (1000 * 60 * 60 * 24)) + 1;
    return diff > 0 ? diff : 1;
  };

  const currentDistanceKm = useMemo(() => calculatePathDistance(path), [path]);

  const currentPaceStr = useMemo(() => {
    if (currentDistanceKm < 0.03 || elapsedSec < 5) return "--'--\"";
    const secPerKm = Math.floor(elapsedSec / currentDistanceKm);
    const m = Math.floor(secPerKm / 60);
    const s = secPerKm % 60;
    if (m > 99) return "99'59\"";
    return `${m}'${String(s).padStart(2, '0')}"`;
  }, [currentDistanceKm, elapsedSec]);

  const estimatedCalories = useMemo(() => Math.floor(currentDistanceKm * 62), [currentDistanceKm]);

  const formatHMS = (seconds) => {
    const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    return { h, m, s };
  };

  const createCustomIcon = (bgColor, pulse = false) => {
    if (!window.L) return null;
    return window.L.divIcon({
      className: 'custom-leaflet-marker',
      html: `
        <div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
          ${pulse ? `<div style="position:absolute;width:38px;height:38px;top:-8px;left:-8px;border-radius:50%;background:${bgColor};opacity:0.32;animation:ping 1.4s cubic-bezier(0,0,0.2,1) infinite;"></div>` : ''}
          <div style="width:15px;height:15px;border-radius:50%;background:${bgColor};border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>
        </div>
      `,
      iconSize: [22, 22],
      iconAnchor: [11, 11]
    });
  };

  // 현재 내 GPS로 출발 기준점 1초 락인
  const handleLockCurrentGpsAsStart = () => {
    if (!navigator.geolocation) return showToast('이 기기에서 GPS를 지원하지 않습니다.');
    setGpsAccuracy('SEARCHING');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setChurchPos(newPos);
        setCurrentPos(newPos);
        setGpsAccuracy('HIGH');
        localStorage.setItem('jericho_locked_church_pos', JSON.stringify(newPos));
        if (mapInstanceRef.current && window.L) {
          mapInstanceRef.current.setView([newPos.lat, newPos.lng], 17);
          if (markerRef.current) markerRef.current.remove();
          markerRef.current = window.L.marker([newPos.lat, newPos.lng], {
            icon: createCustomIcon('#E11D48', false)
          }).addTo(mapInstanceRef.current);
        }
        showToast('현재 위치가 출발 기준점으로 설정되었습니다.');
      },
      () => {
        setGpsAccuracy('READY');
        showToast('GPS 위치 권한을 허용해 주세요.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleResetChurchPos = () => {
    if (!window.confirm('출발 기준점을 다시 지정하시겠습니까?')) return;
    localStorage.removeItem('jericho_locked_church_pos');
    setChurchPos(null);
    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    showToast('지도를 터치하거나 [현위치 기준점]을 눌러 지정하세요.');
  };

  // 지도 인스턴스 초기화
  useEffect(() => {
    if (activeTab !== 'myWalk' || !activeCampaign) return;
    let alive = true;
    let resizeTimer = null;

    ensureLeafletLoaded().then((L) => {
      if (!alive || !L || !mapContainerRef.current) return;
      if (mapInstanceRef.current) {
        try { mapInstanceRef.current.remove(); } catch (_) {}
        mapInstanceRef.current = null;
      }
      if (mapContainerRef.current._leaflet_id) mapContainerRef.current._leaflet_id = null;

      const center = churchPos || { lat: 37.6446, lng: 126.6697 };
      const map = L.map(mapContainerRef.current, { zoomControl: false }).setView([center.lat, center.lng], 17);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '' }).addTo(map);

      if (churchPos) {
        markerRef.current = L.marker([churchPos.lat, churchPos.lng], { icon: createCustomIcon('#E11D48', false) }).addTo(map);
      }

      map.on('click', (e) => {
        setChurchPos((prev) => {
          if (prev) return prev;
          const newPos = { lat: e.latlng.lat, lng: e.latlng.lng };
          setCurrentPos(newPos);
          localStorage.setItem('jericho_locked_church_pos', JSON.stringify(newPos));
          if (markerRef.current) markerRef.current.remove();
          markerRef.current = L.marker([newPos.lat, newPos.lng], { icon: createCustomIcon('#E11D48', false) }).addTo(map);
          showToast('출발 기준점이 지도에 설정되었습니다.');
          return newPos;
        });
      });

      resizeTimer = setTimeout(() => {
        if (mapInstanceRef.current && mapInstanceRef.current._mapPane) {
          try { mapInstanceRef.current.invalidateSize(); } catch (_) {}
        }
      }, 280);
    });

    return () => {
      alive = false;
      if (resizeTimer) clearTimeout(resizeTimer);
      if (mapInstanceRef.current) {
        try { mapInstanceRef.current.remove(); } catch (_) {}
        mapInstanceRef.current = null;
      }
    };
  }, [activeTab, activeCampaign, showToast]);

  // 실시간 경로 및 마커 갱신
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;
    const map = mapInstanceRef.current;

    if (isTracking && !isPaused) {
      map.setView([currentPos.lat, currentPos.lng]);
      if (userMarkerRef.current) userMarkerRef.current.remove();
      userMarkerRef.current = window.L.marker([currentPos.lat, currentPos.lng], {
        icon: createCustomIcon('#2563EB', true)
      }).addTo(map);
    }

    if (polylinesRef.current.length > 0) {
      polylinesRef.current.forEach((pl) => pl.remove());
      polylinesRef.current = [];
    }

    const allStoredLogs = activeCampaign?.jericho_logs || [];
    allStoredLogs.forEach((log) => {
      if (log.path && log.path.length >= 2) {
        const pts = log.path.map((p) => [p.lat, p.lng]);
        const pastPl = window.L.polyline(pts, {
          color: '#94A3B8',
          weight: 3.5,
          opacity: 0.65,
          lineCap: 'round',
          lineJoin: 'round',
          dashArray: '4, 6'
        }).addTo(map);
        polylinesRef.current.push(pastPl);
      }
    });

    if (path.length > 1) {
      const currentPts = path.map((p) => [p.lat, p.lng]);
      const activePl = window.L.polyline(currentPts, {
        color: '#2563EB',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);
      polylinesRef.current.push(activePl);
    }
  }, [currentPos, path, isTracking, isPaused, activeCampaign]);

  // 캠페인 데이터 조회
  const fetchMyCampaign = useCallback(async () => {
    if (!supabase || !userName) return;
    try {
      const { data: campaign } = await supabase
        .from('jericho_campaigns')
        .select('*')
        .eq('status', 'active')
        .eq('user_name', userName)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (campaign) {
        const decPrayer = decryptField(campaign.main_prayer);
        setWalkMode(decPrayer?.includes('여리고') ? 'jericho' : 'groundWalk');
        const { data: logs } = await supabase.from('jericho_logs').select('*').eq('campaign_id', campaign.id);
        const decryptedLogs = (logs || []).map((l) => ({ ...l, daily_prayer: decryptField(l.daily_prayer) }));
        setActiveCampaign({ ...campaign, main_prayer: decPrayer, jericho_logs: decryptedLogs });
      }
    } catch (_) {}
  }, [userName]);

  const fetchCommunity = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data: campaigns } = await supabase.from('jericho_campaigns').select('*').order('created_at', { ascending: false });
      if (!campaigns) return;
      const enriched = await Promise.all(
        campaigns.map(async (c) => {
          const { data: logs } = await supabase.from('jericho_logs').select('*').eq('campaign_id', c.id);
          const { data: cheers } = await supabase.from('jericho_cheers').select('*').eq('campaign_id', c.id);
          return {
            ...c,
            main_prayer: decryptField(c.main_prayer),
            jericho_logs: (logs || []).map((l) => ({ ...l, daily_prayer: decryptField(l.daily_prayer) })),
            jericho_cheers: (cheers || []).map((ch) => ({ ...ch, message: decryptField(ch.message) }))
          };
        })
      );
      setCommunityData(enriched || []);
    } catch (_) {}
  }, []);

  const fetchHistory = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data: campaigns } = await supabase
        .from('jericho_campaigns')
        .select('*')
        .eq('status', 'completed')
        .order('completed_at', { ascending: false });
      if (!campaigns) return;
      const enriched = await Promise.all(
        campaigns.map(async (c) => {
          const { data: logs } = await supabase
            .from('jericho_logs')
            .select('*')
            .eq('campaign_id', c.id)
            .order('day_number', { ascending: true });
          return {
            ...c,
            main_prayer: decryptField(c.main_prayer),
            jericho_logs: (logs || []).map((l) => ({ ...l, daily_prayer: decryptField(l.daily_prayer) }))
          };
        })
      );
      setHistoryData(enriched || []);
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (activeTab === 'myWalk') fetchMyCampaign();
    if (activeTab === 'community') fetchCommunity();
    if (activeTab === 'history') fetchHistory();
  }, [activeTab, fetchMyCampaign, fetchCommunity, fetchHistory]);

  const handleStartCampaign = async () => {
    if (!userName.trim() || !mainPrayer.trim()) return showToast('이름과 대표 기도제목을 입력해 주세요.');
    if (walkMode === 'groundWalk' && !endDate) return showToast('땅밟기 종료 예정일을 지정해 주세요.');
    try { localStorage.setItem('jericho_username', userName.trim()); } catch (_) {}

    const titlePrefix = walkMode === 'jericho' ? '[여리고 7일]' : `[땅밟기: ~${endDate}까지]`;
    const prayerText = `${titlePrefix} ${mainPrayer.trim()}`;

    const { data: newCampaign, error } = await supabase
      .from('jericho_campaigns')
      .insert([{ user_name: userName.trim(), main_prayer: encryptField(prayerText), started_at: new Date(startDate).toISOString() }])
      .select()
      .single();

    if (error) return showToast('시작 중 오류: ' + error.message);

    if (newCampaign) {
      await supabase.from('jericho_cheers').insert([
        {
          campaign_id: newCampaign.id,
          cheerer_name: '시스템',
          message: encryptField(`${userName.trim()} 성도님이 새로운 믿음의 레이스를 시작하셨습니다.`),
          is_system: true
        }
      ]);
      setActiveCampaign({ ...newCampaign, main_prayer: prayerText, jericho_logs: [] });
      showToast('새로운 순례 여정이 시작되었습니다.');
    }
  };

  const startTracking = async () => {
    if (!churchPos) return showToast('먼저 지도 터치 또는 [현위치 기준점]으로 출발지를 지정해 주세요.');
    try {
      if ('wakeLock' in navigator) wakeLockRef.current = await navigator.wakeLock.request('screen');
    } catch (_) {}

    if (!navigator.geolocation) return showToast('GPS를 지원하지 않는 브라우저입니다.');
    setGpsAccuracy('SEARCHING');
    const geoOptions = { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const startPos = { lat: position.coords.latitude, lng: position.coords.longitude };
        setCurrentPos(startPos);
        setPath([startPos]);
        setLapStartTime(Date.now());
        setElapsedSec(0);
        setIsTracking(true);
        setIsPaused(false);
        setGpsAccuracy('HIGH');

        watchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            if (isPausedRef.current) return;
            const acc = pos.coords.accuracy || 10;
            if (acc > 65) return; // 저정밀 GPS 튐 필터
            const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setCurrentPos(newPos);
            setPath((prev) => {
              if (prev.length === 0) return [newPos];
              const distM = calcSegmentKm(prev[prev.length - 1], newPos) * 1000;
              if (distM < 3 || distM > 150) return prev; // 정지 노이즈 및 순간이동 차단
              return [...prev, newPos];
            });
          },
          () => setGpsAccuracy('LOW'),
          geoOptions
        );
      },
      () => {
        setGpsAccuracy('READY');
        showToast('GPS 위치 권한이 필요합니다.');
      },
      geoOptions
    );
  };

  const recordLap = async () => {
    if (!supabase || !activeCampaign) return;
    setIsSaving(true);
    const timeTaken = Math.floor((Date.now() - (lapStartTime || Date.now())) / 1000);
    const dDay = getDday(activeCampaign.started_at || activeCampaign.created_at);
    const logsToday = (activeCampaign.jericho_logs || []).filter((l) => l.day_number === dDay);
    const currentLap = logsToday.length + 1;

    const { data: newLog } = await supabase
      .from('jericho_logs')
      .insert([{ campaign_id: activeCampaign.id, day_number: dDay, lap_number: currentLap, daily_prayer: '', path, time_taken_sec: timeTaken }])
      .select()
      .single();

    if (newLog) {
      setActiveCampaign((prev) => ({ ...prev, jericho_logs: [...(prev.jericho_logs || []), newLog] }));
      setPath([currentPos]);
      setLapStartTime(Date.now());
      showToast(`${currentLap}바퀴 스플릿이 기록되었습니다.`);
    }
    setIsSaving(false);
  };

  const stopTracking = async (finishCampaign = false) => {
    setIsTracking(false);
    setIsPaused(false);
    setIsSaving(true);
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (wakeLockRef.current) {
      try { await wakeLockRef.current.release(); } catch (_) {}
      wakeLockRef.current = null;
    }

    const dDay = getDday(activeCampaign.started_at || activeCampaign.created_at);
    const logsToday = (activeCampaign.jericho_logs || []).filter((l) => l.day_number === dDay);
    const currentLap = logsToday.length + 1;
    const timeTaken = Math.floor((Date.now() - (lapStartTime || Date.now())) / 1000);

    let newLog = null;
    if (path.length > 1) {
      const { data } = await supabase
        .from('jericho_logs')
        .insert([
          {
            campaign_id: activeCampaign.id,
            day_number: dDay,
            lap_number: currentLap,
            daily_prayer: encryptField(dailyPrayer.trim()),
            path,
            time_taken_sec: timeTaken
          }
        ])
        .select()
        .single();
      if (data) newLog = { ...data, daily_prayer: dailyPrayer.trim() };
    }

    const updatedCampaign = { ...activeCampaign };
    if (newLog) updatedCampaign.jericho_logs = [...(updatedCampaign.jericho_logs || []), newLog];

    const isJerichoComplete = walkMode === 'jericho' && dDay >= 7 && currentLap >= 7;

    if (isJerichoComplete || finishCampaign) {
      await supabase.from('jericho_campaigns').update({ status: 'completed', completed_at: new Date() }).eq('id', activeCampaign.id);
      if (triggerConfetti) triggerConfetti();
      showToast('믿음의 여정을 완주했습니다.');
      setActiveCampaign(null);
    } else {
      setActiveCampaign(updatedCampaign);
      setDailyPrayer('');
      setPath([]);
      setElapsedSec(0);
      showToast('오늘의 여정 기록이 저장되었습니다.');
    }
    setIsSaving(false);
  };

  const handleAddCheer = async (campaignId) => {
    const msg = cheerInputs[campaignId];
    if (!msg || !msg.trim()) return;
    await supabase.from('jericho_cheers').insert([
      { campaign_id: campaignId, cheerer_name: userName || '익명', message: encryptField(msg.trim()) }
    ]);
    setCheerInputs({ ...cheerInputs, [campaignId]: '' });
    fetchCommunity();
    showToast('응원 메시지가 전송되었습니다.');
  };

  const handleForceEndCampaign = async () => {
    if (!window.confirm('현재 진행 중인 여정을 종료하고 완주 기록으로 이동할까요?')) return;
    setIsSaving(true);
    await supabase.from('jericho_campaigns').update({ status: 'completed', completed_at: new Date() }).eq('id', activeCampaign.id);
    setActiveCampaign(null);
    setIsSaving(false);
    showToast('완주 기록으로 이동되었습니다.');
  };

  const handleSendToIntercession = (text) => {
    if (!text || !text.trim()) return showToast('전송할 기도제목을 먼저 입력해 주세요.');
    try {
      const globalInter = JSON.parse(localStorage.getItem('goodtree_global_intercessions') || '[]');
      const newInter = {
        id: Date.now(),
        text: encryptField(`[땅밟기] ${text.trim()}`),
        status: 'praying',
        date: new Date().toISOString().split('T')[0]
      };
      localStorage.setItem('goodtree_global_intercessions', JSON.stringify([...globalInter, newInter]));
      showToast('중보 기도함으로 전송되었습니다.');
    } catch {
      showToast('전송 중 오류가 발생했습니다.');
    }
  };

  const handleSendToApplyTracker = (text) => {
    if (!text || !text.trim()) return showToast('등록할 결단 내용을 입력해 주세요.');
    try {
      const items = JSON.parse(localStorage.getItem('apply_tracker_items') || '[]');
      const newItem = {
        id: Date.now(),
        date: new Date().toISOString().split('T')[0],
        text: `[땅밟기 결단] ${text.trim()}`,
        category: '개인 영성',
        source: 'jericho_walk',
        completed: false
      };
      localStorage.setItem('apply_tracker_items', JSON.stringify([newItem, ...items]));
      window.dispatchEvent(new Event('storage'));
      showToast('삶의 실천 트래커에 등록되었습니다.');
    } catch (_) {}
  };

  // GTC GRAM 1-클릭 공유
  const handleShareToGtcGram = (title, prayer, distKm = currentDistanceKm) => {
    try {
      const caption = `[여리고 땅밟기 기록]\n${title}\n거리: ${Number(distKm).toFixed(2)}km · 페이스: ${currentPaceStr}\n${prayer ? `\n"${prayer}"` : ''}\n\n#여리고땅밟기 #좋은나무교회`;
      localStorage.setItem(
        'gtc_gram_draft',
        JSON.stringify({
          source: 'jericho',
          date: new Date().toISOString().split('T')[0],
          title,
          reference: `${Number(distKm).toFixed(2)}km 순례`,
          caption,
          imageDataUrl: null,
          createdAt: Date.now()
        })
      );
      showToast('GTC GRAM 공유 초안이 준비되었습니다.');
      if (setActiveScreen) setTimeout(() => setActiveScreen('gtcGram'), 350);
    } catch (_) {}
  };

  // 클린 고대비 테마 토큰
  const bgPage = isDark ? 'bg-[#0A0B0E] text-[#F8FAFC]' : 'bg-[#F6F7F9] text-[#111315]';
  const bgCard = isDark ? 'bg-[#14171F]' : 'bg-white';
  const bgSub = isDark ? 'bg-[#1C202B]' : 'bg-[#F1F3F5]';
  const borderCol = isDark ? 'border-[#252A36]' : 'border-[#E5E7EB]';
  const txtSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`flex-1 flex flex-col h-[100dvh] w-full relative pointer-events-auto select-none font-sans overflow-hidden text-left ${bgPage}`}
    >
      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[1000] px-4 py-2 rounded-full bg-[#111315] text-white text-[12px] font-bold border border-white/15 shadow-xl flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. 상단 클린 헤더 */}
      <header className={`pt-[env(safe-area-inset-top)] px-3 sm:px-6 h-14 border-b shrink-0 flex items-center justify-between gap-2 z-30 ${bgCard} ${borderCol}`}>
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setActiveScreen && setActiveScreen('home')}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer shrink-0 ${bgSub}`}
            title="홈으로"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-[16px] font-black tracking-tight leading-none truncate">여리고 땅밟기</h1>
            <span className={`text-[10px] font-mono font-semibold block mt-0.5 truncate ${txtSub}`}>JERICHO FAITH RUN</span>
          </div>
        </div>

        <div className={`flex p-0.5 rounded-xl border ${borderCol} ${bgSub} text-[11.5px] font-bold shrink-0`}>
          {[
            { id: 'myWalk', label: '나의 여정', icon: Flame },
            { id: 'community', label: '공동체', icon: Users },
            { id: 'history', label: '완주 기록', icon: History }
          ].map((tab) => {
            const IconC = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-[#111315] text-white dark:bg-white dark:text-[#111315]' : txtSub
                }`}
              >
                <IconC className="w-3.5 h-3.5 hidden sm:block" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 2. 메인 뷰포트 */}
      <div className="flex-1 min-h-0 relative w-full overflow-hidden flex flex-col">
        {/* A. 여정 시작 전 등록 카드 */}
        {activeTab === 'myWalk' && !activeCampaign && (
          <div className="flex-1 w-full overflow-y-auto px-3 sm:px-6 py-4 sm:py-8 pb-[calc(3rem+env(safe-area-inset-bottom))] max-w-lg mx-auto hide-scrollbar space-y-3.5">
            <div className={`grid grid-cols-2 p-1 rounded-xl border ${borderCol} ${bgSub}`}>
              <button
                type="button"
                onClick={() => setWalkMode('jericho')}
                className={`py-2.5 rounded-lg font-bold text-[12px] cursor-pointer transition-colors ${
                  walkMode === 'jericho' ? `${bgCard} shadow-2xs` : txtSub
                }`}
              >
                여리고 7일 작정
              </button>
              <button
                type="button"
                onClick={() => setWalkMode('groundWalk')}
                className={`py-2.5 rounded-lg font-bold text-[12px] cursor-pointer transition-colors ${
                  walkMode === 'groundWalk' ? `${bgCard} shadow-2xs` : txtSub
                }`}
              >
                매일 땅밟기 (자유)
              </button>
            </div>

            <div className={`p-5 rounded-2xl border ${borderCol} ${bgCard} space-y-4 shadow-xs`}>
              <div>
                <span className="text-[10.5px] font-mono font-bold text-[#0F766E] uppercase tracking-wider block">CHALLENGE SETUP</span>
                <h2 className="text-[18px] font-black tracking-tight mt-0.5">
                  {walkMode === 'jericho' ? '여리고 7일 순례 레이스' : '매일 땅밟기 챌린지'}
                </h2>
                <p className={`text-[12px] mt-1 leading-relaxed break-keep ${txtSub}`}>
                  믿음의 발걸음으로 기도의 땅을 밟으며 거리와 페이스를 기록합니다.
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className={`text-[11.5px] font-bold block ${txtSub}`}>참여자 이름</label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="성도 이름 입력"
                    className={`w-full px-3.5 py-2.5 rounded-xl text-[13px] font-bold border ${borderCol} ${bgSub} outline-none select-text`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[11.5px] font-bold block ${txtSub}`}>대표 기도제목</label>
                  <textarea
                    rows={3}
                    value={mainPrayer}
                    onChange={(e) => setMainPrayer(e.target.value)}
                    placeholder="이 땅과 가정을 위해 품고 걸을 기도제목을 적으세요..."
                    className={`w-full p-3.5 text-[13px] font-medium leading-relaxed rounded-xl border ${borderCol} ${bgSub} outline-none resize-none select-text`}
                  />
                </div>

                <div className={`grid ${walkMode === 'groundWalk' ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5`}>
                  <div className="space-y-1 min-w-0">
                    <label className={`text-[11.5px] font-bold block ${txtSub}`}>시작일</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-xl text-[12px] font-mono font-bold border ${borderCol} ${bgSub} outline-none`}
                    />
                  </div>
                  {walkMode === 'groundWalk' && (
                    <div className="space-y-1 min-w-0">
                      <label className={`text-[11.5px] font-bold block ${txtSub}`}>종료 예정일</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className={`w-full px-3 py-2.5 rounded-xl text-[12px] font-mono font-bold border ${borderCol} ${bgSub} outline-none`}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleStartCampaign}
                  className="w-full py-3.5 rounded-xl bg-[#111315] dark:bg-white text-white dark:text-[#111315] font-black text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99] transition-transform"
                >
                  <Flag className="w-4 h-4" />
                  <span>순례 레이스 시작하기</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* B. 여정 진행 중: 모바일 수직 분할(겹침 0%) / PC·태블릿 좌우 2단 분할 */}
        {activeTab === 'myWalk' && activeCampaign && (() => {
          const dDay = getDday(activeCampaign.started_at || activeCampaign.created_at);
          const targetLaps = walkMode === 'jericho' ? (dDay >= 7 ? 7 : 1) : 1;
          const logsToday = (activeCampaign.jericho_logs || []).filter((l) => l.day_number === dDay);
          const currentLap = logsToday.length + 1;
          const { h, m, s } = formatHMS(elapsedSec);

          return (
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row w-full overflow-hidden">
              {/* 좌측(PC) / 상단(모바일): 인터랙티브 지도 영역 (겹침 원천 차단) */}
              <div className="relative w-full h-[36dvh] sm:h-[42dvh] lg:h-full lg:flex-1 shrink-0 bg-slate-800">
                <div ref={mapContainerRef} className="w-full h-full touch-none overscroll-none" />

                {/* 지도 상단 플로팅 바 */}
                <div className="absolute top-3 inset-x-3 z-[400] flex items-center justify-between gap-2 pointer-events-none">
                  <div className="px-2.5 py-1 rounded-full bg-[#111315]/90 text-white border border-white/15 backdrop-blur-md text-[10.5px] font-mono font-bold flex items-center gap-1.5 pointer-events-auto">
                    <span className={`w-2 h-2 rounded-full ${isTracking ? 'bg-emerald-400 animate-ping' : 'bg-sky-400'}`} />
                    <span>GPS {gpsAccuracy}</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleForceEndCampaign}
                    className="px-3 py-1 rounded-full bg-[#111315]/90 text-rose-300 border border-rose-500/35 text-[11px] font-bold backdrop-blur-md cursor-pointer pointer-events-auto"
                  >
                    여정 종료
                  </button>
                </div>

                {/* 지도 하단 기준점 컨트롤 바 (하단 시트와 절대 겹치지 않음) */}
                <div className="absolute bottom-3 inset-x-3 z-[400] flex items-center justify-between gap-2 pointer-events-none">
                  <div className="px-2.5 py-1 rounded-full bg-[#111315]/90 text-white border border-white/15 text-[10.5px] font-bold backdrop-blur-md flex items-center gap-1.5 pointer-events-auto">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">{churchPos ? '출발 기준점 설정됨' : '지도 터치 또는 현위치 지정'}</span>
                  </div>

                  <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
                    <button
                      type="button"
                      onClick={handleLockCurrentGpsAsStart}
                      className="px-2.5 py-1 rounded-full bg-white text-[#111315] text-[10.5px] font-bold shadow-md flex items-center gap-1 cursor-pointer"
                    >
                      <Crosshair className="w-3 h-3" />
                      <span>현위치 기준점</span>
                    </button>
                    {churchPos && (
                      <button
                        type="button"
                        onClick={handleResetChurchPos}
                        className="p-1.5 rounded-full bg-[#111315]/90 text-white border border-white/15 shadow-md cursor-pointer"
                        title="기준점 재설정"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 우측(PC) / 하단(모바일): 고대비 텔레메트리 & 기도 컨트롤 패널 */}
              <div className={`flex-1 lg:flex-none lg:w-[420px] xl:w-[450px] border-t lg:border-t-0 lg:border-l ${borderCol} ${bgCard} flex flex-col overflow-y-auto hide-scrollbar pb-[calc(1rem+env(safe-area-inset-bottom))]`}>
                <div className="p-4 sm:p-5 space-y-4 max-w-lg mx-auto w-full">
                  {/* 여리고 7일 진행 도트 */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11.5px] font-bold ${txtSub}`}>
                      {walkMode === 'jericho' ? `${dDay}일차 · 목표 ${targetLaps}바퀴` : `${dDay}일차 땅밟기`}
                    </span>
                    <div className="flex items-center gap-1">
                      {walkMode === 'jericho' ? (
                        [1, 2, 3, 4, 5, 6, 7].map((dayNum) => (
                          <span
                            key={dayNum}
                            className={`w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center ${
                              dayNum < dDay
                                ? 'bg-[#0F766E] text-white'
                                : dayNum === dDay
                                ? 'bg-[#2563EB] text-white ring-2 ring-[#2563EB]/30'
                                : `${bgSub} ${txtSub}`
                            }`}
                          >
                            {dayNum}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11.5px] font-mono font-bold text-[#2563EB]">
                          오늘 {logsToday.length}바퀴 완료
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 대형 거리 디스플레이 */}
                  <div className="text-center py-1">
                    <span className={`text-[10px] font-mono font-bold uppercase tracking-widest block ${txtSub}`}>
                      TOTAL DISTANCE
                    </span>
                    <div className="flex items-baseline justify-center gap-1.5 mt-0.5">
                      <span className="text-5xl sm:text-6xl font-black font-mono tracking-tighter leading-none tabular-nums">
                        {currentDistanceKm.toFixed(2)}
                      </span>
                      <span className="text-lg font-bold font-mono text-[#2563EB]">KM</span>
                    </div>
                  </div>

                  {/* 3대 텔레메트리 지표 */}
                  <div className={`grid grid-cols-3 gap-2 text-center py-2.5 border-y ${borderCol}`}>
                    <div>
                      <span className={`text-[10px] font-mono font-bold block ${txtSub}`}>AVG PACE</span>
                      <span className="text-[17px] font-black font-mono tabular-nums">{currentPaceStr}</span>
                    </div>
                    <div>
                      <span className={`text-[10px] font-mono font-bold block ${txtSub}`}>DURATION</span>
                      <span className="text-[17px] font-black font-mono text-[#2563EB] tabular-nums">
                        {h !== '00' ? `${h}:` : ''}{m}:{s}
                      </span>
                    </div>
                    <div>
                      <span className={`text-[10px] font-mono font-bold block ${txtSub}`}>CALORIES</span>
                      <span className="text-[17px] font-black font-mono tabular-nums">{estimatedCalories}</span>
                    </div>
                  </div>

                  {/* 중보기도 입력 & 파이프라인 연동 */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-bold ${txtSub}`}>땅을 밟으며 올리는 기도</span>
                      <div className="flex items-center gap-2.5">
                        <button type="button" onClick={() => handleSendToIntercession(dailyPrayer)} className="font-bold text-[#0F766E] flex items-center gap-0.5 cursor-pointer">
                          <HandHeart className="w-3 h-3" /> 중보함
                        </button>
                        <button type="button" onClick={() => handleSendToApplyTracker(dailyPrayer)} className="font-bold text-[#2563EB] flex items-center gap-0.5 cursor-pointer">
                          <Target className="w-3 h-3" /> 실천과제
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareToGtcGram(activeCampaign.main_prayer, dailyPrayer)}
                          className="font-bold text-[#E11D48] flex items-center gap-0.5 cursor-pointer"
                        >
                          <Share2 className="w-3 h-3" /> GRAM
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={dailyPrayer}
                      onChange={(e) => setDailyPrayer(e.target.value)}
                      placeholder="발걸음 닿는 곳마다 선포할 기도제목을 적으세요..."
                      className={`w-full px-3.5 py-2.5 text-[12.5px] rounded-xl border ${borderCol} ${bgSub} outline-none font-medium select-text`}
                    />
                  </div>

                  {/* 원형 컨트롤 버튼군 */}
                  <div className="pt-1 flex items-center justify-center gap-3.5">
                    {!isTracking ? (
                      <button
                        type="button"
                        onClick={startTracking}
                        className="w-[72px] h-[72px] rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex flex-col items-center justify-center font-black shadow-lg active:scale-95 transition-transform cursor-pointer"
                      >
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                        <span className="text-[9.5px] font-mono tracking-wider mt-0.5">START</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsPaused((p) => !p)}
                          className={`w-14 h-14 rounded-full flex flex-col items-center justify-center font-bold text-white shadow-md active:scale-95 transition-transform cursor-pointer ${
                            isPaused ? 'bg-[#0F766E]' : 'bg-[#D97706]'
                          }`}
                        >
                          {isPaused ? <Play className="w-5 h-5 fill-current ml-0.5" /> : <Pause className="w-5 h-5 fill-current" />}
                          <span className="text-[8.5px] font-mono mt-0.5">{isPaused ? 'RESUME' : 'PAUSE'}</span>
                        </button>

                        {currentLap < targetLaps && (
                          <button
                            type="button"
                            onClick={recordLap}
                            disabled={isSaving}
                            className="px-4 py-3 rounded-xl bg-[#111315] dark:bg-white text-white dark:text-[#111315] font-bold text-[12px] active:scale-95 transition-transform cursor-pointer"
                          >
                            {isSaving ? '기록 중...' : `+1 바퀴 (${currentLap}바퀴)`}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => stopTracking(false)}
                          disabled={isSaving}
                          className="w-14 h-14 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white flex flex-col items-center justify-center font-bold shadow-md active:scale-95 transition-transform cursor-pointer"
                        >
                          <Check className="w-5 h-5" />
                          <span className="text-[8.5px] font-mono mt-0.5">FINISH</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* C. 공동체 현황 피드 */}
        {activeTab === 'community' && (
          <div className="flex-1 w-full overflow-y-auto px-3 sm:px-6 py-4 pb-[calc(3rem+env(safe-area-inset-bottom))] max-w-xl mx-auto hide-scrollbar space-y-3">
            {communityData.length === 0 ? (
              <div className={`py-14 text-center text-[13px] ${txtSub}`}>진행 중인 공동체 순례 여정이 없습니다.</div>
            ) : (
              communityData.map((campaign) => {
                if (!campaign) return null;
                const cDday = getDday(campaign.started_at || campaign.created_at);
                const isJericho = campaign.main_prayer?.includes('여리고');

                return (
                  <article key={campaign.id} className={`p-4 rounded-2xl border ${borderCol} ${bgCard} space-y-3`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#2563EB]/12 text-[#2563EB]">
                          {isJericho ? '여리고 7일' : '땅밟기'}
                        </span>
                        <span className="font-bold text-[13px]">{campaign.user_name} 성도</span>
                      </div>
                      <span className={`text-[11.5px] font-mono font-bold ${txtSub}`}>
                        {campaign.status === 'completed' ? '완주' : `D-${cDday}`}
                      </span>
                    </div>

                    <p className={`p-3 rounded-xl text-[12.5px] font-medium leading-relaxed break-keep ${bgSub}`}>
                      {campaign.main_prayer}
                    </p>

                    {(campaign.jericho_cheers || []).length > 0 && (
                      <div className="space-y-1">
                        {campaign.jericho_cheers.map((cheer) => (
                          <div key={cheer.id} className={`text-[11.5px] leading-snug ${txtSub}`}>
                            {!cheer.is_system && <strong className="text-current mr-1">{cheer.cheerer_name}:</strong>}
                            {cheer.message}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-1.5 pt-0.5">
                      <input
                        type="text"
                        placeholder="응원의 한마디 남기기..."
                        value={cheerInputs[campaign.id] || ''}
                        onChange={(e) => setCheerInputs({ ...cheerInputs, [campaign.id]: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddCheer(campaign.id)}
                        className={`flex-1 px-3 py-2 text-[12px] rounded-xl border ${borderCol} ${bgSub} outline-none select-text`}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCheer(campaign.id)}
                        className="px-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-[12px] flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>응원</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* D. 완주 기록실 */}
        {activeTab === 'history' && (
          <div className="flex-1 w-full overflow-y-auto px-3 sm:px-6 py-4 pb-[calc(3rem+env(safe-area-inset-bottom))] max-w-xl mx-auto hide-scrollbar space-y-3.5">
            {historyData.length === 0 ? (
              <div className={`py-14 text-center text-[13px] ${txtSub}`}>아직 완주 기록이 없습니다.</div>
            ) : (
              historyData.map((campaign) => {
                if (!campaign) return null;
                const allLogs = campaign.jericho_logs || [];
                const totalSecs = allLogs.reduce((sum, log) => sum + (log.time_taken_sec || 0), 0);
                const totalKm = allLogs.reduce((sum, log) => sum + calculatePathDistance(log.path || []), 0);
                const formatTime = (secs) => {
                  const mm = Math.floor(secs / 60);
                  const ss = secs % 60;
                  return mm > 0 ? `${mm}분 ${ss}초` : `${ss}초`;
                };

                return (
                  <article key={campaign.id} className={`p-4 sm:p-5 rounded-2xl border ${borderCol} ${bgCard} space-y-3`}>
                    <div className="flex justify-between items-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-bold bg-[#0F766E]/15 text-[#0F766E]">
                        VICTORY FINISH
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-mono ${txtSub}`}>
                          {campaign.completed_at ? new Date(campaign.completed_at).toLocaleDateString() : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleShareToGtcGram(campaign.main_prayer, `${campaign.user_name} 성도 완주 기록`, totalKm)}
                          className="text-[11px] font-bold text-[#E11D48] flex items-center gap-0.5 cursor-pointer"
                        >
                          <Share2 className="w-3 h-3" /> GRAM
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-[15px] font-black">{campaign.user_name} 성도님</h3>
                      <p className={`text-[12px] font-medium mt-0.5 leading-relaxed ${txtSub}`}>{campaign.main_prayer}</p>
                    </div>

                    <div className={`w-full h-40 rounded-xl overflow-hidden border ${borderCol}`}>
                      <HistoryMap logs={allLogs} isDark={isDark} />
                    </div>

                    <div className={`grid grid-cols-3 gap-2 p-2.5 rounded-xl ${bgSub} text-center font-mono`}>
                      <div>
                        <span className={`text-[10px] block font-bold ${txtSub}`}>DISTANCE</span>
                        <span className="text-[14px] font-black">{totalKm.toFixed(2)}km</span>
                      </div>
                      <div>
                        <span className={`text-[10px] block font-bold ${txtSub}`}>LAPS</span>
                        <span className="text-[14px] font-black text-[#2563EB]">{allLogs.length}바퀴</span>
                      </div>
                      <div>
                        <span className={`text-[10px] block font-bold ${txtSub}`}>TIME</span>
                        <span className="text-[14px] font-black">{formatTime(totalSecs)}</span>
                      </div>
                    </div>

                    {allLogs.some((l) => l.daily_prayer) && (
                      <div className={`space-y-1.5 pt-2 border-t border-dashed ${borderCol}`}>
                        <span className={`text-[11px] font-bold block ${txtSub}`}>일차별 순례 기도 요약</span>
                        {allLogs
                          .filter((l) => l.daily_prayer)
                          .map((log, i) => (
                            <div key={i} className="text-[12px] pl-2.5 border-l-2 border-[#2563EB] space-y-0.5">
                              <span className="font-mono font-bold text-[#2563EB] text-[10.5px]">{log.day_number}일차</span>
                              <p className="leading-relaxed">{log.daily_prayer}</p>
                            </div>
                          ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}