"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Butterfly, Rolling, Sitting, Sleeping, Walking, Yarn } from "@/components/PetCatArt";
import { isBusyPath, isPetOn, petCheer, petLine, petStatus, PET_EVENT } from "@/lib/pet";
import { STUDY_FINISHED_EVENT } from "@/lib/sessions";

type Pose = "walk" | "run" | "sit" | "lick" | "sleep" | "yarn" | "stretch" | "roll" | "jump" | "held";
/** A short scene that interrupts the stroll: a touch, or cheering for a finished session. */
type Moment = { text: string; cheer: boolean; pose: Pose };
/** Shares of the track, 0–1 from its top left, so the cat stays on screen when the window is resized. */
type Spot = { x: number; y: number };

const [CAT_W, CAT_H] = [64, 56]; // .pet-spot at the default text size
const WALK = 60; // px per second
const RUN = 190;
const RESTS: Pose[] = ["sit", "lick", "yarn", "stretch", "roll"];
const TEXT_FIELD = "textarea, [contenteditable=true], input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=button])";
const CONTROL = "a, button, input, select, textarea, label, summary, [role=button]";
const CARDS = ".app-content :is(.panel, .postcard, .rounded-3xl)";

const isTyping = () => Boolean(document.activeElement?.matches(TEXT_FIELD));
const share = (value: number) => Math.min(1, Math.max(0, value));

/** Whether a cat at this place on screen covers no control and no text. */
function isFree(left: number, top: number): boolean {
  for (const dx of [4, 0.5 * CAT_W, CAT_W - 4]) {
    for (const dy of [6, 0.5 * CAT_H, CAT_H - 8]) {
      for (const el of document.elementsFromPoint?.(left + dx, top + dy) ?? []) {
        if (el.closest(".pet-track")) continue;
        if (el.matches(CONTROL) || [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) return false;
      }
    }
  }
  return true;
}

/** Somewhere empty to go: on top of a card when there is room, else any blank patch, else a bottom corner. */
function pickSpot(track: DOMRect): Spot {
  const [roomX, roomY] = [track.width - CAT_W, track.height - CAT_H];
  const cards = [...document.querySelectorAll(CARDS)].map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 2 * CAT_W && r.top - CAT_H >= track.top && r.top <= track.bottom);
  for (let i = 0; i < 16; i++) {
    const card = i % 2 === 0 ? cards[Math.floor(Math.random() * cards.length)] : undefined;
    const left = card ? card.left + 16 + Math.random() * (card.width - CAT_W - 32) : track.left + Math.random() * roomX;
    const top = card ? card.top - CAT_H + 4 : track.top + Math.random() * roomY;
    if (left >= track.left && left <= track.left + roomX && isFree(left, top)) {
      return { x: share((left - track.left) / roomX), y: share((top - track.top) / roomY) };
    }
  }
  return { x: Math.random() < 0.5 ? 0 : 1, y: 1 };
}

/**
 * Mèo Cam: roams the screen, sleepy until today's first finished session. It only rests where it covers no button or text,
 * and can be touched or picked up. Switch: Settings → Hồ sơ.
 */
