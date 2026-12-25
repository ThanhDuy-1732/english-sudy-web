"use client";

import RetentionNotice from "@/components/RetentionNotice";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSessions, type LearningActivityType, type LearningSession } from "@/lib/sessions";
import { countStudyDays } from "@/lib/streak";

const labels: Record<LearningActivityType, string> = {
  vocabulary: "Từ vựng",
  review: "Ôn tập",
  grammar: "Ngữ pháp",
  exam: "Luyện thi",
  speaking: "Luyện nói",
  writing: "Luyện viết",
  translation: "Dịch",
};

const badgeColors: Record<LearningActivityType, string> = {
  vocabulary: "bg-primary-soft text-primary-text",
  review: "bg-ok-soft text-ok",
  grammar: "bg-ink/5 text-ink",
  exam: "bg-margin-soft text-margin",
  speaking: "bg-soil/15 text-ink",
  writing: "bg-warn-soft text-warn",
  translation: "bg-primary-soft text-primary-text",
};

function localDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function duration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return remainder ? `${minutes}m ${remainder}s` : `${minutes}m`;
}

export default function ActivityPage() {
  const [groups, setGroups] = useState<[string, LearningSession[]][] | null>(null);
  const [studyDays, setStudyDays] = useState(0);

  useEffect(() => {
    const byDate = new Map<string, LearningSession[]>();
    for (const session of getSessions().filter((entry) => entry.finishedAt)) {
      const date = localDate(session.startedAt);
      if (!byDate.has(date)) byDate.set(date, []);
      byDate.get(date)!.push(session);
    }
    setStudyDays(countStudyDays(getSessions(), 30));
    setGroups(Array.from(byDate.entries()).sort(([a], [b]) => b.localeCompare(a)));
  }, []);

  // null until localStorage is read: the server HTML must not claim there is no activity.
  if (groups === null) return <main className="page"><p className="text-center text-sm text-muted" role="status">Đang tải hoạt động…</p></main>;

  if (groups.length === 0) {
    return (
      <main className="page">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="page-title mb-3">Chưa có hoạt động</h1>
          <p className="mb-8 text-muted">Bắt đầu học để xem lịch sử tại đây.</p>
          <Link href="/" className="btn btn-primary">
            Bắt đầu học
          </Link>
        </div>
      </main>
    );
  }

  const today = localDate(new Date().toISOString());

  return (
    <main className="page">
      <div className="mx-auto max-w-2xl">
        <h1 className="page-title">Hoạt động</h1>
        <p className="page-lead">{studyDays} ngày học trong 30 ngày qua. Ngày chỉ tra từ hoặc dịch không tính.</p>
        <RetentionNotice className="mb-8 mt-4" />
        <div className="space-y-6">
          {groups.map(([date, sessions]) => (
            <section key={date} className="panel p-5">
              <h2 className="mb-3 text-sm font-semibold text-muted">
                {date === today ? "Hôm nay" : new Date(`${date}T12:00:00`).toLocaleDateString("vi-VN", {
                  weekday: "long", day: "numeric", month: "long",
                })}
                <span className="ml-2 font-normal">({sessions.length} phiên)</span>
              </h2>
              <ul>
                {sessions.map((session) => {
                  const accuracy = session.totalItems && session.correctItems !== undefined
                    ? Math.round(session.correctItems / session.totalItems * 100)
                    : null;
                  return (
                    <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-rule py-3 last:border-0">
                      <div className="flex items-center gap-3">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badgeColors[session.type]}`}>
                          {labels[session.type]}
                        </span>
                        <span className="text-sm text-muted">
                          {new Date(session.startedAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        {accuracy !== null && <span className="text-muted">{accuracy}%</span>}
                        {session.totalItems !== undefined && <span className="text-muted">{session.totalItems} mục</span>}
                        <span className="font-medium">{duration(session.durationSeconds)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
