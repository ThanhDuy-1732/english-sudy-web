import { render } from "@testing-library/react";
import { track } from "@/lib/track";
import UsageTracker from "../UsageTracker";

let path = "/vocab";
jest.mock("next/navigation", () => ({ usePathname: () => path }));
jest.mock("@/lib/track", () => ({ track: jest.fn() }));

function setHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  document.dispatchEvent(new Event("visibilitychange"));
}
const times = () => (track as jest.Mock).mock.calls.filter(([kind]) => kind === "time");

beforeEach(() => { jest.useFakeTimers(); (track as jest.Mock).mockClear(); path = "/vocab"; });
afterEach(() => { setHidden(false); jest.useRealTimers(); });

test("counts visible time only, once, and per page", () => {
  const { rerender, unmount } = render(<UsageTracker />);
  jest.advanceTimersByTime(5000);
  setHidden(true);
  window.dispatchEvent(new Event("pagehide"));
  jest.advanceTimersByTime(60_000);
  setHidden(false);
  jest.advanceTimersByTime(2000);
  path = "/exam";
  rerender(<UsageTracker />);
  jest.advanceTimersByTime(3000);
  unmount();
  expect(times()).toEqual([["time", "/vocab", { ms: 5000 }], ["time", "/vocab", { ms: 2000 }], ["time", "/exam", { ms: 3000 }]]);
});

test("ignores /admin", () => {
  path = "/admin";
  const { unmount } = render(<UsageTracker />);
  jest.advanceTimersByTime(5000);
  unmount();
  expect(track).not.toHaveBeenCalled();
});
