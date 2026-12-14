"use client";

import { reveal } from "@/lib/reveal";
import { topicLabel } from "@/lib/topics";
import type { CefrLevel } from "@/lib/cefr";
import { LANG_INFO, langOf, type LearnLang } from "@/lib/languages";
import { useEffect, useRef, useState, useMemo } from "react";
import { getProfile } from "@/lib/profile";
import { logActivity } from "@/lib/sessions";
import { saveLearnedWord, reviewWord, getLearnedWords, type LearnedWord } from "@/lib/storage";
import { fsrs, fsrsStateOf, stabilityToMastery } from "@/lib/srs";
import Plant, { STAGE_NAMES, growthStage } from "./Plant";
import { useApiFetch } from "@/lib/useApiFetch";
import PronunciationButton from "./PronunciationButton";
import WritingChallenge from "./WritingChallenge";
import FillBlank from "./FillBlank";
import DictationMode from "./DictationMode";

type CardMode = "study" | "write" | "fill" | "dictation";

interface FlashcardProps {
  word: string;
  meaning: string;
  topic: string;
  initialExample?: string;
  initialSynonymData?: { synonyms: string[]; antonyms: string[] };
  isReviewMode?: boolean;
  lang?: LearnLang;
  reading?: string;
  /** CEFR level the word was generated for; saved with it. */
  level?: CefrLevel;
  onReviewed?: (quality: 0 | 3 | 4 | 5) => void;
  onFlip?: () => void;
  /** Keyboard shortcuts for the active review card: Space/Enter flips, 1–4 grade (Quên, Khó, Được, Dễ). */
  shortcuts?: boolean;
  /** The saved word, in review mode: shows its growth stage and previews each grade (next stage, days until next review). */
  learned?: LearnedWord;
}


