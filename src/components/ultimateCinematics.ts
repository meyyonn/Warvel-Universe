/**
 * Per-character ultimate cinematics.
 *
 * Each ultimate plays in three beats: a slow-motion CHARGE (the world nearly freezes
 * while the attacker powers up), a STRIKE (the attack travels or lands) and the
 * IMPACT/aftermath. Every fighter has their own look for each beat.
 */

export interface UltCine {
  id: string;
  t: number;
  dur: number;
  chargeEnd: number;
  impactAt: number;
  impacted: boolean;
  ax: number;
  ay: number;
  tx: number;
  ty: number;
  dir: number;
  aura: string;
  W: number;
  H: number;
  now: number;
  /** Draws a ghost copy of the attacker's body at a world position. */
  ghost: (x: number, y: number, alpha: number, tint: string) => void;
}

export interface UltFlags {
  vanish?: boolean;
  behind?: boolean;
  rush?: boolean;
  squash?: boolean;
}

export const ULT_TIMING = { chargeEnd: 1.2, impactAt: 1.7, dur: 2.6 };

export const ULT_FLAGS: Record<string, UltFlags> = {
  anti_zero: { vanish: true, behind: true },
  takame_eudoki: { vanish: true, behind: true },
  syphron: { rush: true },
  gigamonit: { squash: true },
  framezone: { rush: true },
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type Layer = 'back' | 'front';
interface Phase {
  cp: number; // charge progress
  sp: number; // strike progress
  ip: number; // impact / aftermath progress
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  if (r <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stroke(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  color: string,
  w: number,
  alpha: number,
  additive = true
) {
  if (pts.length < 2 || alpha <= 0) return;
  ctx.save();
  if (additive) ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  w: number,
  alpha: number,
  dash?: number[],
  rot = 0
) {
  if (rx <= 0 || ry <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function jagged(x0: number, y0: number, x1: number, y1: number, seed: number, amp: number, steps = 7) {
  const pts: Array<[number, number]> = [[x0, y0]];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    pts.push([
      lerp(x0, x1, t) + (rnd(seed + i) - 0.5) * amp,
      lerp(y0, y1, t) + (rnd(seed + i * 3.1) - 0.5) * amp,
    ]);
  }
  pts.push([x1, y1]);
  return pts;
}

// ---------------------------------------------------------------------------
// Individual ultimates
// ---------------------------------------------------------------------------

function alkefor(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const fy = c.ty + 40;
  if (layer === 'back') {
    // checkerboard materialises under the target
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 5; j++) {
        const v = ease(p.cp * 1.5 - (i + j) * 0.05) * (1 - p.ip * 0.9);
        if (v <= 0) continue;
        ctx.save();
        ctx.globalAlpha = v * 0.8;
        ctx.fillStyle = (i + j) % 2 ? '#e8b64a' : '#2a1b4d';
        ctx.fillRect(c.tx + (i - 4) * 28, fy + (j - 2) * 13 - 6, 27, 12);
        ctx.restore();
      }
    }
    // chess pieces rise around the target
    for (let k = 0; k < 4; k++) {
      const x = c.tx + (k < 2 ? -1 : 1) * (k % 2 ? 40 : 76);
      const h = 30 * ease(p.cp * 1.3 - 0.35 - k * 0.06) * (1 - p.ip);
      if (h <= 1) continue;
      ctx.save();
      ctx.globalAlpha = 0.9 * (1 - p.ip);
      ctx.fillStyle = k % 2 ? '#f5d58a' : '#8b5cf6';
      ctx.beginPath();
      ctx.moveTo(x - 9, fy);
      ctx.lineTo(x - 5, fy - h);
      ctx.lineTo(x + 5, fy - h);
      ctx.lineTo(x + 9, fy);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, fy - h - 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // checkmate: the golden cage snaps shut
    if (p.sp > 0) {
      const s = lerp(170, 54, ease(p.sp));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.9 * (1 - p.ip);
      ctx.strokeStyle = '#fcd34d';
      ctx.lineWidth = 3;
      ctx.strokeRect(c.tx - s / 2, c.ty - s * 0.55, s, s * 1.1);
      ctx.strokeRect(c.tx - s * 0.36, c.ty - s * 0.4, s * 0.72, s * 0.8);
      ctx.restore();
    }
    if (p.ip > 0) {
      for (let i = 0; i < 18; i++) {
        const a = rnd(i) * Math.PI * 2;
        const d = p.ip * (60 + rnd(i + 4) * 120);
        ctx.save();
        ctx.globalAlpha = 1 - p.ip;
        ctx.fillStyle = i % 2 ? '#fcd34d' : '#a78bfa';
        ctx.translate(c.tx + Math.cos(a) * d, c.ty + Math.sin(a) * d * 0.7);
        ctx.rotate(a + p.ip * 6);
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
      }
    }
  }
}

function allen(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  if (layer === 'back') {
    // absorbed energy streams into the attacker
    for (let i = 0; i < 44; i++) {
      const a = rnd(i) * Math.PI * 2;
      const start = 90 + rnd(i + 9) * 120;
      const r = lerp(start, 6, ease(p.cp * 1.1 - rnd(i + 3) * 0.2));
      const x = c.ax + Math.cos(a) * r;
      const y = c.ay + Math.sin(a) * r * 0.7;
      const x2 = c.ax + Math.cos(a) * (r + 16);
      const y2 = c.ay + Math.sin(a) * (r + 16) * 0.7;
      stroke(ctx, [[x, y], [x2, y2]], i % 3 ? '#fb923c' : '#fde68a', 2, 0.8 * (1 - p.sp));
    }
  } else {
    glow(ctx, c.ax, c.ay, 24 + 70 * p.cp, '#fff7d6', 0.9 * (1 - ease(p.sp)));
    glow(ctx, c.ax, c.ay, 40 + 90 * p.cp, '#f97316', 0.6 * (1 - ease(p.sp)));
    if (p.sp > 0 && p.ip <= 0) {
      const u = ease(p.sp);
      const x = lerp(c.ax, c.tx, u);
      const y = lerp(c.ay, c.ty, u);
      glow(ctx, x, y, 80, '#f97316', 0.9);
      glow(ctx, x, y, 38, '#ffffff', 1);
    }
    if (p.ip > 0) {
      for (let k = 0; k < 3; k++) {
        const e = clamp01(p.ip * 1.2 - k * 0.12);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - e) * 0.9;
        ctx.strokeStyle = k ? '#f97316' : '#fff7d6';
        ctx.lineWidth = 6 - k * 1.5;
        ctx.beginPath();
        ctx.arc(c.tx, c.ty, 14 + e * 230, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        stroke(
          ctx,
          [
            [c.tx + Math.cos(a) * 20, c.ty + Math.sin(a) * 20],
            [c.tx + Math.cos(a) * (50 + p.ip * 230), c.ty + Math.sin(a) * (50 + p.ip * 230)],
          ],
          '#fde68a',
          3,
          1 - p.ip
        );
      }
      glow(ctx, c.tx, c.ty, 150 * (1 - p.ip * 0.4), '#fff7d6', 0.8 * (1 - p.ip));
    }
  }
}

function antiZero(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  if (layer === 'back') {
    // reality cracks and glitch bars
    const step = Math.floor(c.now * 16);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd(i) * 0.4;
      const len = (40 + rnd(i + 2) * 110) * ease(p.cp);
      stroke(
        ctx,
        jagged(c.ax, c.ay, c.ax + Math.cos(a) * len, c.ay + Math.sin(a) * len * 0.8, i * 7 + step, 16),
        i % 2 ? '#ffffff' : '#c084fc',
        2,
        0.9 * (1 - p.sp * 0.5)
      );
    }
    for (let i = 0; i < 8; i++) {
      const y = c.ay - 90 + rnd(i + step) * 180;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 * p.cp * (1 - p.ip);
      ctx.fillStyle = i % 2 ? '#22d3ee' : '#f472b6';
      ctx.fillRect(c.ax - 200 + rnd(i + step * 2) * 120, y, 80 + rnd(i + 5) * 180, 3 + rnd(i + 8) * 5);
      ctx.restore();
    }
    // blink trail
    if (p.sp > 0 && p.ip <= 0) {
      for (let k = 0; k < 6; k++) {
        const u = ease(p.sp) - k * 0.1;
        if (u > 0) c.ghost(lerp(c.ax, c.tx, u), lerp(c.ay, c.ty, u), 0.45 - k * 0.07, '#c084fc');
      }
    }
  } else {
    if (p.sp > 0) {
      const o = ease(p.sp * 1.4);
      glow(ctx, c.tx, c.ty, 90 * o, '#a855f7', 0.6 * (1 - p.ip));
      ctx.save();
      ctx.globalAlpha = 0.95 * (1 - p.ip);
      ctx.fillStyle = '#05010d';
      ctx.beginPath();
      ctx.ellipse(c.tx, c.ty, 5 + 34 * o, 72 * o, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    if (p.ip > 0) {
      for (let k = 0; k < 4; k++) {
        const a = -0.9 + k * 0.6;
        stroke(
          ctx,
          [
            [c.tx - Math.cos(a) * 130, c.ty - Math.sin(a) * 130],
            [c.tx + Math.cos(a) * 130, c.ty + Math.sin(a) * 130],
          ],
          '#ffffff',
          4,
          1 - p.ip
        );
      }
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = Math.max(0, 0.55 - p.ip * 1.8);
      ctx.fillRect(c.tx - 500, c.ty - 300, 1000, 600);
      ctx.restore();
    }
  }
}

function donClaire(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const guns: Array<[number, number]> = [
    [c.ax + c.dir * 28, c.ay - 12],
    [c.ax + c.dir * 20, c.ay + 10],
  ];
  if (layer === 'back') {
    for (let i = 0; i < 12; i++) {
      const a = c.now * 3 + (i / 12) * Math.PI * 2;
      dot(ctx, c.ax + Math.cos(a) * 48, c.ay + Math.sin(a) * 24, 2.6, '#fcd34d', 0.9 * p.cp * (1 - p.ip));
    }
    guns.forEach(([x, y], gi) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(c.dir, 1);
      ctx.globalAlpha = Math.min(1, p.cp * 2) * (1 - p.ip);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, -3, 20, 6);
      ctx.fillRect(2, 2, 6, 9);
      ctx.fillStyle = gi ? '#ef4444' : '#fbbf24';
      ctx.fillRect(14, -3, 6, 2);
      ctx.restore();
    });
  } else {
    guns.forEach(([x, y]) => glow(ctx, x + c.dir * 22, y, 6 + 16 * p.cp + (p.sp > 0 && p.ip <= 0 ? 10 : 0), '#fde68a', 0.9 * (1 - p.ip)));
    if (p.sp > 0 && p.ip <= 0) {
      for (let i = 0; i < 28; i++) {
        const u = clamp01(p.sp * 1.3 - i * 0.022);
        if (u <= 0 || u >= 1) continue;
        const g = guns[i % 2];
        const sy = lerp(g[1], c.ty + (rnd(i) - 0.5) * 26, u);
        const sx = lerp(g[0] + c.dir * 22, c.tx, u);
        const bx = sx - c.dir * 46;
        stroke(ctx, [[bx, lerp(g[1], sy, 0.85)], [sx, sy]], i % 2 ? '#fecaca' : '#fde68a', 2.6, 1);
      }
    }
    if (p.ip > 0 && p.ip < 0.75) {
      const step = Math.floor(p.ip * 28);
      for (let k = 0; k < 6; k++) {
        const x = c.tx + (rnd(step + k * 3) - 0.5) * 70;
        const y = c.ty + (rnd(step + k * 5) - 0.5) * 80;
        glow(ctx, x, y, 22, '#fbbf24', 0.9);
        dot(ctx, x, y, 3, '#ffffff', 1);
      }
      ellipse(ctx, c.tx, c.ty, 20 + p.ip * 120, 20 + p.ip * 120, '#ef4444', 3, 1 - p.ip);
    }
  }
}

function gigamonit(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const ex = c.tx;
  const ey = 58;
  const open = ease(p.cp * 1.3) * (1 - p.ip * 0.7);
  if (layer === 'back') {
    if (open > 0.02) {
      ctx.save();
      ctx.globalAlpha = 0.95 * open;
      ctx.fillStyle = '#f5e6c8';
      ctx.beginPath();
      ctx.moveTo(ex - 76, ey);
      ctx.quadraticCurveTo(ex, ey - 46 * open, ex + 76, ey);
      ctx.quadraticCurveTo(ex, ey + 46 * open, ex - 76, ey);
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 3;
      ctx.stroke();
      const ix = ex + Math.sin(c.now * 3) * 18 * (1 - p.sp);
      dot(ctx, ix, ey, 21 * open, '#dc2626', 1);
      dot(ctx, ix, ey, 11 * open, '#111827', 1);
      ctx.restore();
      glow(ctx, ex, ey, 110, '#ef4444', 0.45 * open);
    }
    if (p.sp > 0) {
      // gravity cone and converging lines
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.22 * (1 - p.ip);
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.moveTo(ex - 30, ey + 20);
      ctx.lineTo(ex + 30, ey + 20);
      ctx.lineTo(c.tx + 62 - 52 * p.sp, c.ty + 42);
      ctx.lineTo(c.tx - 62 + 52 * p.sp, c.ty + 42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const r = lerp(190, 20, ease(p.sp)) + rnd(i) * 30;
        stroke(
          ctx,
          [
            [c.tx + Math.cos(a) * r, c.ty + 40 + Math.sin(a) * r * 0.3],
            [c.tx + Math.cos(a) * (r + 22), c.ty + 40 + Math.sin(a) * (r + 22) * 0.3],
          ],
          '#fecaca',
          2,
          0.8 * (1 - p.ip)
        );
      }
    }
  } else if (p.ip > 0) {
    for (let k = 0; k < 3; k++) {
      const e = clamp01(p.ip * 1.3 - k * 0.15);
      ellipse(ctx, c.tx, c.ty + 40, 20 + e * 240, (20 + e * 240) * 0.3, '#fecaca', 5 - k, 1 - e);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const len = 40 + rnd(i) * 130;
      stroke(
        ctx,
        jagged(c.tx, c.ty + 40, c.tx + Math.cos(a) * len, c.ty + 40 + Math.sin(a) * len * 0.3, i * 5, 12, 5),
        '#450a0a',
        3,
        0.9 * (1 - p.ip),
        false
      );
    }
  }
}

function gingson(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const wx = lerp(c.ax + c.dir * 12, c.tx, ease(p.sp));
  const wy = lerp(c.ay - 96, 54, ease(p.sp));
  if (layer === 'back') {
    const r = 40 * ease(p.cp * 2) * (1 - p.ip) * (1 - ease(p.sp) * 0.35);
    if (r > 2) {
      const spin = c.now * (16 * (1 - p.cp) + 1.5) * (1 - p.sp);
      ctx.save();
      ctx.translate(wx, wy);
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, spin + (i / 12) * Math.PI * 2, spin + ((i + 1) / 12) * Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? '#16a34a' : i % 2 ? '#dc2626' : '#111827';
        ctx.fill();
      }
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      dot(ctx, Math.cos(-spin * 1.6) * r * 0.8, Math.sin(-spin * 1.6) * r * 0.8, 3.2, '#ffffff', 1);
      ctx.restore();
    }
  } else {
    if (p.sp > 0.25) {
      // the wheel lands on a giant blade that drops onto the target
      const d = ease((p.sp - 0.25) / 0.75);
      const by = lerp(-60, c.ty - 12, d);
      ctx.save();
      ctx.globalAlpha = 1 - p.ip * 0.8;
      ctx.translate(c.tx, by);
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(-9, -80);
      ctx.lineTo(0, -108);
      ctx.lineTo(9, -80);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-15, -112, 30, 6);
      ctx.restore();
      glow(ctx, c.tx, by - 40, 60, '#86efac', 0.55);
    }
    if (p.ip > 0) {
      for (let i = 0; i < 30; i++) {
        const a = -Math.PI / 2 + (rnd(i) - 0.5) * 2.6;
        const sp = 90 + rnd(i + 3) * 190;
        const x = c.tx + Math.cos(a) * sp * p.ip;
        const y = c.ty + Math.sin(a) * sp * p.ip + 220 * p.ip * p.ip;
        ctx.save();
        ctx.globalAlpha = 1 - p.ip;
        ctx.fillStyle = ['#fbbf24', '#ffffff', '#ef4444', '#22c55e'][i % 4];
        ctx.translate(x, y);
        ctx.rotate(p.ip * 9 + i);
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();
      }
      ellipse(ctx, c.tx, c.ty + 40, 20 + p.ip * 150, (20 + p.ip * 150) * 0.3, '#fbbf24', 4, 1 - p.ip);
    }
  }
}

