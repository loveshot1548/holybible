// src/components/BlossomCommercialCore.js
// 블라썸토퍼 아틀리에 Pro v27 — 상용 결제 · 라이선스 · 워터마크 통합 엔진 (심플모드 & 5대 전문가 모드 공용)
import React, { createContext, useContext, useMemo, useState } from 'react';
import { Check, Crown, KeyRound, ShieldCheck, Sparkles, X } from 'lucide-react';
import { safeStorage } from './BlossomStudioShell';

export const LICENSE_STORAGE_KEY = 'blossom_atelier_commercial_license_v27';

export const COMMERCIAL_PLANS = [
  {
    id: 'free',
    name: 'Free 체험판',
    priceLabel: '무료',
    watermarkRemoved: false,
    acrylicVectorExport: false,
    customBrandWatermark: false,
    features: [
      '심플/전문가 모드 5대 공방 전체 설계',
      '실측 치수 · 납선 · 배합비 자동 계산',
      '내보내기 시 체험판 보호 워터마크 각인'
    ]
  },
  {
    id: 'pro_monthly',
    name: 'Pro 공방 플랜',
    priceLabel: '월 19,900원',
    watermarkRemoved: true,
    acrylicVectorExport: true,
    customBrandWatermark: true,
    features: [
      'PNG · PDF · SVG · DXF 워터마크 완전 제거',
      '아크릴 커팅용 일러스트(.svg) 레이어 분리 출력',
      '공방 자체 고객시안 워터마크(@계정) 커스텀'
    ]
  },
  {
    id: 'master_lifetime',
    name: 'Atelier 마스터',
    priceLabel: '연 179,000원',
    watermarkRemoved: true,
    acrylicVectorExport: true,
    customBrandWatermark: true,
    features: [
      'Pro 전체 기능 + 상업 판매·출강 영구 라이선스',
      '단체 30명 일괄 커팅 매트 & 8-up 케어카드 출력',
      '공방 전용 마스터 키 오프라인 즉시 인증'
    ]
  }
];

const MASTER_LICENSE_KEYS = ['BLOSSOM-PRO-2026', 'BLOSSOM-MASTER-V27', 'ATELIER-ADMIN-KEY'];

const CommercialContext = createContext(null);

export function CommercialProvider({ children }) {
  const [license, setLicense] = useState(() =>
    safeStorage.load(LICENSE_STORAGE_KEY, {
      planId: 'free',
      brandTag: '@blossom_topper_',
      useBrandProofWatermark: false,
      activatedAt: null,
      licenseKey: ''
    })
  );
  const [billingModalOpen, setBillingModalOpen] = useState(false);

  const isPro = license.planId !== 'free';

  const updateLicense = (patch) => {
    setLicense((prev) => {
      const next = { ...prev, ...patch };
      safeStorage.save(LICENSE_STORAGE_KEY, next);
      return next;
    });
  };

  const activatePlan = (planId, meta = {}) => {
    updateLicense({
      planId,
      activatedAt: new Date().toISOString(),
      ...meta
    });
    setBillingModalOpen(false);
  };

  const activateByKey = (rawKey) => {
    const normalized = String(rawKey || '').trim().toUpperCase();
    if (!MASTER_LICENSE_KEYS.includes(normalized)) return false;
    activatePlan('master_lifetime', { licenseKey: normalized });
    return true;
  };

  const value = useMemo(
    () => ({
      license,
      isPro,
      billingModalOpen,
      setBillingModalOpen,
      activatePlan,
      activateByKey,
      updateLicense
    }),
    [license, isPro, billingModalOpen]
  );

  return (
    <CommercialContext.Provider value={value}>
      {children}
      {billingModalOpen && <CommercialBillingModal />}
    </CommercialContext.Provider>
  );
}

export function useCommercial() {
  const ctx = useContext(CommercialContext);
  if (!ctx) {
    return {
      license: { planId: 'free', brandTag: '@blossom_topper_', useBrandProofWatermark: false },
      isPro: false,
      billingModalOpen: false,
      setBillingModalOpen: () => {},
      activatePlan: () => {},
      activateByKey: () => false,
      updateLicense: () => {}
    };
  }
  return ctx;
}

