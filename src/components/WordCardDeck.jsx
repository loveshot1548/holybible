// src/components/WordCardDeck.jsx
// 예배노트(Sermon) · 매일큐티(QT) 상시 연동 — 원어 페이지급 원어 단어카드 덱
import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, PenLine, Plus, Trash2, Volume2 } from 'lucide-react';
import {
  getOriginalTextStyle,
  normalizeOriginalScript,
  loadWordCardsFromDeck,
  removeWordCardFromDeck
} from '../lib/biblicalExegesisEngine';

const speakCard = (text, isOT) => {
  try {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[\u0591-\u05AF]/g, ''));
    u.lang = isOT ? 'he-IL' : 'el-GR';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  } catch (_) {}
};

export default function WordCardDeck({
  deckType = 'sermon',
  date = '',
  isDark = false,
  onOpenExegesis,
  onInsertCardToNote
}) {
  const [cards, setCards] = useState(() => loadWordCardsFromDeck(deckType, date));

  const reload = useCallback(() => {
    setCards(loadWordCardsFromDeck(deckType, date));
  }, [deckType, date]);

  useEffect(() => {
    reload();
    window.addEventListener('storage', reload);
    window.addEventListener('gtc-word-cards-updated', reload);
    return () => {
      window.removeEventListener('storage', reload);
      window.removeEventListener('gtc-word-cards-updated', reload);
    };
  }, [reload]);

  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const amberPill = isDark ? 'bg-[#D97706]/15 text-[#FCD34D]' : 'bg-[#D97706]/10 text-[#B45309]';
  const sagePill = isDark ? 'bg-[#0D9488]/15 text-[#5EEAD4]' : 'bg-[#0D9488]/10 text-[#0F766E]';
  const bluePill = isDark ? 'bg-[#2563EB]/15 text-[#93C5FD]' : 'bg-[#2563EB]/10 text-[#1D4ED8]';

  return (
    <section
      onPointerDown={(e) => e.stopPropagation()}
      className={`${surfaceBg} rounded-2xl border ${borderClass} p-3.5 sm:p-4 space-y-2.5 ignore-draw`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-[#D97706] shrink-0" />
          <span className={`text-[14px] font-bold truncate ${textMain}`}>원어 단어카드 덱 ({cards.length})</span>
          <span className={`hidden sm:inline-block text-[10.5px] font-mono px-1.5 py-0.5 rounded ${amberPill}`}>BHS · NA28 연동</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenExegesis && onOpenExegesis(null)}
          className={`h-7 px-2.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${bluePill}`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>오늘 본문 원어 열기</span>
        </button>
      </div>

      {cards.length === 0 ? (
        <div className={`p-3 rounded-xl border border-dashed ${borderClass} ${subBg} flex items-center justify-between gap-2 text-[12px] ${textSub}`}>
          <span className="truncate">원어 연구실이나 [오늘 본문 원어 열기]에서 단어를 담으면 상세 원어 카드가 이곳에 모입니다.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {cards.map((card) => (
            <article key={card.id} className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-2 text-left`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${amberPill}`}>{card.strongs}</span>
                    {card.ref && <span className={`text-[10.5px] font-bold ${textSub}`}>{card.ref}</span>}
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1 flex-wrap">
                    <span style={getOriginalTextStyle(card.isOT)} className="text-[20px] font-bold text-[#D97706]">
                      {normalizeOriginalScript(card.inflected, card.isOT, 'vowels')}
                    </span>
                    {card.pron && <span className={`text-[11px] font-mono ${textSub}`}>{card.pron}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => speakCard(card.inflected, card.isOT)} className={`w-7 h-7 rounded-lg flex items-center justify-center ${surfaceBg} cursor-pointer`} title="원어 발음 듣기">
                    <Volume2 className="w-3.5 h-3.5 text-[#2563EB]" />
                  </button>
                  <button type="button" onClick={() => removeWordCardFromDeck(deckType, date, card.id)} className={`w-7 h-7 rounded-lg flex items-center justify-center ${surfaceBg} ${textSub} hover:text-rose-500 cursor-pointer`} title="카드 삭제">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="text-[13px] font-bold text-[#0D9488]">
                  {card.kor} {card.eng ? <span className={`font-mono text-[11.5px] font-normal ${textSub}`}>({card.eng})</span> : null}
                </div>
                {card.grammar && <div className={`text-[11px] ${textSub} truncate`}>{card.grammar}</div>}
                {card.theologyTitle && <div className="text-[11px] font-semibold text-[#D97706] truncate">{card.theologyTitle}</div>}
                {card.sourceCitation && <div className={`text-[10px] font-mono ${textSub} truncate`}>출처: {card.sourceCitation}</div>}
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                <button type="button" onClick={() => onOpenExegesis && onOpenExegesis(card)} className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${bluePill}`}>
                  상세 원어·주해 열기
                </button>
                {onInsertCardToNote && (
                  <button type="button" onClick={() => onInsertCardToNote(card)} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${sagePill}`}>
                    <PenLine className="w-3 h-3" /><span>노트 삽입</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
