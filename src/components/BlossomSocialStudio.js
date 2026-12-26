// src/components/BlossomSocialStudio.js
// 인스타그램 1080px 실사 카드뉴스 · 피드(4:5) · 정사각(1:1) · 릴스커버(9:16) 즉시 렌더링 & PNG 저장
import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Copy, Download, ImagePlus, Sparkles } from 'lucide-react';
import { triggerFileDownload } from './BlossomStudioShell';
import { BLOSSOM_FONT_CATALOG, ensureBlossomFontsLoaded } from '../utils/BlossomFontRegistry';
import { loadLatestStudioHandoff, subscribeStudioHandoff } from './BlossomAtelierBridge';

const RATIOS = [
  { id: '4x5', label: '피드 4:5', w: 1080, h: 1350 },
  { id: '1x1', label: '정사각 1:1', w: 1080, h: 1080 },
  { id: '9x16', label: '릴스·스토리 9:16', w: 1080, h: 1920 }
];

const TEMPLATES = [
  { id: 'editorial', label: '에디토리얼 화보' },
  { id: 'polaroid', label: '폴라로이드 프레임' },
  { id: 'gradient_dark', label: '다크 무드 룩북' },
  { id: 'class_poster', label: '원데이 모집 포스터' }
];

export default function BlossomSocialStudio({
  project = null,
  categoryLabel = '글라스아트',
  logoDataUrl = '',
  onOpenBlog,
  isDark = false,
  onNotify
}) {
  const [ratioId, setRatioId] = useState('4x5');
  const [tplId, setTplId] = useState('editorial');
  const [eyebrow, setEyebrow] = useState(`GIMPO ATELIER · ${categoryLabel}`);
  const [headline, setHeadline] = useState(project?.title || `${categoryLabel} 원데이 클래스`);
  const [subcopy, setSubcopy] = useState('초보자도 2시간 만에 완성하는 감성 수공예');
  const [priceBadge, setPriceBadge] = useState('1:1 맞춤 · 예약제 운영');
  const [accent, setAccent] = useState('#C47B6A');
  const [socialFont, setSocialFont] = useState('Pretendard');
  useEffect(() => { ensureBlossomFontsLoaded(); }, []);
  const [photoImg, setPhotoImg] = useState(null);
  const [photoZoom, setPhotoZoom] = useState(100);
  const [logoImg, setLogoImg] = useState(null);
  const [handoff, setHandoff] = useState(() => loadLatestStudioHandoff());

  useEffect(() => {
    return subscribeStudioHandoff((payload) => setHandoff(payload));
  }, []);

  useEffect(() => {
    if (!logoDataUrl) { setLogoImg(null); return; }
    const im = new Image();
    im.onload = () => setLogoImg(im);
    im.src = logoDataUrl;
  }, [logoDataUrl]);

  const applyStudioHandoff = () => {
    if (!handoff) return;
    setEyebrow(`GIMPO ATELIER · ${handoff.craftLabel}`);
    setHeadline(handoff.title || `${handoff.craftLabel} 신작`);
    setSubcopy(handoff.bomSummary || `실측 ${handoff.widthMm}×${handoff.heightMm}mm 맞춤 제작`);
    if (handoff.sellPrice) setPriceBadge(`₩${Number(handoff.sellPrice).toLocaleString()} · 원데이/주문제작`);
    notify(`[${handoff.title}] 스튜디오 도안 정보가 카드뉴스에 반영되었습니다!`);
  };
  const canvasRef = useRef(null);
  const fileRef = useRef(null);

  const ratio = RATIOS.find((r) => r.id === ratioId) || RATIOS[0];
  const notify = (m) => { if (typeof onNotify === 'function') onNotify(m); };

  const handleUploadPhoto = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => setPhotoImg(im);
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = ratio.w;
    c.height = ratio.h;
    const ctx = c.getContext('2d');
    const W = ratio.w, H = ratio.h;

    const drawCoverPhoto = (x, y, bw, bh) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, bw, bh);
      ctx.clip();
      if (photoImg) {
        const s = Math.max(bw / photoImg.width, bh / photoImg.height) * (photoZoom / 100);
        const dw = photoImg.width * s, dh = photoImg.height * s;
        ctx.drawImage(photoImg, x + (bw - dw) / 2, y + (bh - dh) / 2, dw, dh);
      } else {
        const g = ctx.createLinearGradient(x, y, x + bw, y + bh);
        g.addColorStop(0, '#EDE6DC');
        g.addColorStop(1, '#D5C9B8');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, bw, bh);
        ctx.fillStyle = 'rgba(40,35,30,0.35)';
        ctx.font = `700 32px "${socialFont}", Pretendard, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('작품 사진을 업로드해 주세요', x + bw / 2, y + bh / 2);
      }
      ctx.restore();
    };

    if (tplId === 'polaroid') {
      ctx.fillStyle = '#F5EFE6';
      ctx.fillRect(0, 0, W, H);
      const pad = 74;
      const boxH = H - pad * 2;
      ctx.save();
      ctx.shadowColor = 'rgba(20,15,10,0.14)';
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(pad, pad, W - pad * 2, boxH);
      ctx.restore();
      drawCoverPhoto(pad + 34, pad + 34, W - pad * 2 - 68, boxH * 0.72);
      ctx.fillStyle = '#1E1B18';
      ctx.font = `800 50px "${socialFont}", Pretendard, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(headline.slice(0, 18), pad + 38, pad + boxH * 0.83);
      ctx.fillStyle = '#6B6258';
      ctx.font = `500 30px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(subcopy.slice(0, 28), pad + 38, pad + boxH * 0.90);
      ctx.fillStyle = accent;
      ctx.font = '700 24px monospace';
      ctx.fillText('@blossom_topper_', pad + 38, pad + boxH * 0.96);
    } else if (tplId === 'gradient_dark') {
      drawCoverPhoto(0, 0, W, H);
      const gr = ctx.createLinearGradient(0, H * 0.42, 0, H);
      gr.addColorStop(0, 'rgba(12,12,14,0)');
      gr.addColorStop(0.55, 'rgba(12,12,14,0.68)');
      gr.addColorStop(1, 'rgba(12,12,14,0.92)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 26px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(eyebrow, 72, H - 250);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 66px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(headline.slice(0, 15), 72, H - 165);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `500 32px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(subcopy.slice(0, 26), 72, H - 102);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '700 24px monospace';
      ctx.fillText(`@blossom_topper_ · ${priceBadge}`, 72, H - 48);
    } else if (tplId === 'class_poster') {
      ctx.fillStyle = '#FCF9F4';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(42, 42, W - 84, H - 84);
      ctx.fillStyle = accent;
      ctx.font = '700 26px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(eyebrow, W / 2, 118);
      ctx.fillStyle = '#1E1B18';
      ctx.font = `900 60px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(headline.slice(0, 16), W / 2, 198);
      drawCoverPhoto(84, 245, W - 168, H * 0.52);
      ctx.fillStyle = '#3F3A34';
      ctx.font = `600 32px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(subcopy.slice(0, 28), W / 2, H - 185);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 240, H - 140, 480, 62, 31);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 28px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(priceBadge, W / 2, H - 99);
    } else {
      // editorial
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      drawCoverPhoto(0, 0, W, H * 0.68);
      ctx.fillStyle = accent;
      ctx.fillRect(68, H * 0.68 + 56, 72, 6);
      ctx.font = '700 24px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(eyebrow, 68, H * 0.68 + 106);
      ctx.fillStyle = '#18181B';
      ctx.font = `900 58px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(headline.slice(0, 16), 68, H * 0.68 + 184);
      ctx.fillStyle = '#52525B';
      ctx.font = `500 30px "${socialFont}", Pretendard, sans-serif`;
      ctx.fillText(subcopy.slice(0, 28), 68, H * 0.68 + 244);
      ctx.fillStyle = '#71717A';
      ctx.font = '700 24px monospace';
      ctx.fillText(`@blossom_topper_  |  ${priceBadge}`, 68, H - 56);
    }
    if (logoImg && logoImg.width > 0) {
      const lh = 44;
      const lw = Math.min(180, (logoImg.width / Math.max(1, logoImg.height)) * lh);
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.drawImage(logoImg, W - lw - 44, 38, lw, lh);
      ctx.restore();
    }
  }, [ratio, tplId, eyebrow, headline, subcopy, priceBadge, accent, photoImg, photoZoom, logoImg, socialFont]);

  const handleDownloadPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `blossom_insta_${ratio.id}_${Date.now()}.png`, 'image/png');
      notify(`인스타 ${ratio.label} (${ratio.w}×${ratio.h}px) PNG 저장 완료!`);
    }, 'image/png');
  };

  const handleCopyCaption = async () => {
    const caption = [
      `✨ ${headline}`,
      subcopy,
      '',
      `📌 ${priceBadge}`,
      `📍 경기도 김포시 블라썸토퍼 공방`,
      `📩 예약·문의: 프로필 링크 / 인스타 DM (@blossom_topper_)`,
      '',
      `#블라썸토퍼 #김포공방 #김포원데이클래스 #${categoryLabel.replace(/\s+/g, '')} #핸드메이드공방 #김포데이트 #주말원데이 #공방창업 #수공예클래스 #선물추천`
    ].join('\n');
    await navigator.clipboard?.writeText?.(caption);
    notify('인스타 캡션 + 해시태그 복사 완료!');
  };

  const ui = {
    bg: isDark ? 'bg-[#121417] text-[#F4EFEA]' : 'bg-[#F6F4F0] text-[#1C2120]',
    card: isDark ? 'bg-[#1A1D21] border-white/10' : 'bg-white border-[#E5DDD4]',
    input: isDark ? 'bg-[#111316] border-white/15 text-white' : 'bg-white border-[#DDD5C9] text-[#1C2120]'
  };

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden ${ui.bg}`}>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        <div className="max-w-[1060px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 pb-16">
          <div className={`lg:col-span-5 p-4 rounded-2xl border space-y-3 ${ui.card}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13.5px] font-black">인스타 1080px 홍보물 제작</div>
              {handoff && (
                <button type="button" onClick={applyStudioHandoff} className="h-7 px-2.5 rounded-lg bg-[#0F766E] text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0">
                  <Sparkles className="w-3 h-3" /> 최근 도안 불러오기
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {RATIOS.map((r) => (
                <button key={r.id} type="button" onClick={() => setRatioId(r.id)} className={`h-8 rounded-lg border text-[11px] font-bold cursor-pointer ${ratioId === r.id ? 'bg-[#1C2120] text-white border-[#1C2120]' : ui.card}`}>{r.label}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {TEMPLATES.map((t) => (
                <button key={t.id} type="button" onClick={() => setTplId(t.id)} className={`h-8 rounded-lg border text-[11px] font-bold cursor-pointer ${tplId === t.id ? 'bg-[#C47B6A] text-white border-[#C47B6A]' : ui.card}`}>{t.label}</button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="flex-1 h-9 rounded-xl bg-[#0F766E] text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-4 h-4" /> 작품 실사 사진 올리기
              </button>
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-9 h-9 rounded-lg cursor-pointer bg-transparent" />
            </div>
            {photoImg && (
              <label className="flex items-center gap-2 text-[11px] font-bold">
                <span>사진 확대 {photoZoom}%</span>
                <input type="range" min={100} max={180} value={photoZoom} onChange={(e) => setPhotoZoom(Number(e.target.value))} className="flex-1" />
              </label>
            )}
            <div className="space-y-2 text-[12px]">
              <select value={socialFont} onChange={(e) => setSocialFont(e.target.value)} className={`w-full h-9 px-3 rounded-lg border font-bold ${ui.input}`}>
                <option value="Pretendard">기본 폰트 (Pretendard)</option>
                {BLOSSOM_FONT_CATALOG.map((f) => (
                  <option key={f.family} value={f.family}>{f.ko}</option>
                ))}
              </select>
              <input type="text" value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} placeholder="상단 영문 라벨" className={`w-full h-9 px-3 rounded-lg border ${ui.input}`} />
              <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="메인 타이틀" className={`w-full h-9 px-3 rounded-lg border font-bold ${ui.input}`} />
              <input type="text" value={subcopy} onChange={(e) => setSubcopy(e.target.value)} placeholder="서브 설명" className={`w-full h-9 px-3 rounded-lg border ${ui.input}`} />
              <input type="text" value={priceBadge} onChange={(e) => setPriceBadge(e.target.value)} placeholder="하단 배지 문구" className={`w-full h-9 px-3 rounded-lg border ${ui.input}`} />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={handleDownloadPng} className="h-10 rounded-xl bg-[#1C2120] dark:bg-[#C47B6A] text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Download className="w-4 h-4" /> 1080px PNG 저장
              </button>
              <button type="button" onClick={handleCopyCaption} className={`h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.card}`}>
                <Copy className="w-4 h-4" /> 캡션·태그 복사
              </button>
            </div>
            {typeof onOpenBlog === 'function' && (
              <button type="button" onClick={onOpenBlog} className={`w-full h-9 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.card}`}>
                <BookOpen className="w-3.5 h-3.5" /> 네이버 블로그 스튜디오로 이어쓰기
              </button>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[68dvh] w-auto h-auto rounded-2xl shadow-xl border border-black/10 bg-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
