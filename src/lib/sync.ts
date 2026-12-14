// Sync between devices: one encrypted copy of the learning data on the server (/api/sync), shared by whoever has the
// sync code. Each sync merges the server's copy into this device, then saves the result. localStorage stays the source
// of truth: when anything fails, this device keeps its data and the next sync tries again.
import { BACKUP_APP, BACKUP_VERSION, mergeData } from "./data-transfer";
import { localDateKey } from "./date";
import { DELETIONS_KEY } from "./deletions";

const CODE_KEY = "syncCode";
const STATE_KEY = "syncState";

// Only learning data. A key that is removed in normal use (drafts, current cards) must never be listed: the merge would
// put it back. Settings, caches and generated exams belong to the device.
const SYNC_KEYS = [
  DELETIONS_KEY, "learnedWords", "wordBank", "customTopics", "grammarTopics", "grammarAttempts", "grammarBookmarks", "unifiedMistakes",
  "learningSessions", "studyTime", "dailyChallenge", "examAttempts", "examTagAccuracies", "speakingSessions", "writingSubmissions",
  "masteryTimeline", "learningProfile", "learningLanguages", "lastSpeakingAt", "lastWritingAt",
  "grammarRoadmap", "sentenceCards", "lookupHistory",
];

export interface SyncState {
  version: number;
  hash: string; // of this device's data after its last sync
  at: string;
  error?: string;
}
interface Remote {
  version: number;
  data: string | null;
  history: { version: number; at: string }[];
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const getSyncCode = () => read(CODE_KEY);

export function getSyncState(): SyncState | null {
  try {
    return JSON.parse(read(STATE_KEY) ?? "null");
  } catch {
    return null;
  }
}

function payload(): string {
  const data: Record<string, string> = {};
  const edit = (key: string, change: (value: never) => unknown) => {
    try {
      if (data[key]) data[key] = JSON.stringify(change(JSON.parse(data[key]) as never));
    } catch {
      delete data[key]; // unreadable here: leave the other devices' copy alone
    }
  };
  for (const key of SYNC_KEYS) {
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  }
  // Still changing on this device: today's timer and unfinished sessions. Recordings never leave it.
  edit("studyTime", (days: Record<string, number>) => ({ ...days, [localDateKey()]: undefined }));
  edit("learningSessions", (list: { finishedAt?: string }[]) => list.filter((session) => session.finishedAt));
  edit("speakingSessions", (list: object[]) => list.map((record) => ({ ...record, audioId: undefined })));
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: "", data });
}

async function digest(text: string): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}
const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

/** The server gets a hash of the code as the id; the key is another hash of it. The code is 128 random bits, so a plain hash is enough. */
async function derive(code: string) {
  const key = await crypto.subtle.importKey("raw", await digest(`key:${code}`), "AES-GCM", false, ["encrypt", "decrypt"]);
  return { id: hex(await digest(`id:${code}`)), key };
}

const pipe = async (bytes: BlobPart, through: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(through)).arrayBuffer());

async function seal(text: string, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await pipe(text, new CompressionStream("gzip"))));
  let binary = "";
  for (const part of [iv, body]) for (const byte of part) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function unseal(data: string, key: CryptoKey): Promise<string> {
  try {
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
    const body = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, key, bytes.slice(12)));
    return new TextDecoder().decode(await pipe(body, new DecompressionStream("gzip")));
  } catch {
    throw new Error("Bản đồng bộ trên máy chủ bị hỏng.");
  }
}

/** null = another device saved first. */
async function call<T>(body: object): Promise<T | null> {
  let res: Response;
  try {
    res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ đồng bộ.");
  }
  if (res.status === 409) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? "Máy chủ đồng bộ đang lỗi.");
  return data as T;
}

/** One full sync with `code`; true when it changed this device's data. `join`: the code must already exist. */
export async function runSync(code: string, join = false): Promise<boolean> {
  const { id, key } = await derive(code);
  let changed = false;
  for (let attempt = 0; attempt < 4; attempt++) {
    const last = join ? null : getSyncState();
    // Nothing new here since the last sync: the server's copy already holds all of this device's data.
    const unchanged = last !== null && hex(await digest(payload())) === last.hash;
    const remote = (await call<Remote>({ id, have: unchanged ? last.version : 0 }))!;
    if (join && remote.version === 0) throw new Error("Không tìm thấy dữ liệu của mã này. Kiểm tra lại mã.");
    if (remote.data) {
      const text = await unseal(remote.data, key);
      try {
        if (mergeData(text, { sync: true }).imported > 0) changed = true;
      } catch {
        // Stop before saving: an incomplete merge must not replace the server's copy.
        throw new Error("Không ghi được dữ liệu vào máy này, có thể bộ nhớ trình duyệt đã đầy.");
      }
    }
    const text = payload();
    let version = remote.version;
    if (!unchanged || version < last.version) {
      const saved = await call<{ version: number }>({ id, base: version, data: await seal(text, key) });
      if (!saved) continue;
      version = saved.version;
    }
    localStorage.setItem(STATE_KEY, JSON.stringify({ version, hash: hex(await digest(text)), at: new Date().toISOString() } satisfies SyncState));
    return changed;
  }
  throw new Error("Máy khác đang đồng bộ. Vui lòng thử lại.");
}

let running: Promise<boolean> | null = null;

/** Syncs when sync is on; true when other devices' changes arrived. Calls made during a sync share it. */
export function syncNow(): Promise<boolean> {
  const code = getSyncCode();
  if (!code) return Promise.resolve(false);
  running ??= runSync(code)
    .catch((error: Error) => {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({ version: 0, hash: "", at: "", ...getSyncState(), error: error.message }));
      } catch {
        // Storage full: the caller still gets the error.
      }
      throw error;
    })
    .finally(() => (running = null));
  return running;
}

/** Turns sync on with a new code and returns it. */
export async function enableSync(): Promise<string> {
  const code = hex(crypto.getRandomValues(new Uint8Array(16)));
  localStorage.removeItem(STATE_KEY);
  await runSync(code);
  localStorage.setItem(CODE_KEY, code);
  return code;
}

/** Turns sync on with another device's code; spaces, dashes and capitals don't matter. */
export async function joinSync(input: string): Promise<boolean> {
  const code = input.toLowerCase().replace(/[\s-]/g, "");
  if (!/^[0-9a-f]{32}$/.test(code)) throw new Error("Mã đồng bộ gồm 32 ký tự (số và chữ a–f).");
  const changed = await runSync(code, true);
  localStorage.setItem(CODE_KEY, code);
  return changed;
}

export function disableSync(): void {
  localStorage.removeItem(CODE_KEY);
  localStorage.removeItem(STATE_KEY);
}

async function fetchCopy(get = 0): Promise<{ remote: Remote; key: CryptoKey }> {
  const { id, key } = await derive(getSyncCode() ?? "");
  return { remote: (await call<Remote>({ id, get }))!, key };
}

/** Older copies on the server, newest first. */
export const syncHistory = async () => (await fetchCopy()).remote.history;

/** A copy from the server as the text of a backup file. */
export async function oldCopy(version: number): Promise<string> {
  const { remote, key } = await fetchCopy(version);
  if (!remote.data) throw new Error("Bản này không còn trên máy chủ.");
  return unseal(remote.data, key);
}
