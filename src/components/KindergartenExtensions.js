// src/components/KindergartenExtensions.js
// 해성교회 유치부 신규 등록 · 주보 스튜디오 생일 자동 연동 · 미니멀 고가독성 모바일 현장 지원실
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Smartphone,
  UserPlus,
  Cake,
  Check,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  Copy,
  Coins,
  Plus,
  RefreshCw,
  Link2,
  Phone,
  Send,
  HeartHandshake,
  Trash2,
  ExternalLink,
  LayoutGrid
} from 'lucide-react';

export const ATTENDANCE_STORAGE_KEY = 'haesung_kindergarten_attendance_v2';
export const SHARED_BIRTHDAYS_KEY = 'haesung_shared_birthdays_v1';
export const ATTENDANCE_SYNC_EVENT = 'haesung:attendance-updated';

// =====================================================================
// 1. 생일 파싱 · 정규화 · 주보 스튜디오 양방향 동기화 엔진
// =====================================================================
export function parseBirthdayMonthDay(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  let m = s.match(/^\d{4}[.\-/](\d{1,2})[.\-/](\d{1,2})$/);
  if (m) {
    const mo = Number(m[1]);
    const dy = Number(m[2]);
    if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) return { month: mo, day: dy };
  }
  m = s.match(/^(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?$/);
  if (m) {
    const mo = Number(m[1]);
    const dy = Number(m[2]);
    if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) return { month: mo, day: dy };
  }
  m = s.match(/^\d{4}(\d{2})(\d{2})$/);
  if (m) {
    const mo = Number(m[1]);
    const dy = Number(m[2]);
    if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) return { month: mo, day: dy };
  }
  m = s.match(/^(\d{2})(\d{2})$/);
  if (m) {
    const mo = Number(m[1]);
    const dy = Number(m[2]);
    if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) return { month: mo, day: dy };
  }
  return null;
}

