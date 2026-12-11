// מצייר את אייקוני האפליקציה (PNG) בלי תלויות: node scripts/make-icons.mjs
// העיצוב: רקע ורוד מלא (מתאים גם ל-maskable), כרטיס לבן ובו שלוש שורות רשימה, הראשונה מסומנת.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = [0xef, 0xb1, 0xb3];
const CARD = [0xff, 0xff, 0xff];
const INK = [0x3a, 0x3a, 0x3a];
const LINE = [0xc9, 0xc4, 0xbe];
const CHECK = [0x2e, 0x8b, 0x57];

// צורות בקואורדינטות 0..1 (מרחק חתום: שלילי = בפנים)
const roundRect = (x, y, cx, cy, hw, hh, r) => {
  const qx = Math.abs(x - cx) - hw + r;
  const qy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const circle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
const ring = (x, y, cx, cy, r, w) => Math.abs(circle(x, y, cx, cy, r)) - w / 2;
const segment = (x, y, ax, ay, bx, by, w) => {
  const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - dx * t, py - dy * t) - w / 2;
};

// הכרטיס בתוך 62% מרכזיים — בתוך האזור הבטוח של maskable (עיגול ברדיוס 40%).
const ROWS = [0.36, 0.5, 0.64];
function colorAt(x, y) {
  const layers = [[BG, -1]];
  layers.push([CARD, roundRect(x, y, 0.5, 0.5, 0.25, 0.25, 0.05)]);
  ROWS.forEach((ry, i) => {
    layers.push([INK, ring(x, y, 0.62, ry, 0.04, 0.014)]);
    layers.push([LINE, segment(x, y, 0.33, ry, 0.53, ry, 0.022)]);
    if (i === 0) {
      layers.push([CHECK, segment(x, y, 0.595, ry, 0.615, ry + 0.025, 0.022)]);
      layers.push([CHECK, segment(x, y, 0.615, ry + 0.025, 0.66, ry - 0.035, 0.022)]);
    }
  });
  return layers;
}

function render(size) {
  const SS = 4; // דגימת-על להחלקת קצוות
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          let rgb = BG;
          for (const [color, d] of colorAt(x, y)) if (d <= 0) rgb = color;
          acc[0] += rgb[0]; acc[1] += rgb[1]; acc[2] += rgb[2];
        }
      }
      const o = py * (size * 3 + 1) + 1 + px * 3;
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(acc[c] / (SS * SS));
    }
  }
  return png(size, raw);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 ביט, RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public', { recursive: true });
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180], ['favicon-48.png', 48]]) {
  writeFileSync(`public/${name}`, render(size));
  console.log('wrote', name);
}
