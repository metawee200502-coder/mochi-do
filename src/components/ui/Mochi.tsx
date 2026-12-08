import type { ReactNode } from "react";

/**
 * Ten built-in mochi avatars, drawn as inline SVG (no image files to load).
 * A profile stores one as avatar_url = "preset:mochi-01" … "preset:mochi-10".
 */

type Eyes = "sparkle" | "happy" | "wink" | "sleepy" | "dot" | "heart";
type Mouth = "smile" | "open" | "cat" | "o";

interface MochiSpec {
  id: string;
  name: string;
  bg: string;
  body: string;
  shade: string;
  cheek: string;
  face: string;
  eyes: Eyes;
  mouth: Mouth;
  extra?: ReactNode;
  behind?: ReactNode;
}

const INK = "#3D2433";

export const MOCHI_AVATARS: MochiSpec[] = [
  {
    id: "mochi-01",
    name: "สตรอว์เบอร์รี",
    bg: "#FFE3EE",
    body: "#FFD1DF",
    shade: "#FFB3C9",
    cheek: "#FF8FB1",
    face: INK,
    eyes: "sparkle",
    mouth: "smile",
    extra: (
      <g>
        <path d="M24 17c3-3 6-3 8 0 2-3 5-3 8 0-2 4-5 5-8 4-3 1-6 0-8-4z" fill="#5FB878" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M32 17v-4" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: "mochi-02",
    name: "มัทฉะ",
    bg: "#DCF6E8",
    body: "#CDEBC4",
    shade: "#A9D99C",
    cheek: "#F4A7B9",
    face: INK,
    eyes: "happy",
    mouth: "cat",
    extra: (
      <g>
        <path d="M33 18c1-6 6-9 11-8-1 6-6 9-11 8z" fill="#6CC28A" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M33 18c3-3 6-5 9-6" stroke={INK} strokeWidth="1.2" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  {
    id: "mochi-03",
    name: "ซากุระ",
    bg: "#FFF0F5",
    body: "#FFE6EE",
    shade: "#FBC8D8",
    cheek: "#FF9EC0",
    face: INK,
    eyes: "dot",
    mouth: "smile",
    extra: (
      <g transform="translate(45 19)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-4" rx="2.8" ry="4" fill="#FF9EC0" stroke={INK} strokeWidth="1.2" transform={`rotate(${a})`} />
        ))}
        <circle r="1.8" fill="#FFD966" stroke={INK} strokeWidth="1" />
      </g>
    ),
  },
  {
    id: "mochi-04",
    name: "อูเบะง่วงนอน",
    bg: "#ECE5FF",
    body: "#D9CCF5",
    shade: "#C1AEEC",
    cheek: "#F4A7C9",
    face: INK,
    eyes: "sleepy",
    mouth: "o",
    extra: (
      <g fill={INK} fontFamily="system-ui, sans-serif" fontWeight="700">
        <text x="43" y="18" fontSize="8">z</text>
        <text x="49" y="12" fontSize="6">z</text>
      </g>
    ),
  },
  {
    id: "mochi-05",
    name: "มะม่วง",
    bg: "#FFF3C4",
    body: "#FFE7A3",
    shade: "#FFD46B",
    cheek: "#FFA07A",
    face: INK,
    eyes: "sparkle",
    mouth: "open",
    extra: (
      <path
        d="M46 10l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z"
        fill="#FFD966"
        stroke={INK}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    ),
  },
  {
    id: "mochi-06",
    name: "งาดำ",
    bg: "#F1E9EE",
    body: "#5E4B57",
    shade: "#4A3944",
    cheek: "#E68AAE",
    face: "#FFFFFF",
    eyes: "dot",
    mouth: "smile",
    extra: (
      <g fill="#F6EDF2">
        <ellipse cx="22" cy="28" rx="1.1" ry="0.7" transform="rotate(-30 22 28)" />
        <ellipse cx="41" cy="25" rx="1.1" ry="0.7" transform="rotate(25 41 25)" />
        <ellipse cx="33" cy="23" rx="1.1" ry="0.7" />
        <ellipse cx="46" cy="33" rx="1.1" ry="0.7" transform="rotate(40 46 33)" />
      </g>
    ),
  },
  {
    id: "mochi-07",
    name: "โซดา",
    bg: "#E0EFFF",
    body: "#CFE6FF",
    shade: "#A9D0FA",
    cheek: "#F7A8C4",
    face: INK,
    eyes: "wink",
    mouth: "smile",
    extra: <path d="M50 24c0 0-3 4-3 6a3 3 0 006 0c0-2-3-6-3-6z" fill="#8EC5FF" stroke={INK} strokeWidth="1.3" />,
  },
  {
    id: "mochi-08",
    name: "พีช",
    bg: "#FFE8DA",
    body: "#FFD6BF",
    shade: "#FFBA96",
    cheek: "#FF8F8F",
    face: INK,
    eyes: "heart",
    mouth: "smile",
    extra: (
      <g stroke={INK} strokeWidth="1.4" strokeLinejoin="round" fill="#FF7FA8">
        <path d="M17 19l-6-3v7z" />
        <path d="M17 19l6-3v7z" />
        <circle cx="17" cy="19" r="2" />
      </g>
    ),
  },
  {
    id: "mochi-09",
    name: "ช็อกโก",
    bg: "#F7EBE1",
    body: "#E8C9AF",
    shade: "#D6AC8A",
    cheek: "#F2949E",
    face: INK,
    eyes: "dot",
    mouth: "cat",
    extra: (
      <g strokeLinecap="round" strokeWidth="2">
        <path d="M24 21l2-1" stroke="#FF7FA8" />
        <path d="M30 18l2 1" stroke="#6CC28A" />
        <path d="M36 20l2-1" stroke="#8EC5FF" />
        <path d="M41 23l1.5 1.5" stroke="#FFD966" />
        <path d="M27 25l1.5 1" stroke="#C9B6FF" />
      </g>
    ),
  },
  {
    id: "mochi-10",
    name: "แมวนม",
    bg: "#FFF5F8",
    body: "#FFFFFF",
    shade: "#F3E3EA",
    cheek: "#FFB3C9",
    face: INK,
    eyes: "happy",
    mouth: "cat",
    behind: (
      <g fill="#FFFFFF" stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M15 27l1-13 10 7z" />
        <path d="M49 27l-1-13-10 7z" />
        <path d="M17.5 23l.6-5.5 4.2 3" fill="#FFC9DA" stroke="none" />
        <path d="M46.5 23l-.6-5.5-4.2 3" fill="#FFC9DA" stroke="none" />
      </g>
    ),
  },
];

