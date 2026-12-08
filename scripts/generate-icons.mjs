/**
 * Generates the PNG app icons (no dependencies: draws pixels and writes PNG with zlib).
 * Run:  npm run icons
 * Output: public/icons/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
 * The design matches public/icons/icon.svg: a pink mochi with a check mark.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");
mkdirSync(outDir, { recursive: true });

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BG = hex("#ffe3ee");
const BODY = hex("#ff9ec0");
const INK = hex("#3b2a33");
const BLUSH = hex("#ff7fa8");

/* ---- PNG encoding ------------------------------------------------------ */
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* ---- Drawing (in a 512-unit space, 4×4 supersampled) ------------------- */
const distToSegment = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

/** Colour at a point of the 512×512 design, or null for transparent. */
function sample(x, y, { maskable, rounded }) {
  // Maskable icons keep content in the inner 80% "safe zone" and fill the full square.
  const s = maskable ? 0.78 : 1;
  const u = 256 + (x - 256) / s;
  const v = 256 + (y - 256) / s;

  if (rounded) {
    const r = 112;
    const cx = Math.min(Math.max(x, r), 512 - r);
    const cy = Math.min(Math.max(y, r), 512 - r);
    if (Math.hypot(x - cx, y - cy) > r) return null;
  }

  // Check mark and eyes on top
  if (distToSegment(u, v, 226, 316, 248, 338) < 8 || distToSegment(u, v, 248, 338, 290, 290) < 8) return INK;
  if (Math.hypot(u - 200, v - 262) < 16 || Math.hypot(u - 312, v - 262) < 16) return INK;

  const e = ((u - 256) / 168) ** 2 + ((v - 284) / 148) ** 2;
  if (e <= 1) {
    if (((u - 168) / 24) ** 2 + ((v - 304) / 14) ** 2 <= 1 || ((u - 344) / 24) ** 2 + ((v - 304) / 14) ** 2 <= 1) return BLUSH;
    // Outline: ~18 units thick on the inside edge of the ellipse
    const inner = ((u - 256) / 150) ** 2 + ((v - 284) / 130) ** 2;
    return inner > 1 ? INK : BODY;
  }
  return BG;
}

function render(size, opts) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = 4;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const c = sample(((px + (sx + 0.5) / ss) / size) * 512, ((py + (sy + 0.5) / ss) / size) * 512, opts);
          if (!c) continue;
          r += c[0]; g += c[1]; b += c[2]; a += 1;
        }
      }
      const i = (py * size + px) * 4;
      if (a) {
        rgba[i] = Math.round(r / a);
        rgba[i + 1] = Math.round(g / a);
        rgba[i + 2] = Math.round(b / a);
      }
      rgba[i + 3] = Math.round((a / (ss * ss)) * 255);
    }
  }
  return png(size, rgba);
}

const outputs = [
  ["icon-192.png", 192, { rounded: true, maskable: false }],
  ["icon-512.png", 512, { rounded: true, maskable: false }],
  ["icon-maskable-512.png", 512, { rounded: false, maskable: true }],
  ["apple-touch-icon.png", 180, { rounded: false, maskable: false }],
];

for (const [name, size, opts] of outputs) {
  writeFileSync(join(outDir, name), render(size, opts));
  console.log(`✓ public/icons/${name} (${size}×${size})`);
}
