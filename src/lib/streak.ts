import { localDateKey } from "./date";
import type { LearningSession } from "./sessions";

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  activeDaysThisWeek: number;
}

/**
 * The one definition of studying, shared by streaks, /stats, /activity and the study reminder:
 * a finished session, except looking a word up or translating.
 */
export function isStudySession(session: LearningSession): boolean {
  return Boolean(session.finishedAt) && session.type !== "translation" && session.metadata?.source !== "lookup";
}

/** Local dates (YYYY-MM-DD) with at least one study session. */
function studyDates(sessions: LearningSession[]): Set<string> {
  return new Set(sessions.filter(isStudySession).map((s) => localDateKey(new Date(s.startedAt))));
}

/** Study days among the last `days` days, today included. */
export function countStudyDays(sessions: LearningSession[], days = 30, referenceDate = new Date()): number {
  const first = new Date(referenceDate);
  first.setDate(first.getDate() - (days - 1));
  const [from, to] = [localDateKey(first), localDateKey(referenceDate)];
  return [...studyDates(sessions)].filter((date) => date >= from && date <= to).length;
}

export function computeStreak(sessions: LearningSession[], referenceDate = new Date()): StreakInfo {
  const activeDates = studyDates(sessions);

  // Current streak — count backward from referenceDate; until today is over, a run ending yesterday still stands
  let currentStreak = 0;
  const cursor = new Date(referenceDate);
  cursor.setHours(12, 0, 0, 0);
  if (!activeDates.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (activeDates.has(localDateKey(cursor))) {
    currentStreak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest streak — sort and find longest consecutive run
  const sorted = Array.from(activeDates).sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const date of sorted) {
    if (prev) {
      const diff = (new Date(date).getTime() - new Date(prev).getTime()) / 86400000;
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
    prev = date;
  }

  // Active days this week (Mon–Sun of referenceDate's week)
  const weekStart = new Date(referenceDate);
  const day = weekStart.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  weekStart.setDate(weekStart.getDate() + mondayOffset);
  weekStart.setHours(0, 0, 0, 0);
  let activeDaysThisWeek = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    if (d > referenceDate) break;
    if (activeDates.has(localDateKey(d))) activeDaysThisWeek++;
  }

  return { currentStreak, longestStreak: longest, activeDaysThisWeek };
}
