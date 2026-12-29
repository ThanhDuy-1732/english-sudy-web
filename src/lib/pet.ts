// Mèo Cam, the pet that walks along the bottom of the app (components/PetCat.tsx): its switch, mood and lines.
import { localDateKey } from "./date";
import { readString } from "./safe-json";
import { getSessions, getSessionsForDate } from "./sessions";
import { getWordsForReview } from "./storage";
import { computeStreak, isStudySession } from "./streak";

const OFF_KEY = "petOff";
/** Fired on window when the switch in Settings changes. */
export const PET_EVENT = "pet-change";

export const isPetOn = () => readString(OFF_KEY) !== "1";

export function setPetOn(on: boolean): void {
  try {
    if (on) localStorage.removeItem(OFF_KEY);
    else localStorage.setItem(OFF_KEY, "1");
  } catch {
    // Storage blocked: the choice can't be kept.
  }
  window.dispatchEvent(new Event(PET_EVENT));
}

export interface PetStatus {
  /** A study session was finished today: the cat is awake. */
  studied: boolean;
  /** Words waiting for review. */
  due: number;
  streak: number;
}

export function petStatus(now = new Date()): PetStatus {
  try {
    return {
      studied: getSessionsForDate(localDateKey(now)).some(isStudySession),
      due: getWordsForReview().length,
      streak: computeStreak(getSessions(), now).currentStreak,
    };
  } catch {
    return { studied: false, due: 0, streak: 0 };
  }
}

/** What the cat says when touched. `pick` is a number in [0, 1), usually Math.random(). */
export function petLine({ studied, due, streak }: PetStatus, pick: number): string {
  const lines = [
    due > 0 && `Còn ${due} cây đang khát nè!`,
    streak > 1 && `Chuỗi ${streak} ngày rồi, giỏi ghê!`,
    studied ? "Hôm nay bạn học rồi, tuyệt!" : "Oáp… học vài phút với mình nhé?",
    "Meo~ gãi đầu mình đi!",
    "Mình thích khu vườn này lắm.",
  ].filter((line): line is string => Boolean(line));
  return lines[Math.floor(pick * lines.length)];
}

const CHEERS = ["Xong rồi! Bạn giỏi quá!", "Hoan hô! Meo meo!", "Tuyệt vời, nghỉ chút nha!"];
export const petCheer = (pick: number) => CHEERS[Math.floor(pick * CHEERS.length)];

/** Pages where the learner is concentrating (or the owner is working): the cat only drops by to cheer. */
const BUSY = /^\/(admin|review|pronounce|vocab|exam\/(drill|mock)|grammar\/quiz|write\/(task|custom|rewrite)|speak\/(ielts|roleplay|shadowing))(\/|$)/;
export const isBusyPath = (pathname: string) => BUSY.test(pathname);
