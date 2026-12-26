// src/components/BlossomNaverBlogStudio.js
// 네이버 블로그 스마트에디터 ONE 정밀 포스팅 스튜디오 — SEO 실시간 점수 · 블록 편집 · 공방 하단폼 잠금 · HTML 서식 복사
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  ImagePlus,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Unlock
} from 'lucide-react';
import { safeStorage } from './BlossomStudioShell';
import { loadLatestStudioHandoff, subscribeStudioHandoff } from './BlossomAtelierBridge';

const BLOG_FOOTER_KEY = 'blossom_naver_blog_footer_v30';

const DEFAULT_FOOTER = `📍 블라썸토퍼 공방 안내 (김포시)
• 원데이 클래스 · 자격증반 · 기관 출강 · 주문제작
• 인스타그램: @blossom_topper_
• 문의: 네이버 톡톡 / 인스타 DM (주차 가능)`;

export default function BlossomNaverBlogStudio({
  project = null,
  categoryLabel = '글라스아트',
  isDark = false,
  onNotify
}) {
  const [title, setTitle] = useState(`김포 공방 ${categoryLabel} 원데이클래스 | ${project?.title || '나만의 감성 소품 만들기'}`);
  const [keywords, setKeywords] = useState(`김포 공방, 김포 원데이클래스, ${categoryLabel}, 블라썸토퍼`);
  const [blocks, setBlocks] = useState([
    { id: 'b1', kind: 'quote', text: `초보자도 2시간 만에 완성하는 김포 블라썸토퍼 ${categoryLabel} 클래스 후기입니다.` },
    { id: 'b2', kind: 'heading', text: `1. 오늘 만들어본 ${categoryLabel} 디자인 포인트` },
    { id: 'b3', kind: 'body', text: '공방에 오시면 다양한 샘플과 컬러 시트를 직접 보고 나만의 색감을 고를 수 있습니다. 손재주가 없으셔도 1:1로 꼼꼼하게 봐드려요.' },
    { id: 'b4', kind: 'heading', text: '2. 소요 시간 및 커리큘럼 안내' },
    { id: 'b5', kind: 'body', text: '도안 선택 → 기본 기법 연습 → 본 작업 → 마감 및 포토존 촬영 순서로 약 90~120분 진행됩니다. 당일 예쁘게 포장해 바로 가져가실 수 있어요.' }
  ]);
  const [footerText, setFooterText] = useState(() => safeStorage.load(BLOG_FOOTER_KEY, DEFAULT_FOOTER));
  const [footerLocked, setFooterLocked] = useState(true);
  const [accentHex, setAccentHex] = useState('#0F766E');
  const photoInputRef = useRef(null);
  const [handoff, setHandoff] = useState(() => loadLatestStudioHandoff());

  useEffect(() => {
    return subscribeStudioHandoff((payload) => setHandoff(payload));
  }, []);

  const applyStudioHandoffToBlog = () => {
    if (!handoff) return;
    setTitle(`김포 공방 ${handoff.craftLabel} | ${handoff.title} 제작기 & 원데이클래스`);
    setKeywords(`김포 공방, 김포 원데이클래스, ${handoff.craftLabel}, 블라썸토퍼, ${handoff.title}`);
    setBlocks((prev) => [
      { id: `ho_${Date.now()}`, kind: 'quote', text: `[${handoff.craftLabel}] ${handoff.title} (${handoff.widthMm}×${handoff.heightMm}mm) — ${handoff.bomSummary || '공방 1:1 맞춤 설계'}` },
      ...prev.slice(1)
    ]);
    notify(`[${handoff.title}] 스튜디오 도안 정보가 블로그 본문에 자동 반영되었습니다!`);
  };

  const notify = (m) => { if (typeof onNotify === 'function') onNotify(m); };

  const seo = useMemo(() => {
    const kwList = keywords.split(',').map((k) => k.trim()).filter(Boolean);
    const fullText = [title, ...blocks.map((b) => b.text || ''), footerText].join('\n');
    const charCount = fullText.replace(/\s+/g, '').length;
    const imgCount = blocks.filter((b) => b.kind === 'image').length;
    const kwHits = kwList.map((kw) => ({
      kw,
      cnt: (fullText.match(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length
    }));
    const titleOk = title.trim().length >= 22 && title.trim().length <= 45;
    let score = 0;
    if (titleOk) score += 25;
    if (charCount >= 500) score += 25; else score += Math.round((charCount / 500) * 25);
    if (imgCount >= 3) score += 25; else score += Math.round((imgCount / 3) * 25);
    const goodKws = kwHits.filter((k) => k.cnt >= 2 && k.cnt <= 7).length;
    score += Math.round((goodKws / Math.max(1, kwList.length)) * 25);
    return { charCount, imgCount, kwHits, titleOk, score };
  }, [title, keywords, blocks, footerText]);

  const addBlock = (kind) => {
    setBlocks((prev) => [...prev, { id: `b_${Date.now()}`, kind, text: kind === 'heading' ? '새 소제목' : '' }]);
  };

  const handleAddPhotos = (files) => {
    Array.from(files || []).filter((f) => f.type.startsWith('image/')).slice(0, 6).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setBlocks((prev) => [...prev, { id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, kind: 'image', src: String(reader.result || ''), text: '블라썸토퍼 공방 작업 사진' }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const moveBlock = (idx, delta) => {
    const ni = idx + delta;
    if (ni < 0 || ni >= blocks.length) return;
    const copy = [...blocks];
    const [m] = copy.splice(idx, 1);
    copy.splice(ni, 0, m);
    setBlocks(copy);
  };

  const buildSmartEditorHtml = () => {
    const bodyHtml = blocks.map((b) => {
      if (b.kind === 'heading') return `<h3 style="margin:26px 0 10px;padding-left:10px;border-left:4px solid ${accentHex};font-size:18px;font-weight:800;color:#1F1F1F;">${b.text}</h3>`;
      if (b.kind === 'quote') return `<blockquote style="margin:18px 0;padding:14px 16px;background:#FAF8F4;border-left:3px solid ${accentHex};font-size:15px;color:#333;line-height:1.8;">“${b.text}”</blockquote>`;
      if (b.kind === 'divider') return `<hr style="margin:22px 0;border:none;border-top:1px solid #E5DDD4;" />`;
      if (b.kind === 'image') return `<figure style="margin:16px 0;text-align:center;"><img src="${b.src}" style="max-width:100%;border-radius:10px;"/><figcaption style="font-size:12px;color:#777;margin-top:6px;">${b.text || ''}</figcaption></figure>`;
      return `<p style="margin:12px 0;font-size:15px;line-height:1.9;color:#222;white-space:pre-line;">${b.text}</p>`;
    }).join('');
    const footerHtml = `<div style="margin-top:26px;padding:16px;border:1px solid #E5DDD4;border-radius:10px;background:#FAF8F4;font-size:13.5px;line-height:1.8;white-space:pre-line;">${footerText}</div>`;
    const tags = keywords.split(',').map((k) => k.trim()).filter(Boolean).map((k) => `#${k.replace(/\s+/g, '')}`).join(' ');
    return `<div style="font-family:'Pretendard',sans-serif;">${bodyHtml}${footerHtml}<p style="margin-top:16px;color:${accentHex};font-size:13px;">${tags}</p></div>`;
  };

  const handleCopyRichHtml = async () => {
    const html = buildSmartEditorHtml();
    const plain = [title, '', ...blocks.map((b) => b.text || ''), '', footerText, '', keywords.split(',').map((k) => `#${k.trim().replace(/\s+/g, '')}`).join(' ')].join('\n');
    try {
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' })
          })
        ]);
        notify('네이버 스마트에디터 ONE 서식 그대로 복사 완료! (바로 Ctrl+V)');
        return;
      }
    } catch (_) {}
    await navigator.clipboard?.writeText?.(plain);
    notify('본문 텍스트 복사 완료');
  };

  const ui = {
    bg: isDark ? 'bg-[#121417] text-[#F4EFEA]' : 'bg-[#F6F4F0] text-[#1C2120]',
    card: isDark ? 'bg-[#1A1D21] border-white/10' : 'bg-white border-[#E5DDD4]',
    input: isDark ? 'bg-[#111316] border-white/15 text-white' : 'bg-white border-[#DDD5C9] text-[#1C2120]',
    muted: isDark ? 'text-stone-400' : 'text-stone-500'
  };

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden ${ui.bg}`}>
      <input ref={photoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { handleAddPhotos(e.target.files); e.target.value = ''; }} />
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        <div className="max-w-[1040px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 pb-16">
          {/* 좌측 편집 영역 */}
          <div className="lg:col-span-8 space-y-3">
            <div className={`p-4 rounded-2xl border space-y-2.5 ${ui.card}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-black">블로그 제목 ({title.length}자 · 권장 22~45자)</span>
                <div className="flex items-center gap-1.5">
                  <input type="color" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} className="w-7 h-7 rounded cursor-pointer bg-transparent" title="포인트 색상" />
                  {handoff && (
                    <button type="button" onClick={applyStudioHandoffToBlog} className="h-8 px-2.5 rounded-lg bg-[#0F766E] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
                      <Sparkles className="w-3.5 h-3.5" /> 최근 도안 불러오기
                    </button>
                  )}
                  <button type="button" onClick={handleCopyRichHtml} className="h-8 px-3 rounded-lg bg-[#03C75A] text-white text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer">
                    <Copy className="w-3.5 h-3.5" /> 스마트에디터 복사
                  </button>
                </div>
              </div>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={`w-full h-10 px-3 rounded-xl border text-[13.5px] font-black outline-none ${ui.input}`} />
              <input type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="핵심 SEO 키워드 (쉼표 구분)" className={`w-full h-8 px-3 rounded-lg border text-[11.5px] outline-none ${ui.input}`} />
            </div>

            {/* 블록 도구 */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={() => addBlock('heading')} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.card}`}><Plus className="w-3 h-3" /> 소제목</button>
              <button type="button" onClick={() => addBlock('body')} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.card}`}><Plus className="w-3 h-3" /> 본문</button>
              <button type="button" onClick={() => addBlock('quote')} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.card}`}><Plus className="w-3 h-3" /> 인용구</button>
              <button type="button" onClick={() => photoInputRef.current?.click()} className="h-8 px-2.5 rounded-lg bg-[#0F766E] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"><ImagePlus className="w-3.5 h-3.5" /> 사진 추가</button>
              <button type="button" onClick={() => addBlock('divider')} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.card}`}>구분선</button>
            </div>

            {/* 블록 리스트 */}
            <div className="space-y-2">
              {blocks.map((b, idx) => (
                <div key={b.id} className={`p-3 rounded-xl border space-y-1.5 ${ui.card}`}>
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-mono font-bold uppercase opacity-60">{b.kind}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveBlock(idx, -1)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => moveBlock(idx, 1)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setBlocks(blocks.filter((x) => x.id !== b.id))} className="p-1 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  {b.kind === 'image' ? (
                    <div className="space-y-1.5">
                      <img src={b.src} alt="" className="max-h-56 rounded-lg object-contain mx-auto" />
                      <input type="text" value={b.text} onChange={(e) => setBlocks(blocks.map((x) => x.id === b.id ? { ...x, text: e.target.value } : x))} placeholder="사진 캡션" className={`w-full h-8 px-2.5 rounded-lg border text-[11.5px] ${ui.input}`} />
                    </div>
                  ) : b.kind === 'divider' ? (
                    <hr className="border-[#E5DDD4] dark:border-white/15 my-2" />
                  ) : (
                    <textarea
                      rows={b.kind === 'body' ? 3 : 1}
                      value={b.text}
                      onChange={(e) => setBlocks(blocks.map((x) => x.id === b.id ? { ...x, text: e.target.value } : x))}
                      className={`w-full p-2 rounded-lg border text-[12.5px] leading-relaxed outline-none ${ui.input}`}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* 공방 고정 하단폼 잠금 */}
            <div className={`p-3.5 rounded-2xl border space-y-2 ${ui.card}`}>
              <div className="flex items-center justify-between text-[12px] font-black">
                <span>공방 고정 하단 안내폼</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!footerLocked) safeStorage.save(BLOG_FOOTER_KEY, footerText);
                    setFooterLocked((v) => !v);
                    notify(footerLocked ? '하단폼 잠금 해제됨' : '하단폼 저장 및 잠금 완료');
                  }}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.card}`}
                >
                  {footerLocked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3 text-emerald-500" />}
                  {footerLocked ? '잠금중' : '저장·잠금'}
                </button>
              </div>
              <textarea
                rows={4}
                disabled={footerLocked}
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                className={`w-full p-2.5 rounded-xl border text-[12px] leading-relaxed outline-none disabled:opacity-65 ${ui.input}`}
              />
            </div>
          </div>

          {/* 우측 실시간 SEO 진단 패널 */}
          <div className="lg:col-span-4 space-y-3">
            <div className={`p-4 rounded-2xl border space-y-3 sticky top-3 ${ui.card}`}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-black">네이버 SEO 품질 진단</span>
                <span className={`text-[20px] font-mono font-black ${seo.score >= 80 ? 'text-emerald-500' : 'text-amber-500'}`}>{seo.score}점</span>
              </div>
              <div className="space-y-1.5 text-[11.5px]">
                <div className="flex items-center justify-between"><span>제목 적정 길이 (22~45자)</span><b className={seo.titleOk ? 'text-emerald-500' : 'text-amber-500'}>{title.length}자</b></div>
                <div className="flex items-center justify-between"><span>공백 제외 본문 분량</span><b className={seo.charCount >= 500 ? 'text-emerald-500' : 'text-amber-500'}>{seo.charCount}자</b></div>
                <div className="flex items-center justify-between"><span>삽입 이미지</span><b className={seo.imgCount >= 3 ? 'text-emerald-500' : 'text-amber-500'}>{seo.imgCount}장</b></div>
              </div>
              <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-1.5">
                <div className="text-[11px] font-bold opacity-70">키워드 반복 빈도 (권장 2~7회)</div>
                {seo.kwHits.map((k) => (
                  <div key={k.kw} className="flex items-center justify-between text-[11.5px]">
                    <span className="truncate">{k.kw}</span>
                    <span className={`font-mono font-black inline-flex items-center gap-1 ${k.cnt >= 2 && k.cnt <= 7 ? 'text-emerald-500' : 'text-amber-500'}`}>
                      {k.cnt >= 2 && k.cnt <= 7 && <CheckCircle2 className="w-3 h-3" />}{k.cnt}회
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
