// Drawings of Mèo Cam and its toys (components/PetCat.tsx); motion is in globals.css (.pet-*).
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

export function Walking() {
  return (
    <g className="pet-long">
      <path className="pet-tail" d="M13 32C4 30 5 20 8 13" fill="none" stroke={FUR} strokeWidth="5" strokeLinecap="round" />
      <g stroke={STRIPE} strokeWidth="5.5" strokeLinecap="round"><path className="pet-leg-b" d="M21 40v11" /><path className="pet-leg-a" d="M41 40v11" /></g>
      <rect x="11" y="24" width="38" height="20" rx="10" fill={FUR} />
      <path d="M21 24.5v6M27 24.2v7M33 24.5v6" stroke={STRIPE} strokeWidth="2.4" strokeLinecap="round" />
      <g stroke={FUR} strokeWidth="5.5" strokeLinecap="round"><path className="pet-leg-a" d="M17 40v11" /><path className="pet-leg-b" d="M45 40v11" /></g>
      <Head x={48} y={20} />
    </g>
  );
}

export function Sitting() {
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

export function Sleeping() {
  return (
    <g className="pet-breath">
      <ellipse cx="31" cy="43" rx="22" ry="11.5" fill={FUR} />
      <path d="M22 32.6v6M28 31.6v7M34 31.8v6" stroke={STRIPE} strokeWidth="2.4" strokeLinecap="round" />
      <Head x={44} y={41} asleep />
      <path d="M11 47c3 8 16 7 24 5" fill="none" stroke={STRIPE} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

/** On its back, belly up, paws in the air. */
export function Rolling() {
  return (
    <g className="pet-wiggle">
      <path className="pet-tail" d="M12 46C2 46 3 36 7 31" fill="none" stroke={STRIPE} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="29" cy="43" rx="20" ry="11.5" fill={FUR} />
      <ellipse cx="29" cy="39" rx="13" ry="6.5" fill={CREAM} />
      <g stroke={FUR} strokeWidth="5.5" strokeLinecap="round"><path className="pet-kick-a" d="M17 36v-9" /><path className="pet-kick-b" d="M25 34v-10" /><path className="pet-kick-a" d="M35 34v-9" /></g>
      <g transform="rotate(150 49 43)"><Head x={49} y={43} /></g>
    </g>
  );
}

export function Yarn() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="pet-yarn">
      <circle cx="10" cy="10" r="9" fill="#e5576b" />
      <path d="M2.5 7c5-3 10-3 15 0M1.5 11c6-3 11-3 17 0M4 15.500c4-2 8-2 12 0M7 2c-2 5-2 11 0 16M13 2c2 5 2 11 0 16" fill="none" stroke="#ffc2ca" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function Butterfly() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 20" className="pet-butterfly">
      <g className="pet-wings"><path d="M12 10C8-1 0 1 2 8c1 3 6 4 10 2zM12 10c-6 0-9 3-7 7 2 3 6 0 7-7z" fill="#5b8def" /><path d="M12 10c4-11 12-9 10-2-1 3-6 4-10 2zM12 10c6 0 9 3 7 7-2 3-6 0-7-7z" fill="#7aa5ff" /></g>
      <path d="M12 6v9" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
