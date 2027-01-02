// src/components/UnifiedExegesisModal.jsx
// 예배노트(Sermon) · 매일큐티(QT) · 맥체인(Mcheyne) · 성경통독(Bible) 공용 — 원어성경 페이지급 풀스펙 원어·주해·출처 연구 모달
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  PenLine,
  Table2,
  Volume2,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getCrossReferences } from '../lib/tskHelper';
import { tokenizeGrammarCode } from '../lib/biblicalGrammarWiki';
import GrammarWikiModal from '../lib/GrammarWikiModal';
import { exportAcademicMarkdownTable } from '../lib/academicMorphologyEngine';
import { getKrv4VerseObj } from '../pages/Bible';
import {
  SCHOLARLY_SOURCE_REGISTRY,
  resolveCanonMeta,
  resolveCommentaryProvenance,
  extractManuscriptSigla,
  formatScholarlyCitation,
  normalizeOriginalScript,
  getOriginalTextStyle,
  getStrongsCandidates,
  decodeHtmlSafe,
  fetchQuickKoreanTranslate,
  fetchUnifiedInterlinearVerse,
  loadFull10CorpusBundle,
  saveWordCardToDeck,
  buildVerseExactAlignmentMaps,
  findExactKoreanWordMatch
} from '../lib/biblicalExegesisEngine';

const speakOriginal = (text, isOT = true) => {
  try {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const clean = String(text).replace(/[\u0591-\u05AF]/g, '');
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = isOT ? 'he-IL' : 'el-GR';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  } catch (_) {}
};

