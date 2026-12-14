/** @jest-environment node */
import { clearAllData, exportData } from "../data-transfer";
import { disableSync, enableSync, getSyncCode, joinSync, oldCopy, runSync, syncNow } from "../sync";

// Two devices (one storage each) and one server, all in memory; the real crypto, compression and merge code runs.
class Storage {
  map = new Map<string, string>();
  quota = Infinity;
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) {
    if (v.length > this.quota) throw new Error("QuotaExceededError");
    this.map.set(k, v);
  }
  removeItem(k: string) { this.map.delete(k); }
}
let copies: { id: string; data: string }[];
let saves: number;
let beforeSave: (() => Promise<void>) | null;
let down: boolean;
const switchTo = (device: Storage) => Object.defineProperty(globalThis, "localStorage", { value: device, configurable: true });
const words = (device: Storage) => (JSON.parse(device.getItem("learnedWords") ?? "[]") as { word: string }[]).map((w) => w.word).sort();
const addWord = (device: Storage, word: string) =>
  device.setItem("learnedWords", JSON.stringify([...JSON.parse(device.getItem("learnedWords") ?? "[]"), { word, updatedAt: new Date().toISOString() }]));

let phone: Storage;
let laptop: Storage;
beforeEach(() => {
  phone = new Storage();
  laptop = new Storage();
  copies = [];
  saves = 0;
  beforeSave = null;
  down = false;
  global.fetch = jest.fn(async (_url, init) => {
    if (down) throw new TypeError("Failed to fetch");
    const body = JSON.parse(String(init!.body));
    if (body.data === undefined) {
      const mine = copies.filter((c) => c.id === body.id);
      const version = mine.length;
      return Response.json({ version, data: version && body.have !== version ? mine[(body.get || version) - 1].data : null, history: mine.map((_, i) => ({ version: i + 1, at: "" })) });
    }
    const hook = beforeSave;
    beforeSave = null;
    await hook?.();
    if (copies.filter((c) => c.id === body.id).length !== body.base) return Response.json({ error: "x" }, { status: 409 });
    copies.push({ id: body.id, data: body.data });
    saves++;
    return Response.json({ version: body.base + 1 });
  }) as typeof fetch;
});

async function pair() {
  addWord(phone, "apple");
  addWord(laptop, "pear");
  switchTo(phone);
  const code = await enableSync();
  switchTo(laptop);
  await joinSync(code);
  return code;
}

test("a second device that enters the code gets both devices' words, and so does the first", async () => {
  await pair();
  expect(words(laptop)).toEqual(["apple", "pear"]);
  switchTo(phone);
  expect(await syncNow()).toBe(true);
  expect(words(phone)).toEqual(["apple", "pear"]);
});

test("the server sees neither the code nor the data", async () => {
  const code = await pair();
  const sent = JSON.stringify((fetch as jest.Mock).mock.calls);
  expect(sent).not.toContain(code);
  expect(sent).not.toContain(code.replace(/-/g, ""));
  expect(Buffer.from(copies[0].data, "base64").toString("latin1")).not.toContain("apple");
});

test("a mistyped or unknown code is refused and turns nothing on", async () => {
  switchTo(laptop);
  await expect(joinSync("abc")).rejects.toThrow("Mã đồng bộ");
  await expect(joinSync("0".repeat(32))).rejects.toThrow("Không tìm thấy");
  expect(getSyncCode()).toBeNull();
  expect(saves).toBe(0);
});

test("syncing again with nothing new saves nothing", async () => {
  await pair();
  switchTo(phone);
  await syncNow();
  const before = saves;
  await syncNow();
  switchTo(laptop);
  await syncNow();
  expect(saves).toBe(before);
});

test("when another device saves first, both changes are kept", async () => {
  await pair();
  addWord(phone, "fig");
  addWord(laptop, "kiwi");
  beforeSave = async () => {
    // The phone saves while the laptop is between merging and saving.
    switchTo(phone);
    await runSync(getSyncCode()!);
    switchTo(laptop);
  };
  switchTo(laptop);
  await syncNow();
  expect(words(laptop)).toEqual(["apple", "fig", "kiwi", "pear"]);
});

test("a failed sync leaves this device's data as it was", async () => {
  await pair();
  addWord(laptop, "kiwi");
  const before = words(laptop);
  down = true;
  switchTo(laptop);
  await expect(syncNow()).rejects.toThrow("Không kết nối được");
  expect(words(laptop)).toEqual(before);
  down = false;
  await syncNow();
  switchTo(phone);
  await syncNow();
  expect(words(phone)).toContain("kiwi");
});

