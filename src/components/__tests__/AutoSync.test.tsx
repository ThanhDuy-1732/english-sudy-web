import { act, fireEvent, render, screen } from "@testing-library/react";
import AutoSync from "../AutoSync";
import { syncNow } from "@/lib/sync";

jest.mock("@/lib/sync", () => ({ syncNow: jest.fn() }));
const sync = syncNow as jest.MockedFunction<typeof syncNow>;
const flush = () => act(async () => {});

beforeEach(() => {
  jest.useFakeTimers();
  sync.mockResolvedValue(false);
});
afterEach(() => jest.useRealTimers());

test("syncs shortly after opening, every 15 minutes, and when the app is hidden or shown", async () => {
  render(<AutoSync />);
  expect(sync).not.toHaveBeenCalled();
  await act(async () => jest.advanceTimersByTime(3000));
  expect(sync).toHaveBeenCalledTimes(1);
  await act(async () => jest.advanceTimersByTime(15 * 60_000));
  expect(sync).toHaveBeenCalledTimes(2);
  fireEvent(document, new Event("visibilitychange"));
  await flush();
  expect(sync).toHaveBeenCalledTimes(3);
});

test("a hidden tab does not keep syncing on the timer", async () => {
  const hidden = jest.spyOn(document, "hidden", "get").mockReturnValue(true);
  render(<AutoSync />);
  await act(async () => jest.advanceTimersByTime(3000));
  await act(async () => jest.advanceTimersByTime(60 * 60_000));
  expect(sync).toHaveBeenCalledTimes(1);
  hidden.mockRestore();
});

test("offers a reload when another device's changes arrived", async () => {
  sync.mockResolvedValue(true);
  render(<AutoSync />);
  await act(async () => jest.advanceTimersByTime(3000));
  expect(screen.getByRole("status")).toHaveTextContent("Có dữ liệu mới từ máy khác.");
  expect(screen.getByRole("button", { name: "Tải lại" })).toBeInTheDocument();
});

test("a failed sync stays quiet", async () => {
  sync.mockRejectedValue(new Error("Không kết nối được máy chủ đồng bộ."));
  render(<AutoSync />);
  await act(async () => jest.advanceTimersByTime(3000));
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
