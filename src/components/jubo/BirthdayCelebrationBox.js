// src/components/jubo/BirthdayCelebrationBox.js
// 해성 유치부 주보 겉면 좌측 하단 - 캘리그라피 생일 축하 카드 (100% 벡터 300DPI)
import React from 'react';

export default function BirthdayCelebrationBox({ month, birthdays, calligraphyText, blessingText }) {
  const names = String(birthdays || '').trim() || '축하해요!';
  const nameFontSize = names.length <= 6 ? 13.6 : names.length <= 14 ? 12.2 : 10.6;

  return (
    <div
      style={{
        marginTop: 5,
        width: '100%',
        height: 64,
        borderRadius: 11,
        border: '1.4px solid #8EAE70',
        background: 'linear-gradient(135deg, #FFFDF7 0%, #FFF7E5 52%, #FFFBF2 100%)',
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 10px'
      }}
    >
      {/* 내부 점선 골드 테두리 */}
      <div
        style={{
          position: 'absolute',
          inset: 3,
          borderRadius: 8,
          border: '1px dashed #E5BE6A',
          pointerEvents: 'none'
        }}
      />

      {/* 상단 좌·우 파스텔 가랜드 깃발 (100% SVG 벡터) */}
      <svg
        width="392"
        height="16"
        viewBox="0 0 392 16"
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 16, pointerEvents: 'none' }}
      >
        {/* 좌측 가랜드 */}
        <path d="M4 2 Q52 14 104 2" fill="none" stroke="#C7B28E" strokeWidth="1" />
        <polygon points="18,5 28,7 22,13" fill="#F48C72" />
        <polygon points="36,8 46,9 41,15" fill="#F6C84C" />
        <polygon points="55,9 65,8 60,15" fill="#8DB56E" />
        <polygon points="74,7 84,5 80,13" fill="#7CC4EA" />
        {/* 우측 가랜드 */}
        <path d="M288 2 Q340 14 388 2" fill="none" stroke="#C7B28E" strokeWidth="1" />
        <polygon points="308,5 318,7 312,13" fill="#7CC4EA" />
        <polygon points="327,8 337,9 332,15" fill="#8DB56E" />
        <polygon points="346,9 356,8 351,15" fill="#F6C84C" />
        <polygon points="365,7 375,5 371,13" fill="#F48C72" />
      </svg>

      {/* 좌측: 귀여운 벡터 생일 케이크 & 촛불 */}
      <svg width="42" height="44" viewBox="0 0 48 50" style={{ flexShrink: 0, position: 'relative', zIndex: 2, marginTop: 4 }}>
        {/* 접시 */}
        <ellipse cx="24" cy="43" rx="18" ry="3.4" fill="#F3E5C8" stroke="#9A7D56" strokeWidth="1.2" />
        {/* 하단 케이크 시트 */}
        <rect x="10" y="29" width="28" height="13" rx="3" fill="#FDE68A" stroke="#785636" strokeWidth="1.4" />
        <path d="M10 34 Q14 37 18 34 T26 34 T34 34 T38 34" fill="none" stroke="#F472B6" strokeWidth="2.2" strokeLinecap="round" />
        {/* 상단 케이크 & 크림 */}
        <rect x="14" y="20" width="20" height="10" rx="2.8" fill="#FFFDF7" stroke="#785636" strokeWidth="1.4" />
        <path d="M14 23 Q17 26.5 20 23 T26 23 T32 23 L34 23" fill="none" stroke="#FB7185" strokeWidth="2.1" strokeLinecap="round" />
        {/* 촛불 */}
        <rect x="22.3" y="10" width="3.4" height="10" rx="1.2" fill="#60A5FA" stroke="#785636" strokeWidth="1.1" />
        <path d="M24 3 C26.6 6.2 26.6 9 24 10 C21.4 9 21.4 6.2 24 3 Z" fill="#FACC15" stroke="#EA580C" strokeWidth="1.1" />
        <circle cx="24" cy="7.5" r="1.2" fill="#FFFBEB" />
        {/* 반짝 별 */}
        <path d="M8 14 L9.2 16.5 L12 17 L9.2 17.8 L8 20.5 L6.8 17.8 L4 17 L6.8 16.5 Z" fill="#F59E0B" />
      </svg>

      {/* 중앙: 붓글씨 캘리그라피 + 이달의 생일자 이름 */}
      <div style={{ flex: 1, minWidth: 0, textAlign: 'center', position: 'relative', zIndex: 2, padding: '0 4px' }}>
        {/* 캘리그라피 타이틀 + 브러시 언더라인 스와시 */}
        <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <svg width="10" height="10" viewBox="0 0 12 12" style={{ flexShrink: 0 }}>
            <path d="M6 1 L7.2 4.5 L11 6 L7.2 7.5 L6 11 L4.8 7.5 L1 6 L4.8 4.5 Z" fill="#F59E0B" />
          </svg>
          <span
            style={{
              fontFamily: "'Nanum Brush Script', 'Gaegu', 'Nanum Pen Script', cursive",
              fontSize: 21,
              fontWeight: 700,
              lineHeight: 1,
              color: '#D94F3D',
              letterSpacing: '0.03em',
              textShadow: '0 1px 0 rgba(255,255,255,0.9)'
            }}
          >
            {calligraphyText || '생일 축하해요!'}
          </span>
          <svg width="10" height="10" viewBox="0 0 12 12" style={{ flexShrink: 0 }}>
            <path d="M6 1 L7.2 4.5 L11 6 L7.2 7.5 L6 11 L4.8 7.5 L1 6 L4.8 4.5 Z" fill="#F59E0B" />
          </svg>
        </div>

        {/* 은은한 골드 캘리그라피 밑줄 스와시 */}
        <svg width="124" height="5" viewBox="0 0 124 5" style={{ display: 'block', margin: '0 auto 3px' }}>
          <path d="M4 3.2 Q62 0.2 120 3.2" fill="none" stroke="#E5A93B" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        </svg>

        {/* 월간 생일자 배지 + 어린이 이름 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'nowrap' }}>
          <span
            style={{
              backgroundColor: '#6B953F',
              color: '#FFFFFF',
              fontSize: 9.6,
              fontWeight: 900,
              padding: '2px 7px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
          >
            {month}월 생일자
          </span>
          <span
            style={{
              fontSize: nameFontSize,
              fontWeight: 900,
              color: '#1F2937',
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {names}
          </span>
          {names.length <= 8 && blessingText && (
            <span style={{ fontSize: 9.2, fontWeight: 800, color: '#9A6B32', whiteSpace: 'nowrap', flexShrink: 0 }}>
              · {blessingText}
            </span>
          )}
        </div>
      </div>

      {/* 우측: 벡터 파스텔 풍선 & 하트 */}
      <svg width="38" height="44" viewBox="0 0 44 50" style={{ flexShrink: 0, position: 'relative', zIndex: 2, marginTop: 4 }}>
        {/* 끈 */}
        <path d="M15 27 Q13 36 18 45" fill="none" stroke="#A78B71" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M29 29 Q31 38 25 46" fill="none" stroke="#A78B71" strokeWidth="1.2" strokeLinecap="round" />
        {/* 좌측 분홍 풍선 */}
        <ellipse cx="15" cy="17" rx="9" ry="10.5" fill="#FDA4AF" stroke="#785636" strokeWidth="1.3" />
        <path d="M11 12 Q12 10 14 10.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        <polygon points="15,27 13,29.5 17,29.5" fill="#FB7185" />
        {/* 우측 연두 풍선 */}
        <ellipse cx="29" cy="20" rx="8.2" ry="9.6" fill="#A7E07B" stroke="#785636" strokeWidth="1.3" />
        <path d="M25.5 15.5 Q26.5 13.8 28.2 14.2" fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" />
        <polygon points="29,29.3 27.2,31.6 30.8,31.6" fill="#7AC143" />
        {/* 작은 하트 */}
        <path
          d="M36 9 C36 9 32.5 6.8 32.5 4.8 C32.5 3.6 33.4 2.8 34.4 2.8 C35.1 2.8 35.7 3.2 36 3.8 C36.3 3.2 36.9 2.8 37.6 2.8 C38.6 2.8 39.5 3.6 39.5 4.8 C39.5 6.8 36 9 36 9 Z"
          fill="#F43F5E"
        />
      </svg>
    </div>
  );
}