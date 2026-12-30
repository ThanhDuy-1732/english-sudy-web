import { act, fireEvent, render, screen } from "@testing-library/react";
import TranslatePage from "../page";

// The mic is tested on its own; here a click hands the page a transcript (or an error when the transcript is empty).
let micTranscript = "Xin chào";
jest.mock("@/components/MicButton", () => ({
  MicButton: ({ onText, onError }: { onText: (t: string, l: null) => void; onError: (m: string) => void }) => (
    <button type="button" onClick={() => (micTranscript.trim() ? onText(micTranscript, null) : onError("Không nghe rõ, nói lại nhé."))}>
      Nói
    </button>
  ),
}));

let providers: { id: string }[] = [];
jest.mock("@/contexts/ProviderContext", () => ({ useProvider: () => ({ availableProviders: providers }) }));
jest.mock("@/components/PhotoTranslate", () => ({ PhotoTranslate: () => <p>photo-translate</p> }));

jest.mock("@/lib/useApiFetch", () => ({
  useApiFetch: () => ({
    fetchWithProvider: (url: string, body: Record<string, unknown>) =>
      fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  }),
}));

const originalFetch = global.fetch;

const TRANSLATION = {
  detected: "zh",
  vietnamese: "Xin chào, tôi muốn đặt bàn cho 2 người",
  results: [
    { tone: "casual", text: "你好，我想订两个人的位子。", reading: "nǐ hǎo", note: "Thân mật." },
    { tone: "polite", text: "您好，我想订两个人的位子。", reading: "nín hǎo", note: "Lịch sự." },
    { tone: "formal", text: "您好，我想预订两位的餐位。", reading: "nín hǎo", note: "Trang trọng." },
  ],
};

function mockFetch(response: unknown, status = 200) {
  global.fetch = jest.fn().mockResolvedValue({
    ok: status === 200,
    status,
    json: async () => response,
  }) as unknown as typeof fetch;
}

const type = (value: string) => {
  const area = screen.getByLabelText("Nội dung cần dịch");
  fireEvent.change(area, { target: { value } });
};

beforeEach(() => localStorage.clear());

afterEach(() => {
  global.fetch = originalFetch;
});

test("dịch trước sắc thái lịch sự, bấm nút để xem đủ ba thẻ", async () => {
  const polite = { ...TRANSLATION, results: [TRANSLATION.results[1]] };
  // Answers by request, not by order: on a slow machine the word suggestions fetch their list in between.
  global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
    if (url !== "/api/translate") return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => (JSON.parse(init!.body as string).tone ? polite : TRANSLATION) };
  }) as unknown as typeof fetch;
  const translateCalls = () => (global.fetch as jest.Mock).mock.calls.filter(([url]) => url === "/api/translate");
  localStorage.setItem("translatePair", JSON.stringify({ from: "vi", to: "zh" }));

  render(<TranslatePage />);
  type("Xin chào, tôi muốn đặt bàn cho 2 người");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));

  expect(await screen.findByText("Lịch sự")).toBeInTheDocument();
  expect(screen.getByText("您好，我想订两个人的位子。")).toHaveAttribute("lang", "zh-CN");
  expect(screen.queryByText("Thân mật")).not.toBeInTheDocument();
  expect(screen.queryByText("Đã nhận:")).not.toBeInTheDocument();
  const first = JSON.parse(translateCalls()[0][1].body as string);
  expect(first).toEqual({ text: "Xin chào, tôi muốn đặt bàn cho 2 người", from: "vi", to: "zh", tone: "polite" });

  fireEvent.click(screen.getByRole("button", { name: /Xem thêm sắc thái/ }));
  expect(await screen.findByText("Thân mật")).toBeInTheDocument();
  expect(screen.getByText("Trang trọng")).toBeInTheDocument();
  const second = JSON.parse(translateCalls()[1][1].body as string);
  expect(second).toEqual({ text: "Xin chào, tôi muốn đặt bàn cho 2 người", from: "vi", to: "zh" });
  expect(screen.queryByRole("button", { name: /Xem thêm sắc thái/ })).not.toBeInTheDocument();
});

