// Remembers what the learner deleted, so a sync merge does not bring it back from another device.
export const DELETIONS_KEY = "deletedItems";

/** `${storage key}|${item identity}` → when it was deleted, or (gone: false) put back. The latest event wins. */
export type DeletionLog = Record<string, { at: string; gone: boolean }>;

export function getDeletions(): DeletionLog {
  try {
    const parsed = JSON.parse(localStorage.getItem(DELETIONS_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** Putting an item back only matters when it was deleted before. */
export function recordDeletion(key: string, id: string, gone = true): void {
  const log = getDeletions();
  const entry = `${key}|${id}`;
  if (!gone && !log[entry]) return;
  log[entry] = { at: new Date().toISOString(), gone };
  try {
    localStorage.setItem(DELETIONS_KEY, JSON.stringify(log));
  } catch {
    // Storage full or blocked: the delete itself still happened on this device.
  }
}
