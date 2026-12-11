"use client";

import Flashcard from "./Flashcard";
import type { CefrLevel } from "@/lib/cefr";

interface FlashcardGridProps {
  words: Array<{ word: string; meaning: string; level?: CefrLevel }>;
  topic: string;
  onFlip?: () => void;
}

export default function FlashcardGrid({ words, topic, onFlip }: FlashcardGridProps) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {words.map(({ word, meaning, level }) => (
        <Flashcard key={word} word={word} meaning={meaning} topic={topic} level={level} onFlip={onFlip} />
      ))}
    </div>
  );
}
