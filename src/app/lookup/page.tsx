"use client";

import { readString } from "@/lib/safe-json";
import { aiFetch } from "@/lib/ai-fetch";
import { useEffect, useState, useRef } from "react";
import Segmented from "@/components/Segmented";
import { logActivity } from "@/lib/sessions";
import { speakCode } from "@/lib/speech-voice";
import { saveLearnedWord } from "@/lib/storage";
import { useVoiceSettings } from "@/lib/useVoiceSettings";
import { isCefrLevel } from "@/lib/cefr";
import {
  findLookup, getLookupHistory, LOOKUP_MODES, MAX_WORD_CHARS, MODE_INFO, saveLookup,
  type LookupEntry, type LookupMode, type LookupResult,
} from "@/lib/word-lookup";

const MODE_KEY = "lookupMode";
const TOPIC: Record<LookupMode, string> = { ielts: "IELTS", toeic: "TOEIC", speaking: "Daily Communication" };

/** "Tra từ": a word explained for IELTS, TOEIC or everyday speech, with IPA and example sentences. */
export default function LookupPage() {
  const { settings } = useVoiceSettings();
  const [mode, setMode] = useState<LookupMode>("ielts");
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ mode: LookupMode; data: LookupResult } | null>(null);
  const [history, setHistory] = useState<LookupEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<"new" | "exists" | null>(null);

  useEffect(() => {
    const stored = readString(MODE_KEY);
    if (stored && (LOOKUP_MODES as readonly string[]).includes(stored)) setMode(stored as LookupMode);
    setHistory(getLookupHistory());
  }, []);

  function chooseMode(next: LookupMode) {
    setMode(next);
    try { localStorage.setItem(MODE_KEY, next); } catch { /* storage blocked */ }
    // Same word, new angle.
    if (result) void lookup(result.data.word, next);
  }

  const abortRef = useRef<AbortController | null>(null);

  async function lookup(word: string, m = mode) {
    const text = word.trim();
    if (!text || loading) return;
    setQuery(text);
    setError(null);
    setSaved(null);
    const cached = findLookup(m, text);
    if (cached) {
      setResult({ mode: m, data: cached.result });
      return;
    }
    setLoading(true);
    const controller = (abortRef.current = new AbortController());
    try {
      const res = await aiFetch("/api/lookup", {
        signal: controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: text, mode: m }),
      });
      const data = (await res.json().catch(() => ({}))) as LookupResult & { error?: string };
      if (!res.ok || !data.meaning) throw new Error(data.error ?? "Không tra được lúc này. Vui lòng thử lại.");
      saveLookup(m, text, data);
      if (data.word.toLowerCase() !== text.toLowerCase()) saveLookup(m, data.word, data);
      setHistory(getLookupHistory());
      setResult({ mode: m, data });
      logActivity("vocabulary", "lookup");
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Không tra được lúc này. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  const say = (text: string, voice = "en-US") => speakCode(text, voice, settings);

  function save(data: LookupResult, m: LookupMode) {
    const added = saveLearnedWord({
      word: data.word,
      meaning: data.meaning,
      example: data.usages[0]?.example ?? "",
      topic: TOPIC[m],
      learnedAt: new Date().toISOString(),
      ...(data.ipa.us || data.ipa.uk ? { reading: data.ipa.uk ?? data.ipa.us } : {}),
      // The model's level, kept only when it is one CEFR level (not "B2–C1" or free text).
      ...(isCefrLevel(data.level) ? { level: data.level } : {}),
    });
    setSaved(added ? "new" : "exists");
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-8 lg:pt-12">
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Tra từ</h1>
      <p className="page-lead">{MODE_INFO[mode].lead}</p>

      <div className="mt-6 flex flex-col gap-3">
        <Segmented
          label="Tra theo"
          value={mode}
          onChange={chooseMode}
          options={LOOKUP_MODES.map((m) => ({ value: m, label: MODE_INFO[m].label }))}
        />
        <form onSubmit={(e) => { e.preventDefault(); void lookup(query); }} className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={MAX_WORD_CHARS}
            aria-label="Từ cần tra"
            placeholder="Gõ một từ tiếng Anh, ví dụ: significant"
            autoCapitalize="off"
            className="field min-w-0 flex-1 font-en"
          />
          <button type="submit" disabled={loading || !query.trim()} className="btn btn-primary">
            {loading ? "Đang tra…" : "Tra"}
          </button>
          {loading && <button type="button" onClick={() => abortRef.current?.abort()} className="btn btn-secondary">Huỷ</button>}
        </form>
      </div>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-margin-soft p-3 text-margin">{error}</p>}

      {result && !loading && (
        <ResultView
          data={result.data}
          mode={result.mode}
          saved={saved}
          onSay={say}
          onSave={() => save(result.data, result.mode)}
          onLookup={(w) => void lookup(w, result.mode)}
        />
      )}

      {history.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-medium text-muted">Đã tra gần đây</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {history.map((entry) => (
              <button key={entry.id} type="button" className="chip"
                onClick={() => { setMode(entry.mode); void lookup(entry.result.word, entry.mode); }}>
                <span className="font-en">{entry.result.word}</span>
                <span className="ml-1.5 text-xs text-muted">{MODE_INFO[entry.mode].label}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function ResultView({ data, mode, saved, onSay, onSave, onLookup }: {
  data: LookupResult;
  mode: LookupMode;
  saved: "new" | "exists" | null;
  onSay: (text: string, voice?: string) => void;
  onSave: () => void;
  onLookup: (word: string) => void;
}) {
  const speakBtn = (text: string, label: string, voice?: string) => (
    <button type="button" onClick={() => onSay(text, voice)} aria-label={label}
      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full text-primary-text hover:bg-primary-soft">
      🔊
    </button>
  );

  return (
    <article className="mt-6 space-y-6" aria-live="polite">
      <header className="panel p-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="font-en text-3xl font-semibold text-ink">{data.word}</h2>
          {data.partOfSpeech && <span className="text-sm italic text-muted">{data.partOfSpeech}</span>}
          {data.level && <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-text">{data.level}</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          {data.ipa.uk && <span className="inline-flex items-center gap-1">🇬🇧 <span className="font-en">{data.ipa.uk}</span>{speakBtn(data.word, "Nghe giọng Anh", "en-GB")}</span>}
          {data.ipa.us && <span className="inline-flex items-center gap-1">🇺🇸 <span className="font-en">{data.ipa.us}</span>{speakBtn(data.word, "Nghe giọng Mỹ", "en-US")}</span>}
        </div>
        <p className="mt-3 text-lg text-ink">{data.meaning}</p>
        <button type="button" onClick={onSave} disabled={saved !== null} className="btn btn-secondary mt-4">
          {saved === "new" ? "Đã gieo vào vườn" : saved === "exists" ? "Đã có trong vườn" : "Gieo vào vườn"}
        </button>
      </header>

      <section>
        <h3 className="mb-3 font-semibold text-ink">Cách dùng · {MODE_INFO[mode].label}</h3>
        <ul className="space-y-3">
          {data.usages.map((u, i) => (
            <li key={i} className="rounded-xl border border-rule bg-card p-4">
              {u.context && <p className="text-xs font-semibold uppercase tracking-wide text-primary-text">{u.context}</p>}
              {u.note && <p className="mt-1 text-sm text-muted">{u.note}</p>}
              <p className="mt-2 flex items-start gap-1 font-en text-[15px] leading-7 text-ink">
                <span className="flex-1">{u.example}</span>
                {speakBtn(u.example, `Nghe câu: ${u.example}`)}
              </p>
              {u.translation && <p className="text-sm text-muted">{u.translation}</p>}
            </li>
          ))}
        </ul>
      </section>

      {data.wordFamily.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-ink">Họ từ</h3>
          <ul className="flex flex-wrap gap-2">
            {data.wordFamily.map((f) => (
              <li key={`${f.form}-${f.pos}`} className="rounded-xl border border-rule bg-card px-3 py-2 text-sm">
                <span className="font-en text-ink">{f.form}</span> <span className="italic text-muted">{f.pos}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.collocations.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-ink">Cụm từ hay đi kèm</h3>
          <ul className="flex flex-wrap gap-2">
            {data.collocations.map((c) => (
              <li key={c} className="rounded-full bg-ink/5 px-3 py-1.5 font-en text-sm text-ink">{c}</li>
            ))}
          </ul>
        </section>
      )}

      {data.mistakes.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-ink">Lỗi hay gặp</h3>
          <ul className="space-y-2">
            {data.mistakes.map((m) => (
              <li key={m.wrong} className="rounded-xl border border-rule bg-card p-3 text-sm">
                <p className="font-en"><span className="text-margin line-through">{m.wrong}</span> → <span className="text-ok">{m.right}</span></p>
                {m.note && <p className="mt-1 text-muted">{m.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.synonyms.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-ink">Từ gần nghĩa</h3>
          <div className="flex flex-wrap gap-2">
            {data.synonyms.map((s) => (
              <button key={s} type="button" onClick={() => onLookup(s)} className="chip font-en">{s}</button>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
