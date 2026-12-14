"use client";

import { aiFetch } from "@/lib/ai-fetch";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Segmented from "@/components/Segmented";
import { useProvider } from "@/contexts/ProviderContext";
import { shrinkImage } from "@/lib/image-resize";
import { readGradeStream } from "@/lib/read-grade-stream";
import { cancelSession, finishSession, startSession } from "@/lib/sessions";
import { saveWriting, type WritingFeedbackShape } from "@/lib/write/writing-storage";

type Kind = "ielts_task2" | "ielts_task1";
const MIN_WORDS: Record<Kind, number> = { ielts_task2: 250, ielts_task1: 150 };
const DRAFT_KEY = "writingCustomDraft";

interface Draft { kind: Kind; prompt: string; chart: string; content: string }
const EMPTY: Draft = { kind: "ielts_task2", prompt: "", chart: "", content: "" };

const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** "Tự dán đề": the learner brings their own task and essay; Task 1 can add a photo of the chart, read by Gemini. */
export default function CustomWritingPage() {
  const router = useRouter();
  const canReadPhotos = useProvider().availableProviders.some((p) => p.id === "gemini");
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [ready, setReady] = useState(false);
  const [reading, setReading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (saved && typeof saved.content === "string") setDraft({ ...EMPTY, ...saved });
    } catch { /* no draft */ }
    setReady(true);
    sessionIdRef.current = startSession("writing", { taskId: "custom" });
    return () => {
      if (sessionIdRef.current) cancelSession(sessionIdRef.current);
      sessionIdRef.current = null;
    };
  }, []);

  function update(patch: Partial<Draft>) {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(next)); } catch { /* storage full */ }
      return next;
    });
  }

  async function readChart(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setError(null);
    try {
      const res = await aiFetch("/api/write/chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: await shrinkImage(file) }),
      });
      const data = (await res.json().catch(() => ({}))) as { chart?: string; error?: string };
      if (!res.ok || !data.chart) throw new Error(data.error ?? "Không đọc được biểu đồ lúc này. Vui lòng thử lại.");
      update({ chart: data.chart });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không đọc được biểu đồ lúc này. Vui lòng thử lại.");
    } finally {
      setReading(false);
    }
  }

  const words = countWords(draft.content);
  const isTask1 = draft.kind === "ielts_task1";
  const canSubmit = ready && !submitting && !reading && draft.prompt.trim().length > 0 && words >= 20;

  async function submit() {
    setSubmitting(true);
    setError(null);
    const prompt = draft.prompt.trim();
    const chartData = isTask1 && draft.chart.trim() ? draft.chart.trim() : undefined;
    try {
      const res = await aiFetch("/api/write/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: draft.kind, prompt, content: draft.content, chartData }),
      });
      if (!res.ok) throw new Error("grading failed");
      const feedback = await readGradeStream<WritingFeedbackShape>(res);
      if (!feedback.bands || !Array.isArray(feedback.annotations) || typeof feedback.overall !== "number") {
        throw new Error("invalid feedback");
      }
      const id = crypto.randomUUID();
      saveWriting({
        id,
        taskId: "custom",
        kind: draft.kind,
        prompt,
        chartData,
        content: draft.content,
        wordCount: feedback.wordCount ?? words,
        feedback,
        createdAt: new Date().toISOString(),
      });
      localStorage.removeItem(DRAFT_KEY);
      if (sessionIdRef.current) finishSession(sessionIdRef.current);
      sessionIdRef.current = null;
      router.push(`/write/result/${id}`);
    } catch {
      setError("Không thể chấm bài. Đề và bài viết vẫn được giữ để bạn thử lại.");
      setSubmitting(false);
    }
  }

  const field = "field w-full py-3";
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-8 lg:pt-12">
      <Link href="/write" className="back-link">← Luyện viết</Link>
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Chấm bài tự dán đề</h1>
      <p className="page-lead">Dán đề và bài bạn đã viết. AI chấm theo 4 tiêu chí, chỉ ra từng lỗi và đưa bài mẫu.</p>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-margin-soft p-3 text-margin">{error}</p>}

      <div className="mt-6 flex flex-col gap-4">
        <Segmented
          label="Dạng bài"
          value={draft.kind}
          onChange={(kind) => update({ kind: kind as Kind })}
          options={[{ value: "ielts_task2", label: "IELTS Task 2" }, { value: "ielts_task1", label: "IELTS Task 1" }]}
        />

        <label className="flex flex-col gap-1.5">
          <span className="text-sm text-muted">Đề bài</span>
          <textarea value={draft.prompt} onChange={(e) => update({ prompt: e.target.value })} rows={4} maxLength={2000}
            placeholder="Dán đề bài vào đây…" className={`${field} font-en`} />
        </label>

        {isTask1 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-muted">Số liệu biểu đồ (để AI đối chiếu số liệu trong bài)</span>
            {canReadPhotos && (
              <label className={`chip w-fit cursor-pointer ${reading ? "pointer-events-none opacity-40" : ""}`}>
                {reading ? "Đang đọc biểu đồ…" : "📷 Thêm ảnh biểu đồ"}
                <input type="file" accept="image/*" aria-label="Ảnh biểu đồ" className="sr-only" disabled={reading}
                  onChange={(e) => { void readChart(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            )}
            <textarea value={draft.chart} onChange={(e) => update({ chart: e.target.value })} rows={5} maxLength={4000}
              aria-label="Số liệu biểu đồ"
              placeholder={canReadPhotos ? "Thêm ảnh để AI tự đọc, hoặc gõ số liệu vào đây (có thể sửa lại)." : "Gõ số liệu của biểu đồ vào đây."}
              className={`${field} text-sm`} />
          </div>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-sm text-muted">Bài viết</span>
          <textarea value={draft.content} onChange={(e) => update({ content: e.target.value })} rows={14}
            placeholder="Dán bài viết của bạn vào đây…" className={`${field} font-en leading-relaxed`} />
        </label>

        <div className="flex items-center justify-between gap-3">
          <span className={`text-sm font-semibold ${words >= MIN_WORDS[draft.kind] ? "text-ok" : "text-margin"}`}>
            {words} / {MIN_WORDS[draft.kind]} từ
          </span>
          <button onClick={submit} disabled={!canSubmit}
            className="btn btn-primary">
            {submitting ? "Đang chấm…" : "Chấm bài"}
          </button>
        </div>
      </div>
    </main>
  );
}
