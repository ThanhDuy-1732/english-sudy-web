import { act, fireEvent, render, screen } from "@testing-library/react";
import PetCat from "../PetCat";
import { setPetOn } from "@/lib/pet";
import { finishSession, startSession } from "@/lib/sessions";

let pathname = "/today";
jest.mock("next/navigation", () => ({ usePathname: () => pathname }));

const cat = () => screen.queryByRole("button", { name: /Mèo Cam/ });

beforeEach(() => {
  localStorage.clear();
  pathname = "/today";
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

test("talks when touched, then goes quiet", () => {
  render(<PetCat />);
  fireEvent.click(cat()!);
  expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
  act(() => jest.advanceTimersByTime(4100));
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

test("on a study page it only drops by to cheer", () => {
  pathname = "/review";
  render(<PetCat />);
  expect(cat()).toBeNull();
  act(() => finishSession(startSession("review")));
  expect(cat()).toHaveAttribute("data-pose", "jump");
  act(() => jest.advanceTimersByTime(5100));
  expect(cat()).toBeNull();
});

test("hides while typing and when switched off", () => {
  render(<><input aria-label="ô chữ" /><PetCat /></>);
  act(() => { screen.getByLabelText("ô chữ").focus(); jest.advanceTimersByTime(1); });
  expect(cat()).toBeNull();
  act(() => { screen.getByLabelText("ô chữ").blur(); jest.advanceTimersByTime(1); });
  expect(cat()).not.toBeNull();
  act(() => setPetOn(false));
  expect(cat()).toBeNull();
});

test("strolls when today's studying is done, sleeps when it isn't", () => {
  const random = jest.spyOn(Math, "random").mockReturnValue(0.3);
  const { unmount } = render(<PetCat />);
  act(() => jest.advanceTimersByTime(1600));
  expect(cat()).toHaveAttribute("data-pose", "sleep");
  unmount();
  finishSession(startSession("review"));
  render(<PetCat />);
  act(() => jest.advanceTimersByTime(1600));
  expect(["sit", "lick", "yarn", "stretch", "roll"]).toContain(cat()!.dataset.pose);
  random.mockRestore();
});

/** jsdom has no layout: an 800×600 track with the cat at its top left, and `under` as what lies below any point. */
function layout(under: Element[]) {
  jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return this.classList.contains("pet-track") ? new DOMRect(0, 0, 864, 656) : new DOMRect(0, 0, 64, 56);
  });
  document.elementsFromPoint = () => under;
}

describe("with a layout", () => {
  beforeAll(() => {
    if (!("DOMRect" in window)) {
      Object.assign(window, { DOMRect: class { constructor(public left: number, public top: number, public width: number, public height: number) {}
        get right() { return this.left + this.width; } get bottom() { return this.top + this.height; } } });
    }
  });
  afterEach(() => {
    jest.restoreAllMocks();
    delete (document as Partial<Document>).elementsFromPoint;
  });

  test("gets off a button it covers, even when sleepy", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.9);
    layout([document.createElement("button")]);
    render(<PetCat />);
    act(() => jest.advanceTimersByTime(1300));
    expect(cat()).toHaveAttribute("data-pose", "walk");
  });

  test("sleeps on where it covers nothing", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.9);
    layout([document.createElement("div")]);
    render(<PetCat />);
    act(() => jest.advanceTimersByTime(1300));
    expect(cat()).toHaveAttribute("data-pose", "sleep");
  });

  test("can be carried and stays where it is put down; that is not a touch", () => {
    layout([]);
    render(<PetCat />);
    const drag = (type: string, clientX: number, clientY: number) =>
      fireEvent(cat()!, new MouseEvent(type, { bubbles: true, clientX, clientY, buttons: type === "pointerup" ? 0 : 1 }));
    drag("pointerdown", 10, 10);
    drag("pointermove", 410, 310);
    expect(cat()).toHaveAttribute("data-pose", "held");
    drag("pointerup", 410, 310);
    fireEvent.click(cat()!);
    expect(cat()).toHaveAttribute("data-pose", "sit");
    expect(cat()!.closest<HTMLElement>(".pet-runner")!.style.transform).toBe("translate(50%, 50%)");
  });
});
