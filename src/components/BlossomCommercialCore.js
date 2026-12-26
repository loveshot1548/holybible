// src/components/BlossomCommercialCore.js
// Blossom Atelier v30 — 실기능 티어 권한 게이팅 · 라이선스 · 고객시안 워터마크 엔진
import React, { createContext, useContext, useMemo, useState } from 'react';
import { Check, Crown, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { safeStorage } from './BlossomStudioShell';

export const LICENSE_STORAGE_KEY = 'blossom_atelier_commercial_license_v27';

export const FEATURE_TIER_MAP = {
  basic_draw: 'free',
  preview_png: 'free',
  basic_calc: 'free',
  home_launchpad: 'pro_monthly',
  pro_studios: 'pro_monthly',
  clean_export: 'pro_monthly',
  dxf_svg_export: 'pro_monthly',
  acrylic_vector: 'pro_monthly',
  vector_pathfinder: 'pro_monthly',
  auto_trace: 'pro_monthly',
  reg_marks: 'pro_monthly',
  business_quote: 'pro_monthly',
  custom_watermark: 'pro_monthly',
  blog_studio: 'master_lifetime',
  social_hd: 'master_lifetime',
  crm_sns: 'master_lifetime',
  auto_nest_300: 'master_lifetime',
  batch_30_kit: 'master_lifetime',
  obj_3d_export: 'master_lifetime',
  class_console: 'master_lifetime'
};

const TIER_RANK = { free: 0, pro_monthly: 1, master_lifetime: 2 };

export const COMMERCIAL_PLANS = [
  {
    id: 'free',
    name: 'Basic 프리',
    badge: 'BASIC',
    priceLabel: '무료',
    watermarkRemoved: false,
    acrylicVectorExport: false,
    customBrandWatermark: false,
    features: [
      '기본 2D 드로잉 (심플 도안) 전용',
      '기본 도형·자유 브러시·PNG 저장',
      '홈 런치패드·전문가 스튜디오·경영·SNS 미포함'
    ]
  },
  {
    id: 'pro_monthly',
    name: 'Pro 프로페셔널',
    badge: 'PRO',
    priceLabel: '월 19,900원',
    watermarkRemoved: true,
    acrylicVectorExport: true,
    customBrandWatermark: true,
    features: [
      '홈 런치패드 메인 시작 + 5대 전문가 스튜디오 전체 개방',
      '실루엣 1:1 DXF/SVG · 아크릴 레이어 분리 · A4 1:1 PDF',
      '패스파인더(합치기/빼기/오프셋) · 스케치/PDF 자동 벡터인식',
      '공방 원가·마진 계산기 · 출강 A4 견적서'
    ]
  },
  {
    id: 'master_lifetime',
    name: 'Master 최고가 프로페셔널',
    badge: 'MASTER',
    priceLabel: '연 179,000원',
    watermarkRemoved: true,
    acrylicVectorExport: true,
    customBrandWatermark: true,
    features: [
      'Pro 전체 기능 + 모든 프리미엄 모듈 100% 개방',
      '실물 3D/광학 프리뷰 · 고객 CRM · 인스타/릴스 1080px 홍보물',
      '네이버 블로그 SEO 자동발행 · 원데이 PT/시네마 · 영상 송출 콘솔',
      '300×300 자동 네스팅 · 3D 프린터 OBJ · 단체 30명 일괄 생성'
    ]
  }
];

const MASTER_LICENSE_KEYS = ['BLOSSOM-PRO-2026', 'BLOSSOM-MASTER-V27', 'BLOSSOM-MASTER-V30', 'ATELIER-ADMIN-KEY'];

const CommercialContext = createContext(null);

export function CommercialProvider({ children }) {
  const [license, setLicense] = useState(() => {
    const saved = safeStorage.load(LICENSE_STORAGE_KEY, null);
    return {
      brandTag: '@blossom_topper_',
      useBrandProofWatermark: false,
      activatedAt: null,
      licenseKey: 'BLOSSOM-MASTER-V34',
      planId: 'master_lifetime',
      ...(saved && typeof saved === 'object' ? saved : {})
    };
  });
  const [billingModalOpen, setBillingModalOpen] = useState(false);
  const [lockedPrompt, setLockedPrompt] = useState(null);

  const planId = license?.planId || 'master_lifetime';
  const isPro = TIER_RANK[planId] >= 1;
  const isMaster = TIER_RANK[planId] >= 2;

  const hasFeature = (featureKey) => {
    const reqTier = FEATURE_TIER_MAP[featureKey] || 'free';
    return (TIER_RANK[planId] || 0) >= (TIER_RANK[reqTier] || 0);
  };

  const requireFeature = (featureKey, featureLabel = '프리미엄 기능') => {
    if (hasFeature(featureKey)) return true;
    const requiredPlan = FEATURE_TIER_MAP[featureKey] || 'pro_monthly';
    setLockedPrompt({ featureKey, featureLabel, requiredPlan });
    setBillingModalOpen(true);
    return false;
  };

  const updateLicense = (patch) => {
    setLicense((prev) => {
      const next = { ...prev, ...patch };
      safeStorage.save(LICENSE_STORAGE_KEY, next);
      return next;
    });
  };

  const activatePlan = (nextPlanId, meta = {}) => {
    updateLicense({
      planId: nextPlanId,
      activatedAt: nextPlanId === 'free' ? null : new Date().toISOString(),
      ...meta
    });
    setLockedPrompt(null);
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
      planId,
      isPro,
      isMaster,
      hasFeature,
      requireFeature,
      lockedPrompt,
      setLockedPrompt,
      billingModalOpen,
      setBillingModalOpen,
      activatePlan,
      activateByKey,
      updateLicense
    }),
    [license, planId, isPro, isMaster, billingModalOpen, lockedPrompt]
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
      license: { planId: 'master_lifetime', brandTag: '@blossom_topper_', useBrandProofWatermark: false },
      planId: 'master_lifetime',
      isPro: true,
      isMaster: true,
      hasFeature: () => true,
      requireFeature: () => true,
      lockedPrompt: null,
      setLockedPrompt: () => {},
      billingModalOpen: false,
      setBillingModalOpen: () => {},
      activatePlan: () => {},
      activateByKey: () => false,
      updateLicense: () => {}
    };
  }
  return ctx;
}

