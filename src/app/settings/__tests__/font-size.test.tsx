import { act, fireEvent, render, screen } from "@testing-library/react";
import SettingsPage from "../page";

jest.mock("@/lib/speech/audio-store", () => ({
  getAudioCount: jest.fn().mockResolvedValue(0),
  clearAllAudio: jest.fn().mockResolvedValue(0),
}));
jest.mock("@/contexts/ProviderContext", () => ({
  useProvider: () => ({ currentProvider: "x", availableProviders: [], setProvider: jest.fn(), disabledProviders: [], toggleProvider: jest.fn() }),
}));

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue({ json: async () => [] }) as jest.Mock;
});

test("Cỡ chữ buttons call the page-level setter and show the choice", async () => {
  localStorage.setItem("fontSize", "small");
  window.__setFont = jest.fn();
  await act(async () => { render(<SettingsPage />); });
  fireEvent.click(screen.getByRole("radio", { name: "Hồ sơ" }));
  expect(screen.getByRole("button", { name: "Nhỏ" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Lớn" }));
  expect(window.__setFont).toHaveBeenCalledWith("large");
  expect(screen.getByRole("button", { name: "Lớn" })).toHaveAttribute("aria-pressed", "true");
});
