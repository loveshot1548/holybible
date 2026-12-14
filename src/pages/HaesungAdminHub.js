// src/pages/HaesungAdminHub.js
// 해성교회 유치부 통합 운영 허브 (회의록 STT · 통합 사역 일정표 · 공식 결재 보고선 · 딥 리서치 스튜디오 v2)
// - React.lazy 독립 청크: 기존 주보/출결 초기 로딩 부담 0%
// - 출석부(haesung_kindergarten_attendance_v2) · 52주 연간마스터 · 주보 스튜디오 · Supabase 실시간 연동
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Menu,
  Mic,
  Square,
  Upload,
  Sparkles,
  Calendar,
  FileText,
  ClipboardCheck,
  BookOpen,
  Plus,
  Trash2,
  Copy,
  Check,
  Printer,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  Send,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Compass,
  HeartHandshake,
  LayoutGrid
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  JUBO_AUTO_APPLY_EVENT,
  loadUnifiedAnnualMaster,
  getUpcomingSundayIso,
  getYearSundaysIso,
  parseBirthdayMD
} from '../components/JuboAutomationEngine';
import {
  runDeepSermonResearch,
  runDeepSermonResearchWithAI
} from '../components/JuboModularEngine';

const MEETINGS_KEY = 'haesung_meeting_minutes_v1';
const EVENTS_KEY = 'haesung_events_calendar_v1';
const ATT_KEY = 'haesung_kindergarten_attendance_v2';
const JUBO_DATA_KEY = 'haesung_jubo_studio_v1';
const JUBO_MODULAR_KEY = 'haesung_jubo_modular_v1';
const GEMINI_KEY_STORAGE = 'haesung_jubo_gemini_key_v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatKRW(n) {
  return `${Number(n || 0).toLocaleString('ko-KR')}원`;
}

// =====================================================================
// 1. 회의록 STT 로컬 + Gemini 2.5 구조화 분석기
// =====================================================================
function parseMeetingLocally(transcript, teachers = []) {
  const raw = String(transcript || '').trim();
  if (!raw) {
    return {
      summary: '',
      agendas: [],
      decisions: [],
      actions: [],
      noticeDraft: '',
      detectedEvent: null,
      engine: 'local'
    };
  }
  const lines = raw
    .split(/(?:[\n.!?]+|(?:\s+(?:그리고|다음으로|마지막으로)\s+))/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  const teacherNames = (teachers || []).map((t) => String(t.name || '').trim()).filter(Boolean);
  const agendas = [];
  const decisions = [];
  const actions = [];
  let noticeDraft = '';
  let detectedEvent = null;

  lines.forEach((seg) => {
    // 날짜 패턴 감지 (예: 12월 20일, 12/20)
    const dm = seg.match(/(\d{1,2})\s*[월./]\s*(\d{1,2})\s*일?/);
    if (dm && !detectedEvent && /리허설|발표회|성탄|월례회|모임|소풍|행사|예배|시상|수련회|심방/.test(seg)) {
      const y = new Date().getFullYear();
      const mo = String(Number(dm[1])).padStart(2, '0');
      const dy = String(Number(dm[2])).padStart(2, '0');
      const tm = seg.match(/(\d{1,2})\s*시\s*(\d{1,2})?/);
      detectedEvent = {
        event_date: `${y}-${mo}-${dy}`,
        start_time: tm ? `${String(Number(tm[1])).padStart(2, '0')}:${String(Number(tm[2] || 0)).padStart(2, '0')}` : '11:00',
        title: seg.slice(0, 34),
        category: /회의|월례회/.test(seg) ? '회의' : /리허설/.test(seg) ? '리허설' : '행사'
      };
    }

    if (/결정|확정|진행하기로|하기로|통과/.test(seg)) {
      decisions.push(seg);
    } else if (/안건|논의|예산|준비|계획/.test(seg)) {
      agendas.push(seg);
    }

    const ownerHit = teacherNames.find((nm) => seg.includes(nm));
    if (ownerHit || /담당|준비해|부탁|맡아|구매|제작|연락/.test(seg)) {
      actions.push({
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        owner: ownerHit ? `${ownerHit} 선생님` : '담당 교사',
        task: seg,
        due: detectedEvent?.event_date || getUpcomingSundayIso(),
        done: false
      });
    }

    if (/공지|안내|학부모|주보/.test(seg) && !noticeDraft) {
      noticeDraft = seg;
    }
  });

  if (!agendas.length) agendas.push(...lines.slice(0, 3));
  if (!decisions.length && lines.length) decisions.push(lines[lines.length - 1]);

  return {
    summary: lines.slice(0, 2).join(' '),
    agendas: agendas.slice(0, 6),
    decisions: decisions.slice(0, 6),
    actions: actions.slice(0, 6),
    noticeDraft: noticeDraft || decisions[0] || '',
    detectedEvent,
    engine: 'local'
  };
}

async function parseMeetingWithGemini(apiKey, transcript, teachers = []) {
  const fallback = parseMeetingLocally(transcript, teachers);
  if (!apiKey || !String(transcript || '').trim()) return fallback;

  const teacherList = (teachers || []).map((t) => t.name).filter(Boolean).join(', ');
  const prompt = `당신은 한국 교회 유치부 교사 월례회·사역 회의록 정리 전문가입니다.
아래 회의 녹음(STT) 또는 메모를 분석해 깔끔한 행정 회의록 JSON으로 구조화하세요. 이모지는 절대 넣지 마세요.

[등록 교사 명단]
${teacherList || '정보 없음'}

[회의 내용 원문]
${transcript}

[출력 JSON 스키마]
{
  "summary": "회의 전체 핵심 요약 2문장",
  "agendas": ["논의 안건 1", "논의 안건 2"],
  "decisions": ["확정 결정사항 1", "확정 결정사항 2"],
  "actions": [
    { "owner": "담당 교사명", "task": "구체적 실행 과제", "due": "YYYY-MM-DD 또는 빈문자열" }
  ],
  "noticeDraft": "다음 주일 주보 소식란에 바로 넣을 정중한 안내 문장 1줄 (없으면 빈문자열)",
  "detectedEvent": {
    "event_date": "YYYY-MM-DD (회의 중 확정된 대표 행사일이 있을 때만, 없으면 빈문자열)",
    "start_time": "HH:MM",
    "title": "행사명",
    "category": "행사|회의|리허설|심방"
  }
}`;

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
        })
      }
    );
    if (!resp.ok) return fallback;
    const json = await resp.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    const acts = Array.isArray(parsed.actions)
      ? parsed.actions.map((a, idx) => ({
          id: `act_${Date.now()}_${idx}`,
          owner: a.owner || '담당 교사',
          task: a.task || '',
          due: a.due || getUpcomingSundayIso(),
          done: false
        })).filter((a) => a.task)
      : fallback.actions;

    return {
      summary: parsed.summary || fallback.summary,
      agendas: Array.isArray(parsed.agendas) && parsed.agendas.length ? parsed.agendas : fallback.agendas,
      decisions: Array.isArray(parsed.decisions) && parsed.decisions.length ? parsed.decisions : fallback.decisions,
      actions: acts,
      noticeDraft: parsed.noticeDraft || fallback.noticeDraft,
      detectedEvent: parsed.detectedEvent?.event_date ? parsed.detectedEvent : fallback.detectedEvent,
      engine: 'gemini'
    };
  } catch (_) {
    return fallback;
  }
}

