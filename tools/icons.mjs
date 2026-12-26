// Original minimalist display diagnostic icon (matte slate frame + 3 RGB subpixel bars).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function blend(bg, fg, alpha) {
  const a = clamp01(alpha);
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

function roundedRectSdf(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  const outX = Math.max(qx, 0);
  const outY = Math.max(qy, 0);
  return Math.hypot(outX, outY) + Math.min(Math.max(qx, qy), 0) - r;
}

const BG = [244, 243, 239];        // #f4f3ef warm stone
const FRAME = [31, 38, 34];        // #1f2622 charcoal green
const SCREEN = [18, 22, 20];       // #121614 matte panel
const SUB_R = [208, 86, 80];       // muted coral-red
const SUB_G = [76, 168, 124];      // muted sage-green
const SUB_B = [74, 134, 204];      // muted slate-blue
const DOT = [244, 243, 239];       // crisp dead-pixel inspection reticle dot

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n / 2;
  const cy = n / 2;
  const aa = 1.0;

  for (let y = 0; y < n; y++) {
    const rowOffset = y * (n * 3 + 1);
    data[rowOffset] = 0;
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;

      // Full-bleed muted outer background with inner dark bezel
      let col = FRAME;
      const bgEdge = roundedRectSdf(px, py, cx, cy, n * 0.43, n * 0.34, n * 0.08);
      if (bgEdge > -aa) {
        // Light stone frame border look for maskable clarity
        const outerEdge = roundedRectSdf(px, py, cx, cy, n * 0.43, n * 0.34, n * 0.08);
        col = blend(FRAME, BG, clamp01(0.5 - outerEdge / aa));
        // Subtle bezel shadow on background
        col = bgEdge < 0 ? FRAME : BG;
      }
      // Actually use matte stone full icon background with crisp monitor bezel centered
      col = BG;
      const bezelDist = roundedRectSdf(px, py, cx, cy - n * 0.025, n * 0.36, n * 0.27, n * 0.055);
      col = blend(col, FRAME, clamp01(0.5 - bezelDist / aa));

      // Monitor stand stem + base
      const stemDist = roundedRectSdf(px, py, cx, cy + n * 0.275, n * 0.045, n * 0.055, n * 0.01);
      const baseDist = roundedRectSdf(px, py, cx, cy + n * 0.325, n * 0.16, n * 0.024, n * 0.02);
      const standDist = Math.min(stemDist, baseDist);
      col = blend(col, FRAME, clamp01(0.5 - standDist / aa));

      // Inner dark screen panel
      const screenDist = roundedRectSdf(px, py, cx, cy - n * 0.025, n * 0.31, n * 0.22, n * 0.028);
      col = blend(col, SCREEN, clamp01(0.5 - screenDist / aa));

      // Three crisp RGB subpixel bars centered inside screen
      const barH = n * 0.14;
      const barW = n * 0.068;
      const gap = n * 0.17;
      const barY = cy - n * 0.025;
      const barR = n * 0.022;

      const dR = roundedRectSdf(px, py, cx - gap, barY, barW, barH, barR);
      const dG = roundedRectSdf(px, py, cx, barY, barW, barH, barR);
      const dB = roundedRectSdf(px, py, cx + gap, barY, barW, barH, barR);
      col = blend(col, SUB_R, clamp01(0.5 - dR / aa));
      col = blend(col, SUB_G, clamp01(0.5 - dG / aa));
      col = blend(col, SUB_B, clamp01(0.5 - dB / aa));

      // One sharp crisp pinpoint reticle dot on top-right corner of green bar (nod to dead pixel check)
      const dotDist = Math.hypot(px - (cx + gap * 0.0), py - (barY - barH * 0.42)) - n * 0.022;
      col = blend(col, DOT, clamp01(0.5 - dotDist / aa));

      const off = rowOffset + 1 + x * 3;
      data[off] = col[0];
      data[off + 1] = col[1];
      data[off + 2] = col[2];
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