test("bộ đếm chặn trên 1.000 ký tự", () => {
  render(<TranslatePage />);
  type("a".repeat(1001));
  expect(screen.getByText("1001/1.000")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Dịch" })).toBeDisabled();
});

test("nút đảo chiều đổi hai ngôn ngữ", () => {
  localStorage.setItem("translatePair", JSON.stringify({ from: "vi", to: "zh" }));
  render(<TranslatePage />);
  expect(screen.getByLabelText("Ngôn ngữ nguồn")).toHaveValue("vi");
  expect(screen.getByLabelText("Ngôn ngữ đích")).toHaveValue("zh");

  fireEvent.click(screen.getByRole("button", { name: "Đảo chiều" }));
  expect(screen.getByLabelText("Ngôn ngữ nguồn")).toHaveValue("zh");
  expect(screen.getByLabelText("Ngôn ngữ đích")).toHaveValue("vi");
});

test("auto hiện ngôn ngữ đã nhận diện", async () => {
  mockFetch({ ...TRANSLATION, detected: "ko" });

  render(<TranslatePage />);
  fireEvent.change(screen.getByLabelText("Ngôn ngữ nguồn"), { target: { value: "auto" } });
  type("안녕하세요");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));

  expect(await screen.findByText("Đã nhận: Tiếng Hàn")).toBeInTheDocument();
});

test("lỗi trả về hiện bằng role alert", async () => {
  mockFetch({ error: "Tối đa 1.000 ký tự." }, 400);

  render(<TranslatePage />);
  type("Xin chào");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Tối đa 1.000 ký tự.");
});

test("lịch sử khôi phục bản dịch cũ mà không gọi AI", async () => {
  mockFetch(TRANSLATION);
  localStorage.setItem(
    "translationHistory",
    JSON.stringify([
      {
        id: "h1",
        from: "vi",
        to: "zh",
        text: "Cảm ơn",
        translation: {
          detected: "vi",
          vietnamese: "Cảm ơn",
          results: [{ tone: "polite", text: "谢谢", reading: "xiè xie", note: "Lịch sự." }],
        },
        at: new Date().toISOString(),
      },
    ])
  );

  render(<TranslatePage />);
  fireEvent.click(screen.getByRole("button", { name: /Cảm ơn/ }));

  expect(screen.getByLabelText("Nội dung cần dịch")).toHaveValue("Cảm ơn");
  expect(screen.getByLabelText("Ngôn ngữ đích")).toHaveValue("zh");
  expect(await screen.findByText("谢谢")).toBeInTheDocument();
  expect(global.fetch).not.toHaveBeenCalled();
});

test("đổi ngôn ngữ đích sau khi dịch không đổi nhãn hay ngôn ngữ lưu của thẻ", async () => {
  mockFetch(TRANSLATION);
  localStorage.setItem("translatePair", JSON.stringify({ from: "vi", to: "zh" }));
  render(<TranslatePage />);
  type("Xin chào");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));
  await screen.findByText("Thân mật");

  fireEvent.change(screen.getByLabelText("Ngôn ngữ đích"), { target: { value: "ja" } });
  expect(screen.getByText("你好，我想订两个人的位子。")).toHaveAttribute("lang", "zh-CN");

  fireEvent.click(screen.getAllByRole("button", { name: "Gieo vào vườn" })[0]);
  const words = JSON.parse(localStorage.getItem("learnedWords") ?? "[]");
  expect(words[0].lang).toBe("zh");
});

test("bản dịch mới không giữ trạng thái Đã gieo của bản cũ", async () => {
  mockFetch(TRANSLATION);
  localStorage.setItem("translatePair", JSON.stringify({ from: "vi", to: "zh" }));
  render(<TranslatePage />);
  type("Xin chào");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));
  await screen.findByText("Thân mật");
  fireEvent.click(screen.getAllByRole("button", { name: "Gieo vào vườn" })[0]);
  expect(screen.getByRole("button", { name: "Đã gieo" })).toBeInTheDocument();

  mockFetch({ ...TRANSLATION, results: [{ tone: "casual", text: "谢谢", reading: "xiè xie", note: "Thân mật." }] });
  type("Cảm ơn");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));
  await screen.findByText("谢谢");
  expect(screen.queryByRole("button", { name: "Đã gieo" })).not.toBeInTheDocument();
});

test("lịch sử gắn lang cho câu tiếng Trung", () => {
  localStorage.setItem(
    "translationHistory",
    JSON.stringify([
      {
        id: "h2",
        from: "zh",
        to: "vi",
        text: "谢谢",
        translation: { detected: "zh", vietnamese: "Cảm ơn", results: [{ tone: "polite", text: "Cảm ơn", note: "" }] },
        at: new Date().toISOString(),
      },
    ])
  );
  render(<TranslatePage />);
  expect(screen.getByText("谢谢")).toHaveAttribute("lang", "zh-CN");
});

test("spoken text fills the box and translates", async () => {
  micTranscript = "Xin chào";
  mockFetch(TRANSLATION);
  render(<TranslatePage />);
  fireEvent.click(screen.getByRole("button", { name: "Nói" }));

  expect(await screen.findByText("Thân mật")).toBeInTheDocument();
  expect(screen.getByLabelText("Nội dung cần dịch")).toHaveValue("Xin chào");
  const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body as string);
  expect(body.text).toBe("Xin chào");
});

