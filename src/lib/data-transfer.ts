// src/lib/data-transfer.ts
// localStorage là nguồn dữ liệu duy nhất; file JSON chỉ dùng để backup / chuyển máy.

import { DELETIONS_KEY, getDeletions, recordDeletion } from "./deletions";

export const BACKUP_APP = "english-study";
export const BACKUP_VERSION = 1;

// Runtime-only keys that must never leave the device.
const EXCLUDED_KEYS = new Set(["syncKey", "syncFailedQueue", "backupReminderSnoozedUntil", "retentionRanOn", "studyReminderSnoozedOn", "wordJob", "syncCode", "syncState"]);

export interface BackupFile {
  app: string;
  version: number;
  exportedAt: string;
  data: Record<string, string>;
}

function isExcluded(key: string): boolean {
  return EXCLUDED_KEYS.has(key);
}

export function exportData(): string {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || isExcluded(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  }

  const backup: BackupFile = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
  return JSON.stringify(backup, null, 2);
}

export function parseBackup(json: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("File không phải JSON hợp lệ.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Nội dung file không hợp lệ.");
  }

  const file = parsed as Partial<BackupFile>;
  if (file.app !== BACKUP_APP) {
    throw new Error("Đây không phải file sao lưu của ThankZ English.");
  }
  if (typeof file.version !== "number" || file.version > BACKUP_VERSION) {
    throw new Error("Phiên bản file sao lưu không được hỗ trợ.");
  }
  if (!file.data || typeof file.data !== "object" || Array.isArray(file.data)) {
    throw new Error("File sao lưu thiếu phần dữ liệu.");
  }

  return {
    app: file.app,
    version: file.version,
    exportedAt: typeof file.exportedAt === "string" ? file.exportedAt : "",
    data: file.data as Record<string, string>,
  };
}

export function importData(json: string): { imported: number; skipped: number } {
  const backup = parseBackup(json);
  let imported = 0;
  let skipped = 0;

  for (const [key, value] of Object.entries(backup.data)) {
    if (isExcluded(key) || typeof value !== "string") {
      skipped++;
      continue;
    }
    localStorage.setItem(key, value);
    imported++;
  }
  settleDeletions("restore");

  return { imported, skipped };
}

/*
 * Merge import: combine a backup with what is already on this device instead of replacing whole keys.
 * Lists of records are merged item by item (identity below, newer timestamp wins, ties keep the local copy);
 * settings and caches keep the local value and only fill in what is missing.
 * Deleted items: a file is an explicit restore, so what it contains comes back; a sync honours deletions (deletions.ts).
 */
type Item = Record<string, unknown>;

const IDENTITY: Record<string, (item: Item) => string> = {
  // Language plus word: entries without lang come from before multi-language and are English.
  learnedWords: (x) => `${x.lang ?? "en"}:${String(x.word).trim().toLowerCase()}`,
  wordBank: (x) => `${x.lang ?? "en"}:${String(x.word).trim().toLowerCase()}`,
  dailyChallenge: (x) => String(x.date),
  reportedQuestions: (x) => String(x.questionId),
  grammarBookmarks: (x) => `${x.topicId}:${x.subRuleId}`,
  masteryTimeline: (x) => `${x.date}:${x.skill}`,
  examTagAccuracies: (x) => String(x.tag),
};

// Stored newest-first by their owners; keep that order after merging.
const NEWEST_FIRST = new Set(["learningSessions", "examAttempts", "speakingSessions", "writingSubmissions", "unifiedMistakes", "lookupHistory"]);
// Lists their owner keeps short; a merge must not grow them.
const MAX_ITEMS: Record<string, number> = { lookupHistory: 20 };
// ISO timestamps where the later value is the right one.
const LATEST_WINS = new Set(["lastSpeakingAt", "lastWritingAt", "lastBackupAt"]);

function stamp(item: Item): number {
  const value = item.updatedAt ?? item.finishedAt ?? item.createdAt ?? item.learnedAt ?? item.startedAt ?? item.reportedAt ?? item.at;
  const time = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? 0 : time;
}

