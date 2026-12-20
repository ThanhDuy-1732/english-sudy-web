import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import AnalyticsGate from "../AnalyticsGate";

jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));

test.each([["/", true], ["/review", true], ["/admin", false]])("on %s analytics renders: %s", (path, shown) => {
  (usePathname as jest.Mock).mockReturnValue(path);
  window.history.pushState({}, "", path);
  render(<AnalyticsGate gaId="G-TEST"><i data-testid="ga" /></AnalyticsGate>);
  expect(screen.queryByTestId("ga") !== null).toBe(shown);
  expect((window as unknown as Record<string, unknown>)["ga-disable-G-TEST"]).toBe(!shown);
});