const byId = new Map(MOCHI_AVATARS.map((m) => [m.id, m]));

export const PRESET_PREFIX = "preset:";
export const presetValue = (id: string) => `${PRESET_PREFIX}${id}`;
export const presetId = (avatarUrl: string | null | undefined) =>
  avatarUrl?.startsWith(PRESET_PREFIX) ? avatarUrl.slice(PRESET_PREFIX.length) : null;
export const isPreset = (avatarUrl: string | null | undefined) => {
  const id = presetId(avatarUrl);
  return id !== null && byId.has(id);
};

function Eyes({ kind, color }: { kind: Eyes; color: string }) {
  const stroke = { stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, fill: "none" };
  switch (kind) {
    case "sparkle":
      return (
        <g>
          <circle cx="25" cy="36" r="2.8" fill={color} />
          <circle cx="39" cy="36" r="2.8" fill={color} />
          <circle cx="26" cy="35" r="1" fill="#fff" />
          <circle cx="40" cy="35" r="1" fill="#fff" />
        </g>
      );
    case "happy":
      return (
        <g {...stroke}>
          <path d="M22.5 37q2.5-3.5 5 0" />
          <path d="M36.5 37q2.5-3.5 5 0" />
        </g>
      );
    case "wink":
      return (
        <g>
          <circle cx="25" cy="36" r="2.4" fill={color} />
          <path d="M36.5 36.5q2.5 2.5 5 0" {...stroke} />
        </g>
      );
    case "sleepy":
      return (
        <g {...stroke}>
          <path d="M22.5 36.5q2.5 2 5 0" />
          <path d="M36.5 36.5q2.5 2 5 0" />
        </g>
      );
    case "heart":
      return (
        <g fill="#E0457B">
          <path d="M25 39l-3.2-3.2a2 2 0 013.2-2.4 2 2 0 013.2 2.4z" />
          <path d="M39 39l-3.2-3.2a2 2 0 013.2-2.4 2 2 0 013.2 2.4z" />
        </g>
      );
    default:
      return (
        <g fill={color}>
          <circle cx="25" cy="36" r="2.2" />
          <circle cx="39" cy="36" r="2.2" />
        </g>
      );
  }
}

function Mouth({ kind, color }: { kind: Mouth; color: string }) {
  const stroke = { stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  switch (kind) {
    case "open":
      return (
        <g>
          <path d="M29 41h6q0 4-3 4t-3-4z" fill={color} />
          <path d="M30.5 43.6q1.5-1 3 0" stroke="#FF8FB1" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      );
    case "cat":
      return <path d="M28.5 41q1.75 2 3.5 0q1.75 2 3.5 0" {...stroke} />;
    case "o":
      return <ellipse cx="32" cy="42.5" rx="1.6" ry="1.9" fill={color} />;
    default:
      return <path d="M29 41.5q3 3 6 0" {...stroke} />;
  }
}

/** One mochi character, filling its box. */
export function MochiArt({ id, className }: { id: string; className?: string }) {
  const m = byId.get(id) ?? MOCHI_AVATARS[0]!;
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={`โมจิ${m.name}`}>
      <rect width="64" height="64" fill={m.bg} />
      {m.behind}
      <path
        d="M9 42c0-15 10.3-26 23-26s23 11 23 26c0 8.5-7 12.5-23 12.5S9 50.5 9 42z"
        fill={m.body}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M12.5 46.5c3 4 9.5 5.5 19.5 5.5s16.5-1.5 19.5-5.5c-.3 3.8-6.3 6-19.5 6s-19.2-2.2-19.5-6z" fill={m.shade} />
      <ellipse cx="19" cy="28" rx="3.6" ry="2.2" fill="#fff" opacity="0.7" transform="rotate(-30 19 28)" />
      <ellipse cx="19.5" cy="42" rx="3.4" ry="2.2" fill={m.cheek} opacity="0.75" />
      <ellipse cx="44.5" cy="42" rx="3.4" ry="2.2" fill={m.cheek} opacity="0.75" />
      <Eyes kind={m.eyes} color={m.face} />
      <Mouth kind={m.mouth} color={m.face} />
      {m.extra}
    </svg>
  );
}
