"use client";
import { aiFetch } from "@/lib/ai-fetch";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { startSession, finishSession } from "@/lib/sessions";
import { recordGrammarAttempt, getWeakSubRules } from "@/lib/grammar-progress";
import { getBookmarks } from "@/lib/grammar-bookmarks";
import { addMistake } from "@/lib/mistakes";
import { getAllGrammarTopics } from "@/lib/grammar-storage";
import {
  awardStars, DIFFICULTY_LABEL, DIFFICULTY_PARAM, getLessonTheory, lessonsOf, markLevelPassed, parseRoadmap, passed, starText,
  type Roadmap,
} from "@/lib/grammar-roadmap";

type QuizMode = "all" | "weak" | "bookmarks";
type Phase = "setup" | "quiz" | "done";

interface QuizItem {
  topicId: string;
  subRuleId: string;
  topicName: string;
  subRuleName: string;
  explanation?: string;
}

interface QuizQuestion extends QuizItem {
  question: { type: string; question: string; options?: string[]; answer: string };
}

interface QuizResult {
  question: QuizQuestion;
  userAnswer: string;
  correct: boolean;
}

const LESSON_QUESTIONS = 10;
const LEVEL_QUESTIONS = 15;

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function roadmapItems(roadmap: Roadmap): QuizItem[] {
  if (roadmap.kind === "level") {
    return shuffle(lessonsOf(roadmap.level)).slice(0, LEVEL_QUESTIONS)
      .map((l) => ({ topicId: l.id, subRuleId: l.id, topicName: `${l.title} (${l.level})`, subRuleName: l.title }));
  }
  const { lesson } = roadmap;
  const rules = getLessonTheory(lesson.id)?.rules ?? [];
  const pool = rules.length > 0 ? shuffle([...rules]) : [{ id: lesson.id, name: lesson.title, explanation: undefined }];
  // Cycle through the lesson's rules so every rule gets questions.
  return Array.from({ length: LESSON_QUESTIONS }, (_, i) => {
    const rule = pool[i % pool.length];
    return { topicId: lesson.id, subRuleId: rule.id, topicName: lesson.title, subRuleName: rule.name, explanation: rule.explanation };
  });
}

