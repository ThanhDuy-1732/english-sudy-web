"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getProfile } from "@/lib/profile";
import { snoozeStudyNudge, studyNudge, type StudyNudge } from "@/lib/reminders";

/** In-app study reminder: after the reminder time, if nothing was studied today. "Để mai" hides it until tomorrow. */
export default function StudyReminder() {
  const pathname = usePathname();
  const [nudge, setNudge] = useState<StudyNudge | null>(null);

  useEffect(() => {
    try {
      setNudge(studyNudge(getProfile().reminderTime));
    } catch {
      // Blocked storage: no reminder.
    }
  }, []);

  if (!nudge || pathname === "/review") return null;

  function snooze() {
    try {
      snoozeStudyNudge();
    } catch {
      // Ignore: it shows again next visit.
    }
    setNudge(null);
  }

  const due = nudge.dueWords + nudge.dueSentences;
  const dueText = [nudge.dueWords > 0 && `${nudge.dueWords} từ`, nudge.dueSentences > 0 && `${nudge.dueSentences} câu ngữ pháp`].filter(Boolean).join(" và ");

  return (
    <div role="region" aria-label="Nhắc học" className="border-b border-rule bg-primary-soft px-4 py-2 sm:px-8 sm:py-3">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 flex-1 basis-56 text-sm leading-6 text-ink">
          Hôm nay bạn chưa học.
          {due > 0 && <> Có <span className="font-semibold tabular-nums">{dueText}</span> đến hạn ôn.</>}
          {nudge.streak > 0 && <> Học vài phút để giữ chuỗi <span className="font-semibold tabular-nums">{nudge.streak} ngày</span>.</>}
        </p>
        <div className="flex shrink-0 gap-2">
          <Link href={due > 0 ? "/review" : "/today"} onClick={() => setNudge(null)} className="btn btn-primary min-h-10 px-4 text-sm">
            {due > 0 ? "Ôn tập ngay" : "Xem kế hoạch hôm nay"}
          </Link>
          <button type="button" onClick={snooze} className="btn btn-secondary min-h-10 px-4 text-sm">Để mai</button>
        </div>
      </div>
    </div>
  );
}