export default function Flashcard({
  word,
  meaning,
  topic,
  initialExample,
  initialSynonymData,
  isReviewMode,
  onReviewed,
  onFlip,
  shortcuts = false,
  learned,
  lang = "en",
  reading,
  level,
}: FlashcardProps) {
  const english = lang === "en";
  // Only non-English requests name the language, so English requests stay exactly as before.
  const langBody = english ? {} : { lang };
  // The same meaning saved in other languages (generated together), shown as a hint on the back.
  const conceptId = learned?.conceptId;
  const siblings = useMemo(
    () => (conceptId ? getLearnedWords().filter((w) => w.conceptId === conceptId && langOf(w) !== lang) : []),
    [conceptId, lang]
  );
  const stage = growthStage(learned?.mastery);
  // What each grade would do, computed with the same FSRS step the review uses.
  const preview = (quality: 0 | 3 | 4 | 5) => {
    if (!learned) return null;
    const next = fsrs(fsrsStateOf(learned), quality);
    return { stage: STAGE_NAMES[growthStage(stabilityToMastery(next.stability))], days: next.intervalDays };
  };
  const { fetchWithProvider } = useApiFetch();
  const [flipped, setFlipped] = useState(false);
  const hasFlippedOnce = useRef(false);
  const [example, setExample] = useState<string | null>(initialExample ?? null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [synonymData, setSynonymData] = useState<{
    synonyms: string[];
    antonyms: string[];
  } | null>(initialSynonymData ?? null);
  const [mode, setMode] = useState<CardMode>("study");
  const [exampleExtra, setExampleExtra] = useState<{ reading?: string; translation?: string } | null>(null);
  const [fillSentence, setFillSentence] = useState<string | null>(null);
  const [fillExtra, setFillExtra] = useState<{ reading?: string; translation?: string }>({});
  const [fillLoading, setFillLoading] = useState(false);

  async function handleFlip() {
    if (!flipped && !loading) {
      const needsSentence = !example;
      const needsSynonyms = !synonymData;

      if (!needsSentence && !needsSynonyms) {
        setFlipped(true);
        if (!hasFlippedOnce.current) {
          hasFlippedOnce.current = true;
          onFlip?.();
        }
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const requests: Promise<Response>[] = [];
        if (needsSentence) requests.push(fetchWithProvider("/api/generate-sentence", { word, ...langBody }));
        if (needsSynonyms) requests.push(fetchWithProvider("/api/generate-synonyms", { word, ...langBody }));
        const results = await Promise.allSettled(requests);
        let requestIndex = 0;

        if (needsSentence) {
          const sentenceResult = results[requestIndex++];
          if (sentenceResult?.status === "rejected" || !sentenceResult?.value.ok) throw new Error();
          const data = (await sentenceResult.value.json()) as { sentence: string; reading?: string; translation?: string };
          setExample(data.sentence);
          if (!english) setExampleExtra({ reading: data.reading, translation: data.translation });
        }
        if (needsSynonyms) {
          const synonymsResult = results[requestIndex++];
          if (synonymsResult?.status === "fulfilled" && synonymsResult.value.ok) {
            const synData = (await synonymsResult.value.json()) as {
            synonyms: string[];
            antonyms: string[];
            };
            setSynonymData(synData);
          }
        }
        setFlipped(true);
        if (!hasFlippedOnce.current) {
          hasFlippedOnce.current = true;
          onFlip?.();
        }
      } catch {
        setError("Không thể tạo câu ví dụ.");
      } finally {
        setLoading(false);
      }
    } else if (!loading) {
      setFlipped((current) => !current);
    }
  }

  async function loadFillSentence() {
    if (fillSentence || fillLoading) return;
    setFillLoading(true);
    try {
      const response = await fetchWithProvider("/api/generate-fillblank", { word, ...langBody });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { sentence: string; reading?: string; translation?: string };
      setFillSentence(data.sentence);
      setFillExtra({ reading: data.reading, translation: data.translation });
    } catch {
      setError("Không thể tạo bài điền từ.");
    } finally { setFillLoading(false); }
  }

  function selectMode(nextMode: CardMode) {
    setMode(nextMode);
    if (nextMode === "fill") void loadFillSentence();
  }

  function handleSave(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (!example) return;
    const didSave = saveLearnedWord({
      word,
      meaning,
      example,
      topic,
      learnedAt: new Date().toISOString(),
      synonyms: synonymData?.synonyms,
      antonyms: synonymData?.antonyms,
      ...(english ? {} : { lang, ...(reading ? { reading } : {}) }),
      ...(english && level ? { level } : {}),
    });
    if (didSave) {
      setSaved(true);
      logActivity("vocabulary", "flashcards");
    }
  }

  function grade(quality: 0 | 3 | 4 | 5) {
    reviewWord(word, quality, undefined, lang);
    onReviewed?.(quality);
  }

  const cardRef = useRef<HTMLDivElement>(null);
  // The grading row sits at the bottom of the card: bring the whole card on screen once it is turned.
  useEffect(() => {
    if (flipped && isReviewMode) reveal(cardRef.current, "nearest");
  }, [flipped, isReviewMode]);

  const flipRef = useRef(handleFlip);
  flipRef.current = handleFlip;
  const gradeRef = useRef(grade);
  gradeRef.current = grade;

  useEffect(() => {
    if (!shortcuts || !getProfile().shortcutsEnabled) return;
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // Typing, or a focused control that already reacts to Space/Enter.
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, button, a, [contenteditable='true']")) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        void flipRef.current();
        return;
      }
      const quality = ({ "1": 0, "2": 3, "3": 4, "4": 5 } as const)[event.key as "1" | "2" | "3" | "4"];
      if (quality !== undefined && flipped) {
        event.preventDefault();
        gradeRef.current(quality);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcuts, flipped]);

  return (
    <div ref={cardRef} className={`relative [perspective:1000px] ${isReviewMode ? "h-[28rem] scroll-mb-28 scroll-mt-20 sm:h-[26rem]" : "h-80"} ${shortcuts ? "rounded-2xl ring-2 ring-primary/60 ring-offset-4 ring-offset-paper" : ""}`}>
      {/* Pronunciation button floats on the front face, outside the front <button> to avoid nesting buttons */}
      {!flipped && !loading && (
        <div className="absolute bottom-4 right-4 z-10">
          <PronunciationButton word={word} lang={lang} />
        </div>
      )}

      <div
        className={`relative h-full w-full text-left transition-transform duration-500 [transform-style:preserve-3d] ${
          flipped ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {/* Front face */}
        <button
          type="button"
          aria-label={`Xem nghĩa của ${word}`}
          aria-busy={loading}
          aria-hidden={flipped}
          tabIndex={flipped ? -1 : 0}
          onClick={handleFlip}
          disabled={loading}
          className="postcard absolute inset-0 flex h-full w-full flex-col px-5 pb-5 pt-4 text-left transition-transform [backface-visibility:hidden] hover:-translate-y-0.5 disabled:cursor-wait"
        >
          <span className="pr-20 text-sm text-muted">{topicLabel(topic)}</span>
          <span className="stamp absolute right-3 top-3 h-[5.25rem] w-[4.5rem]"><span><Plant stage={stage} size={40} />{STAGE_NAMES[stage].toLowerCase()}</span></span>
          <span lang={loading ? undefined : LANG_INFO[lang].htmlLang} className={`mt-auto break-words ${english ? "font-en" : "font-sans"} ${/* ~23px per letter at 40px; the narrowest card leaves ~166px for the word */ word.length > 12 ? "text-[1.25rem]" : word.length > 9 ? "text-[1.5rem]" : word.length > 7 ? "text-[1.875rem]" : "text-[2.5rem]"} font-semibold leading-tight tracking-tight text-ink [overflow-wrap:anywhere]`}>
            {loading ? <span className="text-xl font-normal text-muted">Đang tạo câu ví dụ...</span> : word}
          </span>
          {!loading && reading && <span className="mt-0.5 text-base text-muted">{reading}</span>}
          {!loading && <span className="mb-auto mt-1 text-sm font-medium text-primary-text">Chạm để lật thẻ</span>}
          {error && (
            <span className="mt-3 text-center text-sm text-margin" role="alert">
              {error}
            </span>
          )}
        </button>

        {/* Back face */}
        <div
          aria-hidden={!flipped}
          className="postcard absolute inset-0 flex flex-col gap-2 overflow-y-auto px-4 pb-4 pt-3 text-left [backface-visibility:hidden] [transform:rotateY(180deg)]"
        >
          <div className="flex shrink-0 items-center"><div role="group" aria-label="Cách học thẻ này" className="flex w-full gap-0.5 rounded-full bg-paper p-1" onClick={(event) => event.stopPropagation()}>
            {(["study", "write", "fill", "dictation"] as CardMode[]).map((cardMode) => (
              <button key={cardMode} type="button" onClick={() => selectMode(cardMode)} aria-pressed={mode === cardMode} className={`min-h-9 flex-1 rounded-full px-1 text-xs font-medium transition-colors ${mode === cardMode ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                {cardMode === "study" ? "Nghĩa" : cardMode === "write" ? "Viết câu" : cardMode === "fill" ? "Điền từ" : "Nghe"}
              </button>
            ))}
          </div></div>
          {mode === "study" && <div className="px-1">
            <p lang={LANG_INFO[lang].htmlLang} className={`break-words ${english ? "font-en" : "font-sans"} text-2xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]`}>{word}</p>
            {reading && <p className="text-sm text-muted">{reading}</p>}
            <p className="mt-1 break-words text-lg font-semibold text-primary-text [overflow-wrap:anywhere]">{meaning}</p>
            {example && <p lang={LANG_INFO[lang].htmlLang} className={`mt-1 break-words ${english ? "font-en italic" : "font-sans"} text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]`}>{example}</p>}
            {exampleExtra?.reading && <p className="text-sm text-muted">{exampleExtra.reading}</p>}
            {exampleExtra?.translation && <p className="text-sm text-muted">{exampleExtra.translation}</p>}
            {siblings.length > 0 && (
              <p className="mt-1 text-sm text-muted">
                Cũng là:{" "}
                {siblings.map((w, i) => (
                  <span key={`${langOf(w)}:${w.word}`}>{i > 0 && " · "}{LANG_INFO[langOf(w)].short} <span lang={LANG_INFO[langOf(w)].htmlLang} className="font-medium text-ink">{w.word}</span></span>
                ))}
              </p>
            )}
            {synonymData && <div className="text-sm leading-7 text-muted">{synonymData.synonyms.length > 0 && <p><span className="font-medium text-ink">Đồng nghĩa</span>{" "}<span lang={LANG_INFO[lang].htmlLang} className={lang === "en" ? "font-en" : "font-sans"}>{synonymData.synonyms.join(", ")}</span></p>}{synonymData.antonyms.length > 0 && <p><span className="font-medium text-ink">Trái nghĩa</span>{" "}<span lang={LANG_INFO[lang].htmlLang} className={lang === "en" ? "font-en" : "font-sans"}>{synonymData.antonyms.join(", ")}</span></p>}</div>}
          </div>}
          {mode === "write" && <WritingChallenge word={word} lang={lang} />}
          {mode === "fill" && (fillSentence ? <FillBlank word={word} sentence={fillSentence} lang={lang} reading={fillExtra.reading} translation={fillExtra.translation} wordReading={reading} /> : <p className="text-sm text-muted">{fillLoading ? "Đang tạo câu điền từ..." : "Chưa có câu điền từ."}</p>)}
          {mode === "dictation" && (example ? <DictationMode sentence={example} lang={lang} /> : <p className="text-sm text-muted">Đang tạo câu ví dụ...</p>)}
          <div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              tabIndex={flipped ? 0 : -1}
              onClick={handleFlip}
              className="inline-flex min-h-11 items-center rounded-full px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              Lật lại
            </button>
            {example && !isReviewMode && (
              <button
                type="button"
                tabIndex={flipped ? 0 : -1}
                onClick={handleSave}
                disabled={saved || !example}
                className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-strong disabled:bg-rule disabled:text-muted"
              >
                {saved ? "Đã gieo" : "Gieo vào vườn"}
              </button>
            )}
          </div>
          {isReviewMode && (
            <div className="grid w-full grid-cols-4 gap-1.5">
              {(
                [
                  { label: "Quên", key: "1", quality: 0, cls: "bg-margin-soft text-ink hover:bg-margin/20" },
                  { label: "Khó", key: "2", quality: 3, cls: "bg-warn-soft text-ink hover:bg-warn/20" },
                  { label: "Được", key: "3", quality: 4, cls: "bg-primary-soft text-ink hover:bg-primary/20" },
                  { label: "Dễ", key: "4", quality: 5, cls: "bg-ok-soft text-ink hover:bg-ok/20" },
                ] as const
              ).map(({ label, key, quality, cls }) => (
                <button
                  key={quality}
                  type="button"
                  tabIndex={flipped ? 0 : -1}
                  onClick={(e) => {
                    e.stopPropagation();
                    grade(quality);
                  }}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-2xl px-1 py-1.5 text-sm font-semibold leading-tight ${cls}`}
                >
                  <span>
                    {label}
                    {shortcuts && <kbd aria-hidden="true" className="ml-1 hidden rounded-full border border-ink/20 px-1 text-[10px] font-normal text-muted sm:inline">{key}</kbd>}
                  </span>
                  {preview(quality) && (
                    <span aria-hidden="true" className="mt-0.5 text-[11px] font-normal text-muted">
                      {preview(quality)!.stage.toLowerCase()}, {preview(quality)!.days === 1 ? "mai" : `${preview(quality)!.days} ngày`}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
