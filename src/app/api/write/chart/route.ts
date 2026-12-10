import { NextRequest, NextResponse } from "next/server";
import { getVisionProvider } from "@/lib/providers";

// Vercel: one Gemini call.
export const maxDuration = 300;

// Same limits as /api/translate/image: 4 MB body, base64 adds a third.
const MAX_IMAGE_BYTES = 2.9 * 1024 * 1024;
const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

const PROMPT = `This image is the chart, graph, table, map or process diagram of an IELTS Writing Task 1.
Write down everything in it as plain text, so an examiner who cannot see the image can check an essay against it:
the title, axis labels and units, every category or time point, and every value you can read (estimate from the gridlines when no label is printed, and mark estimates with "~").
For a map or process, list each stage or feature in order.
If the image has no chart, reply with exactly: NO_CHART
Return only the text, no markdown.`;

/** Reads a Task 1 chart photo into a text description; the client sends it to /api/write/grade as chartData. */
export async function POST(req: NextRequest) {
  const body: Partial<{ image: unknown }> | null = await req.json().catch(() => null);
  const match = typeof body?.image === "string" ? DATA_URL.exec(body.image) : null;
  if (!match) return NextResponse.json({ error: "Ảnh không hợp lệ." }, { status: 415 });
  const [, mimeType, base64] = match;
  if (Buffer.byteLength(base64, "base64") > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Ảnh quá lớn." }, { status: 413 });
  }
  const vision = getVisionProvider();
  if (!vision) return NextResponse.json({ error: "Đọc biểu đồ cần khoá Gemini." }, { status: 503 });

  try {
    const text = (await vision.generateWithImage(PROMPT, { mimeType, base64 })).trim();
    if (!text || text.includes("NO_CHART")) {
      return NextResponse.json({ error: "Không thấy biểu đồ trong ảnh." }, { status: 422 });
    }
    return NextResponse.json({ chart: text }, { headers: { "X-Provider-Used": vision.id } });
  } catch (error) {
    console.error("Failed to read chart image", error);
    return NextResponse.json({ error: "Không đọc được biểu đồ lúc này. Vui lòng thử lại." }, { status: 503 });
  }
}
