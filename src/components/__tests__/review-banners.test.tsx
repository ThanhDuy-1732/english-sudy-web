import { render } from "@testing-library/react";
import StudyReminder from "../StudyReminder";
import BackupReminder from "../BackupReminder";

jest.mock("next/navigation", () => ({ usePathname: () => "/review" }));
jest.mock("@/lib/reminders", () => ({ studyNudge: () => ({ dueWords: 3, dueSentences: 0, streak: 0 }), snoozeStudyNudge: jest.fn() }));
jest.mock("@/lib/data-transfer", () => ({ needsBackup: () => true, LAST_BACKUP_KEY: "lastBackup", downloadBackup: jest.fn(), exportData: jest.fn() }));

test("the review screen is left to the cards: no banners", () => {
  const { container } = render(<><StudyReminder /><BackupReminder /></>);
  expect(container).toBeEmptyDOMElement();
});
