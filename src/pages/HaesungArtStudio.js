// src/pages/HaesungArtStudio.js
// 해성교회 유치부 시각자료·활동지 스튜디오 (독립 컴포넌트 v2)
// - 4종 완성형 템플릿 실시간 Canvas 조판: 16:9 예배 PPT · A4 색칠활동지 · 1:1 카톡 말씀카드 · 4:5 생일/환영카드
// - 배경 멀티 스톱 그라데이션(색상 임의 추가/삭제 · 선형/방사형 · 각도 조절) & 글씨 색상(제목/강조/부제) 자유 커스텀
// - 한글 감성 폰트 7종 실시간 변경 + 글씨 크기 조절 + 무료 로컬 색칠도안(흑백 선화) 변환
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Image as ImageIcon,
  Loader2,
  Monitor,
  Plus,
  Printer,
  Send,
  Sliders,
  Trash2,
  Type,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import {
  ATT_KEY,
  JUBO_KEY,
  GEMINI_KEY_STORAGE,
  ENV_GEMINI_KEY,
  DB_STORES,
  loadJsonSafe,
  saveJsonSafe,
  broadcastHaesungSync,
  savePortalBlob,
  loadPortalBlob,
  deletePortalBlob,
  pushArtToJuboStudio,
  composeArtPrompt,
  generateNanoBananaImage
} from '../components/HaesungPortalCore';

const CURRICULUM_KEY = 'haesung_curriculum_lessons_v3';
const STUDIO_GALLERY_KEY = 'haesung_art_studio_gallery_v1';
const WORSHIP_CUES_KEY = 'haesung_worship_live_cues_v4';
const WORSHIP_BC_NAME = 'haesung_worship_live_bc_v4';

const TEMPLATES = [
  { id: 'ppt', label: '예배 PPT 타이틀', ratioLabel: '16:9', w: 1600, h: 900, juboSlot: 'hero_art' },
  { id: 'coloring', label: 'A4 색칠 활동지', ratioLabel: 'A4', w: 1240, h: 1754, juboSlot: 'coloring_art' },
  { id: 'card', label: '카톡 말씀카드', ratioLabel: '1:1', w: 1080, h: 1080, juboSlot: 'hero_art' },
  { id: 'birthday', label: '생일·환영 카드', ratioLabel: '4:5', w: 1080, h: 1350, juboSlot: 'hero_art' }
];

const PALETTES = [
  { id: 'forest', label: '포레스트', stops: ['#153622', '#235336'], angle: 135, titleColor: '#FFFFFF', accentColor: '#FDE68A', subColor: '#E2E8F0' },
  { id: 'warm', label: '크림골드', stops: ['#FFFBEB', '#FEF3C7'], angle: 135, titleColor: '#1C1917', accentColor: '#B45309', subColor: '#57534E' },
  { id: 'sky', label: '하늘블루', stops: ['#0F172A', '#1E3A5F'], angle: 135, titleColor: '#FFFFFF', accentColor: '#7DD3FC', subColor: '#CBD5E1' },
  { id: 'rose', label: '로즈파스텔', stops: ['#FFF1F2', '#FFE4E6'], angle: 135, titleColor: '#1F2937', accentColor: '#BE123C', subColor: '#4B5563' },
  { id: 'aurora', label: '오로라 3색', stops: ['#312E81', '#6D28D9', '#BE185D'], angle: 135, titleColor: '#FFFFFF', accentColor: '#FDE68A', subColor: '#E0E7FF' }
];

const FONT_OPTIONS = [
  { id: 'pretendard', label: '프리텐다드 (기본)', family: "'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif", loadName: 'Pretendard' },
  { id: 'jua', label: '주아체 (귀염·유치부)', family: "'Jua', sans-serif", loadName: 'Jua' },
  { id: 'gowun_dodum', label: '고운돋움 (부드러운)', family: "'Gowun Dodum', sans-serif", loadName: 'Gowun Dodum' },
  { id: 'gowun_batang', label: '고운바탕 (감성 명조)', family: "'Gowun Batang', serif", loadName: 'Gowun Batang' },
  { id: 'gaegu', label: '개구쟁이 (손글씨)', family: "'Gaegu', cursive", loadName: 'Gaegu' },
  { id: 'dongle', label: '동글체 (동글동글)', family: "'Dongle', sans-serif", loadName: 'Dongle' },
  { id: 'black_han', label: '검은고딕 (굵은 타이틀)', family: "'Black Han Sans', sans-serif", loadName: 'Black Han Sans' }
];

// 텍스트 자동 줄바꿈 헬퍼
function wrapCanvasLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${cur} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) cur = test;
    else {
      lines.push(cur);
      cur = words[i];
    }
  }
  lines.push(cur);
  return lines;
}