export function formatBirthdayNormalized(raw) {
  const p = parseBirthdayMonthDay(raw);
  if (!p) return String(raw || '').trim();
  return `${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function getMonthBirthdayEntries(students, targetMonth) {
  const mo = Number(targetMonth);
  if (!mo || !Array.isArray(students)) return [];
  return students
    .map((s) => {
      const parsed = parseBirthdayMonthDay(s.birthday);
      if (!parsed || parsed.month !== mo) return null;
      return {
        id: s.id,
        name: String(s.name || '').trim(),
        className: s.className || '',
        birthday: formatBirthdayNormalized(s.birthday),
        month: parsed.month,
        day: parsed.day
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, 'ko'));
}

export function formatMonthBirthdayText(entries) {
  if (!entries || entries.length === 0) return '';
  return entries.map((e) => `${e.name}(${e.month}월 ${e.day}일)`).join(', ');
}

export function syncBirthdaysToJuboStudio(students, { silent = false } = {}) {
  try {
    const cleanList = (students || [])
      .filter((s) => s && String(s.name || '').trim())
      .map((s) => ({
        id: s.id,
        name: String(s.name).trim(),
        className: s.className || '',
        birthday: formatBirthdayNormalized(s.birthday || '')
      }));
    localStorage.setItem(SHARED_BIRTHDAYS_KEY, JSON.stringify(cleanList));
    if (!silent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ATTENDANCE_SYNC_EVENT, { detail: { source: 'kindergarten' } }));
    }
  } catch (_) {}
}

export function mergeExternalBirthdays(currentStudents) {
  try {
    const raw = localStorage.getItem(SHARED_BIRTHDAYS_KEY);
    if (!raw) return { changed: false, students: currentStudents };
    const shared = JSON.parse(raw);
    if (!Array.isArray(shared) || shared.length === 0) return { changed: false, students: currentStudents };

    const byId = new Map();
    const byName = new Map();
    shared.forEach((item) => {
      if (!item) return;
      if (item.id) byId.set(item.id, item);
      if (item.name) byName.set(String(item.name).trim(), item);
    });

    let changed = false;
    const next = currentStudents.map((s) => {
      const ext = byId.get(s.id) || byName.get(String(s.name || '').trim());
      if (!ext) return s;
      const extBday = formatBirthdayNormalized(ext.birthday || '');
      const curBday = formatBirthdayNormalized(s.birthday || '');
      if (extBday && extBday !== curBday) {
        changed = true;
        return { ...s, birthday: extBday };
      }
      return s;
    });

    return { changed, students: next };
  } catch (_) {
    return { changed: false, students: currentStudents };
  }
}
// KST(로컬) 기준 YYYY-MM-DD (UTC 시차로 주일 오전에 토요일로 밀리는 문제 방지)
function formatLocalIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 항상 '이번 주 주일(월~일 주차 기준)' 반환
// 예: 12/07(월)~12/13(일) 접속 시 항상 '2026-12-13'
function getThisWeekSundayIso(baseDate = new Date()) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const diffToSunday = (7 - d.getDay()) % 7; // 일(0)->0, 월(1)->+6, ..., 토(6)->+1
  d.setDate(d.getDate() + diffToSunday);
  return formatLocalIso(d);
}
function getWeekRangeFromSunday(sundayIso) {
  const m = String(sundayIso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { rangeLabel: sundayIso || '', days: [] };
  const sun = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const labels = ['월', '화', '수', '목', '금', '토', '일'];
  const days = [];
  for (let offset = -6; offset <= 0; offset++) {
    const d = new Date(sun);
    d.setDate(sun.getDate() + offset);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({
      iso,
      dow: labels[offset + 6],
      dayNum: d.getDate(),
      monthNum: d.getMonth() + 1,
      isSunday: offset === 0
    });
  }
  const first = days[0];
  const last = days[6];
  const pad2 = (n) => String(n).padStart(2, '0');
  const rangeLabel = `${pad2(first.monthNum)}.${pad2(first.dayNum)} ~ ${pad2(last.monthNum)}.${pad2(last.dayNum)}`;
  return { rangeLabel, days };
}

function triggerHaptic(ms = 8) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch (_) {}
}

// =====================================================================
// 2. 유치부 신규 등록 · 생일자 주보 스튜디오 자동 매핑 화면 (PC·태블릿 탭)
// =====================================================================
export function KindergartenRegisterView({
  state,
  setState,
  selectedDate,
  onToast,
  isDark,
  ui,
  onOpenJuboStudio
}) {
  const [regMode, setRegMode] = useState('student');
  const [previewMonth, setPreviewMonth] = useState(() => {
    const m = Number(String(selectedDate || '').slice(5, 7));
    return m >= 1 && m <= 12 ? m : new Date().getMonth() + 1;
  });

  const classTeacherMap = useMemo(() => {
    const map = {};
    state.students.forEach((s) => {
      if (s.className && s.teacher && !map[s.className]) {
        map[s.className] = s.teacher;
      }
    });
    return map;
  }, [state.students]);

  const [studentForm, setStudentForm] = useState({
    name: '',
    className: state.classes[0] || '믿음반',
    teacher: classTeacherMap[state.classes[0] || '믿음반'] || '',
    birthday: '',
    birthdayPicker: '',
    parentPhone: '',
    memo: '',
    isGuest: false,
    checkPresentToday: true
  });

  const [teacherForm, setTeacherForm] = useState({
    name: '',
    role: '믿음반',
    memo: ''
  });

  const [rosterSearch, setRosterSearch] = useState('');
  const [onlyMissingBday, setOnlyMissingBday] = useState(false);

  const handleSelectClass = (cls) => {
    setStudentForm((prev) => ({
      ...prev,
      className: cls,
      teacher: classTeacherMap[cls] || (cls === '새친구' ? '' : prev.teacher),
      isGuest: cls === '새친구' ? true : prev.isGuest
    }));
  };

  const handleBirthdayPickerChange = (isoDate) => {
    const norm = formatBirthdayNormalized(isoDate);
    setStudentForm((prev) => ({
      ...prev,
      birthdayPicker: isoDate,
      birthday: norm || prev.birthday
    }));
    const p = parseBirthdayMonthDay(norm);
    if (p) setPreviewMonth(p.month);
  };

  const parsedFormBirthday = useMemo(() => parseBirthdayMonthDay(studentForm.birthday), [studentForm.birthday]);

  const handleRegisterStudent = (e) => {
    e.preventDefault();
    const cleanName = studentForm.name.trim();
    if (!cleanName) return onToast('어린이 이름을 입력해 주세요.');
    const cleanBday = formatBirthdayNormalized(studentForm.birthday);
    const newId = `s_${Date.now()}`;
    const nextStudent = {
      id: newId,
      name: cleanName,
      className: studentForm.className || state.classes[0] || '믿음반',
      teacher: studentForm.teacher.trim(),
      birthday: cleanBday,
      parentPhone: studentForm.parentPhone.trim(),
      memo: studentForm.memo.trim(),
      isGuest: Boolean(studentForm.isGuest),
      active: true
    };

    const nextStudents = [...state.students, nextStudent];
    setState((prev) => ({
      ...prev,
      students: [...prev.students, nextStudent],
      studentAtt: {
        ...prev.studentAtt,
        [newId]: studentForm.checkPresentToday ? { [selectedDate]: 'P' } : {}
      }
    }));

    syncBirthdaysToJuboStudio(nextStudents);

    const parsed = parseBirthdayMonthDay(cleanBday);
    if (parsed) setPreviewMonth(parsed.month);

    setStudentForm((prev) => ({
      ...prev,
      name: '',
      birthday: '',
      birthdayPicker: '',
      parentPhone: '',
      memo: '',
      isGuest: false
    }));

    triggerHaptic(12);
    onToast(
      parsed
        ? `[${cleanName}] 등록 완료 · ${parsed.month}월 주보 생일자 자동 매핑`
        : `[${cleanName}] 어린이가 등록되었습니다.`
    );
  };

  const handleRegisterTeacher = (e) => {
    e.preventDefault();
    const cleanName = teacherForm.name.trim();
    if (!cleanName) return onToast('선생님 성함을 입력해 주세요.');
    const newId = `t_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      teachers: [
        ...prev.teachers,
        { id: newId, name: cleanName, role: teacherForm.role.trim() || '교사', active: true, memo: teacherForm.memo.trim() }
      ],
      teacherAtt: { ...prev.teacherAtt, [newId]: { [selectedDate]: 'P' } }
    }));
    setTeacherForm({ name: '', role: teacherForm.role, memo: '' });
    triggerHaptic(10);
    onToast(`[${cleanName}] 선생님이 등록되었습니다.`);
  };

  const handleInlineBirthdayUpdate = (studentId, rawVal) => {
    const cleanBday = rawVal.trim() ? formatBirthdayNormalized(rawVal) : '';
    const nextStudents = state.students.map((s) => (s.id === studentId ? { ...s, birthday: cleanBday } : s));
    setState((prev) => ({ ...prev, students: nextStudents }));
    syncBirthdaysToJuboStudio(nextStudents);
    const p = parseBirthdayMonthDay(cleanBday);
    if (p) {
      setPreviewMonth(p.month);
      onToast(`${p.month}월 ${p.day}일 저장 · 주보 스튜디오 자동 반영`);
    } else if (!cleanBday) {
      onToast('생일 정보가 비워졌습니다.');
    }
  };

  const handleDeleteStudent = (s) => {
    if (!window.confirm(`[${s.name}] 어린이를 명단에서 삭제할까요?`)) return;
    const nextStudents = state.students.filter((x) => x.id !== s.id);
    setState((prev) => {
      const nextAtt = { ...prev.studentAtt };
      delete nextAtt[s.id];
      return { ...prev, students: nextStudents, studentAtt: nextAtt };
    });
    syncBirthdaysToJuboStudio(nextStudents);
    onToast(`[${s.name}] 삭제 및 주보 연동 갱신 완료`);
  };

  const birthdayStats = useMemo(() => {
    const registeredCount = state.students.filter((s) => Boolean(parseBirthdayMonthDay(s.birthday))).length;
    const byMonth = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      entries: getMonthBirthdayEntries(state.students, idx + 1)
    }));
    return { registeredCount, byMonth };
  }, [state.students]);

  const currentMonthBirthdays = birthdayStats.byMonth[previewMonth - 1]?.entries || [];
  const juboPreviewText = formatMonthBirthdayText(currentMonthBirthdays);

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return state.students.filter((s) => {
      const hasBday = Boolean(parseBirthdayMonthDay(s.birthday));
      if (onlyMissingBday && hasBday) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.className.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.students, rosterSearch, onlyMissingBday]);

  const handleManualSync = () => {
    syncBirthdaysToJuboStudio(state.students);
    triggerHaptic(8);
    onToast(`주보 스튜디오에 생일 ${birthdayStats.registeredCount}명 동기화 완료`);
  };

  const handleJumpJubo = () => {
    syncBirthdaysToJuboStudio(state.students);
    if (typeof onOpenJuboStudio === 'function') onOpenJuboStudio();
    else window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: 'juboStudio' } }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
      <section className={`lg:col-span-5 rounded-xl border p-3.5 space-y-3 ${ui.card}`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-black tracking-tight">유치부 신규 등록</h2>
            <p className={`text-[11px] ${ui.textSub}`}>생일 입력 시 주보 스튜디오 이달 생일자에 자동 매핑</p>
          </div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${isDark ? 'bg-white/5 text-slate-300 border-white/10' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
            JUBO SYNC
          </span>
        </div>

        <div className={`p-0.5 rounded-lg grid grid-cols-2 gap-1 ${isDark ? 'bg-white/[0.04]' : 'bg-slate-100'}`}>
          <button
            type="button"
            onClick={() => setRegMode('student')}
            className={`h-8 rounded-md text-[11.5px] font-bold cursor-pointer ${
              regMode === 'student' ? (isDark ? 'bg-[#1F2937] text-white' : 'bg-white text-slate-900 shadow-sm') : ui.textSub
            }`}
          >
            어린이 등록 ({state.students.length})
          </button>
          <button
            type="button"
            onClick={() => setRegMode('teacher')}
            className={`h-8 rounded-md text-[11.5px] font-bold cursor-pointer ${
              regMode === 'teacher' ? (isDark ? 'bg-[#1F2937] text-white' : 'bg-white text-slate-900 shadow-sm') : ui.textSub
            }`}
          >
            교사 등록 ({state.teachers.length})
          </button>
        </div>

        {regMode === 'student' ? (
          <form onSubmit={handleRegisterStudent} className="space-y-2.5">
            <div className="grid grid-cols-12 gap-1.5">
              <div className="col-span-7">
                <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>어린이 이름 *</label>
                <input
                  type="text"
                  value={studentForm.name}
                  onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="예: 김하은"
                  className={`w-full h-9 px-2.5 rounded-lg text-[12.5px] font-bold border outline-none ${ui.input}`}
                />
              </div>
              <div className="col-span-5">
                <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>구분</label>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setStudentForm((p) => ({ ...p, isGuest: false }))}
                    className={`h-9 rounded-lg text-[11px] font-bold border cursor-pointer ${!studentForm.isGuest ? (isDark ? 'bg-white text-slate-950 border-white' : 'bg-[#191F28] text-white border-[#191F28]') : ui.ghostBtn}`}
                  >
                    재적
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentForm((p) => ({ ...p, isGuest: true }))}
                    className={`h-9 rounded-lg text-[11px] font-bold border cursor-pointer ${studentForm.isGuest ? (isDark ? 'bg-white text-slate-950 border-white' : 'bg-[#191F28] text-white border-[#191F28]') : ui.ghostBtn}`}
                  >
                    새친구
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className={`block text-[10.5px] font-bold mb-1 ${ui.textSub}`}>소속 반 (선택 시 담임 자동 매핑)</label>
              <div className="flex flex-wrap gap-1">
                {state.classes.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => handleSelectClass(cls)}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-bold border cursor-pointer ${
                      studentForm.className === cls
                        ? isDark ? 'bg-white text-slate-950 border-white' : 'bg-[#191F28] text-white border-[#191F28]'
                        : ui.ghostBtn
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            <div className={`p-2.5 rounded-lg border space-y-1.5 ${ui.subCard}`}>
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-black flex items-center gap-1">
                  <Cake className="w-3.5 h-3.5 text-slate-500" />
                  <span>생일 (주보 스튜디오 자동 연동)</span>
                </label>
                {parsedFormBirthday && (
                  <span className={`text-[10.5px] font-bold ${isDark ? 'text-emerald-300' : 'text-slate-900'}`}>
                    {parsedFormBirthday.month}월 주보 반영
                  </span>
                )}
              </div>
              <div className="grid grid-cols-12 gap-1.5">
                <input
                  type="text"
                  value={studentForm.birthday}
                  onChange={(e) => setStudentForm((p) => ({ ...p, birthday: e.target.value }))}
                  placeholder="05-14 또는 5월 14일"
                  className={`col-span-7 h-8 px-2.5 rounded-md text-[12px] font-mono font-bold border outline-none ${ui.input}`}
                />
                <input
                  type="date"
                  value={studentForm.birthdayPicker}
                  onChange={(e) => handleBirthdayPickerChange(e.target.value)}
                  aria-label="생일 달력 선택"
                  className={`col-span-5 h-8 px-1.5 rounded-md text-[11px] font-mono border outline-none cursor-pointer ${ui.input}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>담임 선생님</label>
                <input type="text" value={studentForm.teacher} onChange={(e) => setStudentForm((p) => ({ ...p, teacher: e.target.value }))} placeholder="담임 성함" className={`w-full h-8 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
              </div>
              <div>
                <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>보호자 연락처</label>
                <input type="tel" value={studentForm.parentPhone} onChange={(e) => setStudentForm((p) => ({ ...p, parentPhone: e.target.value }))} placeholder="010-0000-0000" className={`w-full h-8 px-2.5 rounded-lg text-[12px] font-mono border outline-none ${ui.input}`} />
              </div>
            </div>

            <div>
              <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>특이사항 · 알레르기 · 기도제목</label>
              <input type="text" value={studentForm.memo} onChange={(e) => setStudentForm((p) => ({ ...p, memo: e.target.value }))} placeholder="교사 참고 메모" className={`w-full h-8 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
            </div>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
              <input type="checkbox" checked={studentForm.checkPresentToday} onChange={(e) => setStudentForm((p) => ({ ...p, checkPresentToday: e.target.checked }))} className="rounded accent-[#191F28]" />
              <span>등록과 동시에 {selectedDate.slice(5)} 출석 처리</span>
            </label>

            <button
              type="submit"
              className={`w-full h-9 rounded-lg text-[12.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ${
                isDark ? 'bg-white text-slate-950' : 'bg-[#191F28] text-white hover:bg-black'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> 유치부 등록 및 주보 연동
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterTeacher} className="space-y-2.5">
            <div>
              <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>선생님 성함 *</label>
              <input type="text" value={teacherForm.name} onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))} placeholder="예: 김은혜" className={`w-full h-9 px-2.5 rounded-lg text-[12.5px] font-bold border outline-none ${ui.input}`} />
            </div>
            <div>
              <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>담당 반 / 직분</label>
              <input type="text" value={teacherForm.role} onChange={(e) => setTeacherForm((p) => ({ ...p, role: e.target.value }))} placeholder="예: 믿음반, 찬양, 미디어" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
            </div>
            <div>
              <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>비고</label>
              <input type="text" value={teacherForm.memo} onChange={(e) => setTeacherForm((p) => ({ ...p, memo: e.target.value }))} placeholder="연락처 또는 사역 메모" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
            </div>
            <button
              type="submit"
              className={`w-full h-9 rounded-lg text-[12.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                isDark ? 'bg-white text-slate-950' : 'bg-[#191F28] text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> 교사 명단 등록
            </button>
          </form>
        )}
      </section>

      <div className="lg:col-span-7 space-y-2.5">
        <section className={`rounded-xl border p-3.5 space-y-2.5 ${ui.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
                <Link2 className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[13px] font-black truncate">주보 스튜디오 생일자 자동 매핑</h3>
                <p className={`text-[10.5px] font-mono att-tabular ${ui.textSub}`}>생일 등록 {birthdayStats.registeredCount}/{state.students.length}명 · 실시간 동기화</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={handleManualSync} className={`h-7 px-2 rounded-md text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}><RefreshCw className="w-3 h-3" /> 동기화</button>
              <button type="button" onClick={handleJumpJubo} className={`h-7 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${isDark ? 'bg-white text-slate-950' : 'bg-[#191F28] text-white'}`}>주보 열기 <ExternalLink className="w-3 h-3" /></button>
            </div>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
            {birthdayStats.byMonth.map((m) => {
              const active = previewMonth === m.month;
              const count = m.entries.length;
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => setPreviewMonth(m.month)}
                  className={`py-1 rounded-lg border text-center cursor-pointer ${
                    active
                      ? isDark ? 'bg-white text-slate-950 border-white font-black' : 'bg-[#191F28] text-white border-[#191F28] font-black'
                      : count > 0
                      ? isDark ? 'bg-white/10 text-white border-white/20' : 'bg-slate-100 text-slate-900 border-slate-300'
                      : ui.ghostBtn
                  }`}
                >
                  <div className="text-[10.5px] font-bold leading-none">{m.month}월</div>
                  <div className={`text-[9.5px] font-mono mt-0.5 leading-none ${active ? 'opacity-90' : count > 0 ? 'font-black' : 'opacity-40'}`}>{count}</div>
                </button>
              );
            })}
          </div>

          <div className={`px-2.5 py-2 rounded-lg border ${ui.subCard} flex items-center justify-between gap-2`}>
            <div className="min-w-0">
              <div className={`text-[10px] font-bold ${ui.textSub}`}>{previewMonth}월 주보 자동 출력</div>
              <div className="text-[12.5px] font-black truncate">{juboPreviewText || `${previewMonth}월 등록 생일자 없음`}</div>
            </div>
            {juboPreviewText && (
              <button
                type="button"
                onClick={async () => {
                  try { await navigator.clipboard.writeText(juboPreviewText); onToast(`${previewMonth}월 생일자 복사 완료`); } catch (_) {}
                }}
                className={`h-7 px-2 rounded-md text-[10.5px] font-bold border inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.ghostBtn}`}
              >
                <Copy className="w-3 h-3" /> 복사
              </button>
            )}
          </div>
        </section>

        <section className={`rounded-xl border p-3.5 space-y-2 ${ui.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h3 className="text-[13px] font-black">전체 명단 생일 빠른 편집</h3>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setOnlyMissingBday((v) => !v)} className={`h-7 px-2 rounded-md text-[10.5px] font-bold border cursor-pointer ${onlyMissingBday ? (isDark ? 'bg-white text-slate-950 border-white' : 'bg-[#191F28] text-white border-[#191F28]') : ui.ghostBtn}`}>
                미입력 ({state.students.length - birthdayStats.registeredCount})
              </button>
              <div className="relative w-32">
                <Search className={`w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 ${ui.textMuted}`} />
                <input type="text" value={rosterSearch} onChange={(e) => setRosterSearch(e.target.value)} placeholder="이름·반" className={`w-full h-7 pl-6 pr-2 rounded-md text-[11px] border outline-none ${ui.input}`} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-[360px] overflow-y-auto pr-0.5">
            {filteredRoster.map((s) => {
              const parsed = parseBirthdayMonthDay(s.birthday);
              return (
                <div key={s.id} className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 ${ui.subCard}`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-black truncate">{s.name}</span>
                      <span className={`text-[10.5px] font-medium ${ui.textSub}`}>{s.className}</span>
                    </div>
                    <div className={`text-[10px] truncate ${parsed ? (isDark ? 'text-slate-300 font-semibold' : 'text-slate-700 font-semibold') : ui.textMuted}`}>
                      {parsed ? `${parsed.month}월 ${parsed.day}일 연동됨` : '미등록'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      key={`${s.id}_${s.birthday || ''}`}
                      type="text"
                      defaultValue={s.birthday || ''}
                      placeholder="MM-DD"
                      onBlur={(e) => { if (e.target.value.trim() !== (s.birthday || '')) handleInlineBirthdayUpdate(s.id, e.target.value); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                      className={`w-[68px] h-7 px-1.5 rounded-md text-[11px] font-mono font-bold text-center border outline-none ${ui.input}`}
                    />
                    <button type="button" onClick={() => handleDeleteStudent(s)} className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

// =====================================================================
// 3. 미니멀 고가독성 모바일 현장 지원실 (무채색 중심 · 시각 피로 ZERO)
// =====================================================================
export function MobileFieldHub({
  open,
  onClose,
  state,
  setState,
  selectedDate,
  setSelectedDate,
  yearSundays,
  analytics,
  selectedWeekSummary,
  onSetAttendance,
  onQuickAbsenceReason,
  onOpenReasonModal,
  onMarkClassPresent,
  onMarkRemainingAbsent,
  onMarkAllTeachersPresent,
  onUpdateWeekRecord,
  onAddSpecialOffering,
  onRemoveSpecialOffering,
  onAddNewFriend,
  onRemoveNewFriend,
  onTalentAdd,
  onCopyReport,
  buildWeeklyReportText,
  onToast,
  isDark
}) {
  const [hubTab, setHubTab] = useState('attendance');
  const [roleScope, setRoleScope] = useState('students');
  const [classFilter, setClassFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [activeDayIso, setActiveDayIso] = useState(selectedDate);
  const [showWeekStrip, setShowWeekStrip] = useState(false);

  const [quickReg, setQuickReg] = useState({
    name: '',
    className: state.classes[0] || '믿음반',
    birthday: '',
    parentPhone: '',
    isGuest: false
  });

  const [specialForm, setSpecialForm] = useState({ type: '감사헌금', donor: '', amount: '' });
  const [newFriendText, setNewFriendText] = useState('');

  useEffect(() => {
    setActiveDayIso(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const todayLocalIso = useMemo(() => formatLocalIso(new Date()), []);
  const thisWeekSunday = useMemo(() => getThisWeekSundayIso(), []);
  const isThisWeek = selectedDate === thisWeekSunday;

  const weekMeta = useMemo(() => getWeekRangeFromSunday(selectedDate), [selectedDate]);
  const selectedMonthNum =
    Number(String(selectedDate || '').slice(5, 7)) || new Date().getMonth() + 1;
  const monthBirthdays = useMemo(
    () => getMonthBirthdayEntries(state.students, selectedMonthNum),
    [state.students, selectedMonthNum]
  );

  // 연말(12/27) <-> 연초(1/3) 경계도 끊김 없이 7일 단위 이동
  const shiftSunday = useCallback(
    (delta) => {
      const m = String(selectedDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return;
      const next = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta * 7);
      const nextIso = formatLocalIso(next);
      triggerHaptic(6);
      setSelectedDate(nextIso);
      setActiveDayIso(nextIso);
    },
    [selectedDate, setSelectedDate]
  );

  // KST 로컬 기준 실제 '이번 주 주일'로 정확히 점프 (연도 자동 동기화)
  const jumpToCurrentWeek = useCallback(() => {
    const sunIso = getThisWeekSundayIso();
    triggerHaptic(8);
    setSelectedDate(sunIso);
    setActiveDayIso(sunIso);
    onToast(`금주 주일(${sunIso.slice(5)}) 이동`);
  }, [setSelectedDate, onToast]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (roleScope === 'students') {
      return analytics.studentStats.filter((s) => {
        if (classFilter !== '전체' && s.className !== classFilter) return false;
        const mark = state.studentAtt?.[s.id]?.[selectedDate];
        if (statusFilter === 'present' && mark !== 'P') return false;
        if (statusFilter === 'absent' && mark !== 'A') return false;
        if (statusFilter === 'unmarked' && (mark || s.isGuest)) return false;
        if (q && !s.name.toLowerCase().includes(q) && !s.className.toLowerCase().includes(q)) return false;
        return true;
      });
    }
    return analytics.teacherStats.filter((t) => {
      const mark = state.teacherAtt?.[t.id]?.[selectedDate];
      if (statusFilter === 'present' && mark !== 'P') return false;
      if (statusFilter === 'absent' && mark !== 'A') return false;
      if (statusFilter === 'unmarked' && mark) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.role.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [roleScope, analytics.studentStats, analytics.teacherStats, classFilter, statusFilter, query, state.studentAtt, state.teacherAtt, selectedDate]);

  if (!open || typeof document === 'undefined') return null;

  const currentRec = state.weeklyRecords?.[selectedDate] || {};
  const totalMonitored = roleScope === 'students' ? state.students.length : state.teachers.length;
  const checkProgressPct = Math.round(
    (analytics.todayStudentChecked / Math.max(1, analytics.regularCount)) * 100
  );

  const handleMobileQuickRegister = (e) => {
    e.preventDefault();
    const nm = quickReg.name.trim();
    if (!nm) return onToast('어린이 이름을 입력해 주세요.');
    const cleanBday = formatBirthdayNormalized(quickReg.birthday);
    const id = `s_${Date.now()}`;
    const teacherAuto = state.students.find((s) => s.className === quickReg.className && s.teacher)?.teacher || '';
    const newStudent = {
      id,
      name: nm,
      className: quickReg.className,
      teacher: teacherAuto,
      birthday: cleanBday,
      parentPhone: quickReg.parentPhone.trim(),
      isGuest: Boolean(quickReg.isGuest),
      active: true,
      memo: ''
    };
    const nextStudents = [...state.students, newStudent];
    setState((prev) => ({
      ...prev,
      students: nextStudents,
      studentAtt: { ...prev.studentAtt, [id]: { [selectedDate]: 'P' } }
    }));
    syncBirthdaysToJuboStudio(nextStudents);
    setQuickReg((p) => ({ ...p, name: '', birthday: '', parentPhone: '', isGuest: false }));
    triggerHaptic(12);
    const parsed = parseBirthdayMonthDay(cleanBday);
    onToast(parsed ? `[${nm}] 등록 · ${parsed.month}월 주보 생일 연동` : `[${nm}] 등록 및 출석 처리 완료`);
  };

  const handleNativeShare = async () => {
    const text = buildWeeklyReportText();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `${state.departmentName} 주간 일지`, text });
        return;
      } catch (_) {}
    }
    onCopyReport();
  };

  // 토스/리니어 스타일 절제된 무채색 팔레트
  const surface = isDark ? 'bg-[#101318] text-[#F2F4F6]' : 'bg-[#F4F5F7] text-[#191F28]';
  const cardBg = isDark ? 'bg-[#181C24] border-[#272D38]' : 'bg-white border-[#E5E8EB]';
  const subText = isDark ? 'text-[#8B95A1]' : 'text-[#6B7684]';
  const mutedText = isDark ? 'text-[#6B7684]' : 'text-[#8B95A1]';
  const inputCls = isDark
    ? 'bg-[#11151C] border-[#2C3340] text-[#F2F4F6] placeholder:text-[#6B7684] focus:border-[#9CA3AF]'
    : 'bg-[#F8F9FA] border-[#E5E8EB] text-[#191F28] placeholder:text-[#9CA3AF] focus:border-[#191F28]';
  const softBtn = isDark
    ? 'bg-[#222834] text-[#D1D6DB] hover:bg-[#2B3240]'
    : 'bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]';
  const primaryInkBtn = isDark
    ? 'bg-[#F2F4F6] text-[#11151C]'
    : 'bg-[#191F28] text-white';

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[360] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          fontFamily: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif"
        }}
        className={`w-full sm:max-w-[420px] h-[100dvh] sm:h-[min(860px,95dvh)] sm:rounded-[22px] sm:border ${isDark ? 'sm:border-[#2C3340]' : 'sm:border-[#DDE1E6]'} shadow-2xl flex flex-col overflow-hidden ${surface}`}
      >
        {/* 1. 미니멀 상단 헤더 */}
        <header className={`shrink-0 px-3.5 pt-3 pb-2.5 border-b ${isDark ? 'bg-[#151921] border-[#262C36]' : 'bg-white border-[#ECEEF2]'}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${primaryInkBtn}`}>
                <Smartphone className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 leading-none">
                  <h2 className="text-[14.5px] font-bold tracking-tight truncate">유치부 현장 출석부</h2>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[#6B7684]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    SYNC
                  </span>
                </div>
                <p className={`text-[11px] font-mono tabular-nums mt-0.5 leading-none ${subText}`}>
                  {weekMeta.rangeLabel} · {totalMonitored}명
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${softBtn}`}
              >
                <LayoutGrid className="w-3 h-3" />
                <span>PC뷰</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${softBtn}`}
                aria-label="닫기"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 3분할 세그먼트 탭 (단색 모노톤) */}
          <div className={`mt-2.5 p-0.5 rounded-[10px] grid grid-cols-3 gap-0.5 ${isDark ? 'bg-[#101318]' : 'bg-[#F2F4F6]'}`}>
            {[
              { id: 'attendance', label: `출석부 ${totalMonitored}` },
              { id: 'register', label: `등록·생일 ${monthBirthdays.length}` },
              { id: 'dispatch', label: '헌금·발송' }
            ].map((t) => {
              const active = hubTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { triggerHaptic(5); setHubTab(t.id); }}
                  className={`h-8 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-[#222834] text-white shadow-sm'
                        : 'bg-white text-[#191F28] shadow-sm'
                      : subText
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* 2. 스크롤 메인 바디 */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* ================= TAB A: 출석부 ================= */}
          {hubTab === 'attendance' && (
            <div>
              {/* 주간 이동 + 단일 화이트 요약 바 (알록달록 4색 박스 완전 제거) */}
              <div className={`px-3.5 py-2.5 border-b ${isDark ? 'bg-[#151921] border-[#262C36]' : 'bg-white border-[#ECEEF2]'} space-y-2`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => shiftSunday(-1)} className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${softBtn}`} aria-label="이전 주">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowWeekStrip((v) => !v)}
                      className="px-2 h-7 rounded-lg text-[12.5px] font-mono font-bold tabular-nums cursor-pointer hover:opacity-80"
                    >
                      {weekMeta.rangeLabel}
                    </button>
                    <button type="button" onClick={() => shiftSunday(1)} className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${softBtn}`} aria-label="다음 주">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setShowWeekStrip((v) => !v)} className={`h-7 px-2 rounded-lg text-[11px] font-semibold cursor-pointer ${softBtn}`}>
                      {showWeekStrip ? '접기' : '달력'}
                    </button>
                    <button
                      type="button"
                      onClick={jumpToCurrentWeek}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        isThisWeek ? primaryInkBtn : softBtn
                      }`}
                    >
                      금주
                    </button>
                  </div>
                </div>

                {showWeekStrip && (
                  <div className="grid grid-cols-7 gap-1 pt-0.5">
                    {weekMeta.days.map((d) => {
                      const isSel = activeDayIso === d.iso;
                      const isToday = d.iso === todayLocalIso;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => { triggerHaptic(5); setActiveDayIso(d.iso); }}
                          className={`py-1.5 rounded-lg flex flex-col items-center justify-center leading-tight cursor-pointer relative ${
                            isSel ? primaryInkBtn : softBtn
                          }`}
                        >
                          <span className={`text-[9.5px] font-semibold ${isSel ? 'opacity-75' : d.isSunday ? 'text-rose-500' : mutedText}`}>{d.dow}</span>
                          <span className="text-[11.5px] font-mono font-bold tabular-nums mt-0.5">{d.dayNum}</span>
                          {isToday && (
                            <span className={`w-1 h-1 rounded-full mt-0.5 ${isSel ? 'bg-emerald-400' : 'bg-emerald-500'}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 단일 클린 4분할 숫자 바 */}
                <div className={`grid grid-cols-4 divide-x rounded-xl border py-1.5 tabular-nums ${isDark ? 'bg-[#11151C] border-[#262C36] divide-[#262C36]' : 'bg-[#F8F9FA] border-[#ECEEF2] divide-[#E5E8EB]'}`}>
                  <div className="text-center px-1">
                    <div className={`text-[10px] font-medium ${mutedText}`}>출석</div>
                    <div className="text-[13px] font-mono font-extrabold mt-0.5">{selectedWeekSummary.sP}</div>
                  </div>
                  <div className="text-center px-1">
                    <div className={`text-[10px] font-medium ${mutedText}`}>결석</div>
                    <div className={`text-[13px] font-mono font-extrabold mt-0.5 ${selectedWeekSummary.sA > 0 ? (isDark ? 'text-rose-400' : 'text-[#C81E1E]') : ''}`}>
                      {selectedWeekSummary.sA}
                    </div>
                  </div>
                  <div className="text-center px-1">
                    <div className={`text-[10px] font-medium ${mutedText}`}>출석률</div>
                    <div className="text-[13px] font-mono font-extrabold mt-0.5">{selectedWeekSummary.sRate}%</div>
                  </div>
                  <button type="button" onClick={() => setHubTab('dispatch')} className="text-center px-1 cursor-pointer">
                    <div className={`text-[10px] font-medium ${mutedText}`}>헌금</div>
                    <div className="text-[12.5px] font-mono font-extrabold mt-0.5">
                      {(currentRec.offering || 0) > 0 ? `${((currentRec.offering || 0) / 10000).toFixed(1)}만` : '0원'}
                    </div>
                  </button>
                </div>
              </div>

              {/* Sticky 필터 · 검색 · 일괄 바 */}
              <div className={`sticky top-0 z-20 px-3.5 py-2 border-b backdrop-blur-md space-y-2 ${isDark ? 'bg-[#101318]/95 border-[#262C36]' : 'bg-[#F4F5F7]/95 border-[#E5E8EB]'}`}>
                <div className="flex items-center gap-1.5">
                  <select
                    value={roleScope === 'teachers' ? '__TEACHERS__' : classFilter}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === '__TEACHERS__') setRoleScope('teachers');
                      else { setRoleScope('students'); setClassFilter(v); }
                    }}
                    className={`h-8 px-2 rounded-lg text-[12px] font-bold border outline-none cursor-pointer shrink-0 ${isDark ? 'bg-[#181C24] border-[#2C3340] text-white' : 'bg-white border-[#DDE1E6] text-[#191F28]'}`}
                  >
                    <option value="전체">전체반 ({state.students.length})</option>
                    {state.classes.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                    <option value="__TEACHERS__">교사 ({state.teachers.length})</option>
                  </select>

                  <div className="relative flex-1 min-w-0">
                    <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="이름 검색"
                      className={`w-full h-8 pl-8 pr-2.5 rounded-lg text-[12px] border outline-none ${isDark ? 'bg-[#181C24] border-[#2C3340] text-white placeholder:text-[#6B7684]' : 'bg-white border-[#DDE1E6] text-[#191F28] placeholder:text-[#9CA3AF]'}`}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1">
                  <div className={`p-0.5 rounded-lg inline-flex items-center gap-0.5 ${isDark ? 'bg-[#181C24]' : 'bg-[#E5E8EB]/80'}`}>
                    {[
                      { id: 'all', label: '전체' },
                      { id: 'present', label: '출석' },
                      { id: 'absent', label: '결석' },
                      { id: 'unmarked', label: '미체크' }
                    ].map((sf) => (
                      <button
                        key={sf.id}
                        type="button"
                        onClick={() => setStatusFilter(sf.id)}
                        className={`h-6 px-2 rounded-md text-[11px] font-bold cursor-pointer ${
                          statusFilter === sf.id
                            ? isDark ? 'bg-[#2B3240] text-white' : 'bg-white text-[#191F28] shadow-sm'
                            : subText
                        }`}
                      >
                        {sf.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(10);
                        if (roleScope === 'students') onMarkClassPresent(classFilter);
                        else onMarkAllTeachersPresent();
                      }}
                      className={`h-6 px-2 rounded-md text-[11px] font-bold border cursor-pointer active:scale-95 ${
                        isDark ? 'bg-[#181C24] border-[#2C3340] text-[#F2F4F6]' : 'bg-white border-[#D1D6DB] text-[#191F28]'
                      }`}
                    >
                      일괄출석
                    </button>
                    <button
                      type="button"
                      onClick={() => { triggerHaptic(8); onMarkRemainingAbsent(); }}
                      className={`h-6 px-2 rounded-md text-[11px] font-semibold border cursor-pointer active:scale-95 ${
                        isDark ? 'bg-[#181C24] border-[#2C3340] text-[#8B95A1]' : 'bg-white border-[#E5E8EB] text-[#6B7684]'
                      }`}
                    >
                      미체크결석
                    </button>
                  </div>
                </div>
              </div>

              {/* 초깔끔 순백 카드 출결 리스트 (배경 물들임·이중 배지·형광색 100% 제거) */}
              <div className="p-2.5 pb-4">
                <div className={`rounded-2xl border divide-y overflow-hidden ${isDark ? 'bg-[#181C24] border-[#262C36] divide-[#232933]' : 'bg-white border-[#E5E8EB] divide-[#F0F2F5]'}`}>
                  {filteredList.length > 0 ? (
                    filteredList.map((item) => {
                      const isTeacher = roleScope === 'teachers';
                      const mark = isTeacher
                        ? state.teacherAtt?.[item.id]?.[selectedDate]
                        : state.studentAtt?.[item.id]?.[selectedDate];
                      const reason = state.absenceReasons?.[selectedDate]?.[item.id];
                      const bdayParsed = !isTeacher ? parseBirthdayMonthDay(item.birthday) : null;
                      const isBirthdayThisMonth = bdayParsed && bdayParsed.month === selectedMonthNum;

                      const dotColor =
                        mark === 'P'
                          ? 'bg-emerald-500'
                          : mark === 'A'
                          ? 'bg-rose-500'
                          : isDark
                          ? 'bg-[#3B4252]'
                          : 'bg-[#D1D6DB]';

                      return (
                        <div key={item.id} className="px-3 py-2.5">
                          {/* 정보 1행: 깔끔한 타이포 위계 */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
                              <span className="text-[14.5px] font-bold tracking-tight truncate">{item.name}</span>
                              <span className={`text-[11.5px] font-medium truncate ${subText}`}>
                                {isTeacher
                                  ? item.role
                                  : `${item.className}${item.teacher ? ` · ${item.teacher.split(' ')[0]}` : ''}`}
                              </span>
                              {isBirthdayThisMonth && (
                                <span className={`text-[10.5px] font-semibold shrink-0 ${isDark ? 'text-rose-300' : 'text-rose-600'}`}>
                                  {bdayParsed.month}/{bdayParsed.day} 생일
                                </span>
                              )}
                            </div>

                            <span className={`text-[11.5px] font-mono font-semibold tabular-nums shrink-0 ${mutedText}`}>
                              {item.present}회{!isTeacher ? ` · ${item.totalTalent}T` : ''}
                            </span>
                          </div>

                          {/* 4분할 미니멀 버튼 바 (차콜 + 소프트 로즈 + 뉴트럴 그레이) */}
                          <div className={`grid ${isTeacher ? 'grid-cols-3' : 'grid-cols-4'} gap-1.5`}>
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(8);
                                onSetAttendance(isTeacher, item.id, selectedDate, mark === 'P' ? null : 'P');
                              }}
                              className={`h-8 rounded-lg text-[12px] font-bold inline-flex items-center justify-center gap-1 transition-all active:scale-[0.97] cursor-pointer ${
                                mark === 'P'
                                  ? primaryInkBtn
                                  : softBtn
                              }`}
                            >
                              {mark === 'P' && <Check className="w-3 h-3 stroke-[2.6]" />}
                              <span>출석</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(8);
                                onSetAttendance(isTeacher, item.id, selectedDate, mark === 'A' ? null : 'A');
                              }}
                              className={`h-8 rounded-lg text-[12px] font-bold border inline-flex items-center justify-center gap-1 transition-all active:scale-[0.97] cursor-pointer ${
                                mark === 'A'
                                  ? isDark
                                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                    : 'bg-[#FFF0F1] text-[#C81E1E] border-[#F6C4C8]'
                                  : `${softBtn} border-transparent`
                              }`}
                            >
                              {mark === 'A' && <X className="w-3 h-3 stroke-[2.6]" />}
                              <span>결석</span>
                            </button>

                            {!isTeacher && (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic(6);
                                  onTalentAdd(item.id, state.talentRules?.recite || 5, '말씀 암송');
                                }}
                                className={`h-8 rounded-lg text-[11.5px] font-semibold transition-all active:scale-[0.97] cursor-pointer ${softBtn}`}
                              >
                                암송+{state.talentRules?.recite || 5}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenReasonModal(item, isTeacher)}
                              className={`h-8 rounded-lg text-[11.5px] font-semibold border transition-all active:scale-[0.97] cursor-pointer truncate px-1.5 ${
                                reason
                                  ? isDark
                                    ? 'bg-[#222834] text-white border-[#4B5563]'
                                    : 'bg-white text-[#191F28] border-[#191F28]/35 font-bold'
                                  : `${softBtn} border-transparent`
                              }`}
                            >
                              {reason ? reason.category.split('/')[0] : '사유'}
                            </button>
                          </div>

                          {/* 결석 시 차분한 모노톤 1줄 사유 선택 */}
                          {mark === 'A' && (
                            <div className="mt-2 flex items-center gap-1 overflow-x-auto hide-scrollbar">
                              {['질병/감기', '가족일정', '여행/외출', '컨디션/늦잠'].map((cat) => {
                                const active = reason?.category === cat;
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => onQuickAbsenceReason(isTeacher, item.id, cat)}
                                    className={`h-6 px-2 rounded-md text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                      active
                                        ? isDark
                                          ? 'bg-[#F2F4F6] text-[#11151C] font-bold'
                                          : 'bg-[#333D4B] text-white font-bold'
                                        : softBtn
                                    }`}
                                  >
                                    {cat}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-10 text-center">
                      <div className={`text-[12.5px] font-semibold ${subText}`}>해당 조건의 인원이 없습니다.</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB B: 등록 · 생일 ================= */}
          {hubTab === 'register' && (
            <div className="p-3 space-y-2.5">
              <form onSubmit={handleMobileQuickRegister} className={`rounded-2xl border p-3.5 space-y-2.5 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4" />
                    <h3 className="text-[13.5px] font-bold">현장 빠른 등록</h3>
                  </div>
                  <span className={`text-[10.5px] font-mono font-semibold ${subText}`}>주보 생일 자동연동</span>
                </div>

                <div className="grid grid-cols-12 gap-1.5">
                  <input type="text" value={quickReg.name} onChange={(e) => setQuickReg((p) => ({ ...p, name: e.target.value }))} placeholder="어린이 이름 *" className={`col-span-7 h-9 px-3 rounded-lg text-[12.5px] font-bold border outline-none ${inputCls}`} />
                  <select value={quickReg.className} onChange={(e) => setQuickReg((p) => ({ ...p, className: e.target.value }))} className={`col-span-5 h-9 px-2 rounded-lg text-[12px] font-bold border outline-none ${inputCls}`}>
                    {state.classes.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-12 gap-1.5">
                  <input type="text" value={quickReg.birthday} onChange={(e) => setQuickReg((p) => ({ ...p, birthday: e.target.value }))} placeholder="생일 MM-DD (예: 05-14)" className={`col-span-7 h-9 px-3 rounded-lg text-[12px] font-mono font-bold border outline-none ${inputCls}`} />
                  <input type="date" onChange={(e) => { const n = formatBirthdayNormalized(e.target.value); if (n) setQuickReg((p) => ({ ...p, birthday: n })); }} className={`col-span-5 h-9 px-1.5 rounded-lg text-[11px] font-mono border outline-none ${inputCls}`} />
                </div>

                <div className="flex items-center gap-1.5">
                  <input type="tel" value={quickReg.parentPhone} onChange={(e) => setQuickReg((p) => ({ ...p, parentPhone: e.target.value }))} placeholder="보호자 연락처 (선택)" className={`flex-1 h-9 px-3 rounded-lg text-[12px] font-mono border outline-none ${inputCls}`} />
                  <button
                    type="button"
                    onClick={() => setQuickReg((p) => ({ ...p, isGuest: !p.isGuest }))}
                    className={`h-9 px-3 rounded-lg text-[11.5px] font-bold cursor-pointer shrink-0 ${quickReg.isGuest ? primaryInkBtn : softBtn}`}
                  >
                    {quickReg.isGuest ? '새친구' : '재적'}
                  </button>
                </div>

                <button type="submit" className={`w-full h-9 rounded-lg text-[12.5px] font-bold cursor-pointer active:scale-[0.98] ${primaryInkBtn}`}>
                  등록 + 출석 + 주보 생일 연동
                </button>
              </form>

              <section className={`rounded-2xl border p-3.5 space-y-2 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Cake className="w-4 h-4 text-[#6B7684]" />
                    <h3 className="text-[13.5px] font-bold">{selectedMonthNum}월 생일 어린이</h3>
                  </div>
                  <span className={`text-[11px] font-mono font-bold ${subText}`}>{monthBirthdays.length}명</span>
                </div>
                {monthBirthdays.length > 0 ? (
                  <div className={`divide-y ${isDark ? 'divide-[#232933]' : 'divide-[#F0F2F5]'}`}>
                    {monthBirthdays.map((b) => (
                      <div key={b.id} className="py-2 flex items-center justify-between">
                        <span className="text-[13px] font-bold">
                          {b.name} <span className={`text-[11.5px] font-medium ml-1 ${subText}`}>{b.className} · {b.month}/{b.day}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => { triggerHaptic(8); onTalentAdd(b.id, state.talentRules?.birthday || 15, `${b.month}월 생일 축하`); }}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${softBtn}`}
                        >
                          생일+{state.talentRules?.birthday || 15}T
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`text-[12px] ${subText}`}>{selectedMonthNum}월 등록 생일자가 없습니다.</p>
                )}
              </section>

              <section className={`rounded-2xl border p-3.5 space-y-2 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <HeartHandshake className="w-4 h-4 text-[#6B7684]" />
                    <h3 className="text-[13.5px] font-bold">심방 케어 (3주 연속 결석)</h3>
                  </div>
                  <span className={`text-[11px] font-mono font-bold ${analytics.careList.length > 0 ? 'text-rose-500' : subText}`}>{analytics.careList.length}명</span>
                </div>
                {analytics.careList.length > 0 ? (
                  <div className={`divide-y ${isDark ? 'divide-[#232933]' : 'divide-[#F0F2F5]'}`}>
                    {analytics.careList.map((s) => (
                      <div key={s.id} className="py-2 flex items-center justify-between">
                        <span className="text-[13px] font-bold">
                          {s.name} <span className={`text-[11.5px] font-medium ml-1 ${subText}`}>{s.className} · {s.rate}%</span>
                        </span>
                        {s.parentPhone ? (
                          <a href={`tel:${s.parentPhone}`} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${primaryInkBtn}`}><Phone className="w-3 h-3" /> 전화</a>
                        ) : (
                          <span className={`text-[11px] ${mutedText}`}>연락처 없음</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`text-[12px] ${subText}`}>3주 연속 결석 어린이가 없습니다.</p>
                )}
              </section>
            </div>
          )}

          {/* ================= TAB C: 헌금 · 발송 ================= */}
          {hubTab === 'dispatch' && (
            <div className="p-3 space-y-2.5">
              <section className={`rounded-2xl border p-3.5 space-y-2.5 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-[#6B7684]" />
                    <h3 className="text-[13.5px] font-bold">주일 헌금 마감</h3>
                  </div>
                  <span className="text-[13px] font-mono font-extrabold tabular-nums">
                    {((Number(currentRec.offering) || 0) + selectedWeekSummary.specialTotal).toLocaleString()}원
                  </span>
                </div>

                <input
                  type="number"
                  step="1000"
                  value={currentRec.offering || ''}
                  onChange={(e) => onUpdateWeekRecord({ offering: Number(e.target.value) || 0 })}
                  placeholder="주정헌금 입력 (원)"
                  className={`w-full h-9 px-3 rounded-lg text-[14px] font-mono font-bold border outline-none tabular-nums ${inputCls}`}
                />

                <div className="grid grid-cols-4 gap-1.5">
                  {[5000, 10000, 20000, 30000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => { triggerHaptic(5); onUpdateWeekRecord({ offering: (Number(currentRec.offering) || 0) + v }); }}
                      className={`h-7 rounded-lg text-[11px] font-mono font-semibold cursor-pointer active:scale-95 ${softBtn}`}
                    >
                      +{(v / 10000).toFixed(v === 5000 ? 1 : 0)}만
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!specialForm.donor.trim() && !specialForm.amount) return;
                    onAddSpecialOffering(specialForm);
                    setSpecialForm((p) => ({ ...p, donor: '', amount: '' }));
                  }}
                  className="grid grid-cols-12 gap-1"
                >
                  <select value={specialForm.type} onChange={(e) => setSpecialForm((p) => ({ ...p, type: e.target.value }))} className={`col-span-4 h-8 px-1.5 rounded-lg text-[11px] font-semibold border outline-none ${inputCls}`}>
                    <option value="감사헌금">감사헌금</option>
                    <option value="십일조">십일조</option>
                    <option value="생일헌금">생일헌금</option>
                  </select>
                  <input type="text" value={specialForm.donor} onChange={(e) => setSpecialForm((p) => ({ ...p, donor: e.target.value }))} placeholder="이름" className={`col-span-4 h-8 px-2 rounded-lg text-[11.5px] border outline-none ${inputCls}`} />
                  <input type="number" value={specialForm.amount} onChange={(e) => setSpecialForm((p) => ({ ...p, amount: e.target.value }))} placeholder="금액" className={`col-span-3 h-8 px-1.5 rounded-lg text-[11.5px] font-mono border outline-none ${inputCls}`} />
                  <button type="submit" className={`col-span-1 h-8 rounded-lg flex items-center justify-center cursor-pointer ${primaryInkBtn}`}><Plus className="w-3.5 h-3.5" /></button>
                </form>

                {(currentRec.specialOfferings || []).length > 0 && (
                  <div className="space-y-1">
                    {currentRec.specialOfferings.map((so) => (
                      <div key={so.id} className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11.5px] ${softBtn}`}>
                        <span><b>{so.type}</b> · {so.donor} {so.amount > 0 ? `(${Number(so.amount).toLocaleString()}원)` : ''}</span>
                        <button type="button" onClick={() => onRemoveSpecialOffering(so.id)} className="opacity-60 hover:opacity-100 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className={`rounded-2xl border p-3.5 space-y-2 ${cardBg}`}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newFriendText.trim()) return;
                    onAddNewFriend(newFriendText.trim());
                    setNewFriendText('');
                  }}
                  className="flex gap-1.5"
                >
                  <input type="text" value={newFriendText} onChange={(e) => setNewFriendText(e.target.value)} placeholder="방문 새친구 이름" className={`flex-1 h-8 px-2.5 rounded-lg text-[12px] border outline-none ${inputCls}`} />
                  <button type="submit" className={`h-8 px-3 rounded-lg text-[11.5px] font-bold cursor-pointer ${primaryInkBtn}`}>추가</button>
                </form>

                {(currentRec.newFriends || []).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {currentRec.newFriends.map((nf, idx) => (
                      <span key={idx} className={`px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 ${softBtn}`}>
                        {nf}
                        <button type="button" onClick={() => onRemoveNewFriend(idx)} className="cursor-pointer"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                )}

                <textarea rows={2} value={currentRec.memo || ''} onChange={(e) => onUpdateWeekRecord({ memo: e.target.value })} placeholder="예배 특이사항 · 기도제목" className={`w-full p-2.5 rounded-lg text-[12px] border outline-none resize-none ${inputCls}`} />
              </section>

              <section className={`rounded-2xl border p-3.5 space-y-2 ${cardBg}`}>
                <div className="text-[12px] font-bold">주간 일지 미리보기</div>
                <pre className={`p-2.5 rounded-lg border text-[11px] leading-relaxed whitespace-pre-wrap max-h-36 overflow-y-auto font-sans ${inputCls}`}>
                  {buildWeeklyReportText()}
                </pre>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => { triggerHaptic(8); onCopyReport(); }} className={`h-9 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98] ${softBtn}`}>
                    <Copy className="w-3.5 h-3.5" /> 카톡 복사
                  </button>
                  <button type="button" onClick={() => { triggerHaptic(8); handleNativeShare(); }} className={`h-9 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98] ${primaryInkBtn}`}>
                    <Send className="w-3.5 h-3.5" /> 현장 발송
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>

        {/* 3. 하단 미니멀 실시간 마감 바 */}
        <footer className={`shrink-0 px-3.5 py-2 border-t flex items-center justify-between gap-2 ${isDark ? 'bg-[#151921] border-[#262C36]' : 'bg-white border-[#ECEEF2]'}`}>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-[11.5px] font-mono font-bold tabular-nums shrink-0">
              {analytics.todayStudentChecked}/{analytics.regularCount}
            </span>
            <div className={`flex-1 h-1.5 rounded-full overflow-hidden max-w-[100px] ${isDark ? 'bg-[#262C36]' : 'bg-[#E5E8EB]'}`}>
              <div className={`h-full transition-all duration-300 ${isDark ? 'bg-[#F2F4F6]' : 'bg-[#191F28]'}`} style={{ width: `${checkProgressPct}%` }} />
            </div>
            <span className={`text-[11px] font-mono font-semibold tabular-nums ${mutedText}`}>{checkProgressPct}%</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => { triggerHaptic(6); onCopyReport(); }}
              className={`h-8 px-2.5 rounded-lg text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${softBtn}`}
            >
              <Copy className="w-3 h-3" /> 복사
            </button>
            <button
              type="button"
              onClick={() => { triggerHaptic(6); setHubTab(hubTab === 'dispatch' ? 'attendance' : 'dispatch'); }}
              className={`h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${primaryInkBtn}`}
            >
              <Send className="w-3 h-3" /> {hubTab === 'dispatch' ? '출석부' : '마감·발송'}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}