export default function UnifiedExegesisModal({
  isOpen,
  book,
  chapter = 1,
  verse = 1,
  verseTextOverride = '',
  isDark = false,
  deckType = 'sermon',
  date = '',
  onClose,
  onMinimize,
  onInsertWordToNote,
  onInsertCitationToNote,
  onOpenArc,
  onJumpInterlinearStudio,
  onNotify
}) {
  const [navState, setNavState] = useState({
    book: resolveCanonMeta(book).ko,
    chapter: Math.max(1, Number(chapter) || 1),
    verse: Math.max(1, Number(verse) || 1)
  });

  useEffect(() => {
    if (!isOpen) return;
    setNavState({
      book: resolveCanonMeta(book).ko,
      chapter: Math.max(1, Number(chapter) || 1),
      verse: Math.max(1, Number(verse) || 1)
    });
  }, [isOpen, book, chapter, verse]);

  const meta = useMemo(() => resolveCanonMeta(navState.book), [navState.book]);
  const isOT = meta.isOT;
  const refLabel = `${meta.ko} ${navState.chapter}:${navState.verse}`;
  const origStyle = useMemo(() => getOriginalTextStyle(isOT), [isOT]);

  const [activeTab, setActiveTab] = useState('phrases');
  const [loading, setLoading] = useState(false);
  const [words, setWords] = useState([]);
  const exactAlignMaps = useMemo(() => buildVerseExactAlignmentMaps(words), [words]);
  const [phrases, setPhrases] = useState([]);
  const [syntax, setSyntax] = useState(null);
  const [corpusBundle, setCorpusBundle] = useState(null);
  const [crossRefs, setCrossRefs] = useState([]);

  const [selectedWord, setSelectedWord] = useState(null);
  const [grammarWikiKey, setGrammarWikiKey] = useState(null);

  const [concordanceCount, setConcordanceCount] = useState(0);
  const [concordanceList, setConcordanceList] = useState([]);
  const [concordanceDist, setConcordanceDist] = useState({});
  const [concordanceLoading, setConcordanceLoading] = useState(false);

  const [customNotesMap, setCustomNotesMap] = useState(() => {
    try { return JSON.parse(localStorage.getItem('custom_lexicon_notes') || '{}'); } catch { return {}; }
  });
  const [customTrans, setCustomTrans] = useState('');
  const [customMemo, setCustomMemo] = useState('');

  const [translatedMap, setTranslatedMap] = useState({});
  const [translatingKey, setTranslatingKey] = useState(null);
  const [localToast, setLocalToast] = useState('');

  const notify = useCallback(
    (msg) => {
      if (typeof onNotify === 'function') onNotify(msg);
      else {
        setLocalToast(msg);
        setTimeout(() => setLocalToast(''), 2200);
      }
    },
    [onNotify]
  );

  const krvText = useMemo(() => {
    const isInitialVerse =
      meta.ko === resolveCanonMeta(book).ko &&
      navState.chapter === (Number(chapter) || 1) &&
      navState.verse === (Number(verse) || 1);
    const fromKrv4 = getKrv4VerseObj(meta.en, navState.chapter, navState.verse)?.pureText || '';
    if (fromKrv4) return decodeHtmlSafe(fromKrv4);
    if (isInitialVerse && verseTextOverride) return decodeHtmlSafe(verseTextOverride);
    return `${refLabel} 말씀`;
  }, [meta, book, chapter, verse, navState, verseTextOverride, refLabel]);

  const selectWordAndFetchConcordance = useCallback(
    async (w) => {
      if (!w) return;
      setSelectedWord(w);
      const saved = customNotesMap[w.strongs] || null;
      setCustomTrans(saved?.translation || '');
      setCustomMemo(saved?.memo || '');
      setConcordanceList([]);
      setConcordanceCount(0);
      setConcordanceDist({});

      if (!supabase || !w.strongs || w.strongs.endsWith('0000')) return;
      setConcordanceLoading(true);
      try {
        const cands = getStrongsCandidates(w.strongs);
        const [listRes, distRes] = await Promise.all([
          supabase
            .from('interlinear_bible')
            .select('book, chapter, verse, original_word, korean_trans', { count: 'exact' })
            .in('strongs_id', cands)
            .order('id', { ascending: true })
            .limit(45),
          supabase.from('interlinear_bible').select('book').in('strongs_id', cands)
        ]);
        if (!listRes.error && listRes.data) {
          setConcordanceCount(listRes.count || listRes.data.length);
          setConcordanceList(listRes.data);
        }
        if (!distRes.error && distRes.data) {
          const dist = {};
          distRes.data.forEach((row) => {
            const sec = resolveCanonMeta(row.book).section || '기타';
            dist[sec] = (dist[sec] || 0) + 1;
          });
          setConcordanceDist(dist);
        }
      } catch (_) {
      } finally {
        setConcordanceLoading(false);
      }
    },
    [customNotesMap]
  );

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    setLoading(true);
    setSelectedWord(null);
    setWords([]);
    setPhrases([]);
    setSyntax(null);
    setCorpusBundle(null);
    setCrossRefs([]);
    setTranslatedMap({});

    getCrossReferences(meta.ko, navState.chapter, navState.verse)
      .then((refs) => { if (alive) setCrossRefs(refs || []); })
      .catch(() => { if (alive) setCrossRefs([]); });

    Promise.all([
      fetchUnifiedInterlinearVerse(meta.ko, navState.chapter, navState.verse, { customNotesMap }),
      loadFull10CorpusBundle(meta.ko, navState.chapter, navState.verse, krvText, '')
    ])
      .then(([interRes, bundle]) => {
        if (!alive) return;
        const wList = interRes.words || [];
        setWords(wList);
        setPhrases(interRes.phrases || []);
        setSyntax(interRes.syntax || null);
        setCorpusBundle(bundle || null);
        if (wList.length > 0) selectWordAndFetchConcordance(wList[0]);
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });

    return () => { alive = false; };
  }, [isOpen, meta.ko, navState.chapter, navState.verse, krvText, customNotesMap, selectWordAndFetchConcordance]);

  const handleToggleTranslate = async (key, rawText) => {
    if (translatedMap[key]) {
      setTranslatedMap((p) => ({ ...p, [key]: null }));
      return;
    }
    setTranslatingKey(key);
    const ko = await fetchQuickKoreanTranslate(rawText);
    setTranslatedMap((p) => ({ ...p, [key]: ko }));
    setTranslatingKey(null);
  };

  const handleSaveCustomNote = () => {
    if (!selectedWord?.strongs) return;
    const sId = selectedWord.strongs;
    const nextMap = {
      ...customNotesMap,
      [sId]: {
        strongs: sId,
        lemma: selectedWord.lemma,
        book: meta.ko,
        chapter: navState.chapter,
        verse: navState.verse,
        translation: customTrans.trim(),
        memo: customMemo.trim(),
        updatedAt: new Date().toISOString()
      }
    };
    setCustomNotesMap(nextMap);
    try { localStorage.setItem('custom_lexicon_notes', JSON.stringify(nextMap)); } catch (_) {}
    setWords((prev) => prev.map((w) => (w.strongs === sId ? { ...w, korContextual: customTrans.trim() || w.korContextual, userCustomNote: nextMap[sId] } : w)));
    setSelectedWord((prev) => (prev && prev.strongs === sId ? { ...prev, korContextual: customTrans.trim() || prev.korContextual, userCustomNote: nextMap[sId] } : prev));
    notify(`${selectedWord.lemma} (${sId}) 연구 메모가 저장되었습니다.`);
  };

  const handleSaveCard = (w) => {
    const target = w || selectedWord;
    if (!target) return;
    saveWordCardToDeck(deckType, date, {
      ...target,
      kor: customTrans.trim() || target.korContextual,
      book: meta.ko,
      chapter: navState.chapter,
      verse: navState.verse,
      ref: refLabel,
      isOT
    });
    notify(`[${target.inflected}] 원어 단어카드가 ${deckType === 'qt' ? '매일 QT' : deckType === 'diary' ? '감사 다이어리' : '예배노트'} 카드덱에 저장되었습니다.`);
  };

  const handleInsertWord = (w) => {
    const target = w || selectedWord;
    if (!target) return;
    handleSaveCard(target);
    if (typeof onInsertWordToNote === 'function') {
      onInsertWordToNote({
        ...target,
        korContextual: customTrans.trim() || target.korContextual,
        book: meta.ko,
        chapter: navState.chapter,
        verse: navState.verse,
        ref: refLabel,
        isOT
      });
    }
  };

  const handleInsertOrCopyCitation = (sourceKey, bodyText, commentatorRaw = '') => {
    const cited = formatScholarlyCitation({
      sourceKey,
      commentatorRaw,
      refLabel,
      isOT,
      bodyText: decodeHtmlSafe(bodyText)
    });
    if (typeof onInsertCitationToNote === 'function') {
      onInsertCitationToNote(cited);
    } else {
      navigator.clipboard?.writeText?.(cited);
      notify('학술 출처 포함 인용문이 복사되었습니다.');
    }
  };

  const handleCopyMarkdownTable = () => {
    const md = exportAcademicMarkdownTable({
      bookKo: meta.ko,
      chapter: navState.chapter,
      verse: navState.verse,
      koText: krvText,
      webText: corpusBundle?.webText || '',
      words
    });
    navigator.clipboard?.writeText?.(decodeHtmlSafe(md));
    notify('논문·강해용 1:1 형태론 분석표(Markdown)가 복사되었습니다.');
  };

  if (!isOpen) return null;

  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const bluePill = isDark ? 'bg-[#2563EB]/15 text-[#93C5FD]' : 'bg-[#2563EB]/10 text-[#1D4ED8]';
  const sagePill = isDark ? 'bg-[#0D9488]/15 text-[#5EEAD4]' : 'bg-[#0D9488]/10 text-[#0F766E]';
  const amberPill = isDark ? 'bg-[#D97706]/15 text-[#FCD34D]' : 'bg-[#D97706]/10 text-[#B45309]';

  const comm = corpusBundle?.commentary || null;
  const commProv = comm ? resolveCommentaryProvenance(comm.commentator, isOT) : null;
  const mh = corpusBundle?.matthewHenry || null;
  const net = corpusBundle?.netNote || null;
  const lxx = corpusBundle?.lxxParallel || null;
  const targum = corpusBundle?.targumPeshitta || null;
  const jos = corpusBundle?.josephus || null;
  const geo = corpusBundle?.geo || null;
  const easton = corpusBundle?.easton || null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[999999] bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4 select-none"
    >
      {localToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[1000010] bg-[#191F28] text-white text-[12px] font-bold px-4 py-2 rounded-xl shadow-lg whitespace-nowrap">
          {localToast}
        </div>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-3xl rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} ${textMain} p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-5 flex flex-col max-h-[92dvh] overflow-hidden shadow-2xl`}
      >
        <div className={`border-b ${borderClass} pb-3 shrink-0 space-y-2.5`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold shrink-0 ${amberPill}`}>
                {isOT ? SCHOLARLY_SOURCE_REGISTRY.primary_ot.code : SCHOLARLY_SOURCE_REGISTRY.primary_nt.code}
              </span>
              <h2 className="text-[15.5px] sm:text-[16.5px] font-bold truncate">{refLabel} 심층 원어 강해</h2>
              {exactAlignMaps.hasExactKrv && (
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${sagePill}`}>1:1 확정</span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button type="button" onClick={() => setNavState((p) => ({ ...p, verse: Math.max(1, p.verse - 1) }))} className={`h-7 px-2 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} flex items-center cursor-pointer`} title="이전 절">
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setNavState((p) => ({ ...p, verse: p.verse + 1 }))} className={`h-7 px-2 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} flex items-center cursor-pointer`} title="다음 절">
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {onOpenArc && (
                <button type="button" onClick={() => onOpenArc(refLabel)} className={`h-7 px-2 rounded-lg text-[11px] font-bold cursor-pointer ${amberPill}`}>아크</button>
              )}
              {onJumpInterlinearStudio && (
                <button type="button" onClick={() => onJumpInterlinearStudio(meta.ko, navState.chapter, navState.verse)} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${bluePill}`}>원어연구실</button>
              )}
              {onMinimize && (
                <button type="button" onClick={onMinimize} className={`h-7 px-2 rounded-lg text-[11px] font-bold cursor-pointer ${subBg} ${textSub}`}>접기</button>
              )}
              <button type="button" onClick={onClose} className={`w-7 h-7 rounded-lg flex items-center justify-center ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className={`p-2.5 rounded-xl border ${borderClass} ${subBg} space-y-1 text-left`}>
            <p className="text-[13.5px] font-semibold leading-relaxed break-keep">
              {(() => {
                const parts = String(krvText || '').split(/(\s+)/);
                const totalParts = Math.max(1, parts.length);
                let tokIdx = -1;
                return parts.map((tok, i) => {
                  if (/^\s+$/.test(tok)) return <span key={i}>{tok}</span>;
                  tokIdx += 1;
                  const exactOrd = exactAlignMaps.hasExactKrv ? exactAlignMaps.krvIdxToOrder.get(tokIdx) : undefined;
                  const mOrd = exactOrd !== undefined ? exactOrd : findExactKoreanWordMatch(tok, words, i / totalParts);
                  const isAct = mOrd !== null && selectedWord?.word_order === mOrd;
                  return (
                    <span
                      key={i}
                      onClick={() => {
                        if (mOrd !== null) {
                          const targetW = words.find((w) => w.word_order === mOrd);
                          if (targetW) selectWordAndFetchConcordance(targetW);
                        }
                      }}
                      className={`rounded px-0.5 transition-colors ${mOrd !== null ? 'cursor-pointer' : ''} ${
                        isAct
                          ? 'bg-[#FDE047] text-[#111827] font-bold'
                          : mOrd !== null
                          ? 'hover:bg-[#3B82F6]/15 underline decoration-dotted decoration-[#3B82F6]/45 underline-offset-4'
                          : ''
                      }`}
                    >
                      {tok}
                    </span>
                  );
                });
              })()}
            </p>
            {corpusBundle?.easyText && (
              <p className={`text-[12px] ${textSub} leading-snug`}><b className="text-[#0D9488] mr-1">쉬운</b>{corpusBundle.easyText}</p>
            )}
            {corpusBundle?.webText && (
              <p className={`text-[11.5px] font-mono ${textSub} leading-snug`}><b className="text-[#2563EB] mr-1">WEB</b>{corpusBundle.webText}</p>
            )}
          </div>

          {selectedWord && (
            <div className={`grid grid-cols-2 gap-2.5 p-2.5 rounded-xl border ${borderClass} ${subBg} text-left`}>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-[10px] font-bold ${textSub}`}>본문 어형</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${bluePill}`}>{selectedWord.grammarPos}</span>
                </div>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span style={origStyle} className="text-[20px] font-bold">{normalizeOriginalScript(selectedWord.inflected, isOT, 'vowels')}</span>
                  <span className={`text-[11px] font-mono ${textSub}`}>{selectedWord.pron}</span>
                </div>
                <div className="text-[12.5px] font-bold text-[#2563EB] truncate">{selectedWord.korContextual} ({selectedWord.eng})</div>
                <div className={`text-[10.5px] ${textSub} truncate`}>{selectedWord.grammarDecoded}</div>
                {selectedWord.krvMatchedToken && (
                  <div className="text-[10.5px] font-bold text-[#0D9488] truncate">개역개정 대응: {selectedWord.krvMatchedToken}</div>
                )}
              </div>

              <div className={`border-l ${borderClass} pl-2.5 min-w-0 space-y-0.5`}>
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[10px] font-bold ${textSub}`}>원형 · 출처</span>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${amberPill}`}>{selectedWord.strongs}</span>
                </div>
                <div style={origStyle} className="text-[19px] font-bold truncate">{normalizeOriginalScript(selectedWord.lemma, isOT, 'vowels')}</div>
                <div className="text-[12px] font-bold text-[#0D9488] truncate">기본뜻: {selectedWord.korLemma}</div>
                <div className={`text-[10px] font-mono ${textSub} truncate`}>{selectedWord.sourceCitation}</div>
              </div>
            </div>
          )}
        </div>

        <div className={`grid grid-cols-4 gap-1 p-1 rounded-xl ${subBg} my-2.5 shrink-0 text-[11.5px] sm:text-[12px] font-bold`}>
          {[
            { id: 'phrases', label: `문구·어절 (${words.length})` },
            { id: 'matrix', label: '1:1 학술표' },
            { id: 'corpus', label: '10대 주해·출처' },
            { id: 'lexicon', label: `사전·용례 (${concordanceCount})` }
          ].map((tb) => (
            <button key={tb.id} type="button" onClick={() => setActiveTab(tb.id)} className={`py-1.5 px-1 rounded-lg cursor-pointer truncate ${activeTab === tb.id ? 'bg-[#2563EB] text-white' : textSub}`}>
              {tb.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar space-y-3 text-left">
          {loading ? (
            <div className={`py-12 text-center text-[13px] ${textSub}`}>원어 형태소와 10대 학술 코퍼스를 불러오는 중...</div>
          ) : (
            <>
              {activeTab === 'phrases' && (
                <div className="space-y-3">
                  <div className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-2`}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={`font-bold ${textSub}`}>원어 어절 선택 (문법 배지 터치 시 문법 대백과)</span>
                      <button type="button" onClick={() => speakOriginal(words.map((w) => w.inflected).join(' '), isOT)} className="text-[#2563EB] font-bold cursor-pointer flex items-center gap-1">
                        <Volume2 className="w-3.5 h-3.5" /> 절 전체 낭독
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" dir={isOT ? 'rtl' : 'ltr'}>
                      {words.map((w) => {
                        const isSel = selectedWord?.word_order === w.word_order;
                        const gToks = tokenizeGrammarCode(w.grammarRaw, isOT);
                        return (
                          <div key={w.id} onClick={() => selectWordAndFetchConcordance(w)} className={`p-2 rounded-xl border cursor-pointer transition-all space-y-1 ${isSel ? 'border-[#2563EB] bg-[#2563EB]/12' : `${surfaceBg} ${borderClass} hover:border-[#2563EB]/50`}`}>
                            <div className="flex items-center justify-between gap-1" dir="ltr">
                              <span className={`text-[9.5px] font-mono ${textSub}`}>{w.strongs}</span>
                              <button type="button" onClick={(e) => { e.stopPropagation(); speakOriginal(w.inflected, isOT); }} className="text-[#2563EB] cursor-pointer"><Volume2 className="w-3 h-3" /></button>
                            </div>
                            <div style={origStyle} className="text-[18px] font-bold truncate">{normalizeOriginalScript(w.inflected, isOT, 'vowels')}</div>
                            <div dir="ltr" className="text-left space-y-0.5">
                              <div className="text-[11.5px] font-bold truncate">{w.korContextual}</div>
                              <div className="text-[10px] font-mono text-[#2563EB] truncate">{w.eng}</div>
                            </div>
                            <div className="flex flex-wrap gap-1" dir="ltr">
                              {gToks.slice(0, 2).map((tok, ti) => (
                                <button key={ti} type="button" onClick={(e) => { e.stopPropagation(); setGrammarWikiKey(tok.key); }} className={`text-[9.5px] px-1.5 py-0.5 rounded ${subBg} ${textSub} hover:text-[#2563EB] font-bold cursor-pointer truncate max-w-full`}>
                                  {tok.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {selectedWord?.theologyInsight && (
                    <div className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-1`}>
                      <span className="text-[12px] font-bold text-[#D97706] block">{selectedWord.theologyInsight.stemTitle}</span>
                      <p className="text-[12.5px] leading-relaxed">{selectedWord.theologyInsight.stemDesc}</p>
                      {selectedWord.theologyInsight.aspectDesc && (
                        <p className={`text-[11.5px] ${textSub} pt-1 border-t ${borderClass}`}>{selectedWord.theologyInsight.aspectDesc}</p>
                      )}
                    </div>
                  )}

                  {phrases.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-bold text-[#0D9488]">문구별(Phrase-by-Phrase) 원어 구문 파싱 ({phrases.length}문구)</span>
                        <button type="button" onClick={() => { const txt = phrases.map((p) => `${p.index}. [${p.roleLabel}] ${p.originalPhrase} (${p.pronPhrase}) — ${p.korLiteral}`).join('\n'); handleInsertOrCopyCitation(isOT ? 'primary_ot' : 'primary_nt', txt); }} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${sagePill}`}>
                          문구표 출처 삽입/복사
                        </button>
                      </div>
                      {phrases.map((ph) => (
                        <div key={ph.id} className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-1`}>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-[#0D9488]">{ph.index}. {ph.roleLabel}</span>
                            <button type="button" onClick={() => speakOriginal(ph.originalPhrase, isOT)} className="text-[#2563EB] font-bold flex items-center gap-0.5 cursor-pointer"><Volume2 className="w-3 h-3" /> 발음</button>
                          </div>
                          <div style={origStyle} dir={isOT ? 'rtl' : 'ltr'} className={`text-[18px] font-bold ${isOT ? 'text-right' : 'text-left'}`}>{normalizeOriginalScript(ph.originalPhrase, isOT, 'vowels')}</div>
                          {ph.pronPhrase && <div className={`text-[11px] font-mono ${textSub}`}>[{ph.pronPhrase}]</div>}
                          <div className="text-[12.5px] font-semibold">{ph.korLiteral}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'matrix' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[#2563EB]">1:1 형태론 · 구문론 학술 대조표</span>
                    <button type="button" onClick={handleCopyMarkdownTable} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${bluePill}`}>
                      <Table2 className="w-3.5 h-3.5" /> 논문표(Markdown) 복사
                    </button>
                  </div>
                  <div className={`rounded-xl border ${borderClass} overflow-x-auto`}>
                    <table className="w-full text-left border-collapse text-[11.5px] min-w-[580px]">
                      <thead>
                        <tr className={`${subBg} ${textSub} border-b ${borderClass}`}>
                          <th className="py-2 px-2 font-bold">#</th>
                          <th className="py-2 px-2 font-bold">원어 / Strong&apos;s</th>
                          <th className="py-2 px-2 font-bold">품사</th>
                          <th className="py-2 px-2 font-bold">형태론 파싱</th>
                          <th className="py-2 px-2 font-bold">구문 역할</th>
                          <th className="py-2 px-2 font-bold">영어</th>
                          <th className="py-2 px-2 font-bold">한글</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${borderClass}`}>
                        {words.map((w, idx) => (
                          <tr key={w.id} onClick={() => selectWordAndFetchConcordance(w)} className={`cursor-pointer ${selectedWord?.word_order === w.word_order ? 'bg-[#2563EB]/10' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}>
                            <td className={`py-2 px-2 font-mono ${textSub}`}>{idx + 1}</td>
                            <td className="py-2 px-2">
                              <span style={origStyle} className="text-[16px] font-bold block">{w.inflected}</span>
                              <span className={`text-[10px] font-mono ${textSub}`}>{w.strongs}</span>
                            </td>
                            <td className="py-2 px-2 font-bold">{w.grammarPos}</td>
                            <td className="py-2 px-2">{w.grammarDecoded}</td>
                            <td className={`py-2 px-2 ${textSub}`}>{w.academicMorph?.syntacticRole || '-'}</td>
                            <td className="py-2 px-2 font-mono text-[#2563EB]">{w.eng}</td>
                            <td className="py-2 px-2 font-bold text-[#0D9488]">{w.korContextual}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'corpus' && (
                <div className="space-y-3">
                  {crossRefs.length > 0 && (
                    <div className={`p-3 rounded-xl border ${borderClass} space-y-2`}>
                      <span className="text-[12px] font-bold text-[#D97706] block">1. 상호교차참조 ({SCHOLARLY_SOURCE_REGISTRY.tsk.code} · {crossRefs.length}구절)</span>
                      <div className="flex flex-wrap gap-1.5">
                        {crossRefs.map((ref, idx) => (
                          <button key={idx} type="button" onClick={() => setNavState({ book: resolveCanonMeta(ref.targetBook).ko, chapter: Number(ref.targetChapter) || 1, verse: Number(ref.targetVerse) || 1 })} className={`px-2 py-1 rounded-md text-[11.5px] font-bold ${subBg} hover:text-[#2563EB] cursor-pointer`}>
                            {ref.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {syntax?.clauseHierarchy?.length > 0 && (
                    <div className={`p-3 rounded-xl border ${borderClass} space-y-1.5`}>
                      <span className="text-[12px] font-bold text-[#0D9488] block">2. {isOT ? SCHOLARLY_SOURCE_REGISTRY.syntax_ot.titleKo : SCHOLARLY_SOURCE_REGISTRY.syntax_nt.titleKo}</span>
                      {syntax.clauseHierarchy.map((c, idx) => (
                        <div key={idx} className={`p-2 rounded-lg flex justify-between gap-2 text-[12px] ${subBg}`}>
                          <span style={origStyle} className="font-bold">{c.unit}</span>
                          <span className={textSub}>{c.role}</span>
                        </div>
                      ))}
                      {syntax.cantillationExegesis && <p className={`text-[12px] ${textSub} pt-1`}>{decodeHtmlSafe(syntax.cantillationExegesis)}</p>}
                    </div>
                  )}

                  {lxx && (
                    <div className={`p-3 rounded-xl border ${borderClass} space-y-1.5`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#2563EB]">3. 70인역(LXX) 대조 ({lxx.otRef}) · {SCHOLARLY_SOURCE_REGISTRY.lxx.era}</span>
                        <button type="button" onClick={() => handleInsertOrCopyCitation('lxx', `${lxx.lxxText}\n${lxx.differenceAnalysis || ''}`)} className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${bluePill}`}>출처 삽입</button>
                      </div>
                      <p style={getOriginalTextStyle(false)} className="text-[14.5px] font-bold">{normalizeOriginalScript(lxx.lxxText, false)}</p>
                      <p className={`text-[12.5px] ${textSub}`}>{decodeHtmlSafe(lxx.differenceAnalysis)}</p>
                    </div>
                  )}

                  {targum && (
                    <div className={`p-3 rounded-xl border ${borderClass} space-y-1.5`}>
                      <span className="text-[12px] font-bold text-[#0D9488] block">4. 아람어 타르굼 &amp; 시리아어 페시타 ({SCHOLARLY_SOURCE_REGISTRY.targumPeshitta.era})</span>
                      {targum.targumAramaic && <p style={getOriginalTextStyle(true)} className="text-[15px] font-bold">{targum.targumAramaic}</p>}
                      {targum.targumKo && <p className={`text-[12.5px] ${textSub}`}>{decodeHtmlSafe(targum.targumKo)}</p>}
                      {targum.peshittaKo && <p className={`text-[12.5px] ${textSub}`}>{decodeHtmlSafe(targum.peshittaKo)}</p>}
                    </div>
                  )}

                  {jos && (
                    <div className={`p-3 rounded-xl border ${borderClass} space-y-1.5`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#D97706]">5. 요세푸스 1세기 사료 ({SCHOLARLY_SOURCE_REGISTRY.josephus.era})</span>
                        <button type="button" onClick={() => handleInsertOrCopyCitation('josephus', `${jos.historicalEvent}: ${jos.summary}`)} className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${amberPill}`}>출처 삽입</button>
                      </div>
                      <p className="text-[12.5px] font-bold">{decodeHtmlSafe(jos.historicalEvent)}</p>
                      <p className={`text-[12.5px] ${textSub}`}>{decodeHtmlSafe(jos.summary)}</p>
                    </div>
                  )}

                  {geo && (
                    <div className={`p-3 rounded-xl border ${borderClass} space-y-1`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-bold text-[#2563EB]">6. 고고학 역사 지리 · {geo.placeKo} ({geo.placeEn})</span>
                        <a href={`https://www.google.com/maps/search/?api=1&query=${geo.lat},${geo.lng}`} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-[#2563EB] flex items-center gap-0.5">지도 <ExternalLink className="w-3 h-3" /></a>
                      </div>
                      <p className={`text-[12.5px] ${textSub}`}>{decodeHtmlSafe(geo.historicalSignificance)}</p>
                    </div>
                  )}

                  {comm && commProv && (
                    <div className={`p-3.5 rounded-xl border ${borderClass} space-y-2`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[12px] font-bold text-[#2563EB] block truncate">7. 학술 주석 · {commProv.authorKo}</span>
                          <span className={`text-[10.5px] ${textSub} block truncate`}>{commProv.workTitle} ({commProv.era})</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => handleInsertOrCopyCitation('commentary', translatedMap[`c_${refLabel}`] || comm.exegesis, comm.commentator)} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${subBg}`}>출처삽입</button>
                          <button type="button" onClick={() => handleToggleTranslate(`c_${refLabel}`, comm.exegesis)} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${bluePill}`}>
                            {translatingKey === `c_${refLabel}` ? '번역중...' : translatedMap[`c_${refLabel}`] ? '원문' : '번역'}
                          </button>
                        </div>
                      </div>
                      <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{decodeHtmlSafe(translatedMap[`c_${refLabel}`] || comm.exegesis)}</p>
                    </div>
                  )}

                  {mh && (
                    <div className={`p-3.5 rounded-xl border ${borderClass} space-y-2`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[12px] font-bold text-[#0D9488] block truncate">8. {SCHOLARLY_SOURCE_REGISTRY.matthewHenry.authorKo}</span>
                          <span className={`text-[10.5px] ${textSub} block truncate`}>{SCHOLARLY_SOURCE_REGISTRY.matthewHenry.workTitle} ({SCHOLARLY_SOURCE_REGISTRY.matthewHenry.era})</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => handleInsertOrCopyCitation('matthewHenry', translatedMap[`m_${refLabel}`] || mh.devotionalExegesis)} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${subBg}`}>출처삽입</button>
                          <button type="button" onClick={() => handleToggleTranslate(`m_${refLabel}`, mh.devotionalExegesis)} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${sagePill}`}>
                            {translatingKey === `m_${refLabel}` ? '번역중...' : translatedMap[`m_${refLabel}`] ? '원문' : '번역'}
                          </button>
                        </div>
                      </div>
                      <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{decodeHtmlSafe(translatedMap[`m_${refLabel}`] || mh.devotionalExegesis)}</p>
                    </div>
                  )}

                  {net && (() => {
                    const sigla = extractManuscriptSigla(`${net.title || ''} ${net.note || ''}`);
                    return (
                      <div className={`p-3.5 rounded-xl border ${borderClass} space-y-2`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-bold text-[#D97706]">9. NET 사본 비평 각주 ({SCHOLARLY_SOURCE_REGISTRY.netNotes.era})</span>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => handleInsertOrCopyCitation('netNotes', translatedMap[`n_${refLabel}`] || net.note)} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${subBg}`}>출처삽입</button>
                            <button type="button" onClick={() => handleToggleTranslate(`n_${refLabel}`, net.note)} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${amberPill}`}>
                              {translatingKey === `n_${refLabel}` ? '번역중...' : translatedMap[`n_${refLabel}`] ? '원문' : '번역'}
                            </button>
                          </div>
                        </div>
                        {sigla.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {sigla.map((sg) => <span key={sg.key} className={`px-2 py-0.5 rounded text-[10px] font-bold ${amberPill}`}>{sg.label}</span>)}
                          </div>
                        )}
                        <p className="text-[12.5px] font-bold">{decodeHtmlSafe(net.title)}</p>
                        <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{decodeHtmlSafe(translatedMap[`n_${refLabel}`] || net.note)}</p>
                      </div>
                    );
                  })()}

                  {easton && (
                    <div className={`p-3.5 rounded-xl border ${borderClass} space-y-1.5`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#2563EB]">10. 이스톤 백과사전 ({easton.word}) · {SCHOLARLY_SOURCE_REGISTRY.easton.era}</span>
                        <button type="button" onClick={() => handleToggleTranslate(`e_${refLabel}`, easton.definition)} className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${bluePill}`}>
                          {translatingKey === `e_${refLabel}` ? '번역중...' : translatedMap[`e_${refLabel}`] ? '원문' : '번역'}
                        </button>
                      </div>
                      <p className="text-[13px] leading-relaxed">{decodeHtmlSafe(translatedMap[`e_${refLabel}`] || easton.definition)}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'lexicon' && selectedWord && (
                <div className="space-y-3">
                  <div className={`p-3.5 rounded-xl border ${borderClass} space-y-2 text-[12.5px]`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#2563EB]">{selectedWord.lexicon?.sourceName || (isOT ? 'BDB Lexicon' : "Thayer's Lexicon")}</span>
                      <span className={`text-[11px] font-mono ${textSub}`}>{selectedWord.strongs}</span>
                    </div>
                    <div><b className={textSub}>어원:</b> {decodeHtmlSafe(selectedWord.lexicon?.etymology)}</div>
                    <div><b className={textSub}>기본 정의:</b> {decodeHtmlSafe(selectedWord.lexicon?.meaning)}</div>
                    <div><b className={textSub}>주요 용례:</b> {decodeHtmlSafe(selectedWord.lexicon?.usage)}</div>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${borderClass} space-y-2`}>
                    <span className="text-[12px] font-bold text-[#0D9488] block">나만의 원어 연구 메모 ({selectedWord.strongs})</span>
                    <input type="text" value={customTrans} onChange={(e) => setCustomTrans(e.target.value)} placeholder="나만의 한국어 대표 번역어" className={`w-full px-3 py-2 rounded-lg border ${borderClass} ${subBg} ${textMain} text-[13px] outline-none select-text`} />
                    <textarea rows={2} value={customMemo} onChange={(e) => setCustomMemo(e.target.value)} placeholder="이 어근에 대한 신학·묵상 메모를 저장하면 전 페이지에 공유됩니다." className={`w-full p-2.5 rounded-lg border ${borderClass} ${subBg} ${textMain} text-[13px] outline-none resize-none select-text`} />
                    <button type="button" onClick={handleSaveCustomNote} className="w-full py-2 rounded-lg bg-[#2563EB] text-white text-[12.5px] font-bold cursor-pointer">연구 메모 저장</button>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${borderClass} space-y-2`}>
                    <span className="text-[12px] font-bold text-[#D97706] block">성경 전권 용례 ({concordanceCount}회 출현)</span>
                    {Object.keys(concordanceDist).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(concordanceDist).map(([sec, cnt]) => (
                          <span key={sec} className={`px-2 py-0.5 rounded text-[10.5px] font-bold ${subBg}`}>{sec} <b className="text-[#2563EB]">{cnt}</b></span>
                        ))}
                      </div>
                    )}
                    {concordanceLoading ? (
                      <div className={`py-4 text-center text-[12px] ${textSub}`}>전권 용례 조회 중...</div>
                    ) : (
                      <div className="space-y-1 max-h-56 overflow-y-auto hide-scrollbar">
                        {concordanceList.map((item, idx) => (
                          <button key={idx} type="button" onClick={() => setNavState({ book: resolveCanonMeta(item.book).ko, chapter: Number(item.chapter) || 1, verse: Number(item.verse) || 1 })} className={`w-full p-2 rounded-lg border ${borderClass} ${subBg} flex items-center justify-between gap-2 cursor-pointer hover:border-[#2563EB]`}>
                            <span className="text-[12px] font-bold text-[#2563EB] shrink-0">{item.book} {item.chapter}:{item.verse}</span>
                            <span style={origStyle} className="text-[15px] font-bold truncate">{normalizeOriginalScript(item.original_word, isOT, 'vowels')}</span>
                            <span className={`text-[11.5px] ${textSub} truncate max-w-[110px]`}>{item.korean_trans}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {selectedWord && (
          <div className={`pt-3 mt-2 border-t ${borderClass} grid grid-cols-12 gap-1.5 shrink-0`}>
            <button type="button" onClick={() => handleSaveCard(selectedWord)} className="col-span-4 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-[12px] flex items-center justify-center gap-1 cursor-pointer">
              <BookmarkPlus className="w-4 h-4 shrink-0" /><span>원어카드 저장</span>
            </button>
            <button type="button" onClick={() => handleInsertWord(selectedWord)} className="col-span-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-[12px] flex items-center justify-center gap-1 cursor-pointer">
              <PenLine className="w-4 h-4 shrink-0" /><span>노트·카드 동시삽입</span>
            </button>
            <button type="button" onClick={() => speakOriginal(selectedWord.inflected, isOT)} className={`col-span-3 py-2.5 rounded-xl font-bold text-[12px] flex items-center justify-center gap-1 cursor-pointer ${subBg} ${textMain}`}>
              <Volume2 className="w-4 h-4 text-[#2563EB] shrink-0" /><span>발음</span>
            </button>
          </div>
        )}
      </div>

      {grammarWikiKey && (
        <GrammarWikiModal encyclopediaKey={grammarWikiKey} onClose={() => setGrammarWikiKey(null)} isDarkMode={isDark} />
      )}
    </div>
  );
}