// 이미지 Cover 크롭 그리기
function drawImageCover(ctx, img, x, y, w, h) {
  const ir = img.width / img.height;
  const tr = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (ir > tr) {
    sw = img.height * tr;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / tr;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// 이미지 Contain 그리기
function drawImageContain(ctx, img, x, y, w, h) {
  const ir = img.width / img.height;
  const tr = w / h;
  let dw = w, dh = h, dx = x, dy = y;
  if (ir > tr) {
    dh = w / ir;
    dy = y + (h - dh) / 2;
  } else {
    dw = h * ir;
    dx = x + (w - dw) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

// 무료 브라우저 로컬 색칠도안(흑백 선화) 변환 (Sobel 엣지 검출)
function convertImageToLineArtCanvas(img, threshold = 42) {
  const maxSide = 900;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const src = ctx.getImageData(0, 0, w, h);
  const d = src.data;
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    gray[i] = Math.round(0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]);
  }

  const out = ctx.createImageData(w, h);
  const od = out.data;
  const tVal = Math.max(12, Math.min(110, threshold));

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] + gray[i - w + 1] +
        -2 * gray[i - 1] + 2 * gray[i + 1] +
        -gray[i + w - 1] + gray[i + w + 1];
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] +
        gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      const mag = Math.sqrt(gx * gx + gy * gy);
      const val = mag > tVal ? 18 : 255;
      const oIdx = i * 4;
      od[oIdx] = val;
      od[oIdx + 1] = val;
      od[oIdx + 2] = val;
      od[oIdx + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return off;
}

// 멀티 스톱 그라데이션 생성 헬퍼
function createCanvasGradient(ctx, w, h, stops, type = 'linear', angleDeg = 135) {
  const safeStops = Array.isArray(stops) && stops.length > 0 ? stops : ['#153622', '#235336'];
  if (safeStops.length === 1) return safeStops[0];

  let grad;
  if (type === 'radial') {
    grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.05, w / 2, h / 2, Math.max(w, h) * 0.72);
  } else {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.hypot(w, h) / 2;
    const x0 = cx - Math.cos(rad) * r;
    const y0 = cy - Math.sin(rad) * r;
    const x1 = cx + Math.cos(rad) * r;
    const y1 = cy + Math.sin(rad) * r;
    grad = ctx.createLinearGradient(x0, y0, x1, y1);
  }

  safeStops.forEach((hex, idx) => {
    const offset = safeStops.length === 1 ? 0 : idx / (safeStops.length - 1);
    grad.addColorStop(offset, hex);
  });
  return grad;
}

