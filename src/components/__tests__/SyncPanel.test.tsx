import { fireEvent, render, screen } from "@testing-library/react";
import SyncPanel from "../SyncPanel";
import * as sync from "@/lib/sync";

jest.mock("@/lib/sync");
const lib = sync as jest.Mocked<typeof sync>;
const CODE = "0123456789abcdef0123456789abcdef";
let code: string | null;

beforeEach(() => {
  code = null;
  lib.getSyncCode.mockImplementation(() => code);
  lib.getSyncState.mockImplementation(() => (code ? { version: 1, hash: "", at: "2026-12-04T03:00:00Z" } : null));
});

test("turning sync on shows the code to enter on the other device", async () => {
  lib.enableSync.mockImplementation(async () => (code = CODE));
  render(<SyncPanel />);
  fireEvent.click(screen.getByRole("button", { name: "Bật đồng bộ" }));
  expect(await screen.findByText("0123-4567-89ab-cdef-0123-4567-89ab-cdef")).toBeInTheDocument();
});

test("entering a wrong code says why", async () => {
  lib.joinSync.mockRejectedValue(new Error("Không tìm thấy dữ liệu của mã này."));
  render(<SyncPanel />);
  fireEvent.change(screen.getByLabelText("Mã từ máy khác"), { target: { value: CODE } });
  fireEvent.click(screen.getByRole("button", { name: "Kết nối" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Không tìm thấy");
  expect(lib.joinSync).toHaveBeenCalledWith(CODE);
});

test("a failed sync says this device's data is safe", async () => {
  code = CODE;
  lib.syncNow.mockRejectedValue(new Error("Không kết nối được máy chủ đồng bộ."));
  render(<SyncPanel />);
  fireEvent.click(await screen.findByRole("button", { name: "Đồng bộ ngay" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Không kết nối được máy chủ đồng bộ. Dữ liệu trên máy này vẫn còn nguyên.");
});
