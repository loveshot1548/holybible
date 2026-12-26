// src/components/BlossomGlobalFontBar.js
// App.js 또는 BlossomStudioShell.js 최상단에 <BlossomGlobalFontBar /> 한 줄만 넣으면
// 모든 앱 구간(홈 · 토퍼 · 글라스아트 · 슈링클스 · 제스모나이트 · 블로그 · 홍보물)에 46종 폰트 즉시 활성화!
import React, { useEffect, useState } from 'react';
import { Type, X } from 'lucide-react';
import { ensureBlossomFontsLoaded } from '../utils/BlossomFontRegistry';
import BlossomLetteringStudio from './BlossomLetteringStudio';

export default function BlossomGlobalFontBar({ isDark = false }) {
  const [openStudio, setOpenStudio] = useState(false);

  useEffect(() => {
    ensureBlossomFontsLoaded();
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenStudio(true)}
        title="블라썸 글자도안 & 46종 폰트 스튜디오 열기"
        className="fixed bottom-4 right-4 z-[90] h-10 px-3.5 rounded-full bg-stone-900/90 hover:bg-stone-900 text-white border border-white/20 shadow-xl backdrop-blur-md text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105"
      >
        <Type className="w-4 h-4 text-amber-300" />
        <span>글자도안 · 46종 폰트</span>
      </button>

      {openStudio && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5">
          <div className={`w-full max-w-[1280px] h-[92dvh] rounded-3xl overflow-hidden border shadow-2xl flex flex-col relative ${
            isDark ? 'bg-[#0F1218] border-white/15' : 'bg-[#F5F3EF] border-stone-300'
          }`}>
            <button
              type="button"
              onClick={() => setOpenStudio(false)}
              className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 dark:bg-white/10 flex items-center justify-center cursor-pointer"
              title="닫기"
            >
              <X className="w-4 h-4" />
            </button>
            <BlossomLetteringStudio isDark={isDark} />
          </div>
        </div>
      )}
    </>
  );
}