function hazarillo(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const fy = c.ay + 40;
  if (layer === 'back') {
    // hazard stripes ring
    ellipse(ctx, c.ax, fy, 56 * ease(p.cp), 18 * ease(p.cp), '#facc15', 5, 0.95 * (1 - p.ip), [12, 12]);
    ctx.save();
    ctx.lineDashOffset = 12;
    ellipse(ctx, c.ax, fy, 56 * ease(p.cp), 18 * ease(p.cp), '#111827', 5, 0.95 * (1 - p.ip), [12, 12]);
    ctx.restore();
    for (let i = 0; i < 18; i++) {
      const rise = (c.now * (24 + rnd(i) * 26) + rnd(i + 4) * 90) % 100;
      dot(ctx, c.ax + (rnd(i + 8) - 0.5) * 60, fy - rise, 2 + rnd(i + 2) * 3.2, '#4ade80', 0.75 * p.cp * (1 - p.ip));
    }
    if (p.sp > 0) {
      const reach = lerp(c.ax, c.tx, ease(p.sp));
      const pts: Array<[number, number]> = [];
      const n = 24;
      for (let i = 0; i <= n; i++) {
        const x = lerp(c.ax, reach, i / n);
        pts.push([x, fy + Math.sin(i * 0.9 - c.now * 14) * 7]);
      }
      stroke(ctx, pts, '#84cc16', 9, 0.9 * (1 - p.ip));
      stroke(ctx, pts, '#d9f99d', 3, 0.9 * (1 - p.ip));
    }
  } else if (p.ip > 0) {
    const e = ease(p.ip * 1.6);
    ctx.save();
    ctx.globalAlpha = 0.75 * (1 - p.ip * 0.5);
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.ellipse(c.tx, c.ty + 40, 76 * e, 22 * e, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (rnd(i) - 0.5) * 2.4;
      const sp = 80 + rnd(i + 3) * 120;
      dot(
        ctx,
        c.tx + Math.cos(a) * sp * p.ip,
        c.ty + 30 + Math.sin(a) * sp * p.ip + 160 * p.ip * p.ip,
        3 + rnd(i) * 2,
        '#a3e635',
        1 - p.ip
      );
    }
    const wob = 1 + Math.sin(c.now * 12) * 0.06;
    ctx.save();
    ctx.globalAlpha = 1 - p.ip;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(c.tx, c.ty - 98 * wob);
    ctx.lineTo(c.tx - 18, c.ty - 66);
    ctx.lineTo(c.tx + 18, c.ty - 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.fillRect(c.tx - 1.8, c.ty - 88, 3.6, 12);
    ctx.fillRect(c.tx - 1.8, c.ty - 72, 3.6, 3.6);
    ctx.restore();
  }
}

function morphing(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const tints = ['#a78bfa', '#f472b6', '#34d399'];
  if (layer === 'back') {
    for (let i = 0; i < 3; i++) {
      const a = c.now * 2.4 + (i / 3) * Math.PI * 2;
      c.ghost(c.ax + Math.cos(a) * 28 * p.cp, c.ay + Math.sin(a) * 12 * p.cp, 0.4 * p.cp * (1 - p.sp), tints[i]);
    }
    for (let i = 0; i < 12; i++) {
      const a = c.now * 1.6 + i;
      dot(ctx, c.ax + Math.cos(a) * 40, c.ay + Math.sin(a * 1.3) * 34, 3 + rnd(i) * 4, tints[i % 3], 0.5 * p.cp * (1 - p.sp));
    }
    if (p.sp > 0) {
      const spots: Array<[number, number]> = [
        [c.tx - c.dir * 54, c.ty],
        [c.tx - c.dir * 30, c.ty - 34],
        [c.tx - c.dir * 30, c.ty + 34],
      ];
      spots.forEach(([x, y], i) => c.ghost(x, y, 0.75 * ease(p.sp * 1.5 - i * 0.2) * (1 - p.ip), tints[i]));
    }
  } else if (p.ip > 0) {
    [-0.55, 0.55].forEach((a) => {
      stroke(
        ctx,
        [
          [c.tx - Math.cos(a) * 130, c.ty - Math.sin(a) * 130],
          [c.tx + Math.cos(a) * 130, c.ty + Math.sin(a) * 130],
        ],
        '#e9d5ff',
        5,
        1 - p.ip
      );
    });
    glow(ctx, c.tx, c.ty, 110 * (1 - p.ip * 0.3), '#c084fc', 0.7 * (1 - p.ip));
  }
}

function satanstar(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const py = 48;
  const floor = c.ty + 40;
  if (layer === 'back') {
    const sky = ctx.createLinearGradient(0, -80, 0, c.H * 0.7);
    sky.addColorStop(0, `rgba(140,10,10,${0.65 * p.cp * (1 - p.ip * 0.7)})`);
    sky.addColorStop(1, 'rgba(140,10,10,0)');
    ctx.fillStyle = sky;
    ctx.fillRect(-300, -120, c.W + 600, c.H + 240);
    const o = ease(p.cp);
    ctx.save();
    ctx.globalAlpha = 0.9 * (1 - p.ip * 0.6);
    ctx.fillStyle = '#1a0202';
    ctx.beginPath();
    ctx.ellipse(c.tx, py, 120 * o, 26 * o, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ellipse(ctx, c.tx, py, 120 * o, 26 * o, '#f97316', 4, 1 - p.ip * 0.6);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rise = (c.now * 40 + rnd(i) * 40) % 36;
      dot(ctx, c.tx + Math.cos(a) * 120 * o, py + Math.sin(a) * 26 * o - rise, 2.5 + rnd(i + 1) * 2.5, i % 2 ? '#fde047' : '#f97316', 0.85 * o * (1 - p.ip));
    }
    // meteors
    if (p.sp > 0) {
      for (let i = 0; i < 9; i++) {
        const m = clamp01(p.sp * 1.3 - i * 0.07);
        if (m <= 0 || m >= 1) continue;
        const sx = c.tx + (rnd(i) - 0.5) * 220;
        const lx = c.tx + (rnd(i + 20) - 0.5) * 130;
        const ly = floor + (rnd(i + 40) - 0.5) * 28;
        const hx = lerp(sx, lx, m);
        const hy = lerp(py, ly, m);
        const tx2 = lerp(sx, lx, Math.max(0, m - 0.22));
        const ty2 = lerp(py, ly, Math.max(0, m - 0.22));
        stroke(ctx, [[tx2, ty2], [hx, hy]], '#fb923c', 9, 0.8);
        stroke(ctx, [[tx2, ty2], [hx, hy]], '#fef08a', 3, 1);
        glow(ctx, hx, hy, 18, '#fde047', 1);
      }
    }
  } else if (p.sp > 0) {
    for (let i = 0; i < 9; i++) {
      const lx = c.tx + (rnd(i + 20) - 0.5) * 130;
      const ly = floor + (rnd(i + 40) - 0.5) * 28;
      const landedAt = (i * 0.07 + 0.77) / 1.3;
      const e = clamp01((p.sp - landedAt) * 4 + p.ip * 2);
      if (e <= 0) continue;
      glow(ctx, lx, ly, 14 + e * 56, '#f97316', 1 - e * 0.9);
      ellipse(ctx, lx, ly, 10 + e * 50, (10 + e * 50) * 0.35, '#fde047', 3, 1 - e);
    }
    if (p.ip > 0) {
      ellipse(ctx, c.tx, c.ty, 62, 20, '#f97316', 3, 1 - p.ip, [10, 8], 0);
      ctx.save();
      ctx.lineDashOffset = -c.now * 40;
      ellipse(ctx, c.tx, c.ty, 44, 14, '#fde047', 3, 1 - p.ip, [8, 6]);
      ctx.restore();
    }
  }
}

function slivetireste(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const fy = c.ay + 40;
  const mines: Array<[number, number]> = [];
  for (let i = 0; i < 7; i++) mines.push([c.tx + (rnd(i) - 0.5) * 190, fy + (rnd(i + 5) - 0.5) * 26]);
  if (layer === 'back') {
    const reach = lerp(c.ax, c.tx + 40, ease(p.cp));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.5 * (1 - p.ip);
    for (let k = 0; k <= 14; k++) {
      const x = lerp(c.ax - 30, reach, k / 14);
      ctx.beginPath();
      ctx.moveTo(x, fy - 14);
      ctx.lineTo(lerp(c.ax, x, 1.25), fy + 24);
      ctx.stroke();
    }
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(c.ax - 30, fy - 14 + r * 12);
      ctx.lineTo(reach, fy - 14 + r * 12);
      ctx.stroke();
    }
    ctx.restore();
    stroke(ctx, [[reach, fy - 22], [reach, fy + 30]], '#a5f3fc', 3, 0.95 * (1 - p.sp));
    if (p.sp > 0) {
      mines.forEach(([x, y], i) => {
        const s = ease(p.sp * 2 - i * 0.12) * (1 - (p.ip > 0 ? 0 : 0));
        if (s <= 0) return;
        const blink = 0.6 + 0.4 * Math.sin(c.now * 14 + i);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = blink * (p.ip > 0 ? 0.4 : 1);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y - 9 * s);
        ctx.lineTo(x + 8 * s, y);
        ctx.lineTo(x, y + 9 * s);
        ctx.lineTo(x - 8 * s, y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
        if (i > 0) stroke(ctx, [mines[i - 1], [x, y]], '#22d3ee', 1, 0.4 * s);
      });
    }
  } else if (p.ip > 0) {
    mines.forEach(([x, y], i) => {
      const e = clamp01(p.ip * 1.7 - i * 0.12);
      if (e <= 0 || e >= 1) return;
      glow(ctx, x, y, 20 + e * 70, '#67e8f9', 1 - e);
      ellipse(ctx, x, y, 10 + e * 62, (10 + e * 62) * 0.8, '#ecfeff', 3, 1 - e);
    });
  }
}

