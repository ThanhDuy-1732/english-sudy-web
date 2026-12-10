import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CustomWritingPage from "../custom/page";
import { gradeStreamResponse } from "@/lib/test-support/grade-stream-mock";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/contexts/ProviderContext", () => ({ useProvider: () => ({ availableProviders: [{ id: "gemini" }] }) }));
jest.mock("@/lib/image-resize", () => ({ shrinkImage: async () => "data:image/jpeg;base64,AAAA" }));

const FEEDBACK = { overall: 6, bands: { task: 6, coherence: 6, lexical: 6, grammar: 6 }, annotations: [], nextFocus: "Data", wordCount: 30 };

beforeEach(() => {
  localStorage.clear();
  mockPush.mockClear();
});

test("Task 1: reads the chart photo, grades against it and saves a custom record", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ chart: "Sales 2020: 10; 2021: 20" }) })
    .mockResolvedValueOnce(gradeStreamResponse(FEEDBACK));
  render(<CustomWritingPage />);

  fireEvent.click(screen.getByRole("radio", { name: "IELTS Task 1" }));
  fireEvent.change(screen.getByPlaceholderText("Dán đề bài vào đây…"), { target: { value: "The chart shows sales." } });
  fireEvent.change(screen.getByLabelText("Ảnh biểu đồ"), { target: { files: [new File(["x"], "c.jpg", { type: "image/jpeg" })] } });
  await waitFor(() => expect(screen.getByLabelText("Số liệu biểu đồ")).toHaveValue("Sales 2020: 10; 2021: 20"));

  fireEvent.change(screen.getByPlaceholderText("Dán bài viết của bạn vào đây…"), { target: { value: Array(30).fill("word").join(" ") } });
  fireEvent.click(screen.getByRole("button", { name: "Chấm bài" }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith(expect.stringMatching(/^\/write\/result\//)));

  const body = JSON.parse((global.fetch as jest.Mock).mock.calls[1][1].body);
  expect(body).toMatchObject({ kind: "ielts_task1", prompt: "The chart shows sales.", chartData: "Sales 2020: 10; 2021: 20" });
  const [record] = JSON.parse(localStorage.getItem("writingSubmissions")!);
  expect(record).toMatchObject({ taskId: "custom", kind: "ielts_task1", chartData: "Sales 2020: 10; 2021: 20" });
  expect(localStorage.getItem("writingCustomDraft")).toBeNull();
});

test("keeps the task and essay after a failed grade and a reload", async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });
  const view = render(<CustomWritingPage />);
  expect(screen.getByRole("button", { name: "Chấm bài" })).toBeDisabled();
  fireEvent.change(screen.getByPlaceholderText("Dán đề bài vào đây…"), { target: { value: "Discuss both views." } });
  fireEvent.change(screen.getByPlaceholderText("Dán bài viết của bạn vào đây…"), { target: { value: Array(25).fill("word").join(" ") } });
  fireEvent.click(screen.getByRole("button", { name: "Chấm bài" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Không thể chấm bài");
  expect(screen.queryByLabelText("Số liệu biểu đồ")).not.toBeInTheDocument();

  view.unmount();
  render(<CustomWritingPage />);
  expect(screen.getByPlaceholderText("Dán đề bài vào đây…")).toHaveValue("Discuss both views.");
});
