import { sendGAEvent } from "@next/third-parties/google";

type AnalyticsEvent =
  | "page_view"
  | "study_session_complete"
  | "vocab_review"
  | "exam_submit"
  | "speaking_attempt"
  | "writing_submit";

/** Google Analytics event. Numbers and ids only: never send what the learner wrote or said. No-op outside production or without a GA id. */
export function track(event: AnalyticsEvent, params: Record<string, string | number | undefined> = {}): void {
  if (process.env.NODE_ENV !== "production" || !process.env.NEXT_PUBLIC_GA_ID) return;
  sendGAEvent("event", event, params);
}