function soundwaste(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const beat = Math.abs(Math.sin(c.now * 14));
  if (layer === 'back') {
    // two speaker stacks, 16 cones
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 8; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = c.ax + side * (34 + col * 19);
        const y = c.ay - 36 + row * 19;
        const a = ease(p.cp * 2 - i * 0.08) * (1 - p.ip);
        if (a <= 0) continue;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#111827';
        ctx.fillRect(x - 9, y - 9, 18, 18);
        ctx.restore();
        dot(ctx, x, y, 4 + beat * 3 * p.cp, '#f472b6', a);
        ellipse(ctx, x, y, 7 + beat * 4, 7 + beat * 4, '#22d3ee', 1.4, a * 0.7);
      }
    }
    for (let k = 0; k < 3; k++) {
      const e = ((c.now * 2.2 + k / 3) % 1) * p.cp;
      ellipse(ctx, c.ax, c.ay, 20 + e * 150, (20 + e * 150) * 0.6, '#f472b6', 3, (1 - e) * 0.8 * (1 - p.sp));
    }
    // equaliser bars
    for (let k = 0; k < 26; k++) {
      const h = (6 + 36 * Math.abs(Math.sin(c.now * 9 + k * 0.7))) * p.cp * (1 - p.ip);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = k % 2 ? '#22d3ee' : '#f472b6';
      ctx.fillRect(c.ax - 120 + k * 17 * (Math.abs(c.tx - c.ax) / 350 + 0.4), c.ay + 46 - h, 9, h);
      ctx.restore();
    }
  } else {
    if (p.sp > 0 && p.ip <= 0) {
      const pts: Array<[number, number]> = [];
      const reach = lerp(c.ax, c.tx, ease(p.sp));
      const amp = 8 + 30 * Math.sin(Math.PI * p.sp);
      const n = 60;
      for (let i = 0; i <= n; i++) {
        const x = lerp(c.ax, reach, i / n);
        pts.push([x, c.ay + Math.sin(x * 0.1 - c.now * 34) * amp]);
      }
      stroke(ctx, pts, '#f472b6', 7, 0.9);
      stroke(ctx, pts, '#ffffff', 2.4, 1);
      for (let k = 0; k < 4; k++) {
        const x = reach - c.dir * k * 22;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.8 - k * 0.18;
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, c.ay, 38 + k * 6, c.dir > 0 ? -1 : Math.PI - 1, c.dir > 0 ? 1 : Math.PI + 1);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (p.ip > 0) {
      for (let k = 0; k < 4; k++) {
        const e = clamp01(p.ip * 1.5 - k * 0.12);
        ellipse(ctx, c.tx, c.ty, 14 + e * 190, 14 + e * 190, k % 2 ? '#22d3ee' : '#f472b6', 5 - k, 1 - e);
      }
      for (let i = 0; i < 10; i++) {
        const a = rnd(i) * Math.PI * 2;
        const r0 = 30 + p.ip * 60;
        stroke(
          ctx,
          jagged(c.tx + Math.cos(a) * r0, c.ty + Math.sin(a) * r0, c.tx + Math.cos(a) * (r0 + 40), c.ty + Math.sin(a) * (r0 + 40), i * 4, 10, 4),
          '#ffffff',
          2,
          1 - p.ip
        );
      }
    }
  }
}

