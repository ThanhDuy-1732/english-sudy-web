/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { getVisionProvider } from "@/lib/providers";
import { POST } from "../write/chart/route";

jest.mock("@/lib/providers", () => ({ getVisionProvider: jest.fn() }));

const mockGetVision = getVisionProvider as jest.MockedFunction<typeof getVisionProvider>;
const generateWithImage = jest.fn();
const image = `data:image/png;base64,${Buffer.alloc(10, 1).toString("base64")}`;
const post = (body: Record<string, unknown>) =>
  POST(new NextRequest("http://localhost/api/write/chart", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  generateWithImage.mockReset();
  mockGetVision.mockReturnValue({ id: "gemini", name: "Gemini", model: "m", generateWithImage });
});

test("returns the chart as text", async () => {
  generateWithImage.mockResolvedValue("  Title: Sales\n2020: 10  ");
  const res = await post({ image });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ chart: "Title: Sales\n2020: 10" });
});

test("a photo with no chart → 422", async () => {
  generateWithImage.mockResolvedValue("NO_CHART");
  expect((await post({ image })).status).toBe(422);
});

test("rejects a non-image and needs Gemini", async () => {
  expect((await post({ image: "data:text/plain;base64,AAAA" })).status).toBe(415);
  mockGetVision.mockReturnValue(undefined);
  expect((await post({ image })).status).toBe(503);
});