test("empty transcript does not translate", async () => {
  micTranscript = "  ";
  mockFetch(TRANSLATION);
  render(<TranslatePage />);
  fireEvent.click(screen.getByRole("button", { name: "Nói" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Không nghe rõ, nói lại nhé.");
  expect(global.fetch).not.toHaveBeenCalled();
});

test("photo button hidden without Gemini, shown with it", () => {
  providers = [{ id: "opencode" }];
  const { unmount } = render(<TranslatePage />);
  expect(screen.queryByText("photo-translate")).not.toBeInTheDocument();
  unmount();

  providers = [{ id: "gemini" }];
  render(<TranslatePage />);
  expect(screen.getByText("photo-translate")).toBeInTheDocument();
});

test("links to the two-way conversation", () => {
  render(<TranslatePage />);
  expect(screen.getByRole("link", { name: "Hội thoại hai chiều" })).toHaveAttribute("href", "/translate/conversation");
});

test("dictation over 1000 characters says why it is not translated", async () => {
  micTranscript = "a".repeat(1001);
  mockFetch(TRANSLATION);
  render(<TranslatePage />);
  fireEvent.click(screen.getByRole("button", { name: "Nói" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Tối đa 1.000 ký tự.");
  expect(global.fetch).not.toHaveBeenCalled();
});

test("mở từ menu Chia sẻ thì tự dịch đoạn được chia sẻ và xoá query", async () => {
  mockFetch({ ...TRANSLATION, results: [TRANSLATION.results[1]] });
  localStorage.setItem("translatePair", JSON.stringify({ from: "vi", to: "zh" }));
  window.history.pushState(null, "", "/translate?text=Xin+ch%C3%A0o+https%3A%2F%2Fa.com");

  render(<TranslatePage />);

  expect(await screen.findByText("您好，我想订两个人的位子。")).toBeInTheDocument();
  expect(screen.getByLabelText("Nội dung cần dịch")).toHaveValue("Xin chào");
  const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body as string);
  expect(body).toEqual({ text: "Xin chào", from: "vi", to: "zh", tone: "polite" });
  expect(window.location.search).toBe("");
});

test("Tự nhận ra câu đã đúng ngôn ngữ đích thì dịch sang tiếng Việt", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({ error: "Ngôn ngữ nguồn và đích giống nhau.", detected: "en" }) })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ detected: "en", vietnamese: "Chào buổi sáng", results: [{ tone: "polite", text: "Chào buổi sáng", note: "" }] }),
    }) as unknown as typeof fetch;
  localStorage.setItem("translatePair", JSON.stringify({ from: "auto", to: "en" }));

  render(<TranslatePage />);
  type("Good morning");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));

  expect(await screen.findAllByText("Chào buổi sáng")).not.toHaveLength(0);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  const second = JSON.parse((global.fetch as jest.Mock).mock.calls[1][1].body as string);
  expect(second).toEqual({ text: "Good morning", from: "auto", to: "vi", tone: "polite" });
  expect(JSON.parse(localStorage.getItem("translatePair")!)).toEqual({ from: "auto", to: "vi" });
});

test("the translation is scrolled into view", async () => {
  const scroll = jest.fn();
  Element.prototype.scrollIntoView = scroll;
  mockFetch(TRANSLATION);
  render(<TranslatePage />);
  type("Xin chào");
  fireEvent.click(screen.getByRole("button", { name: "Dịch" }));
  await screen.findByText("您好，我想订两个人的位子。");
  expect(scroll).toHaveBeenCalled();
});

test("Anh sang Việt: hai từ gốc khác nhau cùng một nghĩa đều gieo được", async () => {
  const toVi = { detected: "en", vietnamese: "to lớn", results: [{ tone: "polite", text: "to lớn", note: "" }] };
  mockFetch(toVi);
  localStorage.setItem("translatePair", JSON.stringify({ from: "auto", to: "vi" }));
  render(<TranslatePage />);
  for (const word of ["huge", "enormous"]) {
    type(word);
    fireEvent.click(screen.getByRole("button", { name: "Dịch" }));
    fireEvent.click(await screen.findByRole("button", { name: "Gieo từ gốc" }));
  }
  const words = JSON.parse(localStorage.getItem("learnedWords") ?? "[]");
  expect(words.map((w: { word: string }) => w.word)).toEqual(["huge", "enormous"]);
});