function syphron(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  if (layer === 'back') {
    const h = 100 * ease(p.cp);
    const cx = p.sp > 0 ? lerp(c.ax, c.tx - c.dir * 44, ease(p.sp)) : c.ax;
    for (let y = -h * 0.55; y < h * 0.45; y += 3.2) {
      const ph = y * 0.13 + c.now * 5;
      const x1 = Math.sin(ph) * 20;
      dot(ctx, cx + x1, c.ay + y, 2.2, '#34d399', 0.95 * (1 - p.ip));
      dot(ctx, cx - x1, c.ay + y, 2.2, '#22d3ee', 0.95 * (1 - p.ip));
      if (Math.floor(y / 3.2) % 3 === 0) stroke(ctx, [[cx + x1, c.ay + y], [cx - x1, c.ay + y]], '#a7f3d0', 1, 0.55 * (1 - p.ip));
    }
    for (let i = 0; i < 16; i++) {
      const rise = (c.now * 36 + rnd(i) * 80) % 90;
      dot(ctx, c.ax + (rnd(i + 3) - 0.5) * 48, c.ay + 42 - rise, 1.8, '#bbf7d0', 0.85 * p.cp * (1 - p.sp));
    }
    if (p.sp > 0 && p.ip <= 0) {
      for (let k = 1; k <= 4; k++) {
        const u = ease(p.sp) - k * 0.09;
        if (u > 0) c.ghost(lerp(c.ax, c.tx - c.dir * 44, u), c.ay, 0.4 - k * 0.07, '#34d399');
      }
    }
  } else if (p.ip > 0) {
    const step = p.ip * 6;
    for (let i = 0; i < 6; i++) {
      const e = step - i;
      if (e < 0 || e > 0.7) continue;
      const x = c.tx + (rnd(i * 3) - 0.5) * 60;
      const y = c.ty + (rnd(i * 7) - 0.5) * 70;
      glow(ctx, x, y, 30, '#a7f3d0', 1 - e);
      for (let r = 0; r < 8; r++) {
        const a = (r / 8) * Math.PI * 2;
        stroke(ctx, [[x + Math.cos(a) * 6, y + Math.sin(a) * 6], [x + Math.cos(a) * (18 + e * 30), y + Math.sin(a) * (18 + e * 30)]], '#ecfdf5', 2.4, 1 - e / 0.7);
      }
    }
    if (p.ip > 0.8) {
      const e = (p.ip - 0.8) / 0.2;
      ellipse(ctx, c.tx, c.ty, 20 + e * 140, 20 + e * 140, '#34d399', 6, 1 - e);
    }
  }
}