export function CommercialPlanBadge({ isDark = false }) {
  const { isPro, license, setBillingModalOpen } = useCommercial();
  return (
    <button
      type="button"
      onClick={() => setBillingModalOpen(true)}
      title="상용 라이선스 · 결제 및 워터마크 설정"
      className={`h-[28px] px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
        isPro
          ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
          : isDark
          ? 'bg-white/[0.06] border-white/15 text-stone-200 hover:bg-white/10'
          : 'bg-[#FAF6EE] border-[#E2D6C5] text-[#6B4E2E] hover:bg-[#F3EBD8]'
      }`}
    >
      <Crown className="w-3.5 h-3.5 shrink-0 text-amber-500" />
      <span>{isPro ? (license.planId === 'master_lifetime' ? 'MASTER' : 'PRO') : 'FREE · 결제'}</span>
    </button>
  );
}

export function applyCommercialWatermarkToCanvas(ctx, width, height, commercialState, forceProof = false) {
  if (!ctx || !width || !height) return;
  const isPro = Boolean(commercialState?.isPro);
  const brandTag = commercialState?.license?.brandTag || '@blossom_topper_';
  const showProof = forceProof || Boolean(commercialState?.license?.useBrandProofWatermark);

  if (isPro && !showProof) return;

  ctx.save();
  const text = isPro ? `${brandTag} · DESIGN PROOF` : 'BLOSSOM ATELIER · FREE PREVIEW';
  const fontSize = Math.max(14, Math.round(Math.min(width, height) * 0.03));
  ctx.font = `700 ${fontSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.translate(width / 2, height / 2);
  ctx.rotate((-28 * Math.PI) / 180);

  const stepX = Math.max(240, fontSize * 12);
  const stepY = Math.max(120, fontSize * 5.2);
  ctx.fillStyle = isPro ? 'rgba(60, 50, 45, 0.10)' : 'rgba(185, 28, 28, 0.16)';

  for (let y = -height; y <= height; y += stepY) {
    for (let x = -width; x <= width; x += stepX) {
      ctx.fillText(text, x, y);
    }
  }
  ctx.restore();

  if (!isPro) {
    ctx.save();
    ctx.fillStyle = 'rgba(24, 24, 27, 0.80)';
    ctx.fillRect(0, height - 28, width, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11.5px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BLOSSOM ATELIER FREE — Pro 플랜 전환 시 워터마크 제거 및 상업용 실측 원고 활성화', width / 2, height - 14);
    ctx.restore();
  }
}

export function buildSvgWatermarkGroup(widthMm, heightMm, commercialState) {
  const isPro = Boolean(commercialState?.isPro);
  const showProof = Boolean(commercialState?.license?.useBrandProofWatermark);
  if (isPro && !showProof) return '';
  const label = isPro
    ? `${commercialState?.license?.brandTag || '@blossom_topper_'} PROOF`
    : 'BLOSSOM ATELIER FREE WATERMARK';
  const fs = Math.max(5, Math.min(widthMm || 150, heightMm || 150) * 0.062);
  const cx = ((widthMm || 150) / 2).toFixed(2);
  const cy = ((heightMm || 150) / 2).toFixed(2);
  return `\n  <g id="COMMERCIAL_WATERMARK" opacity="${isPro ? '0.14' : '0.24'}">\n    <text x="${cx}" y="${cy}" transform="rotate(-28 ${cx} ${cy})" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${fs.toFixed(2)}" fill="#B91C1C">${label}</text>\n  </g>`;
}

export function buildPrintWatermarkHtml(commercialState) {
  const isPro = Boolean(commercialState?.isPro);
  const showProof = Boolean(commercialState?.license?.useBrandProofWatermark);
  if (isPro && !showProof) return '';
  const label = isPro
    ? `${commercialState?.license?.brandTag || '@blossom_topper_'} · SAMPLE PROOF`
    : 'BLOSSOM ATELIER · FREE PREVIEW';
  return `<div style="position:fixed;inset:0;pointer-events:none;z-index:999;display:flex;align-items:center;justify-content:center;overflow:hidden;"><div style="transform:rotate(-28deg);font-size:32px;font-weight:900;letter-spacing:0.12em;color:${isPro ? 'rgba(60,50,45,0.09)' : 'rgba(185,28,28,0.16)'};white-space:nowrap;">${label}</div></div>`;
}