export function PlanLockPill({ featureKey }) {
  const { hasFeature } = useCommercial();
  if (!featureKey || hasFeature(featureKey)) return null;
  const req = FEATURE_TIER_MAP[featureKey] || 'pro_monthly';
  return (
    <span className={`ml-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-black leading-none shrink-0 ${
      req === 'master_lifetime' ? 'bg-violet-600/20 text-violet-600 dark:text-violet-300' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
    }`}>
      {req === 'master_lifetime' ? 'MASTER' : 'PRO'}
    </span>
  );
}

export function CommercialPlanBadge({ isDark = false }) {
  const { planId, isPro, isMaster, setBillingModalOpen, setLockedPrompt } = useCommercial();
  return (
    <button
      type="button"
      onClick={() => {
        setLockedPrompt(null);
        setBillingModalOpen(true);
      }}
      title="플랜 전환 · 기능 권한 · 워터마크 설정"
      className={`h-[28px] px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
        isMaster
          ? 'bg-violet-600/15 border-violet-500/40 text-violet-700 dark:text-violet-300'
          : isPro
          ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
          : isDark
          ? 'bg-white/[0.06] border-white/15 text-stone-200 hover:bg-white/10'
          : 'bg-[#FAF6EE] border-[#E2D6C5] text-[#6B4E2E] hover:bg-[#F3EBD8]'
      }`}
    >
      <Crown className={`w-3.5 h-3.5 shrink-0 ${isMaster ? 'text-violet-500' : 'text-amber-500'}`} />
      <span>{planId === 'master_lifetime' ? 'MASTER' : planId === 'pro_monthly' ? 'PRO' : 'BASIC'}</span>
    </button>
  );
}