function takame(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  if (layer === 'back') {
    for (let i = 0; i < 16; i++) {
      const a = c.now * (0.8 + rnd(i)) + i;
      const r = 16 + rnd(i + 2) * 46;
      dot(ctx, c.ax + Math.cos(a) * r, c.ay + Math.sin(a) * r * 0.7, 9 + rnd(i + 5) * 10, '#6b8f82', 0.22 * p.cp * (1 - p.sp * 0.7));
    }
    // blade glint
    if (p.cp > 0.65 && p.sp <= 0) {
      const g = Math.sin((p.cp - 0.65) * Math.PI * 2.8) * 0.5 + 0.5;
      stroke(ctx, [[c.ax + c.dir * 8, c.ay - 4], [c.ax + c.dir * 44, c.ay - 22]], '#ffffff', 2, g);
      glow(ctx, c.ax + c.dir * 44, c.ay - 22, 22, '#ffffff', g);
    }
    if (p.sp > 0) {
      const smear = clamp01(p.sp * 1.6);
      ctx.save();
      ctx.globalAlpha = 0.35 * (1 - p.ip);
      ctx.fillStyle = '#9db8ad';
      ctx.fillRect(Math.min(c.ax, c.tx), c.ay - 6, Math.abs(c.tx - c.ax) * smear, 12);
      ctx.restore();
    }
  } else {
    // the single cut: appears all at once, then flares open
    const ang = c.dir > 0 ? 0.62 : Math.PI - 0.62;
    const lx = Math.cos(ang) * 340;
    const ly = Math.sin(ang) * 340;
    const cutAt = p.sp >= 0.999 || p.ip > 0;
    if (p.sp > 0.55 && !cutAt) {
      stroke(ctx, [[c.tx - lx * 0.05, c.ty - ly * 0.05], [c.tx + lx * 0.05, c.ty + ly * 0.05]], '#ffffff', 1.5, 0.9);
    }
    if (cutAt) {
      const k = 1 - p.ip;
      stroke(ctx, [[c.tx - lx, c.ty - ly], [c.tx + lx, c.ty + ly]], '#ffffff', 3 + 10 * k, 1);
      for (const off of [-1, 1]) {
        stroke(
          ctx,
          [[c.tx - lx - off * 4, c.ty - ly + off * 12 * p.ip * 3], [c.tx + lx - off * 4, c.ty + ly + off * 12 * p.ip * 3]],
          '#a7f3d0',
          2,
          0.8 * k
        );
      }
      glow(ctx, c.tx, c.ty, 120 * k + 20, '#ecfdf5', 0.8 * k);
    }
  }
}

