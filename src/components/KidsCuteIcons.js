// src/components/KidsCuteIcons.js
// 이모지를 대체하는 아기자기한 키즈 파스텔 벡터(SVG) 아이콘 & 마스코트 팩
import React from 'react';

export function CuteIcon({ name = 'star', className = 'w-6 h-6' }) {
  switch (name) {
    case 'home':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M8 22L24 8L40 22V39C40 40.65 38.65 42 37 42H11C9.35 42 8 40.65 8 39V22Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
          <path d="M5 23L24 6L43 23" stroke="#F97316" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="19" y="27" width="10" height="15" rx="4" fill="#F59E0B" />
          <circle cx="26.5" cy="35" r="1.5" fill="#FFFBEB" />
        </svg>
      );

    case 'star':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M24 5L29.6 16.5L42.2 18.3L33.1 27.2L35.2 39.8L24 33.9L12.8 39.8L14.9 27.2L5.8 18.3L18.4 16.5L24 5Z" fill="#FDE047" stroke="#EAB308" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="20" cy="23" r="1.8" fill="#78350F" />
          <circle cx="28" cy="23" r="1.8" fill="#78350F" />
          <path d="M21.5 27C22.8 28.5 25.2 28.5 26.5 27" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'leo': // 탐험대장 사자 레오
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="24" r="19" fill="#F59E0B" />
          <circle cx="11" cy="13" r="5" fill="#D97706" />
          <circle cx="37" cy="13" r="5" fill="#D97706" />
          <circle cx="24" cy="25" r="13.5" fill="#FDE68A" />
          <circle cx="19" cy="23" r="2.2" fill="#451A03" />
          <circle cx="29" cy="23" r="2.2" fill="#451A03" />
          <circle cx="15.5" cy="26.5" r="2.3" fill="#FDA4AF" opacity="0.7" />
          <circle cx="32.5" cy="26.5" r="2.3" fill="#FDA4AF" opacity="0.7" />
          <path d="M21.5 27L24 29.2L26.5 27H21.5Z" fill="#9A3412" />
          <path d="M21 31C22.5 32.5 25.5 32.5 27 31" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'lulu': // 아기양 루루
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="15" cy="16" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="24" cy="12" r="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="33" cy="16" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="12" cy="25" r="6" fill="#FBCFE8" />
          <circle cx="36" cy="25" r="6" fill="#FBCFE8" />
          <ellipse cx="24" cy="27" rx="12" ry="11" fill="#FFF7ED" stroke="#E2E8F0" strokeWidth="2" />
          <circle cx="19.5" cy="25.5" r="2" fill="#334155" />
          <circle cx="28.5" cy="25.5" r="2" fill="#334155" />
          <circle cx="16.5" cy="28.5" r="2" fill="#F472B6" opacity="0.6" />
          <circle cx="31.5" cy="28.5" r="2" fill="#F472B6" opacity="0.6" />
          <path d="M22 30C23.2 31.2 24.8 31.2 26 30" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'story':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="7" y="10" width="17" height="28" rx="4" fill="#FDE68A" stroke="#D97706" strokeWidth="2.8" />
          <rect x="24" y="10" width="17" height="28" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.8" />
          <path d="M12 18H19M12 24H19M29 18H36M29 24H36" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="36" cy="11" r="5" fill="#F43F5E" />
          <path d="M36 8.5V13.5M33.5 11H38.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'magnifier':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="21" cy="21" r="13" fill="#E0F2FE" stroke="#0284C7" strokeWidth="3.5" />
          <path d="M31 31L41 41" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
          <path d="M15 16C17 13.5 20.5 12.5 23.5 13.5" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'game':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="6" y="14" width="36" height="22" rx="11" fill="#A7F3D0" stroke="#059669" strokeWidth="3" />
          <path d="M17 21V29M13 25H21" stroke="#047857" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="30" cy="23" r="2.5" fill="#F43F5E" />
          <circle cx="35" cy="27" r="2.5" fill="#3B82F6" />
        </svg>
      );

    case 'palette':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M24 7C14 7 7 14.5 7 24C7 33.5 14.5 41 24 41C27.5 41 29.5 38.5 29.5 36C29.5 34.3 28.5 33 28.5 31.8C28.5 30.2 29.8 29 31.5 29H34.5C38.5 29 41 26 41 22C41 13.5 33.5 7 24 7Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
          <circle cx="16" cy="20" r="3" fill="#F43F5E" />
          <circle cx="24" cy="15" r="3" fill="#3B82F6" />
          <circle cx="32" cy="19" r="3" fill="#10B981" />
          <circle cx="17" cy="29" r="3" fill="#A855F7" />
        </svg>
      );

    case 'pray':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M24 40C24 40 9 30.5 9 19C9 13.5 13.3 9.5 18.2 9.5C21.2 9.5 23.2 11.1 24 12.8C24.8 11.1 26.8 9.5 29.8 9.5C34.7 9.5 39 13.5 39 19C39 30.5 24 40 24 40Z" fill="#FDA4AF" stroke="#E11D48" strokeWidth="3" strokeLinejoin="round" />
          <path d="M24 17V29M19 22H29" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'passport':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="10" y="6" width="28" height="36" rx="5" fill="#34D399" stroke="#047857" strokeWidth="3" />
          <circle cx="24" cy="21" r="7" fill="#FEF08A" stroke="#047857" strokeWidth="2.5" />
          <path d="M17 34H31" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'cinema':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="6" y="11" width="36" height="26" rx="6" fill="#FDA4AF" stroke="#E11D48" strokeWidth="3" />
          <path d="M20 18L31 24L20 30V18Z" fill="#FFFFFF" />
        </svg>
      );

    case 'temple':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M8 19L24 8L40 19H8Z" fill="#FDE68A" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
          <rect x="11" y="19" width="26" height="20" fill="#FEF3C7" stroke="#B45309" strokeWidth="3" />
          <path d="M18 19V39M24 19V39M30 19V39" stroke="#D97706" strokeWidth="2.5" />
          <rect x="7" y="38" width="34" height="4" rx="2" fill="#B45309" />
        </svg>
      );

    case 'train':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="8" y="14" width="30" height="20" rx="5" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="3" />
          <rect x="12" y="18" width="9" height="8" rx="2" fill="#EFF6FF" />
          <rect x="24" y="18" width="9" height="8" rx="2" fill="#EFF6FF" />
          <rect x="30" y="7" width="6" height="7" rx="2" fill="#F59E0B" />
          <circle cx="15" cy="36" r="4" fill="#1E293B" stroke="#FDE047" strokeWidth="2" />
          <circle cx="31" cy="36" r="4" fill="#1E293B" stroke="#FDE047" strokeWidth="2" />
        </svg>
      );

    case 'mic':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="17" y="7" width="14" height="22" rx="7" fill="#34D399" stroke="#047857" strokeWidth="3" />
          <path d="M11 23C11 30.2 16.8 36 24 36C31.2 36 37 30.2 37 23" stroke="#047857" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M24 36V42M18 42H30" stroke="#047857" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case 'speaker':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M9 19H16L27 10V38L16 29H9C7.9 29 7 28.1 7 27V21C7 19.9 7.9 19 9 19Z" fill="#FBBF24" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
          <path d="M33 17C36 20 36 28 33 31" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M38 13C43 18.5 43 29.5 38 35" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case 'crown':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M8 35L11 16L20 24L24 12L28 24L37 16L40 35H8Z" fill="#FDE047" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
          <rect x="9" y="35" width="30" height="5" rx="2.5" fill="#F59E0B" />
        </svg>
      );

    case 'cross':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="20" y="6" width="8" height="36" rx="3" fill="#FBBF24" stroke="#B45309" strokeWidth="2.8" />
          <rect x="10" y="15" width="28" height="8" rx="3" fill="#FBBF24" stroke="#B45309" strokeWidth="2.8" />
        </svg>
      );

    case 'sun':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="24" r="10" fill="#FDE047" stroke="#F59E0B" strokeWidth="3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line key={deg} x1="24" y1="6" x2="24" y2="10" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" transform={`rotate(${deg} 24 24)`} />
          ))}
        </svg>
      );

    case 'wave':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M6 22C11 16 17 16 22 22C27 28 33 28 42 20" stroke="#0EA5E9" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M6 32C11 26 17 26 22 32C27 38 33 38 42 30" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );

    case 'sprout':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M24 40V22" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M24 24C24 14 14 10 9 14C9 21 15 26 24 24Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
          <path d="M24 22C24 12 34 8 39 12C39 19 33 24 24 22Z" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
          <path d="M14 40H34" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'tent':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M24 9L41 38H7L24 9Z" fill="#FDE68A" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
          <path d="M24 22L31 38H17L24 22Z" fill="#B45309" />
        </svg>
      );

    case 'ark':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M9 18C14 10 34 10 39 18" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
          <path d="M13 20C17 14 31 14 35 20" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <path d="M8 29H40L35 39H13L8 29Z" fill="#B45309" stroke="#78350F" strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="15" y="21" width="18" height="8" rx="2" fill="#FDE68A" stroke="#B45309" strokeWidth="2.5" />
        </svg>
      );

    case 'dove':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M10 28C12 18 22 14 32 16C36 16.5 39 20 39 23C34 24 31 28 28 33C22 36 13 34 10 28Z" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="33" cy="20" r="1.5" fill="#0F172A" />
          <path d="M39 21L43 22.5L39 24" fill="#F59E0B" />
        </svg>
      );

    case 'trophy':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M14 10H34V21C34 26.5 29.5 31 24 31C18.5 31 14 26.5 14 21V10Z" fill="#FDE047" stroke="#D97706" strokeWidth="3" />
          <path d="M14 14H9C9 19 11 22 14 22M34 14H39C39 19 37 22 34 22" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 31V38M17 38H31" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'lock':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M16 21V16C16 11.6 19.6 8 24 8C28.4 8 32 11.6 32 16V21" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="11" y="21" width="26" height="19" rx="5" fill="#CBD5E1" stroke="#64748B" strokeWidth="3" />
          <circle cx="24" cy="30" r="2.8" fill="#475569" />
        </svg>
      );

    case 'ox':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M11 12C10 18 14 21 17 21M37 12C38 18 34 21 31 21" stroke="#FDE68A" strokeWidth="4" strokeLinecap="round" />
          <rect x="13" y="18" width="22" height="19" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="2.8" />
          <ellipse cx="24" cy="33" rx="8" ry="5" fill="#FDBA74" />
          <circle cx="19.5" cy="24" r="2" fill="#FFFFFF" />
          <circle cx="28.5" cy="24" r="2" fill="#FFFFFF" />
        </svg>
      );

    case 'heart':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M24 40C24 40 8 30 8 18.5C8 13 12.2 9 17.5 9C20.7 9 22.8 10.6 24 12.6C25.2 10.6 27.3 9 30.5 9C35.8 9 40 13 40 18.5C40 30 24 40 24 40Z" fill="#FB7185" stroke="#E11D48" strokeWidth="2.8" strokeLinejoin="round" />
        </svg>
      );

    case 'quiz':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="24" r="17" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="3" />
          <path d="M19.5 18.5C19.5 15.8 21.5 14 24 14C26.5 14 28.5 15.8 28.5 18.2C28.5 20.5 26.5 21.6 25 22.8C24.2 23.4 24 24.3 24 25.5" stroke="#6D28D9" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="32" r="2.2" fill="#6D28D9" />
        </svg>
      );

    case 'card':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="8" y="10" width="22" height="28" rx="4" fill="#FDE68A" stroke="#D97706" strokeWidth="2.8" />
          <rect x="18" y="12" width="22" height="28" rx="4" fill="#BFDBFE" stroke="#2563EB" strokeWidth="2.8" />
          <path d="M29 21L31.2 25.2L35.8 25.8L32.4 29L33.2 33.5L29 31.3L24.8 33.5L25.6 29L22.2 25.8L26.8 25.2L29 21Z" fill="#3B82F6" />
        </svg>
      );

    case 'clipboard':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="10" y="10" width="28" height="32" rx="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
          <rect x="17" y="6" width="14" height="7" rx="3" fill="#F59E0B" />
          <path d="M16 21H32M16 28H32M16 35H25" stroke="#B45309" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'grad':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path d="M6 20L24 11L42 20L24 29L6 20Z" fill="#34D399" stroke="#047857" strokeWidth="3" strokeLinejoin="round" />
          <path d="M14 24V33C14 35.5 18.5 38 24 38C29.5 38 34 35.5 34 33V24" stroke="#047857" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="24" r="16" fill="#FDE68A" stroke="#F59E0B" strokeWidth="3" />
          <circle cx="19" cy="22" r="2" fill="#78350F" />
          <circle cx="29" cy="22" r="2" fill="#78350F" />
          <path d="M19 28C21 30.5 27 30.5 29 28" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}

// 캔버스 스탬프 툴용 벡터 도형 그리기 함수 (OS별 못생긴 이모지 대신 깔끔한 파스텔 스티커 도장!)
export function drawVectorStampOnCanvas(ctx, stampId, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'source-over';

  if (stampId === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const r = 20;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
  } else if (stampId === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-20, 0, -20, -18, 0, -6);
    ctx.bezierCurveTo(20, -18, 20, 0, 0, 14);
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
  } else if (stampId === 'cross') {
    ctx.fillStyle = '#FBBF24';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-5, -18, 10, 36);
    ctx.strokeRect(-5, -18, 10, 36);
    ctx.fillRect(-14, -10, 28, 10);
    ctx.strokeRect(-14, -10, 28, 10);
  } else if (stampId === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.lineTo(-15, -10);
    ctx.lineTo(-5, 2);
    ctx.lineTo(0, -14);
    ctx.lineTo(5, 2);
    ctx.lineTo(15, -10);
    ctx.lineTo(18, 12);
    ctx.closePath();
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
  } else if (stampId === 'sun') {
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
  } else if (stampId === 'sprout') {
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(-9, -4, 9, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(9, -6, 9, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}