export function applyCommercialWatermarkToCanvas(ctx, width, height, commercialState, forceProof = false) {
  if (!ctx || !width || !height) return;
  const isPro = Boolean(commercialState?.isPro);
  const brandTag = commercialState?.license?.brandTag || '@blossom_topper_';
  const showProof = forceProof || Boolean(commercialState?.license?.useBrandProofWatermark);

  if (!showProof) return;

  ctx.save();
  const text = `${brandTag} · PROOF`;
  const fontSize = Math.max(14, Math.round(Math.min(width, height) * 0.03));
  ctx.font = `700 ${fontSize}px "Pretendard", "Apple SD Gothic Neo", sans-serif`;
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

  if (false) {
    ctx.save();
    ctx.fillStyle = 'rgba(24, 24, 27, 0.82)';
    ctx.fillRect(0, height - 26, width, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FREE 체험판 출력 — PRO 전환 시 워터마크 제거 및 1:1 DXF/SVG 개방', width / 2, height - 13);
    ctx.restore();
  }
}

export function buildSvgWatermarkGroup(widthMm, heightMm, commercialState) {
  const isPro = Boolean(commercialState?.isPro);
  const showProof = Boolean(commercialState?.license?.useBrandProofWatermark);
  if (!showProof) return '';
  const label = isPro
    ? `${commercialState?.license?.brandTag || '@blossom_topper_'} PROOF`
    : 'BLOSSOM FREE WATERMARK';
  const fs = Math.max(5, Math.min(widthMm || 150, heightMm || 150) * 0.06);
  const cx = ((widthMm || 150) / 2).toFixed(2);
  const cy = ((heightMm || 150) / 2).toFixed(2);
  return `\n  <g id="COMMERCIAL_WATERMARK" opacity="${isPro ? '0.14' : '0.24'}">\n    <text x="${cx}" y="${cy}" transform="rotate(-28 ${cx} ${cy})" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${fs.toFixed(2)}" fill="#B91C1C">${label}</text>\n  </g>`;
}

export function buildPrintWatermarkHtml(commercialState) {
  const isPro = Boolean(commercialState?.isPro);
  const showProof = Boolean(commercialState?.license?.useBrandProofWatermark);
  if (!showProof) return '';
  const label = isPro
    ? `${commercialState?.license?.brandTag || '@blossom_topper_'} · SAMPLE`
    : 'BLOSSOM FREE PREVIEW';
  return `<div style="position:fixed;inset:0;pointer-events:none;z-index:999;display:flex;align-items:center;justify-content:center;overflow:hidden;"><div style="transform:rotate(-28deg);font-size:32px;font-weight:900;letter-spacing:0.12em;color:${isPro ? 'rgba(60,50,45,0.09)' : 'rgba(185,28,28,0.16)'};white-space:nowrap;">${label}</div></div>`;
}

function CommercialBillingModal() {
  const { license, planId, isPro, lockedPrompt, setLockedPrompt, setBillingModalOpen, activatePlan, activateByKey, updateLicense } = useCommercial();
  const [selectedPlan, setSelectedPlan] = useState(lockedPrompt?.requiredPlan || (planId === 'free' ? 'pro_monthly' : planId));
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');

  const handleKeySubmit = () => {
    if (!activateByKey(keyInput)) {
      setKeyError('키가 일치하지 않습니다. (마스터 키: BLOSSOM-PRO-2026)');
      return;
    }
    setKeyError('');
  };

  return (
    <div
      className="fixed inset-0 z-[700] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={() => { setLockedPrompt(null); setBillingModalOpen(false); }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] max-h-[88dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#1C1A18] text-[#1C2120] dark:text-[#F4EFEA] border border-[#E5DDD4] dark:border-white/10 shadow-2xl"
      >
        <div className="sticky top-0 z-10 px-4 py-3 border-b border-[#EAE3DA] dark:border-white/10 bg-white/95 dark:bg-[#1C1A18]/95 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-500" />
            <span className="text-[14px] font-black">플랜 · 기능 권한 관리</span>
          </div>
          <button
            type="button"
            onClick={() => { setLockedPrompt(null); setBillingModalOpen(false); }}
            className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {lockedPrompt && (
            <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/40 flex items-center gap-2 text-[12px] font-bold text-amber-800 dark:text-amber-300">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                [{lockedPrompt.featureLabel}] 기능은 {lockedPrompt.requiredPlan === 'master_lifetime' ? 'Atelier 마스터' : 'Pro 공방'} 플랜에서 활성화됩니다.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2">
            {COMMERCIAL_PLANS.map((pl) => {
              const current = planId === pl.id;
              const picked = selectedPlan === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setSelectedPlan(pl.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    picked
                      ? pl.id === 'master_lifetime'
                        ? 'border-violet-500 bg-violet-500/[0.07] ring-1 ring-violet-500/40'
                        : 'border-amber-500 bg-amber-500/[0.07] ring-1 ring-amber-500/40'
                      : 'border-[#E5DDD4] dark:border-white/10 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-black">{pl.name}</span>
                      <span className="text-[11px] font-mono font-bold opacity-70">{pl.priceLabel}</span>
                    </div>
                    {current && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">적용중</span>
                    )}
                  </div>
                  <ul className="space-y-0.5">
                    {pl.features.map((ft) => (
                      <li key={ft} className="text-[11px] opacity-85 flex items-start gap-1.5">
                        <Check className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{ft}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => activatePlan(selectedPlan)}
            className="w-full h-10 rounded-xl bg-[#1C2120] dark:bg-amber-500 text-white dark:text-[#141210] text-[12.5px] font-black cursor-pointer"
          >
            {selectedPlan === 'free'
              ? 'Free 기본 모드로 전환 (잠금 체험)'
              : selectedPlan === 'pro_monthly'
              ? 'Pro 공방 플랜 즉시 적용'
              : 'Atelier 마스터 전체 기능 즉시 적용'}
          </button>

          <div className="p-3 rounded-xl border border-[#E5DDD4] dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11.5px] font-extrabold">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                공방 고객시안 워터마크
              </span>
              {!isPro && <span className="text-[10px] text-amber-600 font-bold">PRO 전용</span>}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={license.brandTag || '@blossom_topper_'}
                onChange={(e) => updateLicense({ brandTag: e.target.value })}
                disabled={!isPro}
                placeholder="@blossom_topper_"
                className="flex-1 h-8 px-2.5 rounded-lg border border-[#DED5C8] dark:border-white/15 bg-transparent text-[12px] font-mono outline-none disabled:opacity-50"
              />
              <label className="flex items-center gap-1.5 text-[11.5px] font-bold cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={Boolean(license.useBrandProofWatermark)}
                  disabled={!isPro}
                  onChange={(e) => updateLicense({ useBrandProofWatermark: e.target.checked })}
                  className="w-4 h-4 accent-[#0F766E]"
                />
                <span>시안 각인</span>
              </label>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5">
            <div className="text-[11px] font-bold opacity-75 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" /> 오프라인 마스터 키 인증 (BLOSSOM-PRO-2026)
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={keyInput}
                onChange={(e) => { setKeyInput(e.target.value); setKeyError(''); }}
                placeholder="BLOSSOM-PRO-2026"
                className="flex-1 h-8 px-2.5 rounded-lg border border-[#DED5C8] dark:border-white/15 bg-white dark:bg-[#141210] text-[12px] font-mono uppercase outline-none"
              />
              <button
                type="button"
                onClick={handleKeySubmit}
                className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[11.5px] font-extrabold cursor-pointer shrink-0"
              >
                인증
              </button>
            </div>
            {keyError && <div className="text-[11px] text-rose-600 font-bold">{keyError}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