// =====================================================================
// 2. 메인 통합 컴포넌트: HaesungAdminHub
// =====================================================================
export default function HaesungAdminHub({ isDarkMode, setActiveScreen, onBack, setIsSidebarOpen }) {
  const isDark = Boolean(isDarkMode);
  const [activeTab, setActiveTab] = useState('meetings');
  const [meetingView, setMeetingView] = useState('doc'); // 'doc' | 'kanban'
  const [quickTask, setQuickTask] = useState({ task: '', owner: '', due: '' }); // 'meetings' | 'calendar' | 'reports' | 'research'
  const [toast, setToast] = useState('');

  // 외부 연동 데이터 로드
  const [attState, setAttState] = useState(() => loadJson(ATT_KEY, { departmentName: '해성교회 유치부', students: [], teachers: [], studentAtt: {}, teacherAtt: {}, weeklyRecords: {}, absenceReasons: {} }));
  const [annualMaster, setAnnualMaster] = useState(() => loadUnifiedAnnualMaster());
  const [juboData, setJuboData] = useState(() => loadJson(JUBO_DATA_KEY, {}));
  const [geminiApiKey] = useState(() => {
    try { return localStorage.getItem(GEMINI_KEY_STORAGE) || ''; } catch (_) { return ''; }
  });

  // 1) 회의록 상태
  const [meetings, setMeetings] = useState(() => loadJson(MEETINGS_KEY, []));
  const [meetingForm, setMeetingForm] = useState({
    id: `mtg_${Date.now()}`,
    meeting_date: todayIso(),
    title: `${new Date().getMonth() + 1}월 유치부 교사 월례회`,
    category: '월례회',
    attendees: [],
    raw_transcript: '',
    summary_text: '',
    agendas: [],
    decisions: [],
    actions: [],
    notice_draft: '',
    detectedEvent: null
  });
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzingMtg, setIsAnalyzingMtg] = useState(false);
  const recRef = useRef(null);
  const recActiveRef = useRef(false);
  const audioUploadRef = useRef(null);

  // 2) 통합 일정표 상태
  const [events, setEvents] = useState(() => loadJson(EVENTS_KEY, []));
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth() + 1);
  const [newEv, setNewEv] = useState({
    event_date: getUpcomingSundayIso(),
    start_time: '12:20',
    title: '',
    category: '행사',
    owner: '',
    location: '2층 유치부실',
    memo: ''
  });

  // 3) 공식 결재 보고선 상태
  const [reportType, setReportType] = useState('weekly'); // 'weekly' | 'monthly' | 'quarterly'
  const [reportSunday, setReportSunday] = useState(() => getUpcomingSundayIso());
  const [reportMonth, setReportMonth] = useState(() => new Date().getMonth() + 1);
  const [reportQuarter, setReportQuarter] = useState(() => Math.floor(new Date().getMonth() / 3) + 1);
  const [approvers, setApprovers] = useState(['작성', '부감', '부장', '지도교역자', '담임목사']);
  const [reportNote, setReportNote] = useState('');

  // 4) 딥 리서치 스튜디오 v2 상태
  const [resTitle, setResTitle] = useState(() => juboData?.sermonTitle || '');
  const [resVerse, setResVerse] = useState(() => juboData?.sermonVerse || '');
  const [resChant, setResChant] = useState(() => juboData?.chantVerse || juboData?.verseRef || '');
  const [resResult, setResResult] = useState(null);
  const [resLoading, setResLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2800);
  }, []);

  const refreshLiveSources = useCallback(() => {
    setAttState(loadJson(ATT_KEY, { departmentName: '해성교회 유치부', students: [], teachers: [], studentAtt: {}, teacherAtt: {}, weeklyRecords: {}, absenceReasons: {} }));
    setAnnualMaster(loadUnifiedAnnualMaster());
    setJuboData(loadJson(JUBO_DATA_KEY, {}));
  }, []);

  // 실시간 양방향 동기화 리스너 (출석부 · 주보 스튜디오 · 포탈 변경 즉시 반영)
  useEffect(() => {
    window.addEventListener('haesung:attendance-updated', refreshLiveSources);
    window.addEventListener('storage', refreshLiveSources);
    return () => {
      window.removeEventListener('haesung:attendance-updated', refreshLiveSources);
      window.removeEventListener('storage', refreshLiveSources);
    };
  }, [refreshLiveSources]);

  // 초기 Supabase 클라우드 로드 (회의록 & 일정표)
  useEffect(() => {
    refreshLiveSources();
    if (!supabase) return;
    (async () => {
      try {
        const [{ data: mtgRows }, { data: evRows }] = await Promise.all([
          supabase.from('haesung_meeting_minutes').select('*').order('meeting_date', { ascending: false }).limit(30),
          supabase.from('haesung_events_calendar').select('*').order('event_date', { ascending: true }).limit(120)
        ]);
        if (Array.isArray(mtgRows) && mtgRows.length) {
          setMeetings(mtgRows);
          saveJson(MEETINGS_KEY, mtgRows);
        }
        if (Array.isArray(evRows) && evRows.length) {
          setEvents(evRows);
          saveJson(EVENTS_KEY, evRows);
        }
      } catch (_) {}
    })();
  }, [refreshLiveSources]);

  const activeTeachers = useMemo(
    () => (attState?.teachers || []).filter((t) => t && t.active !== false),
    [attState]
  );

  // =====================================================================
  // A. 회의록 STT 녹음 & 분석 핸들러
  // =====================================================================
  const stopMtgRecording = useCallback(() => {
    recActiveRef.current = false;
    setIsRecording(false);
    try { recRef.current?.stop(); } catch (_) {}
  }, []);

  useEffect(() => () => stopMtgRecording(), [stopMtgRecording]);

  const startMtgRecording = () => {
    const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
    if (!SR) {
      showToast('이 브라우저는 실시간 음성 인식을 지원하지 않습니다. 음성 파일 업로드나 메모 입력을 이용해 주세요.');
      return;
    }
    const rec = new SR();
    rec.lang = 'ko-KR';
    rec.continuous = true;
    rec.interimResults = true;
    recActiveRef.current = true;
    setIsRecording(true);

    let finalized = meetingForm.raw_transcript ? `${meetingForm.raw_transcript.trim()} ` : '';
    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const txt = ev.results[i][0]?.transcript || '';
        if (ev.results[i].isFinal) finalized += `${txt} `;
        else interim += txt;
      }
      setMeetingForm((p) => ({ ...p, raw_transcript: `${finalized}${interim}`.trim() }));
    };
    rec.onend = () => {
      if (recActiveRef.current) {
        try { rec.start(); } catch (_) { stopMtgRecording(); }
      }
    };
    rec.onerror = (ev) => {
      const code = ev?.error || '';
      if (code === 'no-speech' || code === 'aborted') return;
      stopMtgRecording();
    };
    recRef.current = rec;
    try {
      rec.start();
      showToast('회의록 음성 녹음 시작 — 안건과 결정사항을 말씀해 주세요.');
    } catch (_) {
      stopMtgRecording();
    }
  };

  const handleMeetingAudioUpload = async (file) => {
    if (!file) return;
    if (!geminiApiKey) {
      showToast('오디오 파일 자동 STT에는 주보 스튜디오 [AI 연결]에 Gemini API 키를 1회 등록해 주세요.');
      return;
    }
    setIsAnalyzingMtg(true);
    try {
      const b64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result || '').split(',')[1] || '');
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: '이 한국어 음성은 교회 유치부 교사 회의 녹음입니다. 들리는 내용을 빠짐없이 깔끔한 한국어 문장으로 받아 적어 주세요.' },
                { inlineData: { mimeType: file.type || 'audio/mp4', data: b64 } }
              ]
            }]
          })
        }
      );
      if (!resp.ok) throw new Error('음성 변환 요청 실패');
      const json = await resp.json();
      const text = (json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      if (!text) throw new Error('텍스트를 추출하지 못했습니다.');
      setMeetingForm((p) => ({ ...p, raw_transcript: text }));
      showToast('회의 녹음 파일 받아쓰기 완료! 이제 [AI 회의록 구조화]를 눌러주세요.');
    } catch (err) {
      showToast(`음성 변환 실패: ${err.message}`);
    } finally {
      setIsAnalyzingMtg(false);
    }
  };

  const handleAnalyzeMeeting = async () => {
    if (!meetingForm.raw_transcript.trim()) {
      showToast('먼저 회의 내용을 녹음하거나 입력해 주세요.');
      return;
    }
    setIsAnalyzingMtg(true);
    try {
      const res = geminiApiKey
        ? await parseMeetingWithGemini(geminiApiKey, meetingForm.raw_transcript, activeTeachers)
        : parseMeetingLocally(meetingForm.raw_transcript, activeTeachers);
      setMeetingForm((p) => ({
        ...p,
        summary_text: res.summary,
        agendas: res.agendas,
        decisions: res.decisions,
        actions: res.actions,
        notice_draft: res.noticeDraft,
        detectedEvent: res.detectedEvent
      }));
      showToast(`회의록 구조화 완료 (${res.engine === 'gemini' ? 'Gemini AI' : '로컬'}) — 안건 ${res.agendas.length}건 · 실행과제 ${res.actions.length}건`);
    } finally {
      setIsAnalyzingMtg(false);
    }
  };

  const handleSaveMeeting = async () => {
    const record = {
      id: meetingForm.id || `mtg_${Date.now()}`,
      meeting_date: meetingForm.meeting_date || todayIso(),
      title: meetingForm.title || '유치부 교사 회의록',
      category: meetingForm.category || '월례회',
      attendees_json: meetingForm.attendees,
      raw_transcript: meetingForm.raw_transcript,
      summary_text: meetingForm.summary_text,
      agendas_json: meetingForm.agendas,
      decisions_json: meetingForm.decisions,
      actions_json: meetingForm.actions,
      notice_draft: meetingForm.notice_draft,
      updated_at: new Date().toISOString()
    };
    const nextList = [record, ...meetings.filter((m) => m.id !== record.id)];
    setMeetings(nextList);
    saveJson(MEETINGS_KEY, nextList);

    if (supabase) {
      try {
        await supabase.from('haesung_meeting_minutes').upsert([record], { onConflict: 'id' });
      } catch (_) {}
    }
    showToast('회의록이 저장되었습니다 (로컬 + 클라우드 동기화)');
  };

  const handlePushNoticeToJubo = (noticeText) => {
    const txt = String(noticeText || '').trim();
    if (!txt) return showToast('주보에 반영할 공지 문구가 비어 있습니다.');
    const cur = loadJson(JUBO_DATA_KEY, {});
    const news = Array.isArray(cur.news) ? [...cur.news] : ['', '', '', ''];
    const emptyIdx = news.findIndex((n) => !String(n || '').trim());
    if (emptyIdx >= 0) news[emptyIdx] = txt;
    else news.push(txt);
    const nextData = { ...cur, news };
    saveJson(JUBO_DATA_KEY, nextData);
    setJuboData(nextData);
    window.dispatchEvent(new CustomEvent(JUBO_AUTO_APPLY_EVENT, { detail: { data: nextData } }));
    window.dispatchEvent(new CustomEvent('haesung:attendance-updated', { detail: { source: 'admin-hub' } }));
    showToast('주보 스튜디오 소식란에 즉시 반영되었습니다!');
  };

  const handleAddEvent = async (evObj) => {
    const item = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      event_date: evObj.event_date || getUpcomingSundayIso(),
      start_time: evObj.start_time || '11:00',
      title: String(evObj.title || '').trim(),
      category: evObj.category || '행사',
      owner: evObj.owner || '',
      location: evObj.location || '2층 유치부실',
      memo: evObj.memo || '',
      notify_jubo: true
    };
    if (!item.title) return showToast('일정 제목을 입력해 주세요.');
    const next = [...events, item].sort((a, b) => String(a.event_date).localeCompare(String(b.event_date)));
    setEvents(next);
    saveJson(EVENTS_KEY, next);
    if (supabase) {
      try {
        await supabase.from('haesung_events_calendar').upsert([item], { onConflict: 'id' });
      } catch (_) {}
    }
    showToast(`통합 사역 일정에 "${item.title}" 등록 완료!`);
  };

  const handleDeleteEvent = async (id) => {
    const next = events.filter((e) => e.id !== id);
    setEvents(next);
    saveJson(EVENTS_KEY, next);
    if (supabase) {
      try { await supabase.from('haesung_events_calendar').delete().eq('id', id); } catch (_) {}
    }
    showToast('일정이 삭제되었습니다.');
  };

  // =====================================================================
  // B. 통합 사역 일정표: 월간 통합 이벤트 + 결석 교사 당번 충돌 & 대타 추천
  // =====================================================================
  const monthPrefix = `${calYear}-${String(calMonth).padStart(2, '0')}-`;

  const dutyLoadMap = useMemo(() => {
    const counts = {};
    activeTeachers.forEach((t) => { counts[String(t.name || '').trim()] = 0; });
    const recentRows = Object.values(annualMaster || {}).slice(-8);
    recentRows.forEach((r) => {
      [r.worship_presider, r.praise_leader, r.prayer_person].forEach((field) => {
        const s = String(field || '');
        Object.keys(counts).forEach((nm) => { if (nm && s.includes(nm)) counts[nm] += 1; });
      });
    });
    return counts;
  }, [annualMaster, activeTeachers]);

  const upcomingSundayIso = useMemo(() => getUpcomingSundayIso(), []);
  const upcomingConflicts = useMemo(() => {
    const row = annualMaster?.[upcomingSundayIso];
    if (!row) return [];
    const absent = activeTeachers
      .filter((t) => attState?.teacherAtt?.[t.id]?.[upcomingSundayIso] === 'A')
      .map((t) => String(t.name || '').trim());
    if (!absent.length) return [];

    const availableRanked = activeTeachers
      .filter((t) => !absent.includes(String(t.name || '').trim()))
      .map((t) => ({ name: String(t.name || '').trim(), count: dutyLoadMap[String(t.name || '').trim()] || 0 }))
      .sort((a, b) => a.count - b.count);

    const out = [];
    [
      { label: '대표기도', field: 'prayer_person', cur: row.prayer_person || '' },
      { label: '찬양인도', field: 'praise_leader', cur: row.praise_leader || '' },
      { label: '예배사회', field: 'worship_presider', cur: row.worship_presider || '' }
    ].forEach((c) => {
      const hit = absent.find((nm) => c.cur.includes(nm));
      if (hit) out.push({ ...c, absentName: hit, recommended: availableRanked.slice(0, 3) });
    });
    return out;
  }, [annualMaster, upcomingSundayIso, activeTeachers, attState, dutyLoadMap]);

  const unifiedMonthItems = useMemo(() => {
    const items = [];
    // 1) 연간 마스터 주일
    Object.values(annualMaster || {}).forEach((r) => {
      if (!r?.sunday_date || !String(r.sunday_date).startsWith(monthPrefix)) return;
      items.push({
        id: `sun_${r.sunday_date}`,
        date: r.sunday_date,
        time: '10:50',
        category: '예배',
        title: r.sermon_title || '주일 유치부 예배',
        sub: `기도: ${r.prayer_person || '-'} · 헌금: ${r.offering_kid || '-'}${r.part2_event ? ` · 2부: ${r.part2_event}` : ''}`
      });
    });
    // 2) 부서 등록 일정
    events.forEach((e) => {
      if (!e?.event_date || !String(e.event_date).startsWith(monthPrefix)) return;
      items.push({
        id: e.id,
        rawId: e.id,
        date: e.event_date,
        time: e.start_time || '',
        category: e.category || '행사',
        title: e.title,
        sub: `${e.location || ''}${e.owner ? ` · 담당: ${e.owner}` : ''}${e.memo ? ` · ${e.memo}` : ''}`
      });
    });
    // 3) 이달 원아 생일자
    (attState?.students || []).forEach((s) => {
      if (!s || s.active === false) return;
      const p = parseBirthdayMD(s.birthday);
      if (!p || p.month !== calMonth) return;
      const dt = `${calYear}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
      items.push({
        id: `bday_${s.id}`,
        date: dt,
        time: '생일',
        category: '생일',
        title: `${s.name} 어린이 생일`,
        sub: `${s.className || '유치부'}`
      });
    });
    return items.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [annualMaster, events, attState, monthPrefix, calYear, calMonth]);

  // D-14 임박 행사 알림
  const d14Alerts = useMemo(() => {
    const now = new Date();
    const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return events
      .map((e) => {
        const m = String(e.event_date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return null;
        const diff = Math.round((new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() - today0) / 86400000);
        return diff >= 0 && diff <= 14 ? { ...e, dDay: diff } : null;
      })
      .filter(Boolean);
  }, [events]);

  // =====================================================================
  // C. 공식 결재 보고선 데이터 집계 (주간 / 월간 / 분기 + 2주 결석 심방 알림)
  // =====================================================================
  const reportYear = Number(String(reportSunday).slice(0, 4)) || new Date().getFullYear();
  const reportYearSundays = useMemo(() => getYearSundaysIso(reportYear), [reportYear]);

  const reportSummary = useMemo(() => {
    let targetSundays = [reportSunday];
    let periodLabel = `${reportSunday} 주일`;
    if (reportType === 'monthly') {
      const pfx = `${reportYear}-${String(reportMonth).padStart(2, '0')}-`;
      targetSundays = reportYearSundays.filter((d) => d.startsWith(pfx));
      periodLabel = `${reportYear}년 ${reportMonth}월`;
    } else if (reportType === 'quarterly') {
      const startM = (reportQuarter - 1) * 3 + 1;
      targetSundays = reportYearSundays.filter((d) => {
        const mo = Number(d.slice(5, 7));
        return mo >= startM && mo <= startM + 2;
      });
      periodLabel = `${reportYear}년 ${reportQuarter}분기 (${startM}~${startM + 2}월)`;
    }

    const activeStudents = (attState?.students || []).filter((s) => s && !s.isGuest && s.active !== false);
    let sumSP = 0, sumSA = 0, sumTP = 0, sumTA = 0, sumOff = 0, sumSpec = 0, sumNew = 0;
    const rows = targetSundays.map((iso) => {
      const sP = activeStudents.filter((s) => attState?.studentAtt?.[s.id]?.[iso] === 'P').length;
      const sA = activeStudents.filter((s) => attState?.studentAtt?.[s.id]?.[iso] === 'A').length;
      const tP = activeTeachers.filter((t) => attState?.teacherAtt?.[t.id]?.[iso] === 'P').length;
      const tA = activeTeachers.filter((t) => attState?.teacherAtt?.[t.id]?.[iso] === 'A').length;
      const rec = attState?.weeklyRecords?.[iso] || {};
      const off = Number(rec.offering || 0);
      const spec = (rec.specialOfferings || []).reduce((a, x) => a + Number(x.amount || 0), 0);
      const nf = (rec.newFriends || []).length;
      sumSP += sP; sumSA += sA; sumTP += tP; sumTA += tA; sumOff += off; sumSpec += spec; sumNew += nf;
      return { iso, sP, sA, tP, tA, off, spec, nf };
    });

    const recordedWeeks = rows.filter((r) => r.sP + r.sA + r.tP > 0).length || rows.length || 1;
    const avgSP = Math.round(sumSP / recordedWeeks);
    const avgRate = sumSP + sumSA > 0 ? Math.round((sumSP / (sumSP + sumSA)) * 100) : 0;

    // 2주 이상 연속 결석 심방 요망 자동 추출
    const refDate = targetSundays[targetSundays.length - 1] || reportSunday;
    const recent4 = reportYearSundays.filter((d) => d <= refDate).slice(-4).reverse();
    const pastoral = [];
    if (recent4.length >= 2) {
      activeStudents.forEach((s) => {
        let streak = 0;
        for (const dt of recent4) {
          if (attState?.studentAtt?.[s.id]?.[dt] === 'A') streak++;
          else break;
        }
        if (streak >= 2) {
          const rs = attState?.absenceReasons?.[recent4[0]]?.[s.id];
          pastoral.push({
            id: s.id,
            name: s.name,
            className: s.className || '유치부',
            teacher: s.teacher || '',
            streak,
            reason: rs ? `${rs.category}${rs.detail ? `(${rs.detail})` : ''}` : '사유 미기재'
          });
        }
      });
    }

    const recentDecisions = meetings.slice(0, 3).flatMap((m) => m.decisions_json || m.decisions || []).slice(0, 5);
    return {
      periodLabel,
      totalRegistered: activeStudents.length,
      totalTeachers: activeTeachers.length,
      recordedWeeks,
      avgSP,
      avgRate,
      sumSP,
      sumTP,
      sumNew,
      sumOff,
      sumSpec,
      totalOffering: sumOff + sumSpec,
      rows,
      pastoral: pastoral.sort((a, b) => b.streak - a.streak),
      recentDecisions
    };
  }, [reportType, reportSunday, reportYear, reportMonth, reportQuarter, reportYearSundays, attState, activeTeachers, meetings]);

  const buildReportKakaoText = () => {
    const title = reportType === 'weekly' ? '주간 사역 보고' : reportType === 'monthly' ? '월간 결산 보고' : '분기 종합 보고';
    const lines = [
      `[${attState.departmentName || '해성교회 유치부'} ${title}]`,
      `기간: ${reportSummary.periodLabel}`,
      ``,
      `1. 출석 현황 (재적 ${reportSummary.totalRegistered}명 / 교사 ${reportSummary.totalTeachers}명)`,
      `- 평균 학생 출석: ${reportSummary.avgSP}명 (출석률 ${reportSummary.avgRate}%)`,
      `- 누적 출석: 학생 ${reportSummary.sumSP}명 · 교사 ${reportSummary.sumTP}명 · 새친구 ${reportSummary.sumNew}명`,
      ``,
      `2. 헌금 현황`,
      `- 주정 ${formatKRW(reportSummary.sumOff)} / 특별 ${formatKRW(reportSummary.sumSpec)} (합계 ${formatKRW(reportSummary.totalOffering)})`
    ];
    if (reportSummary.pastoral.length > 0) {
      lines.push(``, `3. 심방 요망 (2주 이상 연속 결석: ${reportSummary.pastoral.length}명)`);
      reportSummary.pastoral.forEach((p) => lines.push(`- [${p.className}] ${p.name} (${p.streak}주 결석 / ${p.reason})`));
    }
    if (reportSummary.recentDecisions.length > 0) {
      lines.push(``, `4. 회의 주요 결의`);
      reportSummary.recentDecisions.forEach((d, i) => lines.push(`${i + 1}) ${d}`));
    }
    if (reportNote.trim()) lines.push(``, `5. 특이사항 및 기도제목`, reportNote.trim());
    return lines.join('\n');
  };

  // =====================================================================
  // D. 딥 리서치 스튜디오 v2 핸들러
  // =====================================================================
  const handleRunDeepResearch = async () => {
    if (!String(resTitle || resVerse).trim()) {
      showToast('설교 제목이나 성경 본문을 먼저 입력해 주세요.');
      return;
    }
    setResLoading(true);
    try {
      const out = geminiApiKey
        ? await runDeepSermonResearchWithAI(geminiApiKey, resTitle, resVerse, resChant)
        : runDeepSermonResearch(resTitle, resVerse, resChant);
      setResResult(out);
      showToast(`딥 리서치 완료 (${out.engine === 'gemini' ? 'Gemini 2.5 AI' : '로컬 16대 성경사전'})!`);
    } finally {
      setResLoading(false);
    }
  };

  const handleApplyResearchToJubo = () => {
    if (!resResult) return;
    const curData = loadJson(JUBO_DATA_KEY, {});
    const curMod = loadJson(JUBO_MODULAR_KEY, {});
    const nextData = {
      ...curData,
      sermonTitle: resTitle || curData.sermonTitle,
      sermonVerse: resVerse || curData.sermonVerse,
      chantVerse: resChant || curData.chantVerse
    };
    const nextMod = {
      ...curMod,
      themeKey: resResult.themeKey || curMod.themeKey,
      parentLetter: resResult.parentLetter || curMod.parentLetter,
      familyQuestion: resResult.familyQuestion || curMod.familyQuestion,
      homePrayer: resResult.homePrayer || curMod.homePrayer,
      customOriginalWords: resResult.matchedOriginalWords || curMod.customOriginalWords,
      artPrompts: resResult.artPrompts || curMod.artPrompts
    };
    saveJson(JUBO_DATA_KEY, nextData);
    saveJson(JUBO_MODULAR_KEY, nextMod);
    window.dispatchEvent(new CustomEvent(JUBO_AUTO_APPLY_EVENT, { detail: { data: nextData, modular: nextMod } }));
    window.dispatchEvent(new CustomEvent('haesung:attendance-updated', { detail: { source: 'admin-hub-research' } }));
    showToast('딥 리서치 결과(원어 4단어·부모님 편지·질문·기도·작화 프롬프트)가 주보에 즉시 적용되었습니다!');
  };

  const copyToClip = async (text, key, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(msg);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch (_) {}
  };

  const kanbanCards = useMemo(() => {
    const cards = [];
    (meetings || []).forEach((m) => {
      const items = Array.isArray(m.action_items) ? m.action_items : [];
      items.forEach((it, idx) => {
        const status = it.status || (it.done ? 'done' : 'todo');
        cards.push({
          key: `${m.id}_${idx}`,
          meetingId: m.id,
          meetingTitle: m.title || '회의록',
          meetingDate: m.meeting_date || '',
          itemIndex: idx,
          task: it.task || '',
          owner: it.owner || '미지정',
          due: it.due || '',
          status
        });
      });
    });
    return cards;
  }, [meetings]);

  const moveKanbanCard = async (meetingId, itemIndex, nextStatus) => {
    const nextList = (meetings || []).map((m) => {
      if (m.id !== meetingId) return m;
      const items = (Array.isArray(m.action_items) ? m.action_items : []).map((it, i) =>
        i === itemIndex ? { ...it, status: nextStatus, done: nextStatus === 'done' } : it
      );
      return { ...m, action_items: items, updated_at: new Date().toISOString() };
    });
    setMeetings(nextList);
    saveJson(MEETINGS_KEY, nextList);
    const target = nextList.find((m) => m.id === meetingId);
    if (supabase && target) {
      try {
        await supabase.from('haesung_meeting_minutes').upsert(target, { onConflict: 'id' });
      } catch (_) {}
    }
  };

  const handleAddQuickTask = async () => {
    if (!quickTask.task.trim()) return showToast('할 일 내용을 입력해 주세요.');
    const targetMeeting = meetings[0];
    const newItem = {
      task: quickTask.task.trim(),
      owner: quickTask.owner.trim() || '담당 미지정',
      due: quickTask.due || '',
      status: 'todo',
      done: false
    };
    let nextList;
    if (targetMeeting) {
      nextList = meetings.map((m, i) =>
        i === 0 ? { ...m, action_items: [newItem, ...(m.action_items || [])], updated_at: new Date().toISOString() } : m
      );
    } else {
      const created = {
        id: `mtg_${Date.now()}`,
        meeting_date: todayIso(),
        title: `${calMonth}월 사역 실행 과제`,
        category: '주간나눔',
        attendees: [],
        transcript: '',
        summary: '',
        decisions: [],
        action_items: [newItem],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      nextList = [created];
    }
    setMeetings(nextList);
    saveJson(MEETINGS_KEY, nextList);
    setQuickTask({ task: '', owner: '', due: '' });
    if (supabase && nextList[0]) {
      try {
        await supabase.from('haesung_meeting_minutes').upsert(nextList[0], { onConflict: 'id' });
      } catch (_) {}
    }
    showToast('칸반 보드에 과제가 추가되었습니다.');
  };

  const activeHeaderTitle =
    activeTab === 'meetings'
      ? '회의록 · 과제'
      : activeTab === 'calendar'
      ? '사역 일정표'
      : activeTab === 'reports'
      ? '결재 보고서'
      : '말씀 리서치';

  const goScreen = (id) => {
    if (typeof setActiveScreen === 'function') setActiveScreen(id);
    else window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: id } }));
  };

  const ui = {
    page: isDark ? 'bg-[#0F1117] text-slate-100' : 'bg-[#F5F6F8] text-slate-900',
    card: isDark ? 'bg-[#171A23] border-white/10' : 'bg-white border-slate-200',
    sub: isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200/80',
    input: isDark ? 'bg-[#0F1117] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900',
    muted: isDark ? 'text-slate-400' : 'text-slate-500'
  };

  return (
    <div className={`min-h-screen w-full flex flex-col ${ui.page}`}>
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          html, body, #root { position: static !important; overflow: visible !important; height: auto !important; }
          body > *:not(#haesung-admin-print-root) { display: none !important; }
          #haesung-admin-print-root { display: block !important; background: #FFFFFF !important; color: #111827 !important; }
        }
      `}</style>

      {/* 상단 고정 헤더 (모바일·PC 단일 행 클린 구성) */}
      <header className={`sticky top-0 z-30 border-b px-3 sm:px-5 py-2 flex items-center justify-between gap-2 backdrop-blur-md ${isDark ? 'bg-[#131620]/95 border-white/10' : 'bg-white/95 border-slate-200'}`}>
        <div className="flex items-center gap-2 min-w-0">
          {typeof setIsSidebarOpen === 'function' && (
            <button type="button" onClick={() => setIsSidebarOpen((v) => !v)} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.sub}`} title="메뉴">
              <Menu className="w-4 h-4" />
            </button>
          )}
          {onBack && (
            <button type="button" onClick={onBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.sub}`} title="뒤로">
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <h1 className="text-[15px] sm:text-[16px] font-black tracking-tight truncate">{activeHeaderTitle}</h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => { refreshLiveSources(); showToast('최신 데이터를 동기화했습니다.'); }}
            className={`h-8 px-2 sm:px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.sub}`}
            title="동기화"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">동기화</span>
          </button>
          <button
            type="button"
            onClick={() => goScreen('juboStudio')}
            className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-black text-white text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>주보</span>
          </button>
        </div>
      </header>

      {/* 4대 핵심 모듈 탭 바 (PC/태블릿 상단, 모바일은 하단 썸존 바 자동 전환) */}
      <div className={`hidden md:block border-b px-3 sm:px-5 py-2 ${isDark ? 'bg-[#151822] border-white/10' : 'bg-white border-slate-200'}`}>
        <div className="max-w-[1280px] mx-auto grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {[
            { id: 'meetings', label: '회의록 · 칸반', sub: `회의 ${meetings.length} · 과제 ${kanbanCards.filter((c) => c.status !== 'done').length}`, icon: Mic },
            { id: 'calendar', label: '사역 일정표', sub: upcomingConflicts.length ? `충돌 ${upcomingConflicts.length}건` : `${calMonth}월 ${unifiedMonthItems.length}건`, icon: Calendar },
            { id: 'reports', label: '결재 보고서', sub: reportSummary.pastoral.length ? `심방 ${reportSummary.pastoral.length}명` : '주간·월간·분기', icon: ClipboardCheck },
            { id: 'research', label: '말씀 리서치', sub: '원어·공과·질문', icon: Compass }
          ].map((t) => {
            const Icon = t.icon;
            const act = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                  act
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : isDark
                    ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${act ? 'bg-white/15 text-amber-300' : 'bg-white border border-slate-200 text-slate-700'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-black truncate">{t.label}</div>
                  <div className={`text-[10px] truncate ${act ? 'text-slate-300' : ui.muted}`}>{t.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 메인 콘텐츠 컨테이너 */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto p-3 sm:p-5 pb-24 md:pb-12 safe-area-bottom">
        {/* =============================================================== */}
        {/* TAB 1: 교사 회의록 & 월례회 STT 자동화                           */}
        {/* =============================================================== */}
        {activeTab === 'meetings' && (
          <div className="space-y-3.5">
            {/* Confluence 문서형 / Jira 칸반 보드 전환 바 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={`inline-flex p-1 rounded-xl border ${ui.card}`}>
                <button
                  type="button"
                  onClick={() => setMeetingView('doc')}
                  className={`h-8 px-3 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    meetingView === 'doc' ? 'bg-slate-900 text-white' : ui.muted
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> 회의록 문서
                </button>
                <button
                  type="button"
                  onClick={() => setMeetingView('kanban')}
                  className={`h-8 px-3 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    meetingView === 'kanban' ? 'bg-slate-900 text-white' : ui.muted
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> 실행 과제 칸반
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none ${meetingView === 'kanban' ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'}`}>
                    {kanbanCards.length}
                  </span>
                </button>
              </div>
              <div className={`text-[11px] font-bold ${ui.muted}`}>
                진행 중 {kanbanCards.filter((c) => c.status === 'doing').length} · 완료 {kanbanCards.filter((c) => c.status === 'done').length}
              </div>
            </div>

            {meetingView === 'kanban' ? (
              <div className="space-y-3.5">
                {/* 빠른 과제 등록 바 */}
                <div className={`p-3 rounded-2xl border grid grid-cols-1 sm:grid-cols-12 gap-2 ${ui.card}`}>
                  <input
                    type="text"
                    value={quickTask.task}
                    onChange={(e) => setQuickTask((p) => ({ ...p, task: e.target.value }))}
                    placeholder="새 실행 과제 입력 (예: 성탄 발표회 의상 안내 발송)"
                    className={`sm:col-span-6 h-9 px-3 rounded-xl border text-[12px] font-bold ${ui.input}`}
                  />
                  <input
                    type="text"
                    value={quickTask.owner}
                    onChange={(e) => setQuickTask((p) => ({ ...p, owner: e.target.value }))}
                    placeholder="담당 교사"
                    className={`sm:col-span-2 h-9 px-2.5 rounded-xl border text-[12px] ${ui.input}`}
                  />
                  <input
                    type="date"
                    value={quickTask.due}
                    onChange={(e) => setQuickTask((p) => ({ ...p, due: e.target.value }))}
                    className={`sm:col-span-2 h-9 px-2 rounded-xl border text-[11.5px] font-mono ${ui.input}`}
                  />
                  <button
                    type="button"
                    onClick={handleAddQuickTask}
                    className="sm:col-span-2 h-9 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[12px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> 과제 추가
                  </button>
                </div>

                {/* Jira 스타일 3열 칸반 보드 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { id: 'todo', label: '할 일', dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700' },
                    { id: 'doing', label: '진행 중', dot: 'bg-blue-500', badge: 'bg-blue-50 text-blue-700' },
                    { id: 'done', label: '완료', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700' }
                  ].map((col) => {
                    const colCards = kanbanCards.filter((c) => c.status === col.id);
                    return (
                      <div key={col.id} className={`rounded-2xl border p-3 space-y-2.5 min-h-[260px] ${ui.card}`}>
                        <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/70">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                            <span className="text-[13px] font-black">{col.label}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-mono font-black ${col.badge}`}>
                            {colCards.length}
                          </span>
                        </div>

                        {colCards.length === 0 ? (
                          <div className={`py-10 text-center text-[11.5px] ${ui.muted}`}>해당 상태의 과제가 없습니다.</div>
                        ) : (
                          <div className="space-y-2">
                            {colCards.map((card) => (
                              <div key={card.key} className={`p-3 rounded-xl border space-y-2 transition-shadow hover:shadow-sm ${ui.sub}`}>
                                <div className={`text-[12.5px] font-bold leading-snug ${card.status === 'done' ? 'line-through opacity-60' : ''}`}>
                                  {card.task}
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
                                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold">
                                    {card.owner}
                                  </span>
                                  <span className={`font-mono ${ui.muted}`}>{card.due || card.meetingDate}</span>
                                </div>
                                <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60">
                                  <span className={`text-[10px] truncate max-w-[130px] ${ui.muted}`}>{card.meetingTitle}</span>
                                  <div className="flex items-center gap-1">
                                    {col.id !== 'todo' && (
                                      <button
                                        type="button"
                                        onClick={() => moveKanbanCard(card.meetingId, card.itemIndex, col.id === 'done' ? 'doing' : 'todo')}
                                        className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                                      >
                                        이전
                                      </button>
                                    )}
                                    {col.id !== 'done' && (
                                      <button
                                        type="button"
                                        onClick={() => moveKanbanCard(card.meetingId, card.itemIndex, col.id === 'todo' ? 'doing' : 'done')}
                                        className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold hover:bg-black cursor-pointer"
                                      >
                                        {col.id === 'todo' ? '시작' : '완료'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3.5 ${ui.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-black">회의록 작성</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => (isRecording ? stopMtgRecording() : startMtgRecording())}
                    className={`h-9 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                      isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-900 text-white hover:bg-black'
                    }`}
                  >
                    {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {isRecording ? '녹음 중지' : '실시간 녹음'}
                  </button>
                  <input ref={audioUploadRef} type="file" accept="audio/*" className="hidden" onChange={(e) => { handleMeetingAudioUpload(e.target.files?.[0]); e.target.value = ''; }} />
                  <button
                    type="button"
                    onClick={() => audioUploadRef.current?.click()}
                    className={`h-9 px-3 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.sub}`}
                  >
                    <Upload className="w-3.5 h-3.5" /> 녹음파일(.m4a)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="date"
                  value={meetingForm.meeting_date}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, meeting_date: e.target.value }))}
                  className={`sm:col-span-4 h-9 px-2.5 rounded-xl border text-[12px] font-mono ${ui.input}`}
                />
                <input
                  type="text"
                  value={meetingForm.title}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="회의 제목 (예: 12월 성탄절 준비 교사 회의)"
                  className={`sm:col-span-5 h-9 px-2.5 rounded-xl border text-[12px] font-bold ${ui.input}`}
                />
                <select
                  value={meetingForm.category}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, category: e.target.value }))}
                  className={`sm:col-span-3 h-9 px-2.5 rounded-xl border text-[12px] font-bold ${ui.input}`}
                >
                  <option>월례회</option>
                  <option>행사준비</option>
                  <option>주간나눔</option>
                  <option>임원회의</option>
                </select>
              </div>

              {/* 참석 교사 원터치 토글 */}
              {activeTeachers.length > 0 && (
                <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.sub}`}>
                  <div className="text-[10.5px] font-bold opacity-75">참석 교사 체크 ({meetingForm.attendees.length}/{activeTeachers.length}명)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeTeachers.map((t) => {
                      const on = meetingForm.attendees.includes(t.name);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            setMeetingForm((p) => ({
                              ...p,
                              attendees: on ? p.attendees.filter((x) => x !== t.name) : [...p.attendees, t.name]
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            on ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className={`block text-[11px] font-bold mb-1 ${ui.muted}`}>회의 녹음 원문 / 메모 붙여넣기</label>
                <textarea
                  rows={5}
                  value={meetingForm.raw_transcript}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, raw_transcript: e.target.value }))}
                  placeholder="예: 12월 20일 성탄 발표회 리허설을 12시 30분에 2층 유치부실에서 진행하기로 확정했습니다. 김혜영 선생님이 간식과 성탄 선물 포장을 맡아주시기로 했습니다. 다음 주보 공지에 발표회 의상 안내를 넣어주세요."
                  className={`w-full p-3 rounded-xl border text-[12.5px] leading-relaxed outline-none ${ui.input}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isAnalyzingMtg}
                  onClick={handleAnalyzeMeeting}
                  className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isAnalyzingMtg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  AI 회의록 구조화 (안건·결정·할일)
                </button>
                <button
                  type="button"
                  onClick={handleSaveMeeting}
                  className="h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> 회의록 저장
                </button>
              </div>

              {/* 구조화 결과 & 1-Click 주보/일정 파급 */}
              {(meetingForm.summary_text || meetingForm.decisions.length > 0 || meetingForm.actions.length > 0) && (
                <div className={`p-3.5 rounded-2xl border space-y-3 ${ui.sub}`}>
                  {meetingForm.summary_text && (
                    <div>
                      <div className="text-[11px] font-black text-indigo-700 mb-1">핵심 요약</div>
                      <p className="text-[12.5px] leading-relaxed">{meetingForm.summary_text}</p>
                    </div>
                  )}

                  {meetingForm.decisions.length > 0 && (
                    <div>
                      <div className="text-[11px] font-black text-emerald-700 mb-1">확정 결정사항</div>
                      <ul className="space-y-1 text-[12px]">
                        {meetingForm.decisions.map((d, i) => <li key={i}>• {d}</li>)}
                      </ul>
                    </div>
                  )}

                  {meetingForm.actions.length > 0 && (
                    <div>
                      <div className="text-[11px] font-black text-rose-700 mb-1">담당자별 실행 과제 (체크리스트)</div>
                      <div className="space-y-1.5">
                        {meetingForm.actions.map((a) => (
                          <label key={a.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200 text-[11.5px] text-slate-800 cursor-pointer">
                            <span className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={Boolean(a.done)}
                                onChange={() =>
                                  setMeetingForm((p) => ({
                                    ...p,
                                    actions: p.actions.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x))
                                  }))
                                }
                                className="rounded accent-emerald-700"
                              />
                              <span className={`font-bold shrink-0 text-emerald-700`}>{a.owner}</span>
                              <span className={`truncate ${a.done ? 'line-through opacity-50' : ''}`}>{a.task}</span>
                            </span>
                            <span className="font-mono text-[10px] text-slate-400 shrink-0">{a.due}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 원클릭 주보 공지 & 일정표 연동 버튼 */}
                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap gap-2">
                    {meetingForm.notice_draft && (
                      <button
                        type="button"
                        onClick={() => handlePushNoticeToJubo(meetingForm.notice_draft)}
                        className="h-9 px-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> 주보 공지란에 즉시 반영
                      </button>
                    )}
                    {meetingForm.detectedEvent?.event_date && (
                      <button
                        type="button"
                        onClick={() => handleAddEvent(meetingForm.detectedEvent)}
                        className="h-9 px-3 rounded-xl bg-slate-900 text-white text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" /> 일정표 등록 ({meetingForm.detectedEvent.event_date})
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 우측: 저장된 회의록 아카이브 */}
            <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-black">저장된 회의록 ({meetings.length})</h3>
                <button
                  type="button"
                  onClick={() =>
                    setMeetingForm({
                      id: `mtg_${Date.now()}`,
                      meeting_date: todayIso(),
                      title: `${new Date().getMonth() + 1}월 유치부 교사 회의`,
                      category: '월례회',
                      attendees: [],
                      raw_transcript: '',
                      summary_text: '',
                      agendas: [],
                      decisions: [],
                      actions: [],
                      notice_draft: '',
                      detectedEvent: null
                    })
                  }
                  className="h-8 px-2.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> 새 회의록
                </button>
              </div>

              {meetings.length === 0 ? (
                <div className={`py-12 text-center text-[12px] ${ui.muted}`}>
                  아직 저장된 회의록이 없습니다. 좌측에서 음성 녹음이나 메모로 첫 회의록을 만들어 보세요.
                </div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {meetings.map((m) => (
                    <div
                      key={m.id}
                      onClick={() =>
                        setMeetingForm({
                          id: m.id,
                          meeting_date: m.meeting_date,
                          title: m.title,
                          category: m.category,
                          attendees: m.attendees_json || [],
                          raw_transcript: m.raw_transcript || '',
                          summary_text: m.summary_text || '',
                          agendas: m.agendas_json || [],
                          decisions: m.decisions_json || [],
                          actions: m.actions_json || [],
                          notice_draft: m.notice_draft || '',
                          detectedEvent: null
                        })
                      }
                      className={`p-3 rounded-xl border cursor-pointer hover:border-emerald-500 transition-all ${ui.sub}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-black truncate">{m.title}</span>
                        <span className="text-[10.5px] font-mono opacity-70 shrink-0">{m.meeting_date}</span>
                      </div>
                      {m.summary_text && <p className={`text-[11px] mt-1 line-clamp-2 ${ui.muted}`}>{m.summary_text}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: 통합 사역 일정표 + 결석 당번 충돌 & 대타 자동 추천        */}
        {/* =============================================================== */}
        {activeTab === 'calendar' && (
          <div className="space-y-4">
            {/* 상단 실시간 경고 배너 (결석 교사 당번 충돌 + D-14 임박 행사) */}
            {(upcomingConflicts.length > 0 || d14Alerts.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {upcomingConflicts.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2">
                    <div className="flex items-center gap-1.5 text-[12.5px] font-black text-rose-700">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      이번 주일({upcomingSundayIso}) 결석 교사 당번 충돌 ({upcomingConflicts.length}건)
                    </div>
                    {upcomingConflicts.map((cf, i) => (
                      <div key={i} className="p-2 rounded-xl bg-white border border-rose-200 text-[11.5px] space-y-1">
                        <div><b>{cf.label}</b>: <span className="text-rose-600 font-bold">{cf.absentName}</span> 선생님 결석</div>
                        <div className="text-[11px] text-slate-600">
                          추천 대타(최근 당번 최소순):{' '}
                          {cf.recommended.map((r) => `${r.name}(${r.count}회)`).join(' · ') || '교사 명단 확인'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {d14Alerts.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-black text-amber-800 flex items-center gap-1.5">
                        <Clock className="w-4 h-4" /> D-14 임박 사역 행사 ({d14Alerts.length}건)
                      </span>
                      <button type="button" onClick={() => goScreen('christmasInvite')} className="text-[11px] font-black text-rose-700 underline cursor-pointer">
                        모바일 초청장 열기
                      </button>
                    </div>
                    {d14Alerts.slice(0, 3).map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between text-[11.5px] bg-white px-2.5 py-1.5 rounded-lg border border-amber-200">
                        <span className="font-bold truncate">{ev.title}</span>
                        <span className="font-mono font-black text-rose-600 shrink-0">{ev.dDay === 0 ? 'D-DAY' : `D-${ev.dDay}`}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* 좌측: 월간 통합 타임라인 */}
              <div className={`lg:col-span-8 rounded-2xl border p-4 space-y-3 ${ui.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 1) { setCalYear((y) => y - 1); setCalMonth(12); }
                        else setCalMonth((m) => m - 1);
                      }}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.sub}`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <h2 className="text-[15.5px] sm:text-[16px] font-black font-mono whitespace-nowrap">{calYear}년 {calMonth}월</h2>
                    <button
                      type="button"
                      onClick={() => {
                        if (calMonth === 12) { setCalYear((y) => y + 1); setCalMonth(1); }
                        else setCalMonth((m) => m + 1);
                      }}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.sub}`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <span className={`text-[11px] font-bold whitespace-nowrap ${ui.muted}`}>일정 {unifiedMonthItems.length}건</span>
                </div>

                {unifiedMonthItems.length === 0 ? (
                  <div className={`py-12 text-center text-[12px] ${ui.muted}`}>
                    {calYear}년 {calMonth}월에 등록된 일정이 없습니다. 우측에서 행사·회의 일정을 추가하거나 주보 스튜디오에서 52주 CSV를 올려보세요.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {unifiedMonthItems.map((it) => {
                      const badgeCls =
                        it.category === '예배'
                          ? 'bg-emerald-100 text-emerald-800'
                          : it.category === '생일'
                          ? 'bg-rose-100 text-rose-700'
                          : it.category === '회의'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-amber-100 text-amber-800';
                      return (
                        <div key={it.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${ui.sub}`}>
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-16 shrink-0 text-center">
                              <div className="text-[12px] font-mono font-black">{it.date.slice(5)}</div>
                              <div className={`text-[10px] font-mono ${ui.muted}`}>{it.time}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${badgeCls}`}>{it.category}</span>
                            <div className="min-w-0">
                              <div className="text-[13px] font-black truncate">{it.title}</div>
                              {it.sub && <div className={`text-[11px] truncate ${ui.muted}`}>{it.sub}</div>}
                            </div>
                          </div>
                          {it.rawId && (
                            <button type="button" onClick={() => handleDeleteEvent(it.rawId)} className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 우측: 빠른 행사·리허설·회의 일정 추가 */}
              <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-2.5 ${ui.card}`}>
                <h3 className="text-[14px] font-black">새 사역 일정 등록</h3>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={newEv.event_date} onChange={(e) => setNewEv((p) => ({ ...p, event_date: e.target.value }))} className={`h-9 px-2.5 rounded-xl border text-[12px] font-mono ${ui.input}`} />
                  <input type="text" value={newEv.start_time} onChange={(e) => setNewEv((p) => ({ ...p, start_time: e.target.value }))} placeholder="12:20" className={`h-9 px-2.5 rounded-xl border text-[12px] font-mono ${ui.input}`} />
                </div>
                <input type="text" value={newEv.title} onChange={(e) => setNewEv((p) => ({ ...p, title: e.target.value }))} placeholder="일정 제목 (예: 성탄 발표회 리허설)" className={`w-full h-9 px-2.5 rounded-xl border text-[12px] font-bold ${ui.input}`} />
                <div className="grid grid-cols-2 gap-2">
                  <select value={newEv.category} onChange={(e) => setNewEv((p) => ({ ...p, category: e.target.value }))} className={`h-9 px-2.5 rounded-xl border text-[12px] font-bold ${ui.input}`}>
                    <option>행사</option>
                    <option>리허설</option>
                    <option>회의</option>
                    <option>심방</option>
                  </select>
                  <input type="text" value={newEv.owner} onChange={(e) => setNewEv((p) => ({ ...p, owner: e.target.value }))} placeholder="담당 교사" className={`h-9 px-2.5 rounded-xl border text-[12px] ${ui.input}`} />
                </div>
                <input type="text" value={newEv.location} onChange={(e) => setNewEv((p) => ({ ...p, location: e.target.value }))} placeholder="장소" className={`w-full h-9 px-2.5 rounded-xl border text-[12px] ${ui.input}`} />
                <input type="text" value={newEv.memo} onChange={(e) => setNewEv((p) => ({ ...p, memo: e.target.value }))} placeholder="준비물 / 메모" className={`w-full h-9 px-2.5 rounded-xl border text-[12px] ${ui.input}`} />
                <button
                  type="button"
                  onClick={() => {
                    handleAddEvent(newEv);
                    setNewEv((p) => ({ ...p, title: '', memo: '' }));
                  }}
                  className="w-full h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> 일정표에 추가
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: 공식 결재 보고선 (주간 · 월간 · 분기 + 2주 결석 심방)     */}
        {/* =============================================================== */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${ui.card}`}>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'weekly', label: '주간 보고서' },
                  { id: 'monthly', label: '월간 결산 보고서' },
                  { id: 'quarterly', label: '분기 종합 보고서' }
                ].map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => setReportType(rt.id)}
                    className={`h-9 px-3 rounded-xl text-[12px] font-black cursor-pointer ${
                      reportType === rt.id ? 'bg-slate-900 text-white' : `${ui.sub} border`
                    }`}
                  >
                    {rt.label}
                  </button>
                ))}

                {reportType === 'weekly' && (
                  <select value={reportSunday} onChange={(e) => setReportSunday(e.target.value)} className={`h-9 px-2.5 rounded-xl border text-[12px] font-mono font-bold ${ui.input}`}>
                    {reportYearSundays.map((iso) => <option key={iso} value={iso}>{iso}</option>)}
                  </select>
                )}
                {reportType === 'monthly' && (
                  <select value={reportMonth} onChange={(e) => setReportMonth(Number(e.target.value))} className={`h-9 px-2.5 rounded-xl border text-[12px] font-bold ${ui.input}`}>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{reportYear}년 {m}월</option>)}
                  </select>
                )}
                {reportType === 'quarterly' && (
                  <select value={reportQuarter} onChange={(e) => setReportQuarter(Number(e.target.value))} className={`h-9 px-2.5 rounded-xl border text-[12px] font-bold ${ui.input}`}>
                    {[1, 2, 3, 4].map((q) => <option key={q} value={q}>{reportYear}년 {q}분기</option>)}
                  </select>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyToClip(buildReportKakaoText(), 'report', '교역자·임원 카톡 보고서가 복사되었습니다!')}
                  className="h-9 px-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-[12px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'report' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} 카톡 보고 복사
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[12px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> A4 인쇄
                </button>
              </div>
            </div>

            {/* 결재선 커스텀 편집 */}
            <div className={`px-3 py-2 rounded-xl border flex flex-wrap items-center gap-2 text-[11px] ${ui.card}`}>
              <span className="font-black shrink-0">결재선 직책(쉼표 구분):</span>
              <input
                type="text"
                value={approvers.join(', ')}
                onChange={(e) => {
                  const next = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                  if (next.length > 0) setApprovers(next.slice(0, 6));
                }}
                className={`flex-1 min-w-[200px] h-7 px-2 rounded-lg border text-[11.5px] font-bold outline-none ${ui.input}`}
              />
            </div>

            {/* 공식 결재선 미리보기 시트 */}
            <div className="max-w-[820px] mx-auto bg-white text-slate-900 rounded-2xl border border-slate-300 shadow-sm p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b-2 border-slate-900">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">{attState.departmentName || '해성교회 유치부'}</div>
                  <h2 className="text-[21px] font-black tracking-tight mt-0.5">
                    {reportType === 'weekly' ? '주간 사역 결재 보고서' : reportType === 'monthly' ? '월간 사역 결산 보고서' : '분기 종합 사역 보고서'}
                  </h2>
                  <div className="text-[12px] font-bold text-slate-600 mt-1">보고 기간: {reportSummary.periodLabel}</div>
                </div>

                {/* 결재란 테이블 (모바일 가로 스크롤 · 줄바꿈 방지) */}
                <div className="overflow-x-auto max-w-full">
                  <table className="border-collapse text-[11px] text-center">
                    <thead>
                      <tr className="bg-slate-50">
                        {approvers.map((ap, i) => (
                          <th key={i} className="border border-slate-700 px-2.5 py-1 font-black whitespace-nowrap">{ap}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {approvers.map((_, i) => (
                          <td key={i} className="border border-slate-700 h-11 min-w-[54px]" />
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 핵심 KPI 4칸 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10.5px] font-bold text-slate-500">주평균 학생 출석</div>
                  <div className="text-[20px] font-black font-mono text-slate-900 mt-0.5">{reportSummary.avgSP}명</div>
                  <div className="text-[10px] text-emerald-700 font-bold">출석률 {reportSummary.avgRate}%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10.5px] font-bold text-slate-500">누적 출석 / 새친구</div>
                  <div className="text-[20px] font-black font-mono text-slate-900 mt-0.5">{reportSummary.sumSP}명</div>
                  <div className="text-[10px] text-indigo-700 font-bold">새친구 +{reportSummary.sumNew}명</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10.5px] font-bold text-slate-500">총 헌금 합계</div>
                  <div className="text-[17px] font-black font-mono text-slate-900 mt-1">{formatKRW(reportSummary.totalOffering)}</div>
                  <div className="text-[10px] text-slate-500">주정 {formatKRW(reportSummary.sumOff)}</div>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-[10.5px] font-bold text-rose-600">심방 요망 (2주↑결석)</div>
                  <div className="text-[20px] font-black font-mono text-rose-700 mt-0.5">{reportSummary.pastoral.length}명</div>
                  <div className="text-[10px] text-rose-600 font-bold">담임 심방 확인 필요</div>
                </div>
              </div>

              {/* 2주 이상 연속 결석 심방 요망 자동 리스트 */}
              {reportSummary.pastoral.length > 0 && (
                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                  <div className="text-[12.5px] font-black text-rose-800 flex items-center gap-1.5">
                    <HeartHandshake className="w-4 h-4" /> 심방 요망 어린이 (2주 이상 연속 결석 자동 추출)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11.5px]">
                    {reportSummary.pastoral.map((p) => (
                      <div key={p.id} className="px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 flex items-center justify-between gap-2">
                        <span><b>[{p.className}] {p.name}</b> ({p.streak}주 결석)</span>
                        <span className="text-[10.5px] text-slate-500 truncate">{p.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 주차별 상세 표 */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[12px] border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 p-2 text-left">주일 일자</th>
                      <th className="border border-slate-300 p-2 text-center">학생 출석/결석</th>
                      <th className="border border-slate-300 p-2 text-center">교사 출석</th>
                      <th className="border border-slate-300 p-2 text-center">새친구</th>
                      <th className="border border-slate-300 p-2 text-right">주정+특별헌금</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportSummary.rows.map((r) => (
                      <tr key={r.iso}>
                        <td className="border border-slate-300 p-2 font-mono font-bold">{r.iso}</td>
                        <td className="border border-slate-300 p-2 text-center font-mono">{r.sP} / {r.sA}</td>
                        <td className="border border-slate-300 p-2 text-center font-mono">{r.tP}명</td>
                        <td className="border border-slate-300 p-2 text-center font-mono">{r.nf}명</td>
                        <td className="border border-slate-300 p-2 text-right font-mono font-bold">{formatKRW(r.off + r.spec)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 특이사항 · 기도제목 입력 */}
              <div>
                <label className="block text-[11.5px] font-black text-slate-700 mb-1">특이사항 · 교역자/당회 건의 및 기도제목</label>
                <textarea
                  rows={3}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="보고서에 포함할 특이사항이나 기도제목을 입력해 주세요."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-[12px] leading-relaxed outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 4: 딥 리서치 스튜디오 v2 (16대 성경사전 + Gemini 2.5 하이브리드) */}
        {/* =============================================================== */}
        {activeTab === 'research' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-black flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-emerald-600" /> 말씀 · 공과 리서치
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const fresh = loadJson(JUBO_DATA_KEY, {});
                    setResTitle(fresh.sermonTitle || '');
                    setResVerse(fresh.sermonVerse || '');
                    setResChant(fresh.chantVerse || fresh.verseRef || '');
                    showToast('현재 주보의 설교 제목과 본문을 불러왔습니다.');
                  }}
                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.sub}`}
                >
                  현재 주보 불러오기
                </button>
              </div>
              <p className={`text-[11.5px] leading-relaxed ${ui.muted}`}>
                설교 제목과 본문을 입력하면 <b>원어 해설 · 공과 스크립트 · 분반 질문 · 가정 편지</b>를 한 번에 정리합니다.
              </p>

              <div className="space-y-2.5">
                <div>
                  <label className={`block text-[11px] font-bold mb-1 ${ui.muted}`}>설교 제목</label>
                  <input type="text" value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="예: 내 생명의 주인은 하나님이에요!" className={`w-full h-10 px-3 rounded-xl border text-[12.5px] font-bold ${ui.input}`} />
                </div>
                <div>
                  <label className={`block text-[11px] font-bold mb-1 ${ui.muted}`}>성경 본문</label>
                  <input type="text" value={resVerse} onChange={(e) => setResVerse(e.target.value)} placeholder="예: 예레미야 29장 11절 / 누가복음 2장 14절" className={`w-full h-10 px-3 rounded-xl border text-[12.5px] ${ui.input}`} />
                </div>
                <div>
                  <label className={`block text-[11px] font-bold mb-1 ${ui.muted}`}>이달 암송 장절 (선택)</label>
                  <input type="text" value={resChant} onChange={(e) => setResChant(e.target.value)} placeholder="예: 전도서 3장 2절" className={`w-full h-10 px-3 rounded-xl border text-[12.5px] ${ui.input}`} />
                </div>
                <button
                  type="button"
                  disabled={resLoading}
                  onClick={handleRunDeepResearch}
                  className="w-full h-11 rounded-xl bg-slate-900 hover:bg-black text-white text-[13px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {resLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
                  {geminiApiKey ? 'AI 말씀 리서치 실행' : '성경사전 리서치 실행'}
                </button>
              </div>
            </div>

            <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3.5 ${ui.card}`}>
              {!resResult ? (
                <div className={`py-16 text-center text-[12.5px] ${ui.muted}`}>
                  좌측에 이번 주 설교 제목과 본문을 입력하고 <b>딥 리서치 실행</b>을 눌러주세요.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black mr-1.5">
                        {resResult.engine === 'gemini' ? 'GEMINI 2.5 AI' : 'LOCAL BIBLE DB'}
                      </span>
                      <span className="text-[14px] font-black">{resResult.themeName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyResearchToJubo}
                      className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> 주보에 원클릭 적용
                    </button>
                  </div>

                  {resResult.theologicalCore && (
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-[12.5px] font-bold">
                      신학적 핵심: {resResult.theologicalCore}
                    </div>
                  )}

                  {/* 원어 4단어 */}
                  <div>
                    <div className="text-[11.5px] font-black mb-1.5">주보 활동지용 원어 보물 단어 4개</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(resResult.matchedOriginalWords || []).map((w, i) => (
                        <div key={i} className={`p-2.5 rounded-xl border text-center ${ui.sub}`}>
                          <div className="text-[18px] font-black text-rose-700">{w.orig}</div>
                          <div className="text-[11px] font-bold mt-0.5">[{w.sound}]</div>
                          <div className="text-[11.5px] font-black mt-0.5">{w.kor}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 공과 10분 스크립트 & 분반 질문 3단계 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className={`p-3 rounded-xl border space-y-1.5 ${ui.sub}`}>
                      <div className="text-[11.5px] font-black text-emerald-700">교사용 공과 10분 진행 스크립트</div>
                      {(resResult.lessonScript || []).map((s, i) => <div key={i} className="text-[11.5px] leading-relaxed">• {s}</div>)}
                    </div>
                    <div className={`p-3 rounded-xl border space-y-1.5 ${ui.sub}`}>
                      <div className="text-[11.5px] font-black text-amber-700">4~7세 분반 질문 3단계</div>
                      {(resResult.kidsQuestions || []).map((q, i) => <div key={i} className="text-[11.5px] leading-relaxed">• {q}</div>)}
                    </div>
                  </div>

                  {/* 주보 부모님 편지 / 가정 대화 / 잠자리 기도 */}
                  <div className={`p-3 rounded-xl border space-y-1.5 text-[12px] ${ui.sub}`}>
                    <div className="text-[11.5px] font-black text-rose-700">주보 자동 연계 문구</div>
                    <p className="whitespace-pre-line leading-relaxed">{resResult.parentLetter}</p>
                    <div className="font-bold pt-1">질문: {resResult.familyQuestion}</div>
                    <div className="opacity-85">기도: {resResult.homePrayer}</div>
                  </div>

                  {/* 나노바나나 작화 프롬프트 복사 */}
                  {resResult.artPrompts && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => copyToClip(resResult.artPrompts.storybook, 'p_story', '표지 일러스트 프롬프트 복사 완료!')}
                        className={`h-8 px-3 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.sub}`}
                      >
                        <Copy className="w-3.5 h-3.5" /> 표지 작화 프롬프트 복사
                      </button>
                      <button
                        type="button"
                        onClick={() => copyToClip(resResult.artPrompts.coloring, 'p_color', '색칠 도안 프롬프트 복사 완료!')}
                        className={`h-8 px-3 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.sub}`}
                      >
                        <Copy className="w-3.5 h-3.5" /> 색칠도안 프롬프트 복사
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* 모바일 전용 하단 썸존 네비게이션 바 */}
      <nav className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t px-1.5 pt-1 pb-2 backdrop-blur-lg ${isDark ? 'bg-[#131620]/95 border-white/10' : 'bg-white/95 border-slate-200'}`}>
        <div className="grid grid-cols-4 gap-1">
          {[
            { id: 'meetings', label: '회의록', icon: Mic },
            { id: 'calendar', label: '일정표', icon: Calendar },
            { id: 'reports', label: '결재보고', icon: ClipboardCheck },
            { id: 'research', label: '딥리서치', icon: Compass }
          ].map((t) => {
            const Icon = t.icon;
            const act = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  act ? (isDark ? 'text-amber-300 font-black' : 'text-slate-900 font-black bg-slate-100') : `${ui.muted} font-semibold`
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] leading-tight">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* A4 공식 결재 보고서 인쇄 전용 포털 */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="haesung-admin-print-root" className="hidden p-4 font-sans text-slate-900">
            <div style={{ borderBottom: '2px solid #0F172A', paddingBottom: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{attState.departmentName || '해성교회 유치부'}</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>
                  {reportType === 'weekly' ? '주간 사역 결재 보고서' : reportType === 'monthly' ? '월간 사역 결산 보고서' : '분기 종합 사역 보고서'}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 4 }}>기간: {reportSummary.periodLabel}</div>
              </div>
              <table style={{ borderCollapse: 'collapse', fontSize: 11, textAlign: 'center' }}>
                <thead>
                  <tr>
                    {approvers.map((ap, i) => (
                      <th key={i} style={{ border: '1px solid #334155', padding: '3px 10px', background: '#F8FAFC' }}>{ap}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {approvers.map((_, i) => (
                      <td key={i} style={{ border: '1px solid #334155', height: 36, width: 54 }} />
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <pre style={{ fontFamily: 'inherit', whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.85 }}>
              {buildReportKakaoText()}
            </pre>
          </div>,
          document.body
        )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[250] px-4 py-2.5 rounded-full bg-slate-900/95 text-white text-[12px] font-bold shadow-xl whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
