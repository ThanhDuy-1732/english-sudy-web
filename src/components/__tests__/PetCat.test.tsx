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
  expect(["sit", "lick", "walk"]).toContain(cat()!.dataset.pose);
  random.mockRestore();
});
