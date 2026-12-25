"use client";

import { readString } from "@/lib/safe-json";
import Plant from "@/components/Plant";
import { useEffect, useRef, useState } from "react";
import { localDateKey } from "@/lib/date";
import FlashcardGrid from "@/components/FlashcardGrid";
import TopicSelector from "@/components/TopicSelector";
import { topicLabel } from "@/lib/topics";
import QuizMode from "@/components/QuizMode";
import ReadingMode from "@/components/ReadingMode";
import { getDailyChallenge, setDailyComplete } from "@/lib/daily-challenge";
import { getSessions, logActivity } from "@/lib/sessions";
import { computeStreak } from "@/lib/streak";
import { reveal } from "@/lib/reveal";
import { useApiFetch } from "@/lib/useApiFetch";
import { WordBankPanel } from "@/components/WordBankPanel";
import {
  addBankWords,
  addConcepts,
  countBank,
  countConcepts,
  getUnseen,
  getUnseenConcepts,
  isEnglishOnly,
  markBankWordsSeen,
  markConceptsSeen,
  pickExcludeSample,
  takeUnseen,
  type Concept,
  emptyBatchMessage,
} from "@/lib/word-bank";
import ConceptCard from "@/components/ConceptCard";
import Segmented from "@/components/Segmented";
import { CEFR_LEVELS, isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { roadmapLevel } from "@/lib/grammar-roadmap";
import { useLearningLanguages } from "@/lib/useLearningLanguages";
import { LANG_INFO, type LearnLang } from "@/lib/languages";

interface Word {
  word: string;
  meaning: string;
  level?: CefrLevel;
}

interface ReadingData {
  passage: string;
  questions: { question: string; options: string[]; answer: string }[];
  lang?: LearnLang;
  words?: string[];
  translation?: string;
}

function parseReadingData(payload: unknown): ReadingData | null {
  if (!payload || typeof payload !== "object") return null;
  const candidate = payload as Partial<ReadingData>;
  if (typeof candidate.passage !== "string" || !Array.isArray(candidate.questions)) return null;
  const questions = candidate.questions.filter((question): question is ReadingData["questions"][number] => Boolean(question) && typeof question === "object" && typeof question.question === "string" && Array.isArray(question.options) && question.options.every((option) => typeof option === "string") && typeof question.answer === "string");
  return questions.length > 0 ? { passage: candidate.passage, questions } : null;
}

// The cards on screen. Their words are already marked seen in the bank, so losing them on navigation lost them for good.
const CARDS_KEY = "currentCards";
type SavedCards = { langs: string; topic: string; words: Word[]; concepts: Concept[]; level?: CefrLevel };
const LEVEL_KEY = "wordLevel";
// The same count /today and the reminder show.
const studyStreak = () => computeStreak(getSessions()).currentStreak;
const LEVEL_OPTIONS = [{ value: "", label: "Mọi bậc" }, ...CEFR_LEVELS.map((l) => ({ value: l, label: l }))] as const;

function loadCards(): SavedCards | null {
  try {
    const saved = JSON.parse(localStorage.getItem(CARDS_KEY) ?? "null");
    return saved && Array.isArray(saved.words) && Array.isArray(saved.concepts) && typeof saved.topic === "string" ? saved : null;
  } catch {
    return null;
  }
}

function saveCards(cards: SavedCards | null) {
  try {
    if (cards) localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
    else localStorage.removeItem(CARDS_KEY);
  } catch {
    // Storage blocked: the cards simply are not kept across pages.
  }
}

export default function HomePage() {
  const { fetchWithProvider } = useApiFetch();
  const [topic, setTopic] = useState("Daily Communication");
  const [words, setWords] = useState<Word[]>([]);
  // CEFR level for new English words; undefined = any level (as before levels existed).
  const [level, setLevel] = useState<CefrLevel | undefined>(undefined);
  // The level reached in the grammar roadmap, offered while new words are of any level.
  const [grammarLevel, setGrammarLevel] = useState<CefrLevel | null>(null);
  const [langs] = useLearningLanguages();
  const multi = !isEnglishOnly(langs);
  // Several languages: one card per meaning, a word per language.
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const cardCount = multi ? concepts.length : words.length;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flippedCount, setFlippedCount] = useState(0);
  const [quizOpen, setQuizOpen] = useState(false);
  const [readingData, setReadingData] = useState<ReadingData | null>(null);
  const [readingLoading, setReadingLoading] = useState(false);
  const [dailyCompleted, setDailyCompleted] = useState(false);
  const [streak, setStreak] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const cardsRef = useRef<HTMLElement>(null);
  // Set by the generate button only, so restored cards do not scroll the page.
  const scrollPending = useRef(false);
  useEffect(() => {
    if (!scrollPending.current || (!loading && cardCount === 0)) return;
    reveal(cardsRef.current);
    if (!loading) scrollPending.current = false;
  }, [loading, cardCount]);
  const progress = cardCount > 0 ? Math.round((flippedCount / cardCount) * 100) : 0;

  useEffect(() => {
    const stored = readString(LEVEL_KEY);
    if (isCefrLevel(stored)) setLevel(stored);
    setGrammarLevel(roadmapLevel());
  }, []);

  useEffect(() => {
    const challenge = getDailyChallenge();
    setDailyCompleted(Boolean(challenge?.completed));
    setStreak(studyStreak());
  }, []);

  // Restore the cards shown for these languages; a different set of languages makes them stale.
  useEffect(() => {
    const saved = loadCards();
    if (saved && saved.langs === langs.join(",")) {
      setTopic(saved.topic);
      setLevel(saved.level);
      setWords(saved.words);
      setConcepts(saved.concepts);
    } else {
      setWords([]);
      setConcepts([]);
    }
    setFlippedCount(0);
  }, [langs]);

  function showWords(next: Word[]) {
    setWords(next);
    saveCards({ langs: langs.join(","), topic, words: next, concepts: [], ...(level ? { level } : {}) });
  }

  function showConcepts(next: Concept[]) {
    setConcepts(next);
    saveCards({ langs: langs.join(","), topic, words: [], concepts: next });
  }

  async function generateConcepts() {
    const ready = getUnseenConcepts(topic, langs, 5);
    if (ready.length === 5) {
      markConceptsSeen(ready);
      showConcepts(ready);
      return;
    }
    setLoading(true);
    const controller = (abortRef.current = new AbortController());
    try {
      const res = await fetchWithProvider("/api/generate-words", {
        topic,
        langs,
        exclude: Object.fromEntries(langs.map((lang) => [lang, pickExcludeSample(topic, 200, lang)])),
        count: 20,
        knownCount: countConcepts(topic, langs),
      }, { signal: controller.signal });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { concepts?: Omit<Concept, "conceptId">[] };
      const received = Array.isArray(data.concepts) ? data.concepts : [];
      const { persisted } = addConcepts(topic, received);
      const picked = getUnseenConcepts(topic, langs, 5);
      if (picked.length === 0) {
        setError(emptyBatchMessage(received.length, persisted));
        return;
      }
      markConceptsSeen(picked);
      showConcepts(picked);
    } catch {
      if (!controller.signal.aborted) setError("Không thể sinh từ mới lúc này. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    setError(null);
    setWords([]);
    setConcepts([]);
    setFlippedCount(0);
    setQuizOpen(false);
    setReadingData(null);
    scrollPending.current = true;
    if (multi) return generateConcepts();

    // Peek first: taking words here would mark them seen and then lose them when the
    // fallback below only shows the freshly generated batch.
    const ready = getUnseen(topic, 5, "en", level);
    if (ready.length === 5) {
      markBankWordsSeen(ready.map((entry) => entry.word));
      showWords(ready.map(({ word, meaning, level: l }) => ({ word, meaning, ...(l ? { level: l } : {}) })));
      return;
    }

    setLoading(true);
    const controller = (abortRef.current = new AbortController());
    try {
      const res = await fetchWithProvider("/api/generate-words", {
        topic,
        exclude: pickExcludeSample(topic),
        count: 20,
        knownCount: countBank(topic),
        ...(level ? { level } : {}),
      }, { signal: controller.signal });

      if (!res.ok) {
        throw new Error("Không thể sinh từ mới lúc này.");
      }

      const data = (await res.json()) as Word[];
      const received = Array.isArray(data) ? data : [];
      const { persisted } = addBankWords(
        received.map((entry) => ({ ...entry, topic, createdAt: new Date().toISOString(), ...(level ? { level } : {}) }))
      );

      const picked = takeUnseen(topic, 5, level);
      if (picked.length === 0) {
        setError(emptyBatchMessage(received.length, persisted));
        return;
      }
      showWords(picked.map(({ word, meaning, level: l }) => ({ word, meaning, ...(l ? { level: l } : {}) })));
    } catch {
      if (!controller.signal.aborted) setError("Không thể sinh từ mới lúc này. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  function handleLevelChange(next: string) {
    const chosen = isCefrLevel(next) ? next : undefined;
    setLevel(chosen);
    try {
      if (chosen) localStorage.setItem(LEVEL_KEY, chosen);
      else localStorage.removeItem(LEVEL_KEY);
    } catch { /* storage blocked */ }
    clearCards();
  }

  function handleTopicChange(nextTopic: string) {
    setTopic(nextTopic);
    clearCards();
  }

  function clearCards() {
    saveCards(null);
    setWords([]);
    setConcepts([]);
    setError(null);
    setFlippedCount(0);
    setQuizOpen(false);
    setReadingData(null);
  }

  // Several languages: the reading passage is in one chosen language, made from that language's words on screen.
  const conceptWords = (lang: LearnLang) => concepts.flatMap((concept) => (concept.words[lang] ? [concept.words[lang]!.word] : []));

  async function handleReadingMode(lang: LearnLang = "en") {
    const list = multi ? conceptWords(lang) : words.map((word) => word.word);
    if (list.length === 0 || readingLoading) return;
    setReadingLoading(true);
    try {
      const response = await fetchWithProvider("/api/generate-reading", { words: list, ...(lang === "en" ? {} : { lang }) });
      if (!response.ok) throw new Error();
      const payload = (await response.json()) as { translation?: unknown };
      const parsed = parseReadingData(payload);
      if (!parsed) throw new Error();
      setReadingData({ ...parsed, lang, words: list, translation: typeof payload.translation === "string" ? payload.translation : undefined });
    } catch {
      setError("Không thể tạo bài đọc lúc này. Vui lòng thử lại.");
    } finally { setReadingLoading(false); }
  }

  function completeDailyChallenge() {
    if (cardCount === 0 || flippedCount < cardCount || dailyCompleted) return;
    const wordList = multi ? concepts.flatMap((concept) => Object.values(concept.words).map((item) => item!.word)) : words.map((w) => w.word);
    setDailyComplete(wordList);
    setDailyCompleted(true);
    logActivity("vocabulary", "daily-challenge");
    setStreak(studyStreak());
  }

  const challengeLabel = dailyCompleted
    ? "Đã hoàn thành hôm nay"
    : cardCount > 0 && flippedCount < cardCount
      ? `Lật thêm ${cardCount - flippedCount} thẻ để hoàn thành`
      : "Hoàn thành thử thách";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-8 lg:pt-12">
      <header className="max-w-2xl">
        <h1 className="page-title">Gieo từ mới</h1>
        <p className="page-lead">Chọn một chủ đề, hoặc Ngẫu nhiên để trộn từ nhiều chủ đề, rồi gieo 5 từ. Lật từng bưu thiếp để xem nghĩa và câu ví dụ, rồi gieo những từ muốn giữ vào vườn để ôn.</p>
      </header>

      <section aria-label="Chọn chủ đề" className="mt-8 flex flex-col items-start gap-4">
        <TopicSelector value={topic} onChange={handleTopicChange} />
        {!multi && <Segmented label="Bậc CEFR" value={level ?? ""} onChange={handleLevelChange} options={LEVEL_OPTIONS} />}
        {!multi && !level && grammarLevel && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            Bạn đang học ngữ pháp bậc {grammarLevel}.
            <button type="button" className="chip" onClick={() => handleLevelChange(grammarLevel)}>
              Học từ bậc {grammarLevel}
            </button>
          </p>
        )}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="btn btn-primary min-h-12 px-7 text-base disabled:cursor-wait"
        >
          {loading ? "Đang sinh từ..." : "Gieo 5 từ mới"}
        </button>
        <p role="status" className="sr-only">{!loading && cardCount > 0 ? `Đã có ${cardCount} thẻ` : ""}</p>
      </section>

      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-margin/30 bg-margin/10 px-4 py-3 text-sm text-ink">
          {error}
        </p>
      )}

      <WordBankPanel topic={topic} langs={langs} level={multi ? undefined : level} />

      <section aria-label="Thử thách hằng ngày" className="panel mt-6 flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
        <p className="shrink-0 text-sm text-muted">
          Chuỗi ngày tưới vườn <span className="ml-1 rounded-full bg-marker px-2.5 py-0.5 font-display text-lg font-bold tabular-nums text-deep">{streak}</span>
        </p>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-rule" role="progressbar" aria-label="Thẻ đã lật" aria-valuemin={0} aria-valuemax={cardCount || 5} aria-valuenow={flippedCount}>
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
          <span className="shrink-0 text-sm tabular-nums text-muted">{Math.min(flippedCount, cardCount)}/{cardCount || 5} thẻ</span>
        </div>
        <button
          type="button"
          onClick={completeDailyChallenge}
          disabled={!cardCount || flippedCount < cardCount || dailyCompleted}
          className="btn btn-secondary shrink-0 text-sm disabled:opacity-100 disabled:text-muted"
        >
          {challengeLabel}
        </button>
      </section>

      <section ref={cardsRef} aria-label="Thẻ từ" className="mt-10 scroll-mt-20">
        {loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="postcard h-80 animate-pulse" />
            ))}
            <p className="sr-only">Đang chuẩn bị bộ từ mới...</p>
            <button type="button" onClick={() => abortRef.current?.abort()} className="btn btn-secondary col-span-full justify-self-start">Huỷ</button>
          </div>
        )}

        {!loading && cardCount === 0 && (
          <div className="postcard relative max-w-xl px-6 pb-7 pt-5">
            <span className="stamp absolute right-4 top-4 h-[5.25rem] w-[4.5rem]"><span><Plant stage={0} size={40} />hạt</span></span>
            <p className="pr-20 text-sm text-muted">{topicLabel(topic)}{level && !multi ? ` · ${level}` : ""}</p>
            <p className="mt-10 font-en text-2xl font-semibold text-ink">Chưa có bưu thiếp nào.</p>
            <p className="mt-2 text-base leading-7 text-muted">Bấm <strong className="font-semibold text-ink">Gieo 5 từ mới</strong> để nhận 5 từ cho chủ đề này. Mỗi bưu thiếp có nghĩa tiếng Việt, câu ví dụ, và bài luyện viết câu, điền từ, nghe chép.</p>
          </div>
        )}

        {multi && concepts.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {concepts.map((concept) => (
              <ConceptCard key={concept.conceptId} concept={concept} langs={langs} topic={topic} onFlip={() => setFlippedCount((c) => c + 1)} />
            ))}
          </div>
        )}
        {multi && concepts.length > 0 && flippedCount >= 3 && (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setQuizOpen(true)} className="btn btn-primary">Kiểm tra kiến thức</button>
            <span className="text-sm text-muted">Đọc hiểu:</span>
            {langs.map((lang) => (
              <button key={lang} type="button" onClick={() => handleReadingMode(lang)} disabled={readingLoading} className="chip">
                <span lang={LANG_INFO[lang].htmlLang}>{LANG_INFO[lang].native}</span>
              </button>
            ))}
            {readingLoading && <span className="text-sm text-muted">Đang tạo bài đọc...</span>}
          </div>
        )}
        {multi && quizOpen && (
          <QuizMode
            words={concepts.flatMap((concept) => (Object.entries(concept.words) as [LearnLang, { word: string }][]).map(([lang, item]) => ({ word: item.word, meaning: concept.meaning, lang })))}
            onClose={() => setQuizOpen(false)}
          />
        )}

        {!multi && words.length > 0 && (
          <>
            {level && <p className="mb-3 text-sm text-muted">{topicLabel(topic)} · Bậc {level}</p>}
            <FlashcardGrid words={words} topic={topic} onFlip={() => setFlippedCount((c) => c + 1)} />
            {flippedCount >= 3 && (
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setQuizOpen(true)}
                  className="min-h-11 rounded-xl bg-primary px-6 font-medium text-white transition-colors hover:bg-primary-strong"
                >
                  Kiểm tra kiến thức
                </button>
                <button
                  type="button"
                  onClick={() => handleReadingMode()}
                  disabled={readingLoading}
                  className="min-h-11 rounded-xl border border-rule bg-card px-6 font-medium text-ink transition-colors hover:border-primary disabled:opacity-50"
                >
                  {readingLoading ? "Đang tạo bài đọc..." : "Đọc hiểu"}
                </button>
              </div>
            )}
            {quizOpen && (
              <QuizMode
                words={words.map((w) => ({ word: w.word, meaning: w.meaning }))}
                onClose={() => setQuizOpen(false)}
              />
            )}
          </>
        )}
        {readingData && <ReadingMode passage={readingData.passage} questions={readingData.questions} highlightWords={readingData.words ?? words.map((word) => word.word)} lang={readingData.lang} translation={readingData.translation} onClose={() => setReadingData(null)} />}
      </section>
    </main>
  );
}