describe("tự dịch khi gõ", () => {
  // Every request waits until the test answers it, so late answers can be played out of order.
  let answers: ((text: string) => Promise<void>)[] = [];
  const translate = jest.fn();
  const sent = () => translate.mock.calls.map(([body]) => body.text);
  const wait = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
  const historyTexts = () => JSON.parse(localStorage.getItem("translationHistory") ?? "[]").map((entry: { text: string }) => entry.text);

  beforeEach(() => {
    jest.useFakeTimers();
    answers = [];
    localStorage.setItem("translatePair", JSON.stringify({ from: "vi", to: "zh" }));
    global.fetch = jest.fn((url: string, init?: RequestInit) => {
      // Word suggestions load their list here too.
      if (url !== "/api/translate") return Promise.reject(new Error("offline"));
      translate(JSON.parse(init?.body as string));
      return new Promise((resolve) =>
        answers.push((text) =>
          act(async () =>
            resolve({ ok: true, status: 200, json: async () => ({ detected: "vi", vietnamese: "", results: [{ tone: "polite", text, note: "" }] }) })
          )
        )
      );
    }) as unknown as typeof fetch;
  });
  afterEach(() => jest.useRealTimers());

  test("ngừng gõ mới dịch một lần, không cuộn trang và không gửi lại câu cũ", async () => {
    const scroll = jest.fn();
    Element.prototype.scrollIntoView = scroll;
    render(<TranslatePage />);
    type("Xin");
    await wait(300);
    type("Xin chào");
    await wait(1499);
    expect(sent()).toEqual([]);
    await wait(1);
    expect(sent()).toEqual(["Xin chào"]);
    expect(screen.getByRole("button", { name: "Dịch" })).toBeEnabled();
    await answers[0]("你好");
    expect(screen.getByText("你好")).toBeInTheDocument();
    expect(scroll).not.toHaveBeenCalled();
    type("Xin chào ");
    await wait(2000);
    expect(sent()).toHaveLength(1);
  });

  test("bấm Dịch trước khi hết thời gian chờ thì không gửi hai lần", async () => {
    render(<TranslatePage />);
    type("Xin chào");
    fireEvent.click(screen.getByRole("button", { name: "Dịch" }));
    await wait(2000);
    expect(sent()).toHaveLength(1);
  });

  test("câu trả lời cũ về trễ không đè bản mới; lịch sử chỉ giữ câu đầy đủ", async () => {
    render(<TranslatePage />);
    type("Xin chào");
    await wait(1500);
    await answers[0]("你好");
    type("Xin chào bạn");
    await wait(1500);
    type("Xin chào bạn nhé");
    await wait(1500);
    await answers[2]("你好呀");
    await answers[1]("你好朋友");
    expect(screen.getByText("你好呀")).toBeInTheDocument();
    expect(screen.queryByText("你好朋友")).not.toBeInTheDocument();
    expect(historyTexts()).toEqual(["Xin chào bạn nhé"]);

    type("Tạm biệt");
    await wait(1500);
    await answers[3]("再见");
    expect(historyTexts()).toEqual(["Tạm biệt", "Xin chào bạn nhé"]);
  });

  test("xoá hết chữ thì xoá kết quả và bỏ lượt đang dịch", async () => {
    render(<TranslatePage />);
    type("Xin chào");
    await wait(1500);
    type("");
    await answers[0]("你好");
    await wait(2000);
    expect(screen.queryByText("你好")).not.toBeInTheDocument();
    expect(screen.queryByText(/Đang dịch/)).not.toBeInTheDocument();
    expect(sent()).toHaveLength(1);
  });

  test("đổi ngôn ngữ đích thì dịch lại; đảo chiều thì dịch tiếp từ bản dịch", async () => {
    render(<TranslatePage />);
    type("Xin chào");
    await wait(1500);
    await answers[0]("你好");
    fireEvent.click(screen.getByRole("button", { name: "Đảo chiều" }));
    expect(screen.getByLabelText("Nội dung cần dịch")).toHaveValue("你好");
    await wait(1500);
    await answers[1]("Xin chào");
    fireEvent.change(screen.getByLabelText("Ngôn ngữ đích"), { target: { value: "en" } });
    // The text is final, so a new language does not wait as long as typing does.
    await wait(300);
    expect(translate.mock.calls[2][0]).toEqual({ text: "你好", from: "zh", to: "en", tone: "polite" });
  });

  test("mở lại mục lịch sử không gọi AI", async () => {
    render(<TranslatePage />);
    type("Xin chào");
    await wait(1500);
    await answers[0]("你好");
    type("");
    fireEvent.click(screen.getByRole("button", { name: /Xin chào/ }));
    await wait(2000);
    expect(screen.getByText("你好")).toBeInTheDocument();
    expect(sent()).toHaveLength(1);
  });
});
