/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { logEvent } from "@/lib/db-events";
import { POST } from "../track/route";

jest.mock("@/lib/db-events", () => ({ logEvent: jest.fn(), purgeOldEvents: jest.fn() }));
const mockLog = logEvent as jest.MockedFunction<typeof logEvent>;

const post = (body: string) =>
  POST(new NextRequest("http://localhost/api/track", { method: "POST", body }));

const DEVICE = "0b6a2c1e-1111-4222-8333-444455556666";

test("valid page view is logged", async () => {
  const res = await post(JSON.stringify({ kind: "page", name: "/vocab", device: DEVICE }));
  expect(res.status).toBe(204);
  expect(mockLog).toHaveBeenCalledWith({ kind: "page", name: "/vocab", device: DEVICE });
});

test("done event is logged", async () => {
  const res = await post(JSON.stringify({ kind: "done", name: "exam", device: DEVICE }));
  expect(res.status).toBe(204);
  expect(mockLog).toHaveBeenCalledWith({ kind: "done", name: "exam", device: DEVICE });
});

test("an AI use keeps its summary; visible time is capped", async () => {
  expect((await post(JSON.stringify({ kind: "use", name: "lookup", device: DEVICE, ok: true, input: "harvest" }))).status).toBe(204);
  expect(mockLog).toHaveBeenLastCalledWith({ kind: "use", name: "lookup", device: DEVICE, ok: true, input: "harvest", output: null });
  expect((await post(JSON.stringify({ kind: "time", name: "/vocab", device: DEVICE, ms: 9e9 }))).status).toBe(204);
  expect(mockLog).toHaveBeenLastCalledWith({ kind: "time", name: "/vocab", device: DEVICE, ms: 7_200_000 });
});

test.each([
  ["unknown AI feature", JSON.stringify({ kind: "use", name: "constructor", device: DEVICE, ok: true })],
  ["long input", JSON.stringify({ kind: "use", name: "lookup", device: DEVICE, ok: true, input: "a".repeat(201) })],
  ["time without ms", JSON.stringify({ kind: "time", name: "/vocab", device: DEVICE })],
  ["client cannot forge ai events", JSON.stringify({ kind: "ai", name: "x", device: DEVICE })],
  ["name too long", JSON.stringify({ kind: "page", name: "/" + "a".repeat(200), device: DEVICE })],
  ["bad device", JSON.stringify({ kind: "page", name: "/", device: "x".repeat(80) })],
  ["not json", "{oops"],
])("rejects: %s", async (_label, body) => {
  const res = await post(body);
  expect(res.status).toBe(400);
  expect(mockLog).not.toHaveBeenCalled();
});