function selectItems(mode: QuizMode, count: number): QuizItem[] {
  const allTopics = getAllGrammarTopics();
  let pool: QuizItem[] = [];

  if (mode === "weak") {
    const weak = getWeakSubRules(70).slice(0, count * 2);
    pool = weak.map((w) => {
      const topic = allTopics.find((t) => t.id === w.topicId);
      const rule = topic?.rules?.find((r) => r.id === w.subRuleId);
      if (!topic || !rule) return null;
      return { topicId: w.topicId, subRuleId: w.subRuleId, topicName: topic.name, subRuleName: rule.name, explanation: rule.explanation };
    }).filter(Boolean) as QuizItem[];
  } else if (mode === "bookmarks") {
    const bm = getBookmarks();
    pool = bm.map((b) => {
      const topic = allTopics.find((t) => t.id === b.topicId);
      const rule = topic?.rules?.find((r) => r.id === b.subRuleId);
      if (!topic || !rule) return null;
      return { topicId: b.topicId, subRuleId: b.subRuleId, topicName: topic.name, subRuleName: rule.name, explanation: rule.explanation };
    }).filter(Boolean) as QuizItem[];
  } else {
    for (const topic of allTopics) {
      for (const rule of topic.rules ?? []) {
        pool.push({ topicId: topic.id, subRuleId: rule.id, topicName: topic.name, subRuleName: rule.name, explanation: rule.explanation });
      }
    }
  }

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export default function GrammarQuizPage() {
  const [phase, setPhase] = useState<Phase>("setup");
  // The learner's choice; a running quiz is pool.length long, which can be shorter.
  const [count, setCount] = useState(10);
  const [mode, setMode] = useState<QuizMode>("all");
  const [pool, setPool] = useState<QuizItem[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questionError, setQuestionError] = useState(false);
  const inflight = useRef(new Set<number>());
  const sessionId = useRef<string | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [outcome, setOutcome] = useState<{ passed: boolean; stars?: number } | null>(null);
  const [typed, setTyped] = useState("");
  // Read by fetchQuestion, which runs before a state update would be visible.
  const roadmapRef = useRef<Roadmap | null>(null);

  // Opened from the roadmap: skip the setup screen.
  useEffect(() => {
    const parsed = parseRoadmap(window.location.search);
    if (!parsed) return;
    roadmapRef.current = parsed;
    setRoadmap(parsed);
    void startQuiz(roadmapItems(parsed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchQuestion(item: QuizItem): Promise<QuizQuestion> {
    const res = await aiFetch("/api/grammar-exercise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: item.topicName,
        subRule: item.subRuleName,
        ...(roadmapRef.current?.kind === "lesson" && {
          level: roadmapRef.current.lesson.level,
          difficulty: DIFFICULTY_PARAM[roadmapRef.current.difficulty],
        }),
        ...(roadmapRef.current?.kind === "level" && { level: roadmapRef.current.level }),
      }),
    });
    if (!res.ok) throw new Error("invalid question");
    const q = await res.json() as { type: string; question: string; options?: string[]; answer: string };
    if (typeof q.question !== "string" || typeof q.answer !== "string") throw new Error("invalid question");
    return { ...item, question: q };
  }

  // Loads pool[index] into questions[index]; used for prefetching and as the fallback when a prefetch failed.
  function loadQuestion(index: number, items = pool) {
    if (!items[index] || inflight.current.has(index)) return;
    inflight.current.add(index);
    fetchQuestion(items[index])
      .then((q) => setQuestions((prev) => { const next = [...prev]; next[index] = q; return next; }))
      .catch(() => { if (index === current) setQuestionError(true); })
      .finally(() => inflight.current.delete(index));
  }

  // If the question on screen is missing (e.g. its prefetch failed), fetch it now.
  useEffect(() => {
    if (phase === "quiz" && !questions[current]) loadQuestion(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, current, questions]);

  async function startQuiz(preset?: QuizItem[]) {
    setError(null);
    setOutcome(null);
    const items = preset ?? selectItems(mode, count);
    if (items.length === 0) {
      setError(mode === "weak"
        ? "Chưa có điểm yếu: cần ít nhất 3 lượt trả lời cho cùng một quy tắc với độ chính xác dưới 70%. Hãy thử chế độ \"Tất cả\"."
        : mode === "bookmarks"
          ? "Bạn chưa lưu quy tắc nào. Hãy lưu quy tắc ở trang Ngữ pháp trước, hoặc thử chế độ \"Tất cả\"."
          : "Không đủ nội dung cho chế độ này. Hãy thử chế độ khác.");
      return;
    }
    setLoading(true);
    let first: QuizQuestion;
    try {
      first = await fetchQuestion(items[0]);
    } catch {
      setLoading(false);
      setError("Không thể tạo câu hỏi lúc này. Vui lòng thử lại.");
      return;
    }
    setQuestionError(false);
    inflight.current.clear();
    setPool(items);
    setQuestions([first]);
    sessionId.current = startSession("grammar");
    setPhase("quiz");
    setCurrent(0);
    setResults([]);
    setSelected(null);
    setTyped("");
    setLoading(false);
    // Prefetch next question in background
    if (items.length > 1) loadQuestion(1, items);
  }

  function handleAnswer(answer: string) {
    if (selected !== null) return;
    setSelected(answer);
    const q = questions[current];
    const correct = answer.trim().toLowerCase() === q.question.answer.trim().toLowerCase();
    recordGrammarAttempt({ topicId: q.topicId, subRuleId: q.subRuleId, correct });
    if (!correct) {
      addMistake({
        skill: "grammar",
        category: q.subRuleId,
        source: `grammar:${q.topicId}`,
        userAnswer: answer,
        correctAnswer: q.question.answer,
        explanation: `${q.topicName} — ${q.subRuleName}`,
      });
    }
    setResults((prev) => [...prev, { question: q, userAnswer: answer, correct }]);
  }

  async function handleNext() {
    const next = current + 1;
    if (next >= pool.length) {
      // handleAnswer already added the last answer to results.
      const correctCount = results.filter((r) => r.correct).length;
      if (sessionId.current) {
        finishSession(sessionId.current, { totalItems: results.length, correctItems: correctCount });
      }
      if (roadmap) {
        const ok = passed(correctCount, results.length);
        if (ok && roadmap.kind === "lesson") setOutcome({ passed: true, stars: awardStars(roadmap.lesson.id, roadmap.difficulty) });
        else {
          if (ok && roadmap.kind === "level") markLevelPassed(roadmap.level);
          setOutcome({ passed: ok });
        }
      }
      setPhase("done");
      return;
    }
    setSelected(null);
    setTyped("");
    setQuestionError(false);
    setCurrent(next);
    // Prefetch the question after next if not already loaded
    if (!questions[next + 1]) loadQuestion(next + 1);
  }

  if (phase === "setup" && roadmap) {
    return (
      <main className="page">
        {error ? (
          <>
            <p role="alert" className="mb-4">{error}</p>
            <button onClick={() => void startQuiz(roadmapItems(roadmap))} className="btn btn-primary">Thử lại</button>
          </>
        ) : <p className="text-center text-muted">Đang tạo câu hỏi…</p>}
      </main>
    );
  }

  if (phase === "setup") {
    return (
      <main className="page">
        <h1 className="page-title mb-6">Quiz Ngữ pháp</h1>
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-muted">Số câu</p>
            <div className="flex gap-2">
              {([5, 10, 20] as const).map((n) => (
                <button key={n} onClick={() => setCount(n)}
                  aria-pressed={count === n} className={`chip min-w-14 ${count === n ? "chip-on" : ""}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-muted">Chủ đề</p>
            <div className="flex gap-2 flex-wrap">
              {([["all", "Tất cả"], ["weak", "Điểm yếu"], ["bookmarks", "Đã lưu"]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setMode(v)}
                  aria-pressed={mode === v} className={`chip ${mode === v ? "chip-on" : ""}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-margin">{error}</p>}
          <button onClick={() => void startQuiz()} disabled={loading}
            className="btn btn-primary w-full">
            {loading ? "Đang tải..." : "Bắt đầu"}
          </button>
          <Link href="/grammar" className="back-link mt-2">← Quay lại ngữ pháp</Link>
        </div>
      </main>
    );
  }

  if (phase === "done") {
    const correct = results.filter((r) => r.correct).length;
    const worstCounts = results
      .filter((r) => !r.correct)
      .reduce<Record<string, string>>((acc, r) => {
        acc[r.question.subRuleId] = r.question.subRuleName;
        return acc;
      }, {});
    const topWeak = Object.keys(worstCounts)[0];
    return (
      <main className="page">
        <h1 className="page-title mb-2">Kết quả</h1>
        <p className="mb-1 font-display text-5xl font-extrabold tabular-nums text-primary-text">{correct}/{results.length}</p>
        <p className="mb-8 text-muted">{Math.round((correct / results.length) * 100)}% chính xác</p>
        {roadmap && outcome && (
          <RoadmapOutcome roadmap={roadmap} outcome={outcome} onRetry={() => void startQuiz(roadmapItems(roadmap))} />
        )}
        {!roadmap && topWeak && (
          <Link
            href={`/exam/drill/RC5?topic=${encodeURIComponent(worstCounts[topWeak])}&grammarSlug=${encodeURIComponent(topWeak)}`}
            className="btn mb-4 mt-2 bg-marker font-semibold text-deep hover:brightness-95">
            Luyện tiếp trong TOEIC RC5
          </Link>
        )}
        {!roadmap && <div className="flex gap-3">
          <button onClick={() => setPhase("setup")} className="btn btn-primary">Làm lại</button>
          <Link href="/grammar" className="btn btn-secondary">Quay lại</Link>
        </div>}
      </main>
    );
  }

  const currentQ = questions[current];
  if (!currentQ) {
    return questionError ? (
      <main className="page">
        <p role="alert" className="mb-4">Không thể tải câu hỏi. Vui lòng thử lại.</p>
        <button onClick={() => { setQuestionError(false); loadQuestion(current); }} className="btn btn-primary">Thử lại</button>
      </main>
    ) : <p className="p-4 text-center">Đang tải câu hỏi...</p>;
  }

  return (
    <main className="page">
      <div className="mb-4 flex justify-between gap-3 text-sm text-muted">
        <span>
          {roadmap?.kind === "lesson" && `${DIFFICULTY_LABEL[roadmap.difficulty]} · `}
          {roadmap?.kind === "level" ? `Kiểm tra ${roadmap.level} · ${currentQ.subRuleName}` : `${currentQ.topicName} — ${currentQ.subRuleName}`}
        </span>
        <span>{current + 1}/{pool.length}</span>
      </div>
      <p className="postcard mb-5 px-6 py-8 font-en text-xl leading-relaxed">{currentQ.question.question}</p>
      {!currentQ.question.options?.length ? (
        <form onSubmit={(e) => { e.preventDefault(); if (typed.trim()) handleAnswer(typed); }} className="flex gap-2">
          <input value={typed} onChange={(e) => setTyped(e.target.value)} disabled={selected !== null}
            aria-label="Câu trả lời" placeholder="Gõ từ còn thiếu…" autoFocus className="field min-w-0 flex-1 font-en" />
          <button type="submit" disabled={selected !== null || !typed.trim()} className="btn btn-primary">Kiểm tra</button>
        </form>
      ) : (
      <div className="space-y-2">
        {currentQ.question.options.map((opt) => {
          const isCorrect = opt === currentQ.question.answer;
          const isSelected = opt === selected;
          const cls = `choice font-en ${selected === null ? "" : isCorrect ? "choice-right" : isSelected ? "choice-wrong" : "choice-dim"}`;
          return (
            <button key={opt} onClick={() => handleAnswer(opt)} className={cls} disabled={selected !== null && !isCorrect && !isSelected}>
              {opt}
              {selected !== null && (isCorrect || isSelected) && (
                <span className="ml-2 font-sans text-sm font-semibold">{isCorrect ? "✓ Đáp án đúng" : "✗ Bạn chọn"}</span>
              )}
            </button>
          );
        })}
      </div>
      )}
      <div aria-live="polite" className="mt-4">
        {selected !== null && (
          <p className={`text-sm font-medium ${results[current]?.correct ? "text-ok" : "text-margin"}`}>
            {results[current]?.correct ? "Đúng!" : `Sai. Đáp án đúng: ${currentQ.question.answer}`}
            {currentQ.explanation && <span className="mt-1 block font-normal text-muted">{currentQ.explanation}</span>}
          </p>
        )}
      </div>
      {selected !== null && (
        <button onClick={handleNext} className="btn btn-primary mt-6 w-full">
          {current + 1 >= pool.length ? "Xem kết quả" : "Tiếp theo"}
        </button>
      )}
    </main>
  );
}

function RoadmapOutcome({ roadmap, outcome, onRetry }: { roadmap: Roadmap; outcome: { passed: boolean; stars?: number }; onRetry: () => void }) {
  const back = roadmap.kind === "lesson" ? `/grammar/roadmap/${roadmap.lesson.id}` : `/grammar/roadmap?level=${roadmap.level}`;
  const message = roadmap.kind === "lesson"
    ? outcome.passed
      ? `Qua mức ${DIFFICULTY_LABEL[roadmap.difficulty]}. Bài này có ${starText(outcome.stars ?? 0)}.`
      : `Chưa qua mức ${DIFFICULTY_LABEL[roadmap.difficulty]}: cần đúng từ 80%.`
    : outcome.passed
      ? `Đã vượt bậc ${roadmap.level}. Các bài của bậc này được tính là đã xong.`
      : `Chưa vượt bậc ${roadmap.level}: cần đúng từ 80%. Học tiếp các bài của bậc này nhé.`;
  return (
    <div className="mb-6">
      <p role="status" className={`mb-4 font-medium ${outcome.passed ? "text-ok" : "text-margin"}`}>{message}</p>
      <div className="flex flex-wrap gap-3">
        <button onClick={onRetry} className="btn btn-primary">Làm lại</button>
        <Link href={back} className="btn btn-secondary">{roadmap.kind === "lesson" ? "Về bài học" : "Về lộ trình"}</Link>
      </div>
    </div>
  );
}
