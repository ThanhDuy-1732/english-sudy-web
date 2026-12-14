"use client";

import { aiFetch } from "@/lib/ai-fetch";
import { useEffect, useState } from "react";
import Link from "next/link";
import GrammarContent from "@/components/GrammarContent";
import GrammarSidebar from "@/components/GrammarSidebar";
import { STATIC_GRAMMAR_TOPICS, type GrammarTopic } from "@/lib/grammar-data";
import { findGrammarTopicForRequest, getUserGrammarTopics, saveUserGrammarTopic } from "@/lib/grammar-storage";
import { getTopicProgress } from "@/lib/grammar-progress";
import { isBookmarked, toggleBookmark } from "@/lib/grammar-bookmarks";

export default function GrammarPage() {
  const [userTopics, setUserTopics] = useState<GrammarTopic[]>([]);
  const [selectedId, setSelectedId] = useState(STATIC_GRAMMAR_TOPICS[0].id);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");
  const [topicAccuracy, setTopicAccuracy] = useState<Record<string, number>>({});

  useEffect(() => {
    setUserTopics(getUserGrammarTopics());
    // Compute per-topic accuracy from grammar progress
    const allTopics = [...STATIC_GRAMMAR_TOPICS, ...getUserGrammarTopics()];
    const acc: Record<string, number> = {};
    for (const t of allTopics) {
      const prog = getTopicProgress(t.id);
      if (prog.length > 0) {
        acc[t.id] = Math.round(prog.reduce((s, p) => s + p.accuracy, 0) / prog.length);
      }
    }
    setTopicAccuracy(acc);
  }, []);

  const allTopics = [...STATIC_GRAMMAR_TOPICS, ...userTopics];
  const selectedTopic = allTopics.find((topic) => topic.id === selectedId) ?? allTopics[0];

  async function handleAddTopic(request: string) {
    const existing = findGrammarTopicForRequest(request);
    if (existing) {
      setError("");
      setSelectedId(existing.id);
      return;
    }
    setIsAdding(true);
    setError("");
    try {
      const response = await aiFetch("/api/grammar-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request }),
      });
      if (!response.ok) throw new Error("Failed to generate grammar topic");
      const topic = (await response.json()) as GrammarTopic;
      const normalizedTopic = {
        ...topic,
        isUserGenerated: true,
        request: request.trim(),
        createdAt: topic.createdAt ?? new Date().toISOString(),
      };
      saveUserGrammarTopic(normalizedTopic);
      setUserTopics(getUserGrammarTopics());
      setSelectedId(normalizedTopic.id);
    } catch {
      setError("Không thể tạo chủ đề lúc này. Vui lòng thử lại.");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <main className="page-wide">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Ngữ pháp</h1>
          <p className="page-lead">Chọn một chủ điểm, đọc công thức và ví dụ, rồi làm bài tập ngay bên dưới.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/grammar/roadmap" className="btn btn-primary">Lộ trình CEFR</Link>
          <Link href="/grammar/quiz" className="btn btn-secondary">Quiz Ngữ pháp</Link>
        </div>
      </div>
      <div className="mb-4 md:hidden">
        <select
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          className="min-h-11 w-full rounded-2xl bg-ink/5 px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-1 focus:ring-purple-400"
        >
          {allTopics.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="mb-4 rounded-2xl border border-margin/30 bg-margin-soft px-4 py-3 text-sm text-margin">
          {error}
        </p>
      )}

      <div className="flex min-w-0 flex-col gap-6 md:flex-row md:items-start">
        <div className="hidden md:block">
          <GrammarSidebar
            topics={allTopics}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onAddTopic={(request) => void handleAddTopic(request)}
            isAdding={isAdding}
            topicAccuracy={topicAccuracy}
          />
        </div>

        <div className="min-w-0 flex-1">
          <GrammarContent topic={selectedTopic} />
        </div>
      </div>

      <div className="mt-6 md:hidden">
        <div className="rounded-2xl border border-rule bg-ink/5 p-4">
          <p className="mb-2 text-sm font-medium text-ink">Thêm chủ đề ngữ pháp</p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const formData = new FormData(event.currentTarget);
              const request = (formData.get("request") as string | null)?.trim();
              if (!request) return;
              void handleAddTopic(request);
              event.currentTarget.reset();
            }}
            className="flex min-w-0 gap-2"
          >
            <input
              name="request"
              type="text"
              placeholder="Nhập chủ đề mới..."
              disabled={isAdding}
              className="min-h-11 min-w-0 flex-1 rounded-2xl bg-ink/5 px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-purple-400 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isAdding}
              className="btn btn-primary min-h-10 px-4 text-sm"
            >
              {isAdding ? "..." : "+"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
