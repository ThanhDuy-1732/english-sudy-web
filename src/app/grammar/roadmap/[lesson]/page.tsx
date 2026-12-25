"use client";

import { aiFetch } from "@/lib/ai-fetch";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import GrammarContent from "@/components/GrammarContent";
import { cancelSession, finishSession, startSession } from "@/lib/sessions";
import type { GrammarTopic } from "@/lib/grammar-data";
import {
  DIFFICULTY_LABEL, findLesson, getLessonTheory, getStars, lessonsOf, saveLessonTheory, starText, theoryRequest,
  toLessonTheory, type Difficulty,
} from "@/lib/grammar-roadmap";

/** Seconds with the theory on screen before opening a lesson counts as studying it. */
const READ_SECONDS = 60;

/** One roadmap lesson: AI-written theory (generated on first open, then kept on the device) and the three quiz levels. */
export default function RoadmapLessonPage() {
  const { lesson: lessonId } = useParams<{ lesson: string }>();
  const lesson = findLesson(lessonId);
  const [theory, setTheory] = useState<GrammarTopic | null>(null);
  const [stars, setStars] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!lesson) return;
    setError(false);
    setLoading(true);
    const cached = getLessonTheory(lesson.id);
    if (cached) {
      setTheory(cached);
      setLoading(false);
      return;
    }
    try {
      const res = await aiFetch("/api/grammar-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: theoryRequest(lesson) }),
      });
      const topic = res.ok ? toLessonTheory(lesson, await res.json()) : null;
      if (!topic) throw new Error("no theory");
      saveLessonTheory(topic);
      setTheory(topic);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [lesson]);

  useEffect(() => {
    if (!lesson) return;
    setStars(getStars()[lesson.id] ?? 0);
    void load();
  }, [lesson, load]);

  useEffect(() => {
    if (!theory) return;
    const session = startSession("grammar", { source: "roadmap", lessonId: theory.id });
    let seconds = 0;
    const timer = setInterval(() => {
      if (document.hidden || ++seconds < READ_SECONDS) return;
      clearInterval(timer);
      finishSession(session);
    }, 1000);
    return () => {
      clearInterval(timer);
      if (seconds < READ_SECONDS) cancelSession(session);
    };
  }, [theory]);

  if (!lesson) {
    return (
      <main className="page">
        <p className="mb-4">Không tìm thấy bài học này.</p>
        <Link href="/grammar/roadmap" className="btn btn-primary">Về lộ trình</Link>
      </main>
    );
  }

  const siblings = lessonsOf(lesson.level);
  const index = siblings.findIndex((l) => l.id === lesson.id);
  const prev = siblings[index - 1];
  const next = siblings[index + 1];

  return (
    <main className="page-wide">
      <Link href={`/grammar/roadmap?level=${lesson.level}`} className="back-link">← Lộ trình {lesson.level}</Link>
      <p className="text-sm text-muted">{lesson.level} · {lesson.group} · Bài {index + 1}/{siblings.length}</p>
      <h1 className="page-title font-en">{lesson.title}</h1>
      <p className="mt-1 text-warn" aria-label={`${stars} trên 3 sao`}>{starText(stars)}</p>

      <section className="panel mt-5 p-4">
        <h2 className="font-semibold text-ink">Bài kiểm tra</h2>
        <p className="mt-0.5 text-sm text-muted">10 câu mỗi mức, đúng từ 80% là qua.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {([1, 2, 3] as Difficulty[]).map((d) => (
            <Link key={d} href={`/grammar/quiz?lesson=${lesson.id}&d=${d}`}
              className={`chip ${stars >= d ? "chip-on" : ""}`}>
              {DIFFICULTY_LABEL[d]} {"★".repeat(d)}{stars >= d && " ✓"}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-6" aria-busy={loading}>
        {loading && <p className="text-muted">AI đang viết lý thuyết cho bài này…</p>}
        {error && (
          <div role="alert" className="rounded-2xl bg-margin-soft p-4 text-margin">
            <p>Không tạo được lý thuyết lúc này.</p>
            <button onClick={() => void load()} className="btn btn-secondary mt-3">Thử lại</button>
          </div>
        )}
        {theory && <GrammarContent key={theory.id} topic={theory} />}
      </section>

      <nav className="mt-8 flex justify-between gap-3 text-sm">
        {prev ? <Link href={`/grammar/roadmap/${prev.id}`} className="back-link">← {prev.title}</Link> : <span />}
        {next && <Link href={`/grammar/roadmap/${next.id}`} className="back-link text-right">{next.title} →</Link>}
      </nav>
    </main>
  );
}