function CommercialBillingModal() {
  const { license, isPro, setBillingModalOpen, activatePlan, activateByKey, updateLicense } = useCommercial();
  const [selectedPlan, setSelectedPlan] = useState('pro_monthly');
  const [payMethod, setPayMethod] = useState('toss');
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');

  const handleCheckout = () => {
    activatePlan(selectedPlan, { payMethod });
  };

  const handleKeySubmit = () => {
    if (!activateByKey(keyInput)) {
      setKeyError('유효하지 않은 라이선스 키입니다. (테스트 키: BLOSSOM-PRO-2026)');
      return;
    }
    setKeyError('');
  };

  return (
    <div
      className="fixed inset-0 z-[960] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => setBillingModalOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#1B1917] text-[#1C2120] dark:text-[#F4EFEA] border border-stone-200 dark:border-white/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-stone-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-500" />
            <h3 className="text-[15px] font-extrabold">블라썸 아틀리에 상용 결제 · 워터마크 관리</h3>
          </div>
          <button type="button" onClick={() => setBillingModalOpen(false)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {COMMERCIAL_PLANS.map((p) => {
              const active = license.planId === p.id;
              const picked = selectedPlan === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlan(p.id)}
                  className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    picked ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-500/10' : 'border-stone-200 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[12.5px] font-extrabold">{p.name}</span>
                    {active && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">사용중</span>}
                  </div>
                  <div className="text-[15px] font-black mt-1">{p.priceLabel}</div>
                  <ul className="mt-2.5 space-y-1 text-[11px] opacity-80">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-white/10 p-3.5 space-y-2.5">
            <div className="text-[12px] font-extrabold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-teal-600" /> 공방 자체 고객 시안 워터마크 (Pro 전용)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={license.brandTag || ''}
                onChange={(e) => updateLicense({ brandTag: e.target.value })}
                placeholder="@blossom_topper_"
                className="flex-1 min-w-[160px] h-8 px-2.5 rounded-lg border border-stone-300 dark:border-white/15 bg-transparent text-[12px]"
              />
              <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isPro}
                  checked={Boolean(license.useBrandProofWatermark)}
                  onChange={(e) => updateLicense({ useBrandProofWatermark: e.target.checked })}
                />
                <span>시안 전송용 공방 워터마크 각인</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'toss', label: '토스페이' },
                { id: 'kakao', label: '카카오페이' },
                { id: 'card', label: '신용/체크카드' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayMethod(m.id)}
                  className={`h-8 px-3 rounded-lg border text-[11.5px] font-bold cursor-pointer ${
                    payMethod === m.id ? 'bg-stone-900 text-white border-stone-900 dark:bg-amber-600 dark:border-amber-600' : 'border-stone-300 dark:border-white/15'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[12.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> 선택한 플랜 즉시 적용
            </button>
          </div>

          <div className="border-t border-stone-200 dark:border-white/10 pt-3 flex flex-wrap items-center gap-2">
            <KeyRound className="w-4 h-4 opacity-60" />
            <input
              type="text"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="마스터 키 입력 (예: BLOSSOM-PRO-2026)"
              className="flex-1 min-w-[180px] h-8 px-2.5 rounded-lg border border-stone-300 dark:border-white/15 bg-transparent text-[12px]"
            />
            <button
              type="button"
              onClick={handleKeySubmit}
              className="h-8 px-3 rounded-lg bg-stone-800 text-white text-[11.5px] font-bold cursor-pointer"
            >
              키 인증
            </button>
            {isPro && (
              <button
                type="button"
                onClick={() => activatePlan('free')}
                className="h-8 px-2.5 rounded-lg border border-stone-300 dark:border-white/20 text-[11px] font-semibold cursor-pointer"
              >
                Free 복귀
              </button>
            )}
            {keyError && <p className="w-full text-[11px] text-rose-600 font-semibold">{keyError}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