export default function PetCat() {
  const pathname = usePathname() ?? "/";
  const trackRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false); // false on the server: the switch lives in localStorage
  const [typing, setTyping] = useState(false);
  const [awake, setAwake] = useState(false);
  const [act, setAct] = useState<Pose>("sit");
  const [chasing, setChasing] = useState(false);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [held, setHeld] = useState(false);
  const [place, setPlace] = useState({ x: 1, y: 1, seconds: 0, left: true });
  const grab = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);

  const visible = on && (held || moment?.cheer || (!typing && !isBusyPath(pathname)));

  /** Puts the cat down at a place on screen (default: where it is now, even halfway through a run). */
  const settle = useCallback((left?: number, top?: number) => {
    const track = trackRef.current?.getBoundingClientRect();
    const cat = catRef.current?.getBoundingClientRect();
    if (!track || !cat || track.width <= CAT_W || track.height <= CAT_H) return;
    const x = share(((left ?? cat.left) - track.left) / (track.width - cat.width));
    const y = share(((top ?? cat.top) - track.top) / (track.height - cat.height));
    setPlace((p) => ({ x, y, seconds: 0, left: p.left }));
  }, []);

  const play = useCallback((next: Moment) => {
    settle();
    setAct("sit");
    setChasing(false);
    setMoment(next);
  }, [settle]);

  useEffect(() => {
    const readSwitch = () => setOn(isPetOn());
    const cheer = () => {
      setAwake(petStatus().studied);
      play({ text: petCheer(Math.random()), cheer: true, pose: "jump" });
    };
    // After the event, so document.activeElement is the new one.
    const readFocus = () => setTimeout(() => setTyping(isTyping()));
    readSwitch();
    window.addEventListener(PET_EVENT, readSwitch);
    window.addEventListener(STUDY_FINISHED_EVENT, cheer);
    const focusEvents = ["focusin", "focusout", "click"] as const;
    focusEvents.forEach((name) => document.addEventListener(name, readFocus));
    return () => {
      window.removeEventListener(PET_EVENT, readSwitch);
      window.removeEventListener(STUDY_FINISHED_EVENT, cheer);
      focusEvents.forEach((name) => document.removeEventListener(name, readFocus));
    };
  }, [play]);

  useEffect(() => {
    setAwake(petStatus().studied);
    setTyping(isTyping());
  }, [pathname]);

  useEffect(() => {
    if (!moment) return;
    const timer = setTimeout(() => setMoment(null), moment.cheer ? 5000 : 4000);
    return () => clearTimeout(timer);
  }, [moment]);

  // The stroll: go somewhere, rest a while, repeat. Paused while hidden, held or during a scene.
  useEffect(() => {
    if (!visible || moment || held) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setAct(awake ? "sit" : "sleep");
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    let moving = false;
    const inTheWay = () => {
      const cat = catRef.current?.getBoundingClientRect();
      return Boolean(cat && !isFree(cat.left, cat.top));
    };

    function go() {
      const track = trackRef.current?.getBoundingClientRect();
      const cat = catRef.current?.getBoundingClientRect();
      if (!track || !cat || track.width <= CAT_W || track.height <= CAT_H) return false;
      const to = pickSpot(track);
      const dx = track.left + to.x * (track.width - cat.width) - cat.left;
      const dy = track.top + to.y * (track.height - cat.height) - cat.top;
      const chase = awake && Math.random() < 0.3;
      const run = chase || (awake && Math.hypot(dx, dy) > 280);
      const seconds = Math.max(0.6, Math.hypot(dx, dy) / (run ? RUN : WALK));
      moving = true;
      setPlace({ ...to, seconds, left: dx < 0 });
      setChasing(chase);
      setAct(run ? "run" : "walk");
      timer = setTimeout(() => {
        moving = false;
        if (!chase) return next(true);
        setAct("jump"); // the pounce; the butterfly gets away
        setChasing(false);
        timer = setTimeout(next, 1200);
      }, seconds * 1000);
      return true;
    }

    function next(arrived = false) {
      setChasing(false);
      if ((inTheWay() || (!arrived && Math.random() < (awake ? 0.6 : 0.08))) && go()) return;
      setAct(awake ? RESTS[Math.floor(Math.random() * RESTS.length)] : "sleep");
      timer = setTimeout(next, 4000 + Math.random() * 4000);
    }

    // The page moved under a resting cat: once scrolling stops, get off whatever it now covers.
    let scrolled: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      clearTimeout(scrolled);
      scrolled = setTimeout(() => {
        if (moving || !inTheWay()) return;
        clearTimeout(timer);
        next(true);
      }, 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    timer = setTimeout(next, 1200);
    return () => {
      clearTimeout(timer);
      clearTimeout(scrolled);
      window.removeEventListener("scroll", onScroll);
    };
  }, [visible, moment, held, awake]);

  function pickUp(event: PointerEvent<HTMLButtonElement>) {
    const cat = event.currentTarget.getBoundingClientRect();
    grab.current = { x: event.clientX, y: event.clientY, left: cat.left, top: cat.top, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function carry(event: PointerEvent<HTMLButtonElement>) {
    const g = grab.current;
    if (!g || !event.buttons) return;
    const [dx, dy] = [event.clientX - g.x, event.clientY - g.y];
    if (!g.moved && Math.hypot(dx, dy) < 8) return;
    if (!g.moved) {
      g.moved = true;
      setMoment(null);
      setChasing(false);
      setHeld(true);
    }
    settle(g.left + dx, g.top + dy);
  }

  function putDown() {
    if (!grab.current?.moved) return;
    setHeld(false);
    setMoment({ text: "Hihi, chỗ này cũng được đó!", cheer: false, pose: "sit" });
  }

  function touch() {
    // The click that ends a drag is not a touch.
    if (grab.current?.moved) return void (grab.current = null);
    play({ text: petLine(petStatus(), Math.random()), cheer: false, pose: Math.random() < 0.5 ? "jump" : "roll" });
  }

  if (!visible) return null;

  const pose = held ? "held" : moment?.pose ?? act;
  const at = (seconds: number) => ({ transform: `translate(${place.x * 100}%, ${place.y * 100}%)`, transitionDuration: `${seconds}s` });
  return (
    <div ref={trackRef} className="pet-track">
      {/* Always there, so it sets off from the cat; faster, so it stays ahead. */}
      <div className="pet-runner" style={at(place.seconds * 0.75)}>
        <div className={`pet-prey ${chasing ? "opacity-100" : "opacity-0"}`}><Butterfly /></div>
      </div>
      <div className="pet-runner" style={at(place.seconds)}>
        <div className="pet-spot">
          <button ref={catRef} type="button" className="pet-cat" data-pose={pose} aria-label="Mèo Cam, chạm để chơi cùng"
            onPointerDown={pickUp} onPointerMove={carry} onPointerUp={putDown} onPointerCancel={putDown} onClick={touch}>
            {moment && <span aria-hidden="true" className="pet-hearts"><i>♥</i><i>♥</i><i>♥</i></span>}
            {pose === "sleep" && <span aria-hidden="true" className="pet-zzz">z<b>z</b></span>}
            <svg aria-hidden="true" viewBox="0 0 64 56" className={place.left ? "-scale-x-100" : undefined}>
              {pose === "walk" || pose === "run" || pose === "stretch" ? <Walking /> : pose === "sleep" ? <Sleeping /> : pose === "roll" ? <Rolling /> : <Sitting />}
            </svg>
            {pose === "yarn" && <Yarn />}
          </button>
          <span role="status" className={`pet-says ${place.x < 0.5 ? "left-0" : "right-0"} ${place.y < 0.15 ? "top-full mt-2" : "bottom-full mb-2"}`}>{moment?.text}</span>
        </div>
      </div>
    </div>
  );
}
