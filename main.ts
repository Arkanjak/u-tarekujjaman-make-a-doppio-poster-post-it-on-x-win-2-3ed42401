import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1080;
const H = 1350;
const buf = new Uint8Array(W * H * 3);

type RGB = [number, number, number];

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    const dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy <= r * r) setPixel(x, y, c);
  }
}
function fillRoundedRect(x: number, y: number, w: number, h: number, r: number, c: RGB): void {
  fillRect(x + r, y, w - 2 * r, h, c);
  fillRect(x, y + r, w, h - 2 * r, c);
  fillCircle(x + r, y + r, r, c);
  fillCircle(x + w - r - 1, y + r, r, c);
  fillCircle(x + r, y + h - r - 1, r, c);
  fillCircle(x + w - r - 1, y + h - r - 1, r, c);
}
function lerp(a: number, b: number, t: number): number { return Math.round(a + (b - a) * t); }

// background gradient
const top: RGB = [11, 16, 38];
const mid: RGB = [22, 42, 92];
const bot: RGB = [10, 74, 84];
for (let y = 0; y < H; y++) {
  const t = y / (H - 1);
  let c: RGB;
  if (t < 0.55) { const u = t / 0.55; c = [lerp(top[0], mid[0], u), lerp(top[1], mid[1], u), lerp(top[2], mid[2], u)]; }
  else { const u = (t - 0.55) / 0.45; c = [lerp(mid[0], bot[0], u), lerp(mid[1], bot[1], u), lerp(mid[2], bot[2], u)]; }
  for (let x = 0; x < W; x++) setPixel(x, y, c);
}
// decorative circles
fillCircle(940, 120, 180, [28, 58, 120]);
fillCircle(940, 120, 120, [36, 78, 150]);
fillCircle(90, 1180, 150, [14, 92, 96]);
fillCircle(90, 1180, 95, [20, 120, 120]);

// 5x7 bitmap font
const FONT: Record<string, string[]> = {
  "A": [".###.","#...#","#...#","#####","#...#","#...#","#...#"],
  "B": ["####.","#...#","#...#","####.","#...#","#...#","####."],
  "C": [".####","#....","#....","#....","#....","#....",".####"],
  "D": ["####.","#...#","#...#","#...#","#...#","#...#","####."],
  "E": ["#####","#....","#....","####.","#....","#....","#####"],
  "F": ["#####","#....","#....","####.","#....","#....","#...."],
  "G": [".####","#....","#....","#.###","#...#","#...#",".###."],
  "H": ["#...#","#...#","#...#","#####","#...#","#...#","#...#"],
  "I": ["#####","..#..","..#..","..#..","..#..","..#..","#####"],
  "J": ["..###","...#.","...#.","...#.","...#.","#..#.",".##.."],
  "K": ["#...#","#..#.","#.#..","##...","#.#..","#..#.","#...#"],
  "L": ["#....","#....","#....","#....","#....","#....","#####"],
  "M": ["#...#","##.##","#.#.#","#.#.#","#...#","#...#","#...#"],
  "N": ["#...#","##..#","#.#.#","#..##","#...#","#...#","#...#"],
  "O": [".###.","#...#","#...#","#...#","#...#","#...#",".###."],
  "P": ["####.","#...#","#...#","####.","#....","#....","#...."],
  "Q": [".###.","#...#","#...#","#...#","#.#.#","#..#.",".##.#"],
  "R": ["####.","#...#","#...#","####.","#.#..","#..#.","#...#"],
  "S": [".####","#....","#....",".###.","....#","....#","####."],
  "T": ["#####","..#..","..#..","..#..","..#..","..#..","..#.."],
  "U": ["#...#","#...#","#...#","#...#","#...#","#...#",".###."],
  "V": ["#...#","#...#","#...#","#...#","#...#",".#.#.","..#.."],
  "W": ["#...#","#...#","#...#","#.#.#","#.#.#","##.##","#...#"],
  "X": ["#...#",".#.#.","..#..","..#..",".#.#.","#...#","#...#"],
  "Y": ["#...#","#...#",".#.#.","..#..","..#..","..#..","..#.."],
  "Z": ["#####","....#","...#.","..#..",".#...","#....","#####"],
  "0": [".###.","#..##","#.#.#","##..#","#...#","#...#",".###."],
  "1": ["..#..",".##..","..#..","..#..","..#..","..#..","#####"],
  "2": [".###.","#...#","....#","...#.","..#..",".#...","#####"],
  "3": ["#####","...#.","..#..","...#.","....#","#...#",".###."],
  "4": ["...#.","..##.",".#.#.","#..#.","#####","...#.","...#."],
  "5": ["#####","#....","####.","....#","....#","#...#",".###."],
  "6": [".###.","#....","#....","####.","#...#","#...#",".###."],
  "7": ["#####","....#","...#.","..#..",".#...",".#...",".#..."],
  "8": [".###.","#...#","#...#",".###.","#...#","#...#",".###."],
  "9": [".###.","#...#","#...#",".####","....#","....#",".###."],
  " ": [".....",".....",".....",".....",".....",".....","....."],
  "+": [".....","..#..","..#..","#####","..#..","..#..","....."],
  ":": [".....","..#..","..#..",".....","..#..","..#..","....."],
  ".": [".....",".....",".....",".....",".....",".##..",".##.."],
  "/": ["....#","....#","...#.","..#..",".#...","#....","#...."],
  "-": [".....",".....",".....","#####",".....",".....","....."],
  "!": ["..#..","..#..","..#..","..#..","..#..",".....","..#.."],
  "'": ["..#..","..#..",".#...",".....",".....",".....","....."],
};
function textWidth(text: string, scale: number): number {
  if (text.length === 0) return 0;
  return text.length * 5 * scale + (text.length - 1) * scale;
}
function drawText(x: number, y: number, text: string, scale: number, c: RGB): void {
  const up = text.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const glyph = FONT[ch] || FONT[" "];
    for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
      if (glyph[row][col] === "#") fillRect(cx + col * scale, y + row * scale, scale, scale, c);
    }
    cx += 6 * scale;
  }
}
function drawTextCentered(y: number, text: string, scale: number, c: RGB): void {
  drawText(Math.round((W - textWidth(text, scale)) / 2), y, text, scale, c);
}