function titran(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const fy = c.ay + 40;
  const floorT = c.ty + 40;
  if (layer === 'back') {
    const rx = 40 + 170 * ease(p.cp);
    ctx.save();
    ctx.globalAlpha = 0.16 * (1 - p.ip);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(c.ax, fy, rx, rx * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ellipse(ctx, c.ax, fy, rx, rx * 0.3, '#fde047', 3, 0.95 * (1 - p.ip));
    for (let i = 0; i < 28; i++) {
      const a = c.now * 0.7 + (i / 28) * Math.PI * 2;
      const x = c.ax + Math.cos(a) * rx * 0.92;
      const y = fy + Math.sin(a) * rx * 0.92 * 0.3;
      stroke(ctx, [[x, y], [x, y - 5]], '#fef3c7', 2, 0.9 * (1 - p.ip));
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const x = c.ax + Math.cos(a) * rx * 0.96;
      const y = fy + Math.sin(a) * rx * 0.96 * 0.3;
      const h = 100 * ease(p.cp * 1.2) * (1 - p.ip);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, y - h, 0, y);
      g.addColorStop(0, 'rgba(254,240,138,0)');
      g.addColorStop(1, 'rgba(254,240,138,0.55)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 5, y - h, 10, h);
      ctx.restore();
    }
    if (p.sp > 0) {
      const dist = Math.abs(c.tx - c.ax) + 70;
      const r = lerp(60, dist, ease(p.sp));
      ellipse(ctx, c.ax, fy, r, r * 0.3, '#fffbeb', 4, 0.9 * (1 - p.ip));
    }
  } else if (p.sp > 0 || p.ip > 0) {
    const grow = ease(p.sp * 1.4);
    const h = 360 * grow;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(c.tx - 30, 0, c.tx + 30, 0);
    g.addColorStop(0, 'rgba(250,204,21,0)');
    g.addColorStop(0.5, 'rgba(255,251,235,0.95)');
    g.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.globalAlpha = 1 - p.ip * 0.75;
    ctx.fillStyle = g;
    ctx.fillRect(c.tx - 30 - 8 * Math.sin(c.now * 18), floorT - h, 60 + 16 * Math.sin(c.now * 18), h);
    ctx.restore();
    glow(ctx, c.tx, floorT, 90 * grow, '#fde047', 0.85 * (1 - p.ip * 0.5));
    if (p.ip > 0) {
      for (let i = 0; i < 34; i++) {
        const x = c.tx + (rnd(i) - 0.5) * 50;
        const y = floorT - p.ip * (160 + rnd(i + 3) * 260);
        dot(ctx, x, y, 2 + rnd(i + 6) * 2.4, '#fff7cc', 1 - p.ip);
      }
    }
  }
}


function fifiare(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const hot = ease(p.cp);
  if (layer === 'back') {
    // heat haze + flame column that turns from orange to blue plasma
    for (let i = 0; i < 40; i++) {
      const a = rnd(i) * Math.PI * 2;
      const rise = (c.now * (60 + rnd(i + 2) * 70) + rnd(i + 5) * 120) % 130;
      const rr = 14 + rnd(i + 8) * 38 * (1 - p.sp * 0.5);
      const col = p.cp > 0.55 ? (i % 2 ? '#93c5fd' : '#e0f2fe') : i % 2 ? '#fb923c' : '#fde047';
      dot(ctx, c.ax + Math.cos(a) * rr, c.ay + 42 - rise, 2 + rnd(i + 3) * 3, col, 0.85 * hot * (1 - p.ip));
    }
    ellipse(ctx, c.ax, c.ay + 42, 20 + 80 * hot, (20 + 80 * hot) * 0.28, p.cp > 0.55 ? '#60a5fa' : '#fb923c', 3, 0.9 * (1 - p.ip));
  } else {
    const blue = p.cp > 0.55;
    glow(ctx, c.ax, c.ay, 30 + 95 * hot, blue ? '#60a5fa' : '#f97316', (0.3 + 0.55 * hot) * (1 - ease(p.sp)));
    glow(ctx, c.ax, c.ay, 14 + 40 * hot, '#ffffff', 0.9 * hot * (1 - ease(p.sp)));
    if (p.sp > 0 && p.ip <= 0) {
      const u = ease(p.sp);
      const x = lerp(c.ax, c.tx, u);
      const y = lerp(c.ay, c.ty, u) - Math.sin(Math.PI * u) * 36;
      glow(ctx, x, y, 66, '#3b82f6', 0.95);
      glow(ctx, x, y, 34, '#e0f2fe', 1);
      dot(ctx, x, y, 11, '#ffffff', 1);
    }
    if (p.ip > 0) {
      const core = Math.max(0, 1 - p.ip * 1.5);
      glow(ctx, c.tx, c.ty, 60 + 250 * ease(p.ip), '#bfdbfe', 0.9 * (1 - p.ip * 0.7));
      glow(ctx, c.tx, c.ty, 30 + 100 * core, '#ffffff', core);
      for (let k = 0; k < 4; k++) {
        const e = clamp01(p.ip * 1.25 - k * 0.1);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - e) * 0.9;
        ctx.strokeStyle = k % 2 ? '#e0f2fe' : '#3b82f6';
        ctx.lineWidth = 8 - k * 1.5;
        ctx.beginPath();
        ctx.arc(c.tx, c.ty, 16 + e * 330, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + rnd(i) * 0.2;
        const len = (80 + rnd(i + 4) * 200) * ease(p.ip * 1.4);
        stroke(ctx, [[c.tx + Math.cos(a) * 24, c.ty + Math.sin(a) * 24], [c.tx + Math.cos(a) * (24 + len), c.ty + Math.sin(a) * (24 + len)]], i % 2 ? '#bfdbfe' : '#60a5fa', 3.5, 1 - p.ip);
      }
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = Math.max(0, 0.6 - p.ip * 2);
      ctx.fillRect(c.tx - 600, c.ty - 400, 1200, 800);
      ctx.restore();
    }
  }
}

function framezone(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const k = Math.floor(c.now * 18);
  if (layer === 'back') {
    // time-slows: vibrating ghosts and wind streaks while charging
    for (let i = 0; i < 5; i++) {
      c.ghost(c.ax + (rnd(k + i) - 0.5) * 16 * p.cp, c.ay + (rnd(k + i * 3) - 0.5) * 6, 0.22 * p.cp * (1 - p.sp), i % 2 ? '#fde047' : '#67e8f9');
    }
    for (let i = 0; i < 18; i++) {
      const y = c.ay - 70 + rnd(i) * 150;
      const x = c.ax - c.dir * (20 + rnd(i + 3) * 100);
      stroke(ctx, [[x, y], [x - c.dir * (30 + rnd(i + 6) * 50) * p.cp, y]], i % 2 ? '#fde047' : '#67e8f9', 1.8, 0.7 * (1 - p.ip));
    }
    // time-travel ring shows up for the rush
    if (p.sp > 0) {
      const r = 20 + 140 * ease(p.sp);
      ellipse(ctx, c.tx, c.ty, r, r, '#67e8f9', 3, 0.8 * (1 - p.ip), [8, 6]);
      ellipse(ctx, c.tx, c.ty, r * 0.6, r * 0.6, '#fde047', 2, 0.8 * (1 - p.ip));
      for (let i = 1; i <= 6; i++) {
        const u = ease(p.sp) - i * 0.07;
        if (u > 0 && p.ip <= 0) c.ghost(lerp(c.ax, c.tx - c.dir * 50, u), lerp(c.ay, c.ty, u), 0.5 - i * 0.07, i % 2 ? '#fde047' : '#67e8f9');
      }
    }
  } else {
    // lightning crackling around the attacker
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd(k + i);
      stroke(ctx, jagged(c.ax, c.ay, c.ax + Math.cos(a) * (30 + 50 * p.cp), c.ay + Math.sin(a) * (24 + 40 * p.cp), k + i * 9, 14), i % 2 ? '#fef08a' : '#a5f3fc', 2, (0.4 + 0.5 * p.cp) * (1 - p.sp));
    }
    if (p.sp > 0 && p.ip <= 0) {
      const x = lerp(c.ax, c.tx, ease(p.sp));
      stroke(ctx, [[c.ax, c.ay], [x, lerp(c.ay, c.ty, ease(p.sp))]], '#fde047', 10, 0.8);
      stroke(ctx, [[c.ax, c.ay], [x, lerp(c.ay, c.ty, ease(p.sp))]], '#ffffff', 3, 1);
    }
    if (p.ip > 0) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI + (p.ip > 0.3 ? 0.1 : 0);
        const len = 200 * ease(p.ip * 3);
        stroke(ctx, [[c.tx - Math.cos(a) * len, c.ty - Math.sin(a) * len], [c.tx + Math.cos(a) * len, c.ty + Math.sin(a) * len]], i % 2 ? '#fde047' : '#ffffff', 3, 1 - p.ip);
      }
      for (let r = 0; r < 3; r++) {
        const e = clamp01(p.ip * 1.4 - r * 0.12);
        ellipse(ctx, c.tx, c.ty, 14 + e * 230, 14 + e * 230, r % 2 ? '#67e8f9' : '#fde047', 5 - r, 1 - e);
      }
      glow(ctx, c.tx, c.ty, 130 * (1 - p.ip * 0.4), '#fef08a', 0.85 * (1 - p.ip));
    }
  }
}