function isRecord(value: unknown): value is Item {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function incomingWins(key: string, local: Item, incoming: Item): boolean {
  if (key === "examTagAccuracies") return Number(incoming.total) > Number(local.total);
  if (key === "dailyChallenge") return Boolean(incoming.completed) && !local.completed;
  // A word seen on either device must stay seen after a merge, or it reappears as new.
  if (key === "wordBank") return Boolean(incoming.seenAt) && !local.seenAt;
  // Stars and a passed level test are earned once; a later, weaker record must not undo them.
  if (key === "grammarRoadmap") return Number(incoming.stars ?? 0) > Number(local.stars ?? 0) || (Boolean(incoming.passed) && !local.passed);
  return stamp(incoming) > stamp(local);
}

// Lists not named in IDENTITY are keyed by their string `id`.
const identityOf = (key: string) => IDENTITY[key] ?? ((x: Item) => (typeof x.id === "string" ? x.id : JSON.stringify(x)));

function mergeList(key: string, local: unknown[], incoming: unknown[]): unknown[] {
  if ([...local, ...incoming].every((x) => typeof x === "string")) return [...new Set([...local, ...incoming])];
  const identity = identityOf(key);
  const merged = new Map<string, unknown>();
  for (const item of local) merged.set(isRecord(item) ? identity(item) : JSON.stringify(item), item);
  for (const item of incoming) {
    const id = isRecord(item) ? identity(item) : JSON.stringify(item);
    const current = merged.get(id);
    if (current === undefined || (isRecord(current) && isRecord(item) && incomingWins(key, current, item))) merged.set(id, item);
  }
  const result = [...merged.values()];
  if (NEWEST_FIRST.has(key)) result.sort((a, b) => stamp(b as Item) - stamp(a as Item));
  return result.slice(0, MAX_ITEMS[key]);
}

const idOf = (key: string, item: unknown) => (isRecord(item) ? identityOf(key)(item) : String(item));

/** "apply" drops listed items deleted after their last change; "restore" marks listed items as no longer deleted. */
function settleDeletions(mode: "apply" | "restore"): boolean {
  const log = getDeletions();
  let changed = false;
  for (const key of new Set(Object.keys(log).map((entry) => entry.split("|", 1)[0]))) {
    let list: unknown;
    try {
      list = JSON.parse(localStorage.getItem(key) ?? "[]");
    } catch {
      continue;
    }
    if (!Array.isArray(list)) continue;
    const deleted = (item: unknown) => log[`${key}|${idOf(key, item)}`]?.gone === true;
    if (mode === "restore") {
      for (const item of list) if (deleted(item)) recordDeletion(key, idOf(key, item), false);
      continue;
    }
    const kept = list.filter((item) => !deleted(item) || (isRecord(item) && stamp(item) > Date.parse(log[`${key}|${idOf(key, item)}`].at)));
    if (kept.length === list.length) continue;
    localStorage.setItem(key, JSON.stringify(kept));
    changed = true;
  }
  return changed;
}

/** Returns the merged raw value, or null to keep the local value unchanged. */
function mergeValue(key: string, localRaw: string, incomingRaw: string): string | null {
  if (LATEST_WINS.has(key)) return Date.parse(incomingRaw) > Date.parse(localRaw) ? incomingRaw : null;
  let local: unknown;
  let incoming: unknown;
  try {
    local = JSON.parse(localRaw);
    incoming = JSON.parse(incomingRaw);
  } catch {
    return null;
  }
  if (Array.isArray(local) && Array.isArray(incoming)) return JSON.stringify(mergeList(key, local, incoming));
  if (key === "studyTime" && isRecord(local) && isRecord(incoming)) {
    const merged: Record<string, number> = { ...(local as Record<string, number>) };
    for (const [day, seconds] of Object.entries(incoming)) {
      if (typeof seconds === "number" && seconds > (merged[day] ?? 0)) merged[day] = seconds;
    }
    return JSON.stringify(merged);
  }
  if (key === DELETIONS_KEY && isRecord(local) && isRecord(incoming)) {
    const merged: Item = { ...local };
    for (const [entry, event] of Object.entries(incoming)) {
      if (isRecord(event) && (!isRecord(merged[entry]) || stamp(event) > stamp(merged[entry] as Item))) merged[entry] = event;
    }
    return JSON.stringify(merged);
  }
  if (key === "examBank" && isRecord(local) && isRecord(incoming)) {
    const merged: Item = { ...local };
    for (const [bankKey, items] of Object.entries(incoming)) {
      const current = merged[bankKey];
      merged[bankKey] = Array.isArray(current) && Array.isArray(items) ? mergeList(key, current, items) : current ?? items;
    }
    return JSON.stringify(merged);
  }
  return null; // settings, profile, caches: this device's value stays
}

function shape(raw: string): string {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? "list" : value === null ? "null" : typeof value;
  } catch {
    return "text";
  }
}

