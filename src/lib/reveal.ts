/** Scrolls a result that appeared off screen into view. */
export function reveal(element: Element | null, block: ScrollLogicalPosition = "start") {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView?.({ block, behavior: calm ? "auto" : "smooth" });
}