export default function HaesungArtStudio({ isDarkMode, onBack, onToast }) {
  const isDark = Boolean(isDarkMode);
  const [templateId, setTemplateId] = useState('ppt');
  const [paletteId, setPaletteId] = useState('forest');

  // ★ 배경 멀티 스톱 그라데이션 + 글씨 색상 자유 커스텀 상태
  const [gradType, setGradType] = useState('linear'); // 'linear' | 'radial'
  const [gradAngle, setGradAngle] = useState(135);
  const [gradStops, setGradStops] = useState(['#153622', '#235336']);
  const [titleColor, setTitleColor] = useState('#FFFFFF');
  const [accentColor, setAccentColor] = useState('#FDE68A');
  const [subColor, setSubColor] = useState('#E2E8F0');

  // ★ 폰트 & 크기 커스텀 상태
  const [fontId, setFontId] = useState('pretendard');
  const [fontScale, setFontScale] = useState(100);
  const [fontTick, setFontTick] = useState(0);

  // 텍스트 입력
  const [badgeText, setBadgeText] = useState('해성교회 유치부 주일예배');
  const [titleText, setTitleText] = useState('내 생명의 주인은 하나님이에요!');
  const [verseText, setVerseText] = useState('예레미야 29장 11절');
  const [subText, setSubText] = useState('하나님이 우리를 사랑하시고 가장 좋은 길로 인도하세요.');
  const [dateText, setDateText] = useState(() => new Date().toISOString().slice(0, 10));

  // 이미지 & 색칠도안 선화 변환
  const [sourceImgUrl, setSourceImgUrl] = useState('');
  const [loadedImg, setLoadedImg] = useState(null);
  const [lineArtMode, setLineArtMode] = useState(false);
  const [lineThreshold, setLineThreshold] = useState(42);
  const [dimOpacity, setDimOpacity] = useState(45);

  // AI 작화 옵션
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiSceneHint, setAiSceneHint] = useState('');

  // 보관함
  const [gallery, setGallery] = useState(() => loadJsonSafe(STUDIO_GALLERY_KEY, []));
  const [galleryThumbs, setGalleryThumbs] = useState({});
  const [galleryFilter, setGalleryFilter] = useState('all');

  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const notify = useCallback(
    (msg) => {
      if (typeof onToast === 'function') onToast(msg);
    },
    [onToast]
  );

  // Google Fonts 로드 완료 시 캔버스 자동 재렌더링
  useEffect(() => {
    const fObj = FONT_OPTIONS.find((f) => f.id === fontId);
    if (!fObj || typeof document === 'undefined' || !document.fonts) return;
    document.fonts.load(`700 48px "${fObj.loadName}"`).then(() => {
      setFontTick((n) => n + 1);
    }).catch(() => {});
  }, [fontId]);

  const applyPalettePreset = (pal) => {
    setPaletteId(pal.id);
    setGradStops([...pal.stops]);
    setGradAngle(pal.angle ?? 135);
    setTitleColor(pal.titleColor);
    setAccentColor(pal.accentColor);
    setSubColor(pal.subColor);
  };

  // 공과 / 주보 / 생일자 연동 소스
  const linkedSources = useMemo(() => {
    const jubo = loadJsonSafe(JUBO_KEY, null);
    const lessons = loadJsonSafe(CURRICULUM_KEY, []);
    const att = loadJsonSafe(ATT_KEY, null);
    const students = Array.isArray(att?.students) ? att.students.filter((s) => !s.isGuest && s.birthday) : [];
    return {
      jubo,
      latestLesson: Array.isArray(lessons) && lessons.length ? lessons[0] : null,
      birthdayStudents: students.slice(0, 8)
    };
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all(gallery.map(async (g) => [g.id, await loadPortalBlob(DB_STORES.GALLERY, g.id)])).then((pairs) => {
      if (!alive) return;
      const map = {};
      pairs.forEach(([k, v]) => {
        if (v) map[k] = v;
      });
      setGalleryThumbs(map);
    });
    return () => {
      alive = false;
    };
  }, [gallery]);

  useEffect(() => {
    saveJsonSafe(STUDIO_GALLERY_KEY, gallery);
    broadcastHaesungSync('art-studio-gallery');
  }, [gallery]);

  useEffect(() => {
    if (!sourceImgUrl) {
      setLoadedImg(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setLoadedImg(img);
    img.onerror = () => setLoadedImg(null);
    img.src = sourceImgUrl;
  }, [sourceImgUrl]);

  const handleSelectTemplate = (id) => {
    setTemplateId(id);
    if (id === 'coloring') {
      setLineArtMode(true);
      setBadgeText('해성교회 유치부 색칠활동지');
      setTitleColor('#18181B');
      setAccentColor('#18181B');
      setSubColor('#3F3F46');
    } else if (id === 'birthday') {
      setLineArtMode(false);
      applyPalettePreset(PALETTES[3]); // 로즈파스텔
      setBadgeText('HAPPY BIRTHDAY · 생일 축하해요');
    } else if (id === 'card') {
      setLineArtMode(false);
      setBadgeText('해성교회 유치부 주간 말씀');
    } else {
      setLineArtMode(false);
      setBadgeText('해성교회 유치부 주일예배');
    }
  };

  const activeTemplate = useMemo(() => TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0], [templateId]);
  const activeFont = useMemo(() => FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0], [fontId]);

  // =====================================================================
  // 실시간 HTML5 Canvas 조판 렌더러
  // =====================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h } = activeTemplate;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const fontFamily = activeFont.family;
    const fRatio = fontScale / 100;

    // 1. A4 색칠공부 활동지
    if (templateId === 'coloring') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = accentColor || '#18181B';
      ctx.lineWidth = 6;
      ctx.strokeRect(48, 48, w - 96, h - 96);
      ctx.lineWidth = 2;
      ctx.strokeRect(62, 62, w - 124, h - 124);

      ctx.fillStyle = accentColor || '#18181B';
      ctx.font = `800 ${Math.round(30 * fRatio)}px ${fontFamily}`;
      ctx.textAlign = 'left';
      ctx.fillText(badgeText || '해성교회 유치부 색칠활동지', 96, 128);

      ctx.fillStyle = subColor || '#3F3F46';
      ctx.font = `700 24px ${fontFamily}`;
      ctx.textAlign = 'right';
      ctx.fillText(`날짜: ${dateText}   |   반: ________   |   이름: ____________`, w - 96, 128);

      ctx.beginPath();
      ctx.moveTo(96, 152);
      ctx.lineTo(w - 96, 152);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = titleColor || '#18181B';
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(48 * fRatio)}px ${fontFamily}`;
      ctx.fillText(titleText || '오늘의 말씀', w / 2, 224);

      const boxX = 96, boxY = 264, boxW = w - 192, boxH = 1130;
      ctx.strokeStyle = '#D4D4D8';
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      if (loadedImg) {
        const drawable = lineArtMode ? convertImageToLineArtCanvas(loadedImg, lineThreshold) : loadedImg;
        drawImageContain(ctx, drawable, boxX + 20, boxY + 20, boxW - 40, boxH - 40);
      } else {
        ctx.fillStyle = '#A1A1AA';
        ctx.font = `700 28px ${fontFamily}`;
        ctx.fillText('좌측에서 그림/사진을 업로드하거나 AI 작화를 생성하면', w / 2, boxY + boxH / 2 - 20);
        ctx.fillText('흑백 색칠 도안으로 자동 배치됩니다', w / 2, boxY + boxH / 2 + 26);
      }

      const footY = 1430;
      ctx.strokeStyle = accentColor || '#18181B';
      ctx.lineWidth = 3;
      ctx.strokeRect(96, footY, w - 192, 228);

      ctx.fillStyle = accentColor || '#18181B';
      ctx.font = `800 ${Math.round(24 * fRatio)}px ${fontFamily}`;
      ctx.textAlign = 'left';
      ctx.fillText(`오늘의 말씀 · ${verseText || ''}`, 128, footY + 52);

      ctx.fillStyle = titleColor || '#18181B';
      ctx.font = `700 ${Math.round(30 * fRatio)}px ${fontFamily}`;
      const lines = wrapCanvasLines(ctx, subText || titleText, w - 256).slice(0, 3);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 128, footY + 106 + idx * Math.round(44 * fRatio));
      });
      return;
    }

    // 2. PPT(16:9) · 카톡 말씀카드(1:1) · 생일/환영 카드(4:5)
    ctx.fillStyle = createCanvasGradient(ctx, w, h, gradStops, gradType, gradAngle);
    ctx.fillRect(0, 0, w, h);

    if (loadedImg) {
      if (templateId === 'birthday') {
        const imgBoxW = w - 160;
        const imgBoxH = Math.round(h * 0.54);
        const ix = 80;
        const iy = 140;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(ix, iy, imgBoxW, imgBoxH, 36);
        ctx.clip();
        drawImageCover(ctx, loadedImg, ix, iy, imgBoxW, imgBoxH);
        ctx.restore();
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.roundRect(ix, iy, imgBoxW, imgBoxH, 36);
        ctx.stroke();
      } else {
        drawImageCover(ctx, loadedImg, 0, 0, w, h);
        ctx.fillStyle = `rgba(10, 14, 22, ${dimOpacity / 100})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // 상단 배지
    ctx.textAlign = 'center';
    ctx.fillStyle = accentColor;
    ctx.font = `800 ${Math.round((templateId === 'ppt' ? 30 : 28) * fRatio)}px ${fontFamily}`;
    ctx.fillText(badgeText || '해성교회 유치부', w / 2, templateId === 'birthday' ? 92 : templateId === 'ppt' ? 170 : 160);

    // 메인 타이틀
    ctx.fillStyle = titleColor;
    const baseTitleSz = templateId === 'ppt' ? 76 : templateId === 'birthday' ? 62 : 64;
    const titleSize = Math.round(baseTitleSz * fRatio);
    ctx.font = `900 ${titleSize}px ${fontFamily}`;
    const titleLines = wrapCanvasLines(ctx, titleText, w - 180).slice(0, 3);
    const baseTitleY =
      templateId === 'birthday'
        ? Math.round(h * 0.72)
        : templateId === 'ppt'
        ? h / 2 - ((titleLines.length - 1) * (titleSize + 18)) / 2
        : h / 2 - 40;

    titleLines.forEach((ln, idx) => {
      ctx.fillText(ln, w / 2, baseTitleY + idx * (titleSize + 20));
    });

    // 성경 본문 / 부제
    const afterTitleY = baseTitleY + titleLines.length * (titleSize + 20) + 18;
    ctx.fillStyle = accentColor;
    ctx.font = `800 ${Math.round((templateId === 'ppt' ? 36 : 32) * fRatio)}px ${fontFamily}`;
    if (verseText) ctx.fillText(verseText, w / 2, afterTitleY);

    if (subText) {
      ctx.fillStyle = subColor;
      const subSz = Math.round((templateId === 'ppt' ? 28 : 26) * fRatio);
      ctx.font = `600 ${subSz}px ${fontFamily}`;
      const subLines = wrapCanvasLines(ctx, subText, w - 200).slice(0, 2);
      subLines.forEach((ln, idx) => {
        ctx.fillText(ln, w / 2, afterTitleY + 56 + idx * Math.round(subSz * 1.4));
      });
    }

    // 하단 날짜 워터마크
    ctx.fillStyle = subColor;
    ctx.globalAlpha = 0.75;
    ctx.font = `700 22px ${fontFamily}`;
    ctx.fillText(`${dateText}  ·  해성교회 유치부`, w / 2, h - 56);
    ctx.globalAlpha = 1;
  }, [
    activeTemplate,
    activeFont,
    fontScale,
    fontTick,
    templateId,
    gradType,
    gradAngle,
    gradStops,
    titleColor,
    accentColor,
    subColor,
    badgeText,
    titleText,
    verseText,
    subText,
    dateText,
    loadedImg,
    lineArtMode,
    lineThreshold,
    dimOpacity
  ]);

  const handleUploadImage = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSourceImgUrl(String(reader.result || ''));
      notify('이미지를 불러왔습니다.');
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiArt = async () => {
    const apiKey = localStorage.getItem(GEMINI_KEY_STORAGE) || ENV_GEMINI_KEY || '';
    const presetMap = { ppt: 'sermon_slide', coloring: 'coloring_sheet', card: 'notice_visual', birthday: 'clay_story' };
    const prompt = composeArtPrompt(presetMap[templateId] || 'sermon_slide', titleText, verseText, aiSceneHint);
    setIsGenerating(true);
    try {
      const dataUrl = await generateNanoBananaImage(apiKey, prompt, activeTemplate.ratioLabel === 'A4' ? '4:3' : activeTemplate.ratioLabel);
      setSourceImgUrl(dataUrl);
      notify('AI 배경 작화 생성 완료');
    } catch (err) {
      notify(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `해성유치부_${activeTemplate.label}_${dateText}.png`;
    a.click();
    notify('고화질 PNG 저장 완료');
  };

  const handleSaveToGallery = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const id = `studio_${Date.now()}`;
    await savePortalBlob(DB_STORES.GALLERY, id, dataUrl);
    const meta = {
      id,
      templateId,
      templateLabel: activeTemplate.label,
      title: titleText.trim() || activeTemplate.label,
      verse: verseText.trim(),
      date: dateText,
      createdAt: new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    };
    setGallery((prev) => [meta, ...prev]);
    setGalleryThumbs((prev) => ({ ...prev, [id]: dataUrl }));
    notify('보관함에 저장되었습니다.');
  };

  const handleSendToJubo = async (slotKey) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    await pushArtToJuboStudio(slotKey, dataUrl);
    notify(slotKey === 'hero_art' ? '주보 표지 일러스트로 전송 완료' : '주보 색칠도안으로 전송 완료');
  };

  const handleSendToWorshipLive = (overrideDataUrl = '', overrideTitle = '') => {
    let dataUrl = overrideDataUrl;
    if (!dataUrl) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    }
    const label = (overrideTitle || titleText.trim() || activeTemplate.label).slice(0, 28);
    const ts = Date.now();
    const newCue = {
      id: `cue_art_${ts}`,
      type: 'image',
      title: `[작화] ${label}`,
      slides: [{ id: `sart_${ts}`, header: '', text: '', sub: '', image: dataUrl }]
    };
    const existing = loadJsonSafe(WORSHIP_CUES_KEY, []);
    const nextCues = Array.isArray(existing) ? [...existing, newCue] : [newCue];
    saveJsonSafe(WORSHIP_CUES_KEY, nextCues);
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(WORSHIP_BC_NAME);
        bc.postMessage({ type: 'ADD_ART_CUE', cue: newCue });
        bc.close();
      }
    } catch (_) {}
    notify(`[${label}] 예배 자막·송출 큐시트로 전송 완료!`);
  };

  const handlePrintCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const win = window.open('', '_blank', 'width=900,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    try { win.opener = null; } catch (_) {}
    const doc = win.document;
    doc.open();
    doc.close();
    doc.title = String(titleText || '해성유치부 시각자료');
    const styleEl = doc.createElement('style');
    styleEl.textContent = '@page{margin:0;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;}img{max-width:100%;max-height:100vh;object-fit:contain;}';
    doc.head.appendChild(styleEl);
    const imgEl = doc.createElement('img');
    imgEl.alt = doc.title;
    imgEl.onload = () => { win.focus(); win.print(); win.close(); };
    imgEl.src = dataUrl;
    doc.body.appendChild(imgEl);
  };

  const fillFromLesson = () => {
    const l = linkedSources.latestLesson;
    if (!l) return notify('등록된 공과가 없습니다.');
    setTitleText(l.title || '');
    setVerseText(l.scripture_ref || '');
    setSubText(l.big_idea || l.memory_verse || '');
    if (l.lesson_date) setDateText(l.lesson_date);
    notify('최신 공과 내용 불러오기 완료');
  };

  const fillFromJubo = () => {
    const j = linkedSources.jubo;
    if (!j?.sermonTitle) return notify('주보 스튜디오에 설교 정보가 없습니다.');
    setTitleText(j.sermonTitle || '');
    setVerseText(j.sermonVerse || '');
    setSubText(j.verseText || '');
    notify('주보 설교 정보 불러오기 완료');
  };

  const fillFromBirthday = (student) => {
    handleSelectTemplate('birthday');
    setTitleText(`${student.name} 어린이 생일을 축하해요!`);
    setVerseText(`${student.className || '유치부'} · ${student.birthday}`);
    setSubText('하나님의 사랑 안에서 건강하고 지혜롭게 자라길 축복해요.');
    notify(`${student.name} 생일 카드 적용`);
  };

  const ui = {
    card: isDark ? 'bg-[#131720] border-[#232A38] text-[#F1F5F9]' : 'bg-white border-[#E2E6EC] text-[#111827]',
    inset: isDark ? 'bg-[#1A202D] border-[#2A3344]' : 'bg-[#F8F9FB] border-[#EAEEF3]',
    muted: isDark ? 'text-slate-400' : 'text-slate-500',
    input: isDark
      ? 'w-full h-9 px-3 rounded-xl text-[12px] bg-[#0E121A] border border-[#2D3648] text-slate-100 outline-none focus:border-emerald-400'
      : 'w-full h-9 px-3 rounded-xl text-[12px] bg-white border border-[#D6DCE5] text-slate-900 outline-none focus:border-[#1E4D32]',
    btnPrimary: isDark ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950' : 'bg-[#1E4D32] hover:bg-[#163B26] text-white',
    btnGhost: isDark ? 'bg-[#1A202D] hover:bg-[#232B3B] border-[#2D3648] text-slate-200' : 'bg-white hover:bg-slate-50 border-[#D6DCE5] text-slate-700'
  };

  const filteredGallery = useMemo(
    () => (galleryFilter === 'all' ? gallery : gallery.filter((g) => g.templateId === galleryFilter)),
    [gallery, galleryFilter]
  );

  return (
    <div className="space-y-4">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Dongle:wght@700&family=Gaegu:wght@700&family=Gowun+Batang:wght@700&family=Gowun+Dodum&family=Jua&display=swap');
        @media (max-width: 767px) { input, select, textarea { font-size: 16px; } }
      `}</style>

      {onBack && (
        <div className="flex items-center gap-2">
          <button type="button" onClick={onBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btnGhost}`}>
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-[15px] font-black">시각자료 · 활동지 스튜디오</h2>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* 좌측 5컬럼: 템플릿 · 데이터 연동 · 배경 그라데이션 · 글씨/폰트 커스텀 · 이미지 */}
        <section className={`order-2 lg:order-1 lg:col-span-5 p-3.5 sm:p-4 rounded-2xl border space-y-3.5 min-w-0 overflow-hidden ${ui.card}`}>
          {/* [1] 완성형 템플릿 4종 */}
          <div className="grid grid-cols-2 gap-1.5">
            {TEMPLATES.map((tpl) => {
              const act = templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                    act
                      ? isDark
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-zinc-900 border-zinc-900 text-white'
                      : ui.inset
                  }`}
                >
                  <div className="text-[12.5px] font-black">{tpl.label}</div>
                  <div className={`text-[10.5px] font-mono mt-0.5 ${act ? 'opacity-75' : ui.muted}`}>{tpl.ratioLabel}</div>
                </button>
              );
            })}
          </div>

          {/* [2] 공과 · 주보 · 생일자 1클릭 자동 채움 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" onClick={fillFromLesson} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btnGhost}`}>공과 불러오기</button>
            <button type="button" onClick={fillFromJubo} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btnGhost}`}>주보 불러오기</button>
            {linkedSources.birthdayStudents.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  const st = linkedSources.birthdayStudents.find((s) => s.id === e.target.value);
                  if (st) fillFromBirthday(st);
                  e.target.value = '';
                }}
                className={`h-7 px-2 rounded-lg border text-[11px] font-bold outline-none cursor-pointer ${ui.btnGhost}`}
              >
                <option value="">생일자 카드...</option>
                {linkedSources.birthdayStudents.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.birthday})</option>
                ))}
              </select>
            )}
          </div>

          {/* [3] 문구 입력 */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input type="text" value={badgeText} onChange={(e) => setBadgeText(e.target.value)} placeholder="상단 배지" className={`${ui.input} sm:col-span-7 min-w-0`} />
              <input type="date" value={dateText} onChange={(e) => setDateText(e.target.value)} className={`${ui.input} sm:col-span-5 min-w-0 font-mono`} />
            </div>
            <input type="text" value={titleText} onChange={(e) => setTitleText(e.target.value)} placeholder="메인 제목" className={`${ui.input} font-bold`} />
            <input type="text" value={verseText} onChange={(e) => setVerseText(e.target.value)} placeholder="성경 본문 / 부제" className={ui.input} />
            <input type="text" value={subText} onChange={(e) => setSubText(e.target.value)} placeholder="하단 암송 말씀 또는 축복 문구" className={ui.input} />
          </div>

          {/* [4] 폰트 & 글씨 색상 자유 커스텀 */}
          <div className={`p-3 rounded-xl border space-y-2.5 ${ui.inset}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-black inline-flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5" /> 폰트 · 글씨 색상
              </span>
              <span className={`text-[10.5px] font-mono ${ui.muted}`}>크기 {fontScale}%</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <select
                value={fontId}
                onChange={(e) => setFontId(e.target.value)}
                className={`${ui.input} sm:col-span-7 min-w-0 font-bold cursor-pointer`}
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
              <input
                type="range"
                min={75}
                max={135}
                value={fontScale}
                onChange={(e) => setFontScale(Number(e.target.value))}
                className="w-full sm:col-span-5 min-w-0"
                title="글씨 크기 배율"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: '제목 색', val: titleColor, set: setTitleColor },
                { label: '강조·본문', val: accentColor, set: setAccentColor },
                { label: '부제·날짜', val: subColor, set: setSubColor }
              ].map((c) => (
                <label key={c.label} className={`h-8 px-2 rounded-lg border flex items-center justify-between gap-1.5 text-[11px] font-bold cursor-pointer ${ui.btnGhost}`}>
                  <span className="truncate">{c.label}</span>
                  <input type="color" value={c.val} onChange={(e) => c.set(e.target.value)} className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer shrink-0" />
                </label>
              ))}
            </div>
          </div>

          {/* [5] 배경 멀티 스톱 그라데이션 자유 커스텀 */}
          {templateId !== 'coloring' && (
            <div className={`p-3 rounded-xl border space-y-2.5 ${ui.inset}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-black">배경 · 멀티 그라데이션</span>
                <div className="flex items-center gap-1">
                  {[{ id: 'linear', label: '선형' }, { id: 'radial', label: '방사형' }].map((gt) => (
                    <button
                      key={gt.id}
                      type="button"
                      onClick={() => setGradType(gt.id)}
                      className={`h-6 px-2 rounded-md text-[10.5px] font-bold cursor-pointer ${gradType === gt.id ? ui.btnPrimary : ui.btnGhost + ' border'}`}
                    >
                      {gt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 빠른 프리셋 */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => applyPalettePreset(pal)}
                    className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold whitespace-nowrap cursor-pointer inline-flex items-center gap-1 shrink-0 ${
                      paletteId === pal.id ? 'ring-2 ring-emerald-500 border-transparent' : ui.btnGhost
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full border border-black/15" style={{ background: `linear-gradient(135deg, ${pal.stops.join(', ')})` }} />
                    <span>{pal.label}</span>
                  </button>
                ))}
              </div>

              {/* 그라데이션 색상 스톱 (임의 추가/삭제 1~5개) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {gradStops.map((hex, idx) => (
                  <div key={idx} className={`h-8 px-1.5 rounded-lg border inline-flex items-center gap-1 ${ui.btnGhost}`}>
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => {
                        const next = [...gradStops];
                        next[idx] = e.target.value;
                        setGradStops(next);
                        setPaletteId('custom');
                      }}
                      className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer"
                    />
                    <span className="text-[10px] font-mono">{idx + 1}</span>
                    {gradStops.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setGradStops(gradStops.filter((_, i) => i !== idx));
                          setPaletteId('custom');
                        }}
                        className="text-zinc-400 hover:text-rose-500 cursor-pointer"
                        title="색상 제거"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}

                {gradStops.length < 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      const defaults = ['#F59E0B', '#EC4899', '#3B82F6', '#10B981', '#8B5CF6'];
                      setGradStops([...gradStops, defaults[gradStops.length % defaults.length]]);
                      setPaletteId('custom');
                    }}
                    className={`h-8 px-2.5 rounded-lg border border-dashed text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}
                  >
                    <Plus className="w-3 h-3" /> 색상 추가
                  </button>
                )}
              </div>

              {gradType === 'linear' && gradStops.length > 1 && (
                <div className="flex items-center gap-2 text-[11px]">
                  <span className={`whitespace-nowrap font-bold ${ui.muted}`}>방향 각도</span>
                  <input type="range" min={0} max={360} value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="flex-1" />
                  <span className="font-mono w-8 text-right">{gradAngle}°</span>
                </div>
              )}
            </div>
          )}

          {/* [6] 이미지 업로드 + 로컬 색칠도안 선화 변환 + AI 작화 */}
          <div className={`p-3 rounded-xl border space-y-2.5 ${ui.inset}`}>
            <div className="grid grid-cols-2 gap-1.5">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => { handleUploadImage(e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className={`h-9 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnGhost}`}>
                <Upload className="w-3.5 h-3.5" /> 사진·그림 올리기
              </button>
              <button type="button" disabled={isGenerating} onClick={handleGenerateAiArt} className={`h-9 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.btnPrimary}`}>
                {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                {isGenerating ? '생성 중...' : 'AI 배경 생성'}
              </button>
            </div>

            <input type="text" value={aiSceneHint} onChange={(e) => setAiSceneHint(e.target.value)} placeholder="AI 생성 시 장면 힌트 (선택)" className={ui.input} />

            {loadedImg && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-[11.5px] font-bold cursor-pointer">
                    <input type="checkbox" checked={lineArtMode} onChange={(e) => setLineArtMode(e.target.checked)} className="rounded" />
                    <span>흑백 색칠 도안(선화) 자동 변환</span>
                  </label>
                  <button type="button" onClick={() => setSourceImgUrl('')} className="text-[11px] font-bold text-rose-500 cursor-pointer">
                    이미지 제거
                  </button>
                </div>

                {lineArtMode ? (
                  <div className="flex items-center gap-2 text-[11px]">
                    <Sliders className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">선 감도</span>
                    <input type="range" min={18} max={95} value={lineThreshold} onChange={(e) => setLineThreshold(Number(e.target.value))} className="flex-1" />
                    <span className="font-mono w-6 text-right">{lineThreshold}</span>
                  </div>
                ) : (
                  templateId !== 'birthday' && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="whitespace-nowrap">배경 어둡기</span>
                      <input type="range" min={0} max={80} value={dimOpacity} onChange={(e) => setDimOpacity(Number(e.target.value))} className="flex-1" />
                      <span className="font-mono w-7 text-right">{dimOpacity}%</span>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </section>

        {/* 우측 7컬럼: 실시간 완성 미리보기 + 1클릭 배포 + 보관함 */}
        <section className={`order-1 lg:order-2 lg:col-span-7 p-3.5 sm:p-4 rounded-2xl border space-y-3.5 min-w-0 overflow-hidden ${ui.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13.5px] font-black">{activeTemplate.label} 실시간 미리보기</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={handleSaveToGallery} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
                <Check className="w-3.5 h-3.5" /> 보관함 저장
              </button>
              <button type="button" onClick={handlePrintCanvas} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
                <Printer className="w-3.5 h-3.5" /> A4 인쇄
              </button>
              <button type="button" onClick={() => handleSendToJubo(activeTemplate.juboSlot)} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
                <Send className="w-3.5 h-3.5" /> 주보 전송
              </button>
              <button type="button" onClick={() => handleSendToWorshipLive()} className="h-8 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
                <Monitor className="w-3.5 h-3.5" /> 송출창 전송
              </button>
              <button type="button" onClick={handleDownloadPng} className={`h-8 px-3 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnPrimary}`}>
                <Download className="w-3.5 h-3.5" /> PNG 저장
              </button>
            </div>
          </div>

          <div className={`p-3 rounded-xl border flex items-center justify-center ${ui.inset}`}>
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[300px] sm:max-h-[480px] w-auto h-auto rounded-lg shadow-md border border-black/10"
            />
          </div>

          {/* 보관함 갤러리 */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-black">보관함 ({filteredGallery.length})</span>
              <div className="flex items-center gap-1 overflow-x-auto">
                {[{ id: 'all', label: '전체' }, ...TEMPLATES.map((t) => ({ id: t.id, label: t.ratioLabel }))].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGalleryFilter(f.id)}
                    className={`h-6 px-2 rounded-md text-[10.5px] font-bold cursor-pointer ${
                      galleryFilter === f.id ? ui.btnPrimary : ui.btnGhost + ' border'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredGallery.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {filteredGallery.map((item) => (
                  <div key={item.id} className={`p-2 rounded-xl border space-y-1.5 ${ui.inset}`}>
                    {galleryThumbs[item.id] ? (
                      <img src={galleryThumbs[item.id]} alt={item.title} className="w-full h-24 object-cover rounded-lg border border-black/10" />
                    ) : (
                      <div className="w-full h-24 rounded-lg bg-black/5 flex items-center justify-center">
                        <ImageIcon className="w-5 h-5 opacity-40" />
                      </div>
                    )}
                    <div className="text-[11px] font-bold truncate">{item.title}</div>
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] font-mono ${ui.muted}`}>{item.templateLabel}</span>
                      <div className="flex items-center gap-1">
                        {galleryThumbs[item.id] && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSendToWorshipLive(galleryThumbs[item.id], item.title)}
                              title="예배 자막·송출로 전송"
                              className="p-1 text-amber-600 dark:text-amber-400 hover:opacity-80 cursor-pointer"
                            >
                              <Monitor className="w-3 h-3" />
                            </button>
                            <a href={galleryThumbs[item.id]} download={`${item.title}.png`} className="p-1 opacity-70 hover:opacity-100">
                              <Download className="w-3 h-3" />
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deletePortalBlob(DB_STORES.GALLERY, item.id);
                            setGallery((prev) => prev.filter((g) => g.id !== item.id));
                          }}
                          className="p-1 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`py-6 rounded-xl border border-dashed text-center text-[11.5px] ${ui.muted}`}>
                [보관함 저장]을 누르면 만든 PPT·색칠활동지·말씀카드가 여기에 쌓입니다.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
