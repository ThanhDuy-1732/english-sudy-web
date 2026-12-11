"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import LinkList from "@/components/LinkList";
import Segmented from "@/components/Segmented";
import {
  CEFR_LEVELS, getPassedLevels, getStars, isCefrLevel, isDone, LEVEL_INFO, lessonsOf, nextLesson, ROADMAP, starText, type CefrLevel,
} from "@/lib/grammar-roadmap";

/** "Lộ trình CEFR": grammar lessons A1–C2, stars per lesson, a level test to skip a level. Nothing is locked. */
export default function GrammarRoadmapPage() {
  const [progress, setProgress] = useState<{ stars: Record<string, number>; passed: CefrLevel[] } | null>(null);
  const [level, setLevel] = useState<CefrLevel>("A1");

  useEffect(() => {
    const stars = getStars();
    const passed = getPassedLevels();
    setProgress({ stars, passed });
    const asked = new URLSearchParams(window.location.search).get("level");
    setLevel(isCefrLevel(asked) ? asked : nextLesson(stars, passed)?.level ?? "A1");
  }, []);

  if (!progress) return <main className="page"><p className="text-muted">Đang tải lộ trình…</p></main>;

  const { stars, passed } = progress;
  const lessons = lessonsOf(level);
  const done = lessons.filter((l) => isDone(l, stars, passed)).length;
  const totalDone = ROADMAP.filter((l) => isDone(l, stars, passed)).length;
  const next = nextLesson(stars, passed);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-8 lg:pt-12">
      <Link href="/grammar" className="back-link">← Ngữ pháp</Link>
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Lộ trình ngữ pháp CEFR</h1>
      <p className="page-lead">
        {ROADMAP.length} bài từ A1 tới C2, đã xong {totalDone}. Mỗi bài có lý thuyết và quiz ba mức: qua Dễ được 1★, Vừa 2★, Khó 3★.
      </p>

      {next && (
        <Link href={`/grammar/roadmap/${next.id}`} className="panel mt-6 block p-4 hover:border-primary">
          <span className="text-sm text-muted">Học tiếp · {next.level}</span>
          <span className="mt-0.5 block font-medium text-ink font-en">{next.title}</span>
        </Link>
      )}

      <div className="mt-6">
        <Segmented
          label="Bậc CEFR"
          value={level}
          onChange={setLevel}
          options={CEFR_LEVELS.map((l) => ({ value: l, label: l }))}
        />
      </div>

      <section className="mt-5">
        <h2 className="text-xl font-semibold text-ink">{level} · {LEVEL_INFO[level].name}</h2>
        <p className="mt-1 text-sm text-muted">{LEVEL_INFO[level].goal}</p>
        <p className="mt-1 text-sm text-muted">
          {done}/{lessons.length} bài đã xong{passed.includes(level) && " · Đã vượt bậc này"}
        </p>
        <Link href={`/grammar/quiz?level=${level}`} className="btn btn-secondary mt-3">
          Làm bài vượt cấp {level}
        </Link>
      </section>

      <LinkList
        items={lessons.map((lesson, i) => ({
          href: `/grammar/roadmap/${lesson.id}`,
          title: <><span className="tabular-nums text-muted">{String(i + 1).padStart(2, "0")} </span><span className="font-en">{lesson.title}</span></>,
          meta: lesson.id === next?.id ? `${lesson.group} · Học tiếp` : lesson.group,
          aside: (
            <span aria-label={`${stars[lesson.id] ?? 0} trên 3 sao`} className="tracking-widest text-warn">
              {starText(stars[lesson.id] ?? 0)}
            </span>
          ),
        }))}
      />
    </main>
  );
}