function omnix(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) {
  const k = Math.floor(c.now * 14);
  if (layer === 'back') {
    // digital grid washes over the arena
    const gA = 0.35 * ease(p.cp) * (1 - p.ip * 0.8);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 1;
    ctx.globalAlpha = gA;
    for (let x = 0; x <= c.W; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.H);
      ctx.stroke();
    }
    for (let y = 0; y <= c.H; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.W, y);
      ctx.stroke();
    }
    ctx.restore();
    // falling code streams
    for (let i = 0; i < 26; i++) {
      const x = rnd(i) * c.W;
      const y = ((c.now * (80 + rnd(i + 2) * 120) + rnd(i + 4) * 400) % (c.H + 60)) - 30;
      stroke(ctx, [[x, y], [x, y + 16 + rnd(i + 6) * 22]], i % 3 ? '#2dd4bf' : '#ccfbf1', 2, 0.6 * ease(p.cp) * (1 - p.ip));
    }
  } else {
    // robot bodies assemble around the attacker, then flash to the target
    for (let i = 0; i < 4; i++) {
      const bx = c.ax + c.dir * (22 + i * 26) - (i % 2) * 6;
      const by = c.ay + (i % 2 ? 22 : -22);
      const a = ease(p.cp * 1.6 - i * 0.18) * (1 - ease(p.sp));
      if (a <= 0.02) continue;
      c.ghost(bx, by, 0.55 * a, '#2dd4bf');
      stroke(ctx, jagged(c.ax, c.ay, bx, by, k + i * 5, 10, 4), '#5eead4', 1.5, 0.8 * a);
    }
    if (p.sp > 0 && p.ip <= 0) {
      for (let i = 0; i < 4; i++) {
        const u = clamp01(ease(p.sp) * 1.1 - i * 0.05);
        const x = lerp(c.ax + c.dir * (22 + i * 26), c.tx, u);
        const y = lerp(c.ay + (i % 2 ? 22 : -22), c.ty + (i - 1.5) * 10, u);
        stroke(ctx, [[x - c.dir * 40, y], [x, y]], '#2dd4bf', 4, 0.9);
        dot(ctx, x, y, 5, '#ffffff', 1);
      }
    }
    if (p.ip > 0) {
      for (let i = 0; i < 14; i++) {
        const sx = c.tx + (rnd(i + k) - 0.5) * 120;
        const sy = c.ty + (rnd(i + k * 2) - 0.5) * 140;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - p.ip) * 0.85;
        ctx.fillStyle = i % 2 ? '#2dd4bf' : '#ccfbf1';
        ctx.fillRect(sx, sy, 10 + rnd(i) * 26, 3);
        ctx.restore();
      }
      for (let r = 0; r < 3; r++) {
        const e = clamp01(p.ip * 1.4 - r * 0.12);
        ellipse(ctx, c.tx, c.ty, 14 + e * 220, 14 + e * 220, r % 2 ? '#ccfbf1' : '#2dd4bf', 5 - r, 1 - e, r === 1 ? [10, 8] : undefined);
      }
      glow(ctx, c.tx, c.ty, 120 * (1 - p.ip * 0.4), '#5eead4', 0.8 * (1 - p.ip));
    }
  }
}

