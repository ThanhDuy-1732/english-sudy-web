"use client";

import Link from "next/link";
import RetentionNotice from "@/components/RetentionNotice";
import { useEffect, useState } from "react";
import Segmented from "@/components/Segmented";
import Plant, { STAGE_NAMES, growthStage } from "@/components/Plant";
import StageCensus from "@/components/StageCensus";
import { topicLabel } from "@/lib/topics";
import { CEFR_LEVELS } from "@/lib/cefr";
import { LANG_INFO, LEARN_LANGS, langOf, type LearnLang } from "@/lib/languages";
import {
  deleteLearnedWord,
  getLearnedWords,
  updateLearnedWord,
  type LearnedWord,
} from "@/lib/storage";
import { speakCode } from "@/lib/speech-voice";
import { useVoiceSettings } from "@/lib/useVoiceSettings";
import { useApiFetch } from "@/lib/useApiFetch";

export default function HistoryPage() {
  const [words, setWords] = useState<LearnedWord[]>([]);
  const [filter, setFilter] = useState("Tất cả");
  const [masteryFilter, setMasteryFilter] = useState<"all" | "weak">("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [langFilter, setLangFilter] = useState<"all" | LearnLang>("all");
  const [now, setNow] = useState(0);
  const { settings } = useVoiceSettings();
  const { fetchWithProvider } = useApiFetch();

  useEffect(() => {
    setWords(getLearnedWords());
    setNow(Date.now());
  }, []);

  function handleDelete(word: string, lang: LearnLang) {
    deleteLearnedWord(word, lang);
    const nextWords = words.filter((w) => !(w.word === word && langOf(w) === lang));
    setWords(nextWords);

    if (filter !== "Tất cả" && !nextWords.some((entry) => entry.topic === filter)) {
      setFilter("Tất cả");
    }
  }

  // Words saved without a transcription (older or AI-generated ones) get it on first listen, then keep it.
  async function listen(entry: LearnedWord) {
    const lang = langOf(entry);
    speakCode(entry.word, LANG_INFO[lang].voice, settings);
    if (entry.reading) return;
    try {
      const res = await fetchWithProvider("/api/pronounce", { text: entry.word, lang }, undefined, { auto: true });
      if (!res.ok) return;
      const { uk, us, reading } = (await res.json()) as { uk?: string; us?: string; reading?: string };
      const value = reading ?? (uk && us && uk !== us ? `UK ${uk} · US ${us}` : uk ?? us);
      if (!value || !updateLearnedWord(lang, entry.word, { reading: value })) return;
      setWords((current) => current.map((w) => (w.word === entry.word && langOf(w) === lang ? { ...w, reading: value } : w)));
    } catch {}
  }

  const topics = ["Tất cả", ...Array.from(new Set(words.map((word) => word.topic)))];
  const presentLangs = LEARN_LANGS.filter((lang) => words.some((word) => langOf(word) === lang));
  // Only levels some word has; words saved without a level show under "Tất cả" only.
  const presentLevels = CEFR_LEVELS.filter((level) => words.some((word) => word.level === level));
  // Deleting a level's last word drops its chip; fall back to every level instead of an empty list.
  const level = (presentLevels as string[]).includes(levelFilter) ? levelFilter : "all";
  const filtered = words
    .filter((word) => langFilter === "all" || langOf(word) === langFilter)
    .filter((word) => filter === "Tất cả" || word.topic === filter)
    .filter((word) => level === "all" || word.level === level)
    .filter((word) => masteryFilter === "all" || (word.mastery ?? 0) < 3);
  const isDue = (word: LearnedWord) => now > 0 && new Date(word.nextReviewAt ?? 0).getTime() <= now;
  const dueCount = words.filter(isDue).length;

  return (
    <main className="page-wide">
      <div className="mb-6">
        <h1 className="page-title">Vườn từ</h1>
        <p className="page-lead">Mọi từ bạn đã gieo. Ôn đúng hạn để cây lớn từ hạt đến hoa.</p>
        <RetentionNotice className="mt-4 max-w-2xl" />
      </div>

      <section aria-label="Tổng quan vườn" className="mb-6 rounded-3xl bg-gradient-to-b from-primary-soft/40 to-primary-soft px-4 pb-4 pt-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-ink"><span className="font-display text-2xl font-extrabold tabular-nums">{words.length}</span> từ đã lưu</p>
          {dueCount > 0 ? (
            <Link href="/review" className="btn bg-marker font-semibold text-deep hover:brightness-95">Tưới {dueCount} cây</Link>
          ) : (
            <p className="text-sm text-muted">Không có cây nào cần tưới</p>
          )}
        </div>
        <div className="mt-3"><StageCensus masteries={words.filter((w) => langFilter === "all" || langOf(w) === langFilter).map((w) => w.mastery)} /></div>
      </section>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        {presentLangs.length > 1 && (
          <Segmented
            label="Ngôn ngữ"
            value={langFilter}
            onChange={(value) => setLangFilter(value as "all" | LearnLang)}
            options={[{ value: "all", label: "Tất cả" }, ...presentLangs.map((lang) => ({ value: lang, label: LANG_INFO[lang].native }))]}
          />
        )}
        <Segmented label="Chủ đề" value={filter} onChange={setFilter} options={topics.map((topic) => ({ value: topic, label: topicLabel(topic) }))} />
        {presentLevels.length > 0 && (
          <Segmented
            label="Bậc"
            value={level}
            onChange={setLevelFilter}
            options={[{ value: "all", label: "Mọi bậc" }, ...presentLevels.map((level) => ({ value: level, label: level }))]}
          />
        )}
        <button
          type="button"
          onClick={() => setMasteryFilter((current) => (current === "all" ? "weak" : "all"))}
          aria-pressed={masteryFilter === "weak"}
          className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
            masteryFilter === "weak" ? "border-primary bg-primary-soft text-primary-text" : "border-rule bg-card text-muted hover:border-primary hover:text-ink"
          }`}
        >
          Chỉ từ chưa thuộc
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="text-muted">Chưa có từ nào được lưu.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {filtered.map((entry) => {
            const stage = growthStage(entry.mastery);
            const due = isDue(entry);
            return (
              <li key={`${langOf(entry)}:${entry.word}`} className="panel flex items-start gap-3 p-4">
                <div className="flex w-14 shrink-0 flex-col items-center">
                  <Plant stage={stage} size={52} label={`Giai đoạn ${STAGE_NAMES[stage]} (${stage}/5)`} />
                  <span className="text-xs text-muted">{STAGE_NAMES[stage]}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words [overflow-wrap:anywhere]">
                    {langOf(entry) !== "en" && <span className="mr-1.5 text-xs font-semibold text-muted">{LANG_INFO[langOf(entry)].short}</span>}
                    <span lang={LANG_INFO[langOf(entry)].htmlLang} className={`${langOf(entry) === "en" ? "font-en" : "font-sans"} text-lg font-semibold text-ink`}>{entry.word}</span>{" "}
                    {entry.reading && <span className={`mr-1 text-sm text-muted ${langOf(entry) === "en" ? "font-en" : ""}`}>{entry.reading}</span>}
                    <span className="text-muted">- {entry.meaning}</span>
                  </p>
                  {entry.example && <p lang={LANG_INFO[langOf(entry)].htmlLang} className={`mt-1 break-words ${langOf(entry) === "en" ? "font-en italic" : "font-sans"} text-sm text-ink/80 [overflow-wrap:anywhere]`}>{entry.example}</p>}
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 break-words text-xs text-muted [overflow-wrap:anywhere]">
                    {due && <span className="rounded-full bg-marker px-2 py-0.5 font-semibold text-deep">Cần tưới</span>}
                    {entry.level && <span className="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary-text">{entry.level}</span>}
                    {topicLabel(entry.topic)} · {new Date(entry.learnedAt).toLocaleDateString("vi-VN")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => listen(entry)}
                  aria-label={`Nghe ${entry.word}`}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm transition-colors hover:bg-primary-soft"
                >
                  🔊
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.word, langOf(entry))}
                  aria-label={langOf(entry) === "en" ? `Xóa ${entry.word}` : `Xóa ${entry.word} (${LANG_INFO[langOf(entry)].label})`}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium text-margin transition-colors hover:bg-margin-soft"
                >
                  Xóa
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
