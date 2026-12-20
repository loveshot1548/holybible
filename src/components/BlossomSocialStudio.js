// src/components/BlossomSocialStudio.js
// 블라썸토퍼 아틀리에 Pro v6.0 — 인스타그램 스토리 · 릴스 · 피드 원터치 컷팅 & 자동 타임랩스 제작 스튜디오
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Hash,
  Image as ImageIcon,
  Layers,
  Scissors,
  Shield,
  Sparkles,
  Square,
  Video
} from 'lucide-react';
import { buildIllustratorSvgString } from './BlossomCraftEngine';

const SNS_FORMATS = [
  { id: 'reels', label: '릴스 · 스토리', ratio: '9:16', w: 1080, h: 1920, desc: '세로 풀화면' },
  { id: 'feed_45', label: '피드 세로', ratio: '4:5', w: 1080, h: 1350, desc: '인스타 최적' },
  { id: 'feed_11', label: '피드 정사각', ratio: '1:1', w: 1080, h: 1080, desc: '클래식 컷' },
  { id: 'youtube', label: '배너 · 유튜브', ratio: '16:9', w: 1920, h: 1080, desc: '가로 와이드' }
];

const SNS_THEMES = [
  { id: 'modern_blue', label: '모던 슬레이트 블루', bg1: '#1E293B', bg2: '#2563EB', card: '#FFFFFF', text: '#FFFFFF', badge: '#0F172A' },
  { id: 'clean', label: '에디토리얼 클린', bg1: '#F7F8FC', bg2: '#EAEFF8', card: '#FFFFFF', text: '#14151A', badge: '#48635B' },
  { id: 'dark', label: '다크 쇼케이스', bg1: '#0D0E14', bg2: '#1A1C28', card: '#14151E', text: '#F8FAFC', badge: '#637F76' },
  { id: 'warm', label: '웜 아틀리에', bg1: '#F5EFE6', bg2: '#E9DFD1', card: '#FFFDF9', text: '#1C1917', badge: '#9A7B56' }
];

const CATEGORY_HASHTAGS = {
  glass_art: '#블라썸토퍼 #글라스아트 #스테인드글라스 #김포공방 #원데이클래스 #글라스아트도안 #썬캐처만들기 #김포데이트 #공방체험',
  topper: '#블라썸토퍼 #케이크토퍼 #페이퍼크래프트 #김포공방 #주문제작토퍼 #토퍼도안 #파티소품 #기념일준비 #핸드메이드',
  birthday_topper: '#블라썸토퍼 #생일토퍼 #생일케이크토퍼 #HBD토퍼 #김포공방 #생일파티준비 #맞춤토퍼 #케이크데코',
  anniversary_topper: '#블라썸토퍼 #기념일토퍼 #웨딩토퍼 #백일토퍼 #김포공방 #특별한선물 #커스텀토퍼 #감성토퍼',
  shrinkles: '#블라썸토퍼 #슈링클스 #슈링클스키링 #키링만들기 #UV레진 #김포공방 #원데이클래스 #어린이체험 #커스텀키링',
  jesmonite: '#블라썸토퍼 #제스모나이트 #테라조트레이 #오브제만들기 #김포공방 #인테리어소품 #원데이클래스 #핸드메이드오브제',
  foaming_ceramic: '#블라썸토퍼 #발포세라믹 #세라믹오브제 #김포공방 #감성소품 #원데이클래스 #공방체험 #인테리어오브제'
};

