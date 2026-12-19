"use client";

import { useState } from "react";
import type { LearnLang } from "@/lib/languages";
import { addSentenceCard, correctionSource, hasSentenceCard, sentenceCardId, type Correction } from "@/lib/sentence-cards";

/** "Lưu để ôn": puts a corrected sentence (roleplay, writing) into the review deck. */
export default function SaveCorrection({ topicId, topic, correction, lang = "en" }: { topicId: string; topic: string; correction: Correction; lang?: LearnLang }) {
  const source = correctionSource(topicId, topic, correction, lang);
  const [saved, setSaved] = useState(() => hasSentenceCard(sentenceCardId(source.topicId, source.ruleId, source.sentence)));
  const [failed, setFailed] = useState(false);
  function save() {
    try {
      addSentenceCard(source);
      setSaved(true);
    } catch {
      setFailed(true); // storage full or blocked
    }
  }
  return (
    <button type="button" onClick={save} disabled={saved} className="chip mt-2">
      {saved ? "✓ Đã lưu để ôn" : failed ? "Không lưu được, thử lại" : "Lưu để ôn"}
    </button>
  );
}
