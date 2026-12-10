/** @jest-environment node */
import { NextRequest } from "next/server";

// Each call to the tagged template returns the next queued result.
const results: unknown[] = [];
const sql = jest.fn(async () => {
  const next = results.shift();
  if (next instanceof Error) throw next;
  return next ?? [];
});
let connected = true;
jest.mock("@/lib/db-events", () => ({ db: async () => (connected ? sql : null) }));
const countAttempt = jest.fn(async (_key: string) => 0);
jest.mock("@/lib/unlock-limit", () => ({ clientKey: () => "ip:1.1.1.1", countAttempt: (key: string) => countAttempt(key) }));

import { POST } from "../sync/route";

const ID = "a".repeat(64);
const post = (body: unknown) => POST(new NextRequest("http://x/api/sync", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  results.length = 0;
  connected = true;
});

test.each([{}, { id: "short" }, { id: ID, base: -1, data: "eA==" }, { id: ID, base: 0, data: "not base64!" }, { id: ID, base: 0, data: "" }])("refuses bad input %j", async (body) => {
  expect((await post(body)).status).toBe(400);
  expect(sql).not.toHaveBeenCalled();
});

test("returns the latest copy with the versions that can be restored", async () => {
  results.push([{ version: 3, at: "2026-12-04", data: "eA==" }, { version: 1, at: "2026-12-03", data: null }]);
  expect(await (await post({ id: ID })).json()).toEqual({
    version: 3,
    data: "eA==",
    history: [{ version: 3, at: "2026-12-04" }, { version: 1, at: "2026-12-03" }],
  });
});

test("sends no data when the device already has the latest version", async () => {
  results.push([{ version: 3, at: "2026-12-04", data: null }]);
  expect(await (await post({ id: ID, have: 3 })).json()).toMatchObject({ version: 3, data: null });
});

test("an unknown code has version 0", async () => {
  expect(await (await post({ id: ID })).json()).toEqual({ version: 0, data: null, history: [] });
});

test("saves on top of the version the device merged", async () => {
  results.push([{ version: 4 }]);
  expect(await (await post({ id: ID, base: 3, data: "eA==" })).json()).toEqual({ version: 4 });
});

test("answers 409 when another device saved first", async () => {
  results.push([]);
  expect((await post({ id: ID, base: 3, data: "eA==" })).status).toBe(409);
});

test("limits how many new codes one address can create", async () => {
  countAttempt.mockResolvedValueOnce(60);
  const res = await post({ id: ID, base: 0, data: "eA==" });
  expect(res.status).toBe(429);
  expect(res.headers.get("Retry-After")).toBe("60");
});

test("refuses new codes when the table is full", async () => {
  results.push([{ full: true }]);
  expect((await post({ id: ID, base: 0, data: "eA==" })).status).toBe(503);
});

test("a dead or missing database is a 503", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  results.push(new Error("down"));
  expect((await post({ id: ID })).status).toBe(503);
  connected = false;
  expect((await post({ id: ID })).status).toBe(503);
});