const STYLES: Record<string, (ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer, p: Phase) => void> = {
  alkefor,
  allen,
  anti_zero: antiZero,
  don_claire: donClaire,
  gigamonit,
  gingson,
  hazarillo,
  morphing,
  satanstar,
  slivetireste,
  soundwaste,
  syphron,
  takame_eudoki: takame,
  titran,
  fifiare,
  framezone,
  omnix,
};

function phases(c: UltCine): Phase {
  return {
    cp: clamp01(c.t / c.chargeEnd),
    sp: clamp01((c.t - c.chargeEnd) / (c.impactAt - c.chargeEnd)),
    ip: clamp01((c.t - c.impactAt) / (c.dur - c.impactAt)),
  };
}

export function drawUltimate(ctx: CanvasRenderingContext2D, c: UltCine, layer: Layer): void {
  const fn = STYLES[c.id] ?? allen;
  ctx.save();
  fn(ctx, c, layer, phases(c));
  ctx.restore();
}

/** How strongly the arena is dimmed (0..1) at this point of the cinematic. */
export function ultimateDim(c: UltCine): number {
  const ramp = clamp01(c.t / 0.45);
  const fade = 1 - clamp01((c.t - c.impactAt) / (c.dur - c.impactAt));
  const strong = c.id === 'takame_eudoki' ? 1 : 0.7;
  return ramp * (0.35 + 0.65 * fade) * strong;
}

/** Attack-pose progress (0..1) for the attacker's body animation. */
export function ultimatePoseProgress(c: UltCine): number {
  if (c.t < c.chargeEnd) return (c.t / c.chargeEnd) * 0.4;
  if (c.t < c.impactAt) return 0.4 + ((c.t - c.chargeEnd) / (c.impactAt - c.chargeEnd)) * 0.22;
  return Math.min(0.999, 0.62 + ((c.t - c.impactAt) / (c.dur - c.impactAt)) * 0.38);
}

/** World time scale during the cinematic: near-frozen while charging, then back to normal. */
export function ultimateTimeScale(c: UltCine): number {
  if (c.t < c.chargeEnd) return 0.1;
  if (c.t < c.impactAt) return lerp(0.1, 0.65, (c.t - c.chargeEnd) / (c.impactAt - c.chargeEnd));
  return 1;
}

export { ease as ultEase };
