"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { isBusyPath, isPetOn, petCheer, petLine, petStatus, PET_EVENT } from "@/lib/pet";
import { STUDY_FINISHED_EVENT } from "@/lib/sessions";

type Act = "walk" | "sit" | "lick" | "sleep";
/** A short scene that interrupts the stroll: a touch, or cheering for a finished session. */
type Moment = { text: string; cheer: boolean };

const SPEED = 45; // px per second
const TEXT_FIELD = "textarea, [contenteditable=true], input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=button])";
const isTyping = () => Boolean(document.activeElement?.matches(TEXT_FIELD));

/** Mèo Cam: strolls along the bottom of the app, sleepy until today's first finished session. Switch: Settings → Hồ sơ. */
export default function PetCat() {
  const pathname = usePathname() ?? "/";
  const trackRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false); // false on the server: the switch lives in localStorage
  const [typing, setTyping] = useState(false);
  const [awake, setAwake] = useState(false);
  const [act, setAct] = useState<Act>("sit");
  const [moment, setMoment] = useState<Moment | null>(null);
  // `at` is a share of the track (0 left, 1 right), so the cat stays on screen when the window is resized.
  const [place, setPlace] = useState({ at: 1, seconds: 0, left: true });
  const atRef = useRef(place.at);

  const visible = on && (moment?.cheer || (!typing && !isBusyPath(pathname)));

  /** Stops the cat where it is now, even halfway through a walk, and plays the scene. */
  const play = useCallback((next: Moment) => {
    const track = trackRef.current?.getBoundingClientRect();
    const cat = catRef.current?.getBoundingClientRect();
    if (track && cat && track.width > cat.width) {
      const at = Math.min(1, Math.max(0, (cat.left - track.left) / (track.width - cat.width)));
      atRef.current = at;
      setPlace((p) => ({ ...p, at, seconds: 0 }));
    }
    setAct("sit");
    setMoment(next);
  }, []);

  useEffect(() => {
    const readSwitch = () => setOn(isPetOn());
    const cheer = () => {
      setAwake(petStatus().studied);
      play({ text: petCheer(Math.random()), cheer: true });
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

  // The stroll: walk somewhere, rest a while, repeat. Paused while hidden or during a scene.
  useEffect(() => {
    if (!visible || moment) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setAct(awake ? "sit" : "sleep");
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    function next() {
      const room = (trackRef.current?.clientWidth ?? 0) - (catRef.current?.offsetWidth ?? 0);
      if (room > 0 && Math.random() < (awake ? 0.5 : 0.12)) {
        const from = atRef.current;
        // Rests near either edge and only passes through the middle, where the page's buttons are.
        const edge = Math.random() * 0.1;
        const to = Math.random() < 0.5 ? edge : 1 - edge;
        const seconds = Math.max(1, (Math.abs(to - from) * room) / SPEED);
        atRef.current = to;
        setPlace({ at: to, seconds, left: to < from });
        setAct("walk");
        timer = setTimeout(next, seconds * 1000);
        return;
      }
      setAct(awake ? (Math.random() < 0.5 ? "sit" : "lick") : "sleep");
      timer = setTimeout(next, 5000 + Math.random() * 5000);
    }
    timer = setTimeout(next, 1500);
    return () => clearTimeout(timer);
  }, [visible, moment, awake]);

  if (!visible) return null;

  const pose = moment ? "jump" : act;
  return (
    <div ref={trackRef} className="pet-track">
      <div className="pet-runner" style={{ transform: `translateX(${place.at * 100}%)`, transitionDuration: `${place.seconds}s` }}>
        <div className="pet-spot">
          <button ref={catRef} type="button" className="pet-cat" data-pose={pose} aria-label="Mèo Cam, chạm để chơi cùng"
            onClick={() => play({ text: petLine(petStatus(), Math.random()), cheer: false })}>
            {moment && <span aria-hidden="true" className="pet-hearts"><i>♥</i><i>♥</i><i>♥</i></span>}
            {pose === "sleep" && <span aria-hidden="true" className="pet-zzz">z<b>z</b></span>}
            <svg aria-hidden="true" viewBox="0 0 64 56" className={place.left ? "-scale-x-100" : undefined}>
              {pose === "walk" ? <Walking /> : pose === "sleep" ? <Sleeping /> : <Sitting />}
            </svg>
          </button>
          <span role="status" className={`pet-says ${place.at < 0.5 ? "left-0" : "right-0"}`}>{moment?.text}</span>
        </div>
      </div>
    </div>
  );
}

const FUR = "#f59a3c";
const STRIPE = "#d9741f";
const CREAM = "#ffe6c9";
const INK = "#4a2b16";
const PINK = "#f28b82";

/** Head around (0, 0), looking at the reader. */
function Head({ x, y, asleep = false }: { x: number; y: number; asleep?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} className="pet-head">
      <path d="M-11-4-10-15-2-10zM11-4 10-15 2-10z" fill={FUR} stroke={FUR} strokeWidth="2" strokeLinejoin="round" />
      <path d="M-8.5-7-8-12-4-9.5zM8.5-7 8-12 4-9.5z" fill={PINK} />
      <ellipse rx="12.5" ry="10.5" fill={FUR} />
      <path d="M0-10v4M-4-9.4l.6 3.2M4-9.4l-.6 3.2" stroke={STRIPE} strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cy="4.4" rx="6" ry="4.4" fill={CREAM} />
      {asleep ? (
        <path d="M-7.5 0q2 2 4 0M3.5 0q2 2 4 0" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      ) : (
        <g className="pet-eyes" fill={INK}>
          <ellipse cx="-5.4" cy="-.6" rx="1.9" ry="2.4" /><ellipse cx="5.4" cy="-.6" rx="1.9" ry="2.4" />
          <circle cx="-4.8" cy="-1.5" r=".7" fill="#fff" /><circle cx="6" cy="-1.5" r=".7" fill="#fff" />
        </g>
      )}
      <path d="M-1.5 2.4h3L0 4z" fill={PINK} />
      <path d="M-2.6 5.4Q-1.2 6.8 0 5.2 1.2 6.8 2.6 5.4" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

function Walking() {
  return (
    <>
      <path className="pet-tail" d="M13 32C4 30 5 20 8 13" fill="none" stroke={FUR} strokeWidth="5" strokeLinecap="round" />
      <g stroke={STRIPE} strokeWidth="5.5" strokeLinecap="round"><path className="pet-leg-b" d="M21 40v11" /><path className="pet-leg-a" d="M41 40v11" /></g>
      <rect x="11" y="24" width="38" height="20" rx="10" fill={FUR} />
      <path d="M21 24.5v6M27 24.2v7M33 24.5v6" stroke={STRIPE} strokeWidth="2.4" strokeLinecap="round" />
      <g stroke={FUR} strokeWidth="5.5" strokeLinecap="round"><path className="pet-leg-a" d="M17 40v11" /><path className="pet-leg-b" d="M45 40v11" /></g>
      <Head x={48} y={20} />
    </>
  );
}

function Sitting() {
  return (
    <>
      <path className="pet-tail" d="M43 48C55 50 57 40 52 34" fill="none" stroke={STRIPE} strokeWidth="5" strokeLinecap="round" />
      <path d="M32 24c11 0 15 14 15 22 0 5-4 8-9 8H26c-5 0-9-3-9-8 0-8 4-22 15-22z" fill={FUR} />
      <ellipse cx="32" cy="41" rx="7" ry="9" fill={CREAM} />
      <path d="M18.5 41h4.5M41 41h4.5M19.5 36h3.5M41 36h3.5" stroke={STRIPE} strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="26" cy="52.5" rx="5" ry="3" fill={CREAM} />
      <ellipse className="pet-paw" cx="38" cy="52.5" rx="5" ry="3" fill={CREAM} />
      <Head x={32} y={18} />
    </>
  );
}

function Sleeping() {
  return (
    <g className="pet-breath">
      <ellipse cx="31" cy="43" rx="22" ry="11.5" fill={FUR} />
      <path d="M22 32.6v6M28 31.6v7M34 31.8v6" stroke={STRIPE} strokeWidth="2.4" strokeLinecap="round" />
      <Head x={44} y={41} asleep />
      <path d="M11 47c3 8 16 7 24 5" fill="none" stroke={STRIPE} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}