export default function BlossomSocialStudio({
  project,
  categoryId = 'glass_art',
  categoryLabel = '글라스아트',
  logoDataUrl = '',
  isDark = false,
  onNotify
}) {
  const [formatId, setFormatId] = useState('reels');
  const [themeId, setThemeId] = useState('modern_blue');
  const [sourceType, setSourceType] = useState('blueprint'); // 'blueprint' | 'photo' | 'video'
  const [showSafeZone, setShowSafeZone] = useState(true);

  const [headline, setHeadline] = useState(project?.title || '블라썸 공방 신상 도안');
  const [subcopy, setSubcopy] = useState(`${categoryLabel} 원데이클래스 · 커스텀 주문제작`);
  const [priceBadge, setPriceBadge] = useState('ONE-DAY CLASS');
  const [brandHandle, setBrandHandle] = useState('@blossom_topper_');
  const [cropZoom, setCropZoom] = useState(100);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);

  // 도안 단계 선택 / 사진 / 영상 상태
  const steps = project?.steps || [];
  const [previewStepIdx, setPreviewStepIdx] = useState(Math.max(0, steps.length - 1));
  const [photoSrc, setPhotoSrc] = useState('');
  const [videoSrc, setVideoSrc] = useState('');
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(10);
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [copiedHash, setCopiedHash] = useState(false);

  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const hiddenVideoRef = useRef(null);
  const previewCanvasRef = useRef(null);

  const fmt = SNS_FORMATS.find((f) => f.id === formatId) || SNS_FORMATS[0];
  const thm = SNS_THEMES.find((t) => t.id === themeId) || SNS_THEMES[0];

  useEffect(() => {
    if (project?.title) setHeadline(project.title);
    setSubcopy(`${categoryLabel} 원데이클래스 · 주문제작`);
    setPreviewStepIdx(Math.max(0, (project?.steps?.length || 1) - 1));
  }, [project?.id, project?.title, project?.steps?.length, categoryLabel]);

  const hashtags = useMemo(() => {
    return CATEGORY_HASHTAGS[categoryId] || CATEGORY_HASHTAGS.glass_art;
  }, [categoryId]);

  const captionText = useMemo(() => {
    return `${headline}\n${subcopy}\n\n문의 및 클래스 예약은 DM 또는 프로필 링크로 편하게 연락 주세요.\n${brandHandle}\n\n${hashtags}`;
  }, [headline, subcopy, brandHandle, hashtags]);

  // 현재 프레임(도안 SVG / 사진 / 영상)을 지정된 SNS 해상도 Canvas에 렌더링
  const drawFrameToCanvas = async (canvasEl, stepIdxOverride = null, overrideBadge = null) => {
    if (!canvasEl) return;
    const W = fmt.w;
    const H = fmt.h;
    if (canvasEl.width !== W || canvasEl.height !== H) {
      canvasEl.width = W;
      canvasEl.height = H;
    }
    const ctx = canvasEl.getContext('2d');

    // 1) 스포티/모던 배경 그라데이션
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, thm.bg1);
    grad.addColorStop(1, thm.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 은은한 스포티 장식 원형 글로우
    ctx.save();
    ctx.globalAlpha = themeId === 'sporty' || themeId === 'dark' ? 0.16 : 0.08;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(W * 0.88, H * 0.14, W * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W * 0.12, H * 0.86, W * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2) 메인 비주얼 영역 (사진 / 영상 / 도안 SVG)
    const isTall = H > W * 1.3;
    const stageMargin = Math.round(W * 0.065);
    const stageTop = isTall ? Math.round(H * 0.19) : Math.round(H * 0.17);
    const stageH = isTall ? Math.round(H * 0.56) : Math.round(H * 0.64);
    const stageW = W - stageMargin * 2;
    const radius = 44;

    // 둥근 카드 클리핑
    const roundRectPath = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    roundRectPath(stageMargin, stageTop, stageW, stageH, radius);
    ctx.fillStyle = thm.card;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(stageMargin, stageTop, stageW, stageH, radius);
    ctx.clip();

    const z = (Number(cropZoom) || 100) / 100;
    const ox = (Number(cropOffsetX) || 0) * (W / 100);
    const oy = (Number(cropOffsetY) || 0) * (H / 100);

    const drawMediaFit = (media, mw, mh, cover = false) => {
      if (!mw || !mh) return;
      const baseScale = cover ? Math.max(stageW / mw, stageH / mh) : Math.min((stageW * 0.9) / mw, (stageH * 0.9) / mh);
      const dw = mw * baseScale * z;
      const dh = mh * baseScale * z;
      const dx = stageMargin + (stageW - dw) / 2 + ox;
      const dy = stageTop + (stageH - dh) / 2 + oy;
      ctx.drawImage(media, dx, dy, dw, dh);
    };

    if (sourceType === 'photo' && photoSrc) {
      await new Promise((res) => {
        const im = new Image();
        im.onload = () => { drawMediaFit(im, im.width, im.height, true); res(); };
        im.onerror = res;
        im.src = photoSrc;
      });
    } else if (sourceType === 'video' && hiddenVideoRef.current && hiddenVideoRef.current.readyState >= 2) {
      const v = hiddenVideoRef.current;
      drawMediaFit(v, v.videoWidth || 1080, v.videoHeight || 1920, true);
    } else if (project) {
      const useStep = stepIdxOverride !== null ? stepIdxOverride : previewStepIdx;
      const svgStr = buildIllustratorSvgString(project, useStep, false, { blueprintOnly: false });
      await new Promise((res) => {
        const im = new Image();
        im.onload = () => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(stageMargin, stageTop, stageW, stageH);
          drawMediaFit(im, project.boardW || 200, project.boardH || 150, false);
          res();
        };
        im.onerror = res;
        im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
      });
    }
    ctx.restore();

    // 3) 상단 뱃지 & 타이틀 (스포티 타이포그래피)
    const badgeLabel = overrideBadge || priceBadge;
    if (badgeLabel) {
      ctx.save();
      ctx.font = '800 30px Pretendard, sans-serif';
      const tw = ctx.measureText(badgeLabel).width + 52;
      const bx = stageMargin;
      const by = isTall ? H * 0.085 : H * 0.055;
      roundRectPath(bx, by, tw, 54, 27);
      ctx.fillStyle = thm.badge;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeLabel, bx + 26, by + 28);
      ctx.restore();
    }

    // 메인 헤드라인
    ctx.save();
    ctx.fillStyle = thm.text;
    ctx.font = `800 ${isTall ? 58 : 48}px Pretendard, sans-serif`;
    ctx.fillText(headline.slice(0, 26), stageMargin, isTall ? H * 0.165 : H * 0.145);

    // 하단 서브카피 & 브랜드 핸들
    const footY = stageTop + stageH + (isTall ? 92 : 68);
    ctx.font = `600 ${isTall ? 36 : 30}px Pretendard, sans-serif`;
    ctx.globalAlpha = 0.92;
    ctx.fillText(subcopy.slice(0, 36), stageMargin, footY);

    ctx.font = `700 ${isTall ? 30 : 26}px ui-monospace, monospace`;
    ctx.globalAlpha = 0.72;
    ctx.fillText(brandHandle, stageMargin, footY + (isTall ? 56 : 44));
    ctx.restore();

    // 로고 워터마크 (우측 하단)
    if (logoDataUrl) {
      await new Promise((res) => {
        const im = new Image();
        im.onload = () => {
          const lh = 52;
          const lw = (im.width / Math.max(1, im.height)) * lh;
          ctx.drawImage(im, W - stageMargin - lw, footY + 8, lw, lh);
          res();
        };
        im.onerror = res;
        im.src = logoDataUrl;
      });
    }
  };

  // 실시간 미리보기 캔버스 갱신
  useEffect(() => {
    if (isRecording) return;
    drawFrameToCanvas(previewCanvasRef.current);
  });

  // 고화질 인스타 스토리/피드 카드 PNG 원터치 저장
  const handleDownloadCardPng = async () => {
    const off = document.createElement('canvas');
    await drawFrameToCanvas(off);
    const a = document.createElement('a');
    a.href = off.toDataURL('image/png');
    a.download = `Blossom_IG_${fmt.id}_${Date.now()}.png`;
    a.click();
    onNotify?.(`인스타 ${fmt.label}(${fmt.w}×${fmt.h}) 이미지가 저장되었습니다!`);
  };

  // 도안 단계별 자동 릴스 타임랩스 OR 영상 원터치 크롭 녹화 다운로드 (순수 브라우저 MediaRecorder!)
  const handleExportOneTouchVideo = async () => {
    if (typeof MediaRecorder === 'undefined') {
      return onNotify?.('이 브라우저는 원터치 영상 인코딩을 지원하지 않습니다. PC Chrome/Edge를 사용해 주세요.');
    }
    setIsRecording(true);
    setRecordProgress(5);
    try {
      const recCanvas = document.createElement('canvas');
      recCanvas.width = fmt.w;
      recCanvas.height = fmt.h;
      const stream = recCanvas.captureStream(30);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      const chunks = [];
      const mr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
      mr.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };

      const donePromise = new Promise((resolve) => {
        mr.onstop = () => {
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Blossom_Reels_${fmt.ratio.replace(':', 'x')}_${Date.now()}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          resolve();
        };
      });

      mr.start();

      if (sourceType === 'video' && hiddenVideoRef.current && videoSrc) {
        // 업로드한 공방 영상을 지정한 시작~끝 초 구간만 원터치로 9:16/4:5/1:1 비율 크롭 인코딩!
        const v = hiddenVideoRef.current;
        const startS = Math.max(0, Number(trimStart) || 0);
        const endS = Math.max(startS + 1, Math.min(videoDuration || 10, Number(trimEnd) || 10));
        v.muted = true;
        v.currentTime = startS;
        await v.play();
        await new Promise((res) => {
          const tick = () => {
            if (v.currentTime >= endS || v.ended) {
              v.pause();
              res();
              return;
            }
            drawFrameToCanvas(recCanvas, null, `${priceBadge}`);
            setRecordProgress(Math.min(99, Math.round(((v.currentTime - startS) / Math.max(0.5, endS - startS)) * 100)));
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      } else {
        // 도안의 STEP 1 -> STEP N 제작 과정 자동 릴스 타임랩스 생성!
        const totalFrames = Math.max(1, steps.length);
        for (let i = 0; i < totalFrames; i++) {
          const badge = `STEP ${String(i + 1).padStart(2, '0')} / ${String(totalFrames).padStart(2, '0')}`;
          await drawFrameToCanvas(recCanvas, i, badge);
          setRecordProgress(Math.round(((i + 1) / (totalFrames + 1)) * 100));
          await new Promise((r) => setTimeout(r, 1400));
        }
        await drawFrameToCanvas(recCanvas, totalFrames - 1, 'FINISHED · 완성');
        setRecordProgress(98);
        await new Promise((r) => setTimeout(r, 1400));
      }

      mr.stop();
      await donePromise;
      onNotify?.(`인스타 ${fmt.label}(${fmt.ratio}) 원터치 릴스 영상이 저장되었습니다!`);
    } catch (err) {
      onNotify?.(err?.message || '릴스 영상 생성 중 오류가 발생했습니다.');
    } finally {
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  const copyHashtags = () => {
    navigator.clipboard?.writeText(captionText);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
    onNotify?.('인스타그램 홍보 본문과 해시태그가 복사되었습니다!');
  };

  const cardBg = isDark ? 'bg-[#14161B] border-white/[0.08]' : 'bg-white border-[#E5E7EB]';
  const muted = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'bg-[#1B1E25] border-white/[0.12] text-white placeholder:text-slate-500'
    : 'bg-[#F3F4F6] border-[#E5E7EB] text-slate-900 placeholder:text-slate-400';

  return (
    <div className={`h-full w-full overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${isDark ? 'bg-[#0C0D10] text-white' : 'bg-[#F8F9FB] text-slate-900'}`}>
      <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => { setPhotoSrc(String(r.result || '')); setSourceType('photo'); };
        r.readAsDataURL(f);
        e.target.value = '';
      }} />
      <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const u = URL.createObjectURL(f);
        setVideoSrc(u);
        setSourceType('video');
        e.target.value = '';
      }} />
      {videoSrc && (
        <video
          ref={hiddenVideoRef}
          src={videoSrc}
          playsInline
          muted
          className="hidden"
          onLoadedMetadata={(e) => {
            const d = Number(e.currentTarget.duration) || 10;
            setVideoDuration(d);
            setTrimStart(0);
            setTrimEnd(Math.min(15, Number(d.toFixed(1))));
            e.currentTarget.currentTime = 0.1;
          }}
          onSeeked={() => drawFrameToCanvas(previewCanvasRef.current)}
        />
      )}

      {/* 좌측: 릴스/스토리/피드 컷팅 & 템플릿 설정 */}
      <aside className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r p-4 overflow-y-auto space-y-4 ${cardBg}`}>
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#2563EB]/10 text-[#2563EB] dark:text-[#6E95F5]">
            <Sparkles className="w-3 h-3" /> INSTAGRAM ONE-TOUCH CUTTER
          </span>
          <h2 className="text-[16px] font-extrabold mt-1.5">인스타 릴스 · 스토리 · 피드 스튜디오</h2>
          <p className={`text-[11.5px] mt-0.5 ${muted}`}>도안·사진·영상을 인스타 규격으로 원터치 컷팅해 바로 업로드하세요.</p>
        </div>

        {/* 1. 규격 선택 */}
        <div className="space-y-1.5">
          <span className={`text-[10.5px] font-bold uppercase ${muted}`}>1. SNS 비율 선택</span>
          <div className="grid grid-cols-2 gap-1.5">
            {SNS_FORMATS.map((f) => (
              <button key={f.id} type="button" onClick={() => setFormatId(f.id)} className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${formatId === f.id ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-md shadow-black/10' : `${inputCls} hover:border-[#2563EB]/50`}`}>
                <div className="flex items-center justify-between text-[11.5px] font-bold">
                  <span>{f.label}</span>
                  <span className="font-mono text-[10px] opacity-80">{f.ratio}</span>
                </div>
                <div className="text-[9.5px] opacity-75 mt-0.5">{f.w}×{f.h} · {f.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 2. 소스 선택 */}
        <div className="space-y-1.5">
          <span className={`text-[10.5px] font-bold uppercase ${muted}`}>2. 콘텐츠 소스</span>
          <div className="grid grid-cols-3 gap-1.5">
            <button type="button" onClick={() => setSourceType('blueprint')} className={`h-9 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${sourceType === 'blueprint' ? 'bg-[#2563EB] text-white border-[#2563EB]' : inputCls}`}>
              <Layers className="w-3.5 h-3.5" /> 현재 도안
            </button>
            <button type="button" onClick={() => photoInputRef.current?.click()} className={`h-9 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${sourceType === 'photo' ? 'bg-[#2563EB] text-white border-[#2563EB]' : inputCls}`}>
              <ImageIcon className="w-3.5 h-3.5" /> 사진 올리기
            </button>
            <button type="button" onClick={() => videoInputRef.current?.click()} className={`h-9 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${sourceType === 'video' ? 'bg-[#2563EB] text-white border-[#2563EB]' : inputCls}`}>
              <Video className="w-3.5 h-3.5" /> 영상 컷팅
            </button>
          </div>
        </div>

        {/* 영상 트리밍 구간 설정 */}
        {sourceType === 'video' && videoSrc && (
          <div className={`p-3 rounded-xl border space-y-2 ${isDark ? 'bg-[#1B1E25] border-white/10' : 'bg-[#F3F4F6] border-[#E5E7EB]'}`}>
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 text-[#4F46E5]"><Scissors className="w-3.5 h-3.5" /> 릴스 구간 트리밍</span>
              <span className="font-mono text-[10.5px]">{trimStart}s ~ {trimEnd}s (총 {(trimEnd - trimStart).toFixed(1)}초)</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <label className="space-y-0.5">
                <span className={muted}>시작 (초)</span>
                <input type="number" step={0.5} min={0} max={Math.max(0, trimEnd - 0.5)} value={trimStart} onChange={(e) => { const v = Number(e.target.value); setTrimStart(v); if (hiddenVideoRef.current) hiddenVideoRef.current.currentTime = v; }} className={`w-full h-7.5 px-2 rounded-lg border font-mono outline-none ${inputCls}`} />
              </label>
              <label className="space-y-0.5">
                <span className={muted}>끝 (초)</span>
                <input type="number" step={0.5} min={trimStart + 0.5} max={videoDuration || 60} value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value))} className={`w-full h-7.5 px-2 rounded-lg border font-mono outline-none ${inputCls}`} />
              </label>
            </div>
          </div>
        )}

        {/* 3. 스타일 템플릿 & 문구 */}
        <div className="space-y-2">
          <span className={`text-[10.5px] font-bold uppercase ${muted}`}>3. 브랜드 감성 템플릿</span>
          <div className="grid grid-cols-2 gap-1.5">
            {SNS_THEMES.map((t) => (
              <button key={t.id} type="button" onClick={() => setThemeId(t.id)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-2 cursor-pointer ${themeId === t.id ? 'border-[#2563EB] ring-2 ring-[#2563EB]/25' : ''} ${inputCls}`}>
                <span className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10" style={{ background: `linear-gradient(135deg, ${t.bg1}, ${t.bg2})` }} />
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>
          <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="메인 타이틀" className={`w-full h-8.5 px-3 rounded-xl border text-[12px] font-bold outline-none ${inputCls}`} />
          <input type="text" value={subcopy} onChange={(e) => setSubcopy(e.target.value)} placeholder="서브 문구" className={`w-full h-8 px-3 rounded-xl border text-[11.5px] outline-none ${inputCls}`} />
          <div className="grid grid-cols-2 gap-1.5">
            <input type="text" value={priceBadge} onChange={(e) => setPriceBadge(e.target.value)} placeholder="상단 뱃지" className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold outline-none ${inputCls}`} />
            <input type="text" value={brandHandle} onChange={(e) => setBrandHandle(e.target.value)} placeholder="@계정명" className={`h-8 px-2.5 rounded-xl border text-[11px] font-mono outline-none ${inputCls}`} />
          </div>
        </div>

        {/* 4. 컷팅 확대/위치 미세 조정 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className={`font-bold ${muted}`}>4. 컷팅 확대 · 위치 맞춤</span>
            <label className="inline-flex items-center gap-1 cursor-pointer font-semibold">
              <input type="checkbox" checked={showSafeZone} onChange={(e) => setShowSafeZone(e.target.checked)} className="accent-[#2563EB]" />
              <span>안전영역 가이드</span>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
            <label><span className={muted}>확대 {cropZoom}%</span><input type="range" min={60} max={200} value={cropZoom} onChange={(e) => setCropZoom(Number(e.target.value))} className="w-full accent-[#2563EB]" /></label>
            <label><span className={muted}>가로 {cropOffsetX}</span><input type="range" min={-40} max={40} value={cropOffsetX} onChange={(e) => setCropOffsetX(Number(e.target.value))} className="w-full accent-[#2563EB]" /></label>
            <label><span className={muted}>세로 {cropOffsetY}</span><input type="range" min={-40} max={40} value={cropOffsetY} onChange={(e) => setCropOffsetY(Number(e.target.value))} className="w-full accent-[#2563EB]" /></label>
          </div>
        </div>

        {/* 5. 인스타 홍보 캡션 & 해시태그 1클릭 복사 */}
        <div className={`p-3 rounded-xl border space-y-2 ${isDark ? 'bg-[#1B1E25] border-white/10' : 'bg-[#F3F4F6] border-[#E5E7EB]'}`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold inline-flex items-center gap-1"><Hash className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#6E95F5]" /> 자동 추천 인스타 본문 · 해시태그</span>
            <button type="button" onClick={copyHashtags} className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
              {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} {copiedHash ? '복사됨' : '1클릭 복사'}
            </button>
          </div>
          <p className={`text-[10.5px] leading-relaxed whitespace-pre-line line-clamp-4 ${muted}`}>{captionText}</p>
        </div>
      </aside>

      {/* 우측: 실시간 9:16 / 4:5 / 1:1 스마트폰 프리뷰 & 원터치 내보내기 */}
      <main className="lg:col-span-8 flex flex-col items-center justify-between p-4 sm:p-6 overflow-hidden">
        <div className="w-full max-w-xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11.5px] font-bold">
            <span className="px-2.5 py-1 rounded-full bg-[#2563EB]/10 text-[#2563EB] dark:text-[#6E95F5] font-mono">{fmt.ratio} · {fmt.w}×{fmt.h}</span>
            {sourceType === 'blueprint' && steps.length > 1 && (
              <div className="flex items-center gap-1">
                {steps.map((st, idx) => (
                  <button key={st.id} type="button" onClick={() => setPreviewStepIdx(idx)} className={`h-6.5 px-2 rounded-lg text-[10px] font-mono font-bold border cursor-pointer ${previewStepIdx === idx ? 'bg-[#2563EB] text-white border-[#2563EB]' : inputCls}`}>S{idx + 1}</button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={handleDownloadCardPng} className="h-9 px-4 rounded-xl bg-[#18181B] dark:bg-[#F4F4F5] text-white dark:text-[#111827] text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90">
              <Download className="w-3.5 h-3.5" /> 스토리·피드 이미지 저장
            </button>
            <button type="button" disabled={isRecording} onClick={handleExportOneTouchVideo} className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#18181B] to-[#2563EB] text-white text-[11.5px] font-extrabold inline-flex items-center gap-1.5 shadow-lg shadow-black/10 cursor-pointer disabled:opacity-60">
              {isRecording ? <Square className="w-3.5 h-3.5 animate-pulse" /> : <Film className="w-3.5 h-3.5" />}
              {isRecording ? `릴스 인코딩 ${recordProgress}%` : sourceType === 'video' ? '원터치 릴스 컷팅 저장' : '자동 타임랩스 릴스 저장'}
            </button>
          </div>
        </div>

        {/* 라이브 스마트폰 프레임 프리뷰 */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center py-4">
          <div className="relative h-full max-h-[640px] flex items-center justify-center" style={{ aspectRatio: `${fmt.w} / ${fmt.h}` }}>
            <canvas
              ref={previewCanvasRef}
              className="w-full h-full object-contain rounded-[24px] shadow-2xl border-4 border-slate-900/80 dark:border-white/15"
            />
            {/* 인스타 안전영역(Safe Zone) 오버레이 */}
            {showSafeZone && formatId === 'reels' && (
              <div className="pointer-events-none absolute inset-0 rounded-[24px] overflow-hidden flex flex-col justify-between p-3 text-[9px] font-mono text-white/80">
                <div className="h-[11%] border-b border-dashed border-rose-400/70 bg-rose-500/10 flex items-end justify-center pb-1">상단 프로필 가림 영역</div>
                <div className="h-[16%] border-t border-dashed border-rose-400/70 bg-rose-500/10 flex items-start justify-center pt-1">하단 캡션 · 버튼 가림 영역</div>
              </div>
            )}
          </div>
        </div>

        <div className={`text-[11px] flex items-center gap-1.5 ${muted}`}>
          <Shield className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#6E95F5]" />
          <span>인스타그램 스토리·릴스·피드 권장 고해상도(1080p)로 무손실 출력됩니다.</span>
        </div>
      </main>
    </div>
  );
}
