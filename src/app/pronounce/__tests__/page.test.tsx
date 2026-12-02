import { fireEvent, render, screen } from "@testing-library/react";
import PronouncePage from "../page";

// The mic is tested on its own; a click hands the page this transcript.
let heard = "I sink so.";
jest.mock("@/components/MicButton", () => ({
  MicButton: ({ onText, disabled, label }: { onText: (t: string, l: null) => void; disabled?: boolean; label: string }) => (
    <button type="button" disabled={disabled} onClick={() => onText(heard, null)}>
      {label}
    </button>
  ),
}));
jest.mock("@/lib/useApiFetch", () => ({ useApiFetch: () => ({ fetchWithProvider: jest.fn() }) }));
jest.mock("@/lib/useVoiceSettings", () => ({ useVoiceSettings: () => ({ settings: { rate: 1 } }) }));
jest.mock("@/lib/speech-voice", () => ({ speakCode: jest.fn() }));

test("đọc thử đánh dấu từ máy nghe sai, đổi từ thì ẩn kết quả cũ", () => {
  render(<PronouncePage />);
  const tryButton = screen.getByRole("button", { name: "Đọc thử" });
  expect(tryButton).toBeDisabled();

  fireEvent.change(screen.getByLabelText("Từ cần đọc"), { target: { value: "I think so" } });
  fireEvent.click(tryButton);

  expect(screen.getByText("✗ Máy nghe chưa ra đúng từ.")).toBeInTheDocument();
  expect(screen.getByText("✗ think")).toBeInTheDocument();
  expect(screen.getByText("✓ so")).toBeInTheDocument();
  expect(screen.getByText("I sink so.")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Từ cần đọc"), { target: { value: "tomato" } });
  expect(screen.queryByText("I sink so.")).not.toBeInTheDocument();

  heard = "Tomato.";
  fireEvent.click(screen.getByRole("button", { name: "Đọc thử" }));
  expect(screen.getByText("✓ Máy nghe đúng từ bạn đọc.")).toBeInTheDocument();
});