const white: RGB = [255, 255, 255];
const mint: RGB = [94, 234, 212];
const amber: RGB = [251, 191, 36];
const soft: RGB = [203, 225, 255];

// badge
fillRoundedRect(350, 84, 380, 60, 30, amber);
drawTextCentered(103, "SMART MEETING AI", 3, [30, 20, 5]);

// title + subtitle (shadow + accent underline)
drawTextCentered(196, "DOPPIO", 24, [10, 40, 70]);
drawTextCentered(188, "DOPPIO", 24, white);
fillRoundedRect(340, 372, 400, 12, 6, amber);
drawTextCentered(404, "AI NOTE TAKER", 10, mint);
drawTextCentered(500, "NOTES THAT WRITE THEMSELVES!", 4, soft);

// waveform
const waveY = 650;
for (let i = 0; i < 36; i++) {
  const hgt = Math.round(30 + 90 * Math.abs(Math.sin(i * 0.7)) + 30 * Math.abs(Math.sin(i * 1.9)));
  const x = 150 + i * 22;
  const c: RGB = i % 3 === 0 ? amber : mint;
  fillRoundedRect(x, waveY - Math.floor(hgt / 2), 12, hgt, 6, c);
}

// meeting notes card
fillRoundedRect(140, 760, 800, 230, 28, white);
drawText(190, 790, "MEETING NOTES", 5, [15, 23, 42]);
const lineC: RGB = [148, 163, 184];
fillRect(190, 850, 650, 10, lineC);
fillRect(190, 880, 560, 10, lineC);
fillRect(190, 910, 610, 10, lineC);
fillCircle(210, 950, 10, mint);
fillRect(240, 945, 300, 10, lineC);

// bullet points
drawTextCentered(1030, "60+ LANGUAGES", 6, white);
drawTextCentered(1090, "NO BOT JOINS", 6, white);

// footer CTA
fillRoundedRect(190, 1170, 700, 84, 42, amber);
drawTextCentered(1196, "TRY FREE: HEYDOPPIO.COM", 4, [30, 20, 5]);

// PNG encoder
const crcTable: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, Buffer.from(data)])), 0);
  return Buffer.concat([len, t, Buffer.from(data), crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const idat = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", new Uint8Array(0)),
]);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const entryPosterPath = path.join(import.meta.dirname, "poster.png");
try {
  fs.writeFileSync(entryPosterPath, png);
} catch {}
try {
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, "poster.png"), png);
} catch {}
try {
  fs.copyFileSync(path.join(process.env.MAKEFUN_BOT_DIR ?? import.meta.dirname, "POST.json"), path.join(outputDir, "POST.json"));
} catch {}
console.log(`poster.png ${W}x${H} ${png.length} bytes -> ${path.join(outputDir, "poster.png")}`);
