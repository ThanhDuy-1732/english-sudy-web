import { track as trackAnalytics } from "./analytics";
import { track } from "./track";

export type LearningActivityType =
  | "vocabulary" | "review" | "grammar" | "exam" | "speaking" | "writing" | "translation";

export interface LearningSession {
  id: string;
  type: LearningActivityType;
  startedAt: string;
  finishedAt?: string;
  durationSeconds: number;
  totalItems?: number;
  correctItems?: number;
  metadata?: Record<string, unknown>;
  /** Saved by saveProgress and not closed by finishSession yet; finishedAt is then the time of the last item. */
  inProgress?: true;
}

const KEY = "learningSessions";
/** Fired on window when finishSession closes a session. */
export const STUDY_FINISHED_EVENT = "study-finished";
const CAP = 500;

function load(): LearningSession[] {
  if (typeof window === "undefined") return [];
  try {
    const sessions = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(sessions) ? sessions as LearningSession[] : [];
  } catch {
    return [];
  }
}

function save(sessions: LearningSession[]): void {
  if (typeof window === "undefined") return;
  sessions.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  try {
    localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, CAP)));
  } catch {
    // Storage blocked or full: the session is simply not recorded.
  }
}

export function startSession(type: LearningActivityType, metadata?: Record<string, unknown>): string {
  const id = crypto.randomUUID();
  const session: LearningSession = {
    id, type, startedAt: new Date().toISOString(), durationSeconds: 0,
    ...(metadata ? { metadata } : {}),
  };
  save([...load(), session]);
  return id;
}

export function updateSession(
  id: string,
  patch: Partial<Pick<LearningSession, "totalItems" | "correctItems" | "metadata">>
): void {
  const sessions = load();
  const session = sessions.find((entry) => entry.id === id);
  if (!session) return;
  Object.assign(session, patch);
  save(sessions);
}

/**
 * Makes an open session count from its first item on, so that closing the tab (no React cleanup runs) loses nothing.
 * finishSession still closes it, and is what sends the analytics.
 */
export function saveProgress(id: string, totals: { totalItems: number; correctItems: number }): void {
  const sessions = load();
  const session = sessions.find((entry) => entry.id === id);
  if (!session || (session.finishedAt && !session.inProgress)) return;
  const now = new Date();
  Object.assign(session, totals, {
    inProgress: true,
    finishedAt: now.toISOString(),
    durationSeconds: Math.round((now.getTime() - new Date(session.startedAt).getTime()) / 1000),
  });
  save(sessions);
}

export function finishSession(
  id: string,
  totals?: { totalItems?: number; correctItems?: number }
): void {
  const sessions = load();
  const session = sessions.find((entry) => entry.id === id);
  if (!session || (session.finishedAt && !session.inProgress)) return;
  delete session.inProgress;
  const now = new Date();
  session.finishedAt = now.toISOString();
  session.durationSeconds = Math.round((now.getTime() - new Date(session.startedAt).getTime()) / 1000);
  if (totals?.totalItems !== undefined) session.totalItems = totals.totalItems;
  if (totals?.correctItems !== undefined) session.correctItems = totals.correctItems;
  save(sessions);
  track("done", session.type);
  trackFinished(session);
  window.dispatchEvent(new Event(STUDY_FINISHED_EVENT));
}

/** Every exam, speaking and writing flow ends in finishSession, so their analytics events are sent here. */
function trackFinished({ type, durationSeconds, totalItems, correctItems, metadata }: LearningSession): void {
  const meta = (key: string) => (typeof metadata?.[key] === "string" ? (metadata[key] as string) : undefined);
  trackAnalytics("study_session_complete", {
    activity: type, duration_seconds: durationSeconds, total_items: totalItems, correct_items: correctItems,
  });
  // No totals = time ran out and the learner left before a result existed.
  if (type === "exam" && totalItems) {
    trackAnalytics("exam_submit", {
      exam: meta("part") ?? meta("mode"),
      score: Math.round(((correctItems ?? 0) / totalItems) * 100),
      total_items: totalItems,
      correct_items: correctItems,
    });
  }
  if (type === "speaking") trackAnalytics("speaking_attempt", { mode: meta("mode") });
  if (type === "writing") trackAnalytics("writing_submit", { task_id: meta("taskId") });
}

const MERGE_MS = 30 * 60 * 1000;

/**
 * Records one item of work that has no start/finish of its own (saving a flashcard, a translation).
 * Items from the same source within 30 minutes of the last one extend that session instead of adding rows.
 */
export function logActivity(type: LearningActivityType, source: string): void {
  const sessions = load();
  const now = new Date();
  const last = sessions.find((s) => s.type === type && s.metadata?.source === source);
  if (last?.finishedAt && now.getTime() - new Date(last.finishedAt).getTime() < MERGE_MS) {
    last.finishedAt = now.toISOString();
    last.durationSeconds = Math.round((now.getTime() - new Date(last.startedAt).getTime()) / 1000);
    last.totalItems = (last.totalItems ?? 0) + 1;
    save(sessions);
    return;
  }
  save([...sessions, {
    id: crypto.randomUUID(), type, startedAt: now.toISOString(), finishedAt: now.toISOString(),
    durationSeconds: 0, totalItems: 1, metadata: { source },
  }]);
  track("done", type);
}

export function cancelSession(id: string): void {
  const sessions = load();
  if (sessions.some((session) => session.id === id)) {
    save(sessions.filter((session) => session.id !== id));
  }
}

export function getSessions(): LearningSession[] {
  return load();
}

export function getSessionsForDate(localDateStr: string): LearningSession[] {
  return load().filter((session) => {
    const date = new Date(session.startedAt);
    const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return localDate === localDateStr;
  });
}

export function getRecentSessions(n: number): LearningSession[] {
  return load().slice(0, n);
}
