import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";
import AnalyticsGate from "../AnalyticsGate";

jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));
jest.mock("@/lib/analytics", () => ({ track: jest.fn() }));

test.each([["/", true], ["/review", true], ["/admin", false]])("on %s analytics renders: %s", (path, shown) => {
  (usePathname as jest.Mock).mockReturnValue(path);
  window.history.pushState({}, "", path);
  render(<AnalyticsGate gaId="G-TEST"><i data-testid="ga" /></AnalyticsGate>);
  expect(screen.queryByTestId("ga") !== null).toBe(shown);
  expect((window as unknown as Record<string, unknown>)["ga-disable-G-TEST"]).toBe(!shown);
});

test.each([
  [["/today", "/stats", "/admin", "/stats"], ["/stats", "/stats"]],
  [["/admin", "/review", "/today"], ["/today"]],
])("visiting %j sends page_view for %j (GA counts the first page itself)", (visits, expected) => {
  const ui = () => <AnalyticsGate gaId="G-TEST"><i /></AnalyticsGate>;
  (usePathname as jest.Mock).mockReturnValue(visits[0]);
  const { rerender } = render(ui());
  for (const path of visits.slice(1)) {
    (usePathname as jest.Mock).mockReturnValue(path);
    rerender(ui());
  }
  expect((track as jest.Mock).mock.calls).toEqual(expected.map((path) => ["page_view", { page_location: `http://localhost${path}` }]));
});