test("a damaged copy is neither merged nor overwritten", async () => {
  await pair();
  addWord(phone, "fig");
  copies[copies.length - 1].data = copies[0].data.slice(0, -8) + "AAAAAAA=";
  const before = saves;
  switchTo(phone);
  await expect(syncNow()).rejects.toThrow("bị hỏng");
  expect(words(phone)).toEqual(["apple", "fig"]);
  expect(saves).toBe(before);
});

test("when this device is full, the half-merged result is not uploaded", async () => {
  await pair();
  addWord(phone, "x".repeat(500));
  phone.quota = 50;
  const before = saves;
  switchTo(phone);
  await expect(syncNow()).rejects.toThrow();
  expect(saves).toBe(before);
});

test("a server that lost everything is filled again", async () => {
  await pair();
  copies = [];
  switchTo(laptop);
  await syncNow();
  expect(copies).toHaveLength(1);
});

test("what belongs to one device stays there", async () => {
  const today = new Date();
  const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  phone.setItem("theme", "dark");
  phone.setItem("deviceId", "d1");
  phone.setItem("writingTaskDraft:t1", "{}");
  phone.setItem("studyTime", JSON.stringify({ "2026-01-01": 60, [day]: 30 }));
  phone.setItem("learningSessions", JSON.stringify([{ id: "open", startedAt: "2026-12-01" }, { id: "done", startedAt: "2026-12-01", finishedAt: "2026-12-01" }]));
  phone.setItem("speakingSessions", JSON.stringify([{ id: "s", audioId: "a1" }]));
  await pair();
  expect([laptop.getItem("theme"), laptop.getItem("deviceId"), laptop.getItem("writingTaskDraft:t1")]).toEqual([null, null, null]);
  expect(JSON.parse(laptop.getItem("studyTime")!)).toEqual({ "2026-01-01": 60 });
  expect(JSON.parse(laptop.getItem("learningSessions")!).map((s: { id: string }) => s.id)).toEqual(["done"]);
  expect(JSON.parse(laptop.getItem("speakingSessions")!)).toEqual([{ id: "s" }]);
});

test("an old copy can be read back as a backup file", async () => {
  await pair();
  switchTo(phone);
  expect(JSON.parse(JSON.parse(await oldCopy(1)).data.learnedWords)).toHaveLength(1);
});

test("turning sync off keeps the data", async () => {
  await pair();
  disableSync();
  expect(getSyncCode()).toBeNull();
  expect(words(laptop)).toEqual(["apple", "pear"]);
  expect(await syncNow()).toBe(false);
});

test("clearing this device's data also turns sync off, so nothing is deleted or restored elsewhere", async () => {
  await pair();
  clearAllData();
  expect(getSyncCode()).toBeNull();
  expect(laptop.length).toBe(0);
  switchTo(phone);
  await syncNow();
  expect(words(phone)).toEqual(["apple", "pear"]);
});

test("the sync code never goes into a backup file", async () => {
  const code = await pair();
  expect(exportData()).not.toContain(code.replace(/-/g, ""));
});

const read = (device: Storage, key: string) => JSON.parse(device.getItem(key) ?? "[]");

test("grammar progress, sentence cards and lookups reach the other device; stars never go down", async () => {
  // The laptop's one star is newer than the phone's three: the three must still win.
  phone.setItem("grammarRoadmap", JSON.stringify([{ id: "a1-be", stars: 3, updatedAt: "2026-12-01T00:00:00.000Z" }]));
  laptop.setItem("grammarRoadmap", JSON.stringify([{ id: "a1-be", stars: 1, updatedAt: "2026-12-10T00:00:00.000Z" }]));
  phone.setItem("sentenceCards", JSON.stringify([{ id: "s1", updatedAt: "2026-12-01T00:00:00.000Z" }]));
  phone.setItem("lookupHistory", JSON.stringify([{ id: "ielts:cat", at: "2026-12-01T00:00:00.000Z" }]));
  await pair();
  switchTo(phone);
  await syncNow();
  for (const device of [phone, laptop]) {
    expect(read(device, "grammarRoadmap")).toMatchObject([{ id: "a1-be", stars: 3 }]);
    expect(read(device, "sentenceCards")).toHaveLength(1);
    expect(read(device, "lookupHistory")).toHaveLength(1);
  }
});