/** `sync`: the other copy is uploaded over afterwards, so deletions count and broken local data gives way to it. */
export function mergeData(json: string, { sync = false } = {}): { imported: number; skipped: number } {
  const backup = parseBackup(json);
  let imported = 0;
  let skipped = 0;

  for (const [key, value] of Object.entries(backup.data)) {
    if (isExcluded(key) || typeof value !== "string") {
      skipped++;
      continue;
    }
    const local = localStorage.getItem(key);
    const broken = sync && local !== null && ["list", "object"].includes(shape(value)) && shape(local) !== shape(value);
    const next = local === null || broken ? value : mergeValue(key, local, value);
    if (next !== null && next !== local) {
      localStorage.setItem(key, next);
      imported++;
    }
  }
  if (settleDeletions(sync ? "apply" : "restore")) imported++;

  return { imported, skipped };
}

/* Backup reminder and storage use. */
export const LAST_BACKUP_KEY = "lastBackupAt";
export const BACKUP_REMIND_DAYS = 7;

export function markBackedUp(date = new Date()): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, date.toISOString());
  } catch {
    // Storage full or blocked: the reminder will simply show again.
  }
}

/** True when there is learning data and no backup in the last BACKUP_REMIND_DAYS days. */
export function needsBackup(now = new Date()): boolean {
  try {
    const hasData = ["learnedWords", "learningSessions", "unifiedMistakes", "writingSubmissions", "speakingSessions", "wordBank"].some((key) => {
      const raw = localStorage.getItem(key);
      return raw !== null && raw !== "[]";
    });
    if (!hasData) return false;
    const last = Date.parse(localStorage.getItem(LAST_BACKUP_KEY) ?? "");
    return Number.isNaN(last) || now.getTime() - last > BACKUP_REMIND_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

/** Saves a backup file in the browser and remembers the date for the reminder. */
export function downloadBackup(json: string, date = new Date()): void {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = backupFileName(date);
  link.click();
  URL.revokeObjectURL(url);
  markBackedUp(date);
}

// Browsers give localStorage about 5 MB per site; it is what fills up first (examBank grows fastest).
export const LOCAL_STORAGE_LIMIT = 5 * 1024 * 1024;

/** Approximate bytes used by this app in localStorage (UTF-16: 2 bytes per character), largest keys first. */
export function storageUsage(): { bytes: number; keys: { key: string; bytes: number }[] } {
  const keys: { key: string; bytes: number }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      keys.push({ key, bytes: (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2 });
    }
  } catch {
    // Blocked storage: report nothing.
  }
  keys.sort((a, b) => b.bytes - a.bytes);
  return { bytes: keys.reduce((sum, k) => sum + k.bytes, 0), keys };
}

export function clearAllData(): number {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && !isExcluded(key)) keys.push(key);
  }
  keys.forEach((key) => localStorage.removeItem(key));
  // Runtime keys stay out of backup/import, but clearing data must not leave a job
  // that resumes later and spends AI against an empty bank.
  localStorage.removeItem("wordJob");
  // Sync off too: otherwise the next sync would fill this device again.
  localStorage.removeItem("syncCode");
  localStorage.removeItem("syncState");
  return keys.length;
}

export function backupFileName(date = new Date()): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `thankz-english-backup-${y}-${m}-${d}.json`;
}
