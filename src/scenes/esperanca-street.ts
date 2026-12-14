import { G, L, Lp, WW, type Layer, getW, put } from '../engine/gfx';
import { mulberry32 } from '../engine/math';
import {
  BARK, BFAR, BNEAR, CBEIGE, CHURCHL, CLAY, COPPER, FARB, FOREST, GLASS, GLAZE, GLOWO,
  FILAMENT, GOLD, HAZE, INK, IVORY, JADE, LIME, LIT, MOSS, PAVER, RIDGE, ROSE, SAND, SIENNA, SKY1,
  SKY4, SLATE, STEEL, STONE, STONEL, TILEW, WDIM, WOOD,
} from '../engine/palette';
import { S } from '../sky/state';
import { windDir, windStrength } from '../sky/wind-rules';
import type { Palm } from './br-kit';

export function stroke(layer: Layer, x: number, y: number, x1: number, y1: number, c: number) {
  const n = Math.max(Math.abs(x1 - x), Math.abs(y1 - y), 1);
  for (let k = 0; k <= n; k++) Lp(layer, Math.round(x + (x1 - x) * k / n), Math.round(y + (y1 - y) * k / n), c);
}

// Broken bands of light high above the roofs. Only touch clear sky, leaving the weather and astronomy intact.
const skySeed = mulberry32(1973);
const trails = Array.from({ length: 95 }, () => ({
  x: Math.floor(skySeed() * 550) - 70, y: skySeed(), len: 6 + Math.floor(skySeed() ** 2 * 80),
}));
const sparks = Array.from({ length: 180 }, () => ({ x: Math.floor(skySeed() * WW), y: skySeed(), phase: skySeed() * 6 }));

export function highSky(horizon: number) {
  const height = horizon + G.oy;
  if (S.dayK < 0.3) {
    const limit = sparks.length * (1 - S.cloud) * (1 - S.dayK / 0.3);
    for (let i = 0; i < limit; i++) {
      const { x, y, phase } = sparks[i], row = Math.round(height * y * 0.87) - G.oy;
      const c = getW(x, row);
      if (c < SKY1 || c > SKY4) continue;
      const k = Math.sin(S.ms * 0.0012 + phase);
      put(x, row, k > 0.92 ? GLOWO : k > 0 ? WDIM : SKY4);
      if (i % 13 === 0 && k > 0.5) {
        for (const d of [-1, 1]) { put(x + d, row, SKY4); put(x, row + d, GLOWO); }
        put(x, row, TILEW);
      }
    }
  }
  for (const { x, y, len } of trails) {
    const row = Math.round(height * (0.24 + y * 0.69)) - G.oy;
    if (x + len < G.camX || x >= G.camX + G.W) continue;
    for (let i = 0; i < len; i++) {
      const yy = row - (i >> 5);
      const c = getW(x + i, yy);
      if (c < SKY1 || c > SKY4 || (i * 17 + x) % 7 < 1) continue;
      put(x + i, yy, c === SKY4 ? HAZE : c + 1);
    }
  }
}

/** Low tiled rooflines in three planes. No named landmarks in the distance. */
export function town(layer: Layer, seed: number, base: number) {
  const r = mulberry32(seed);
  for (let depth = 0; depth < 3; depth++) {
    for (let x = -8; x < WW;) {
      const w = 8 + Math.floor(r() * (14 + depth * 6));
      const y = base + depth * 15 + Math.round(Math.sin(x / 45 + seed) * 9 - r() * 18);
      const wall = depth === 0 ? FARB : depth === 1 ? RIDGE : r() < 0.5 ? BFAR : WDIM;
      const shade = depth === 0 ? RIDGE : depth === 1 ? BFAR : SLATE;
      L(layer, x, y, w, 134 - y, wall);
      L(layer, x + w - (w >> 2), y, w >> 2, 134 - y, shade);
      if (r() < 0.52) {
        for (let j = 0; j < w; j++) {
          const h = Math.round(Math.min(j, w - j) * 0.42);
          L(layer, x + j, y - h, 1, h + 1, depth === 2 ? SIENNA : shade);
          Lp(layer, x + j, y - h, depth === 2 ? COPPER : wall);
        }
      } else {
        L(layer, x, y - 1, w, 2, shade);
        L(layer, x + 2, y - 4, 4, 3, shade);
        if (r() < 0.42) {
          const h = 9 + Math.round(r() * 9);
          L(layer, x + 4, y - h, 1, h, shade);
          L(layer, x, y - h + 2, 9, 1, shade);
          L(layer, x + 1, y - h + 4, 5, 1, shade);
        }
      }
      for (let v = y + 3; v < y + 29; v += 6) for (let u = x + 2; u < x + w - 2; u += 4) {
        if (r() < 0.32) continue;
        L(layer, u, v, 2, 3, shade);
        if (depth && r() < 0.43) L(layer, u, v + 1, 1 + depth % 2, 1, r() < 0.7 ? LIT : GLAZE);
      }
      x += w;
    }
  }
}

export function roof(layer: Layer, x: number, y: number, width: number, rows: number, slope = 0) {
  for (let i = 0; i < width; i++) {
    const top = y + Math.round(i * slope);
    L(layer, x + i, top, 1, rows * 3 + 3, SIENNA);
    for (let k = 0; k < rows; k++) {
      const u = (i + k) % 4;
      L(layer, x + i, top + k * 3, 1, 2, u === 0 ? SIENNA : u === 1 ? SAND : CLAY);
      if (u === 2) Lp(layer, x + i, top + k * 3 + 2, COPPER);
    }
    Lp(layer, x + i, top + rows * 3 + 1, BARK);
  }
}

export function sash(layer: Layer, x: number, y: number, w: number, h: number, lit: boolean) {
  L(layer, x - 1, y - 1, w + 2, h + 3, STONE);
  L(layer, x, y, w, h, INK);
  L(layer, x + 1, y + 1, w - 2, h - 2, lit ? LIT : GLASS);
  L(layer, x + 1, y + 1, w - 2, 1, lit ? SAND : GLAZE);
  L(layer, x + w - 2, y + 2, 1, h - 3, lit ? COPPER : GLAZE);
  L(layer, x + (w >> 1), y, 1, h, BNEAR);
  L(layer, x, y + 3, w, 1, SLATE);
  L(layer, x - 1, y + h, w + 2, 1, TILEW);
  Lp(layer, x + 1, y + 2, CHURCHL);
}

export function canopy(layer: Layer, x: number, y: number, radius: number, bloom = false) {
  const r = mulberry32(913 + x * 13 + y);
  const shades = [FOREST, JADE, MOSS, LIME];
  for (let k = 0; k < 54; k++) {
    const angle = r() * Math.PI * 2, d = Math.sqrt(r()) * radius;
    const cx = Math.round(x + Math.cos(angle) * d), cy = Math.round(y + Math.sin(angle) * d * 0.62);
    const w = 3 + Math.round(radius * (0.1 + r() * 0.24));
    const shade = Math.max(0, Math.min(2, Math.floor(0.8 + r() - (cy - y + (cx - x) * 0.3) / radius * 1.6)));
    for (let i = -w; i <= w; i++) {
      const h = Math.round(Math.sqrt(w * w - i * i) * 0.71 + r() * 2);
      const top = cy - h;
      L(layer, cx + i, top, 1, h * 2, shades[shade]);
      L(layer, cx + i, top, 1, 1 + Math.floor(r() * 3), shades[shade + 1]);
      if (r() < 0.38) Lp(layer, cx + i, top - 2, shades[shade + 1]);
      if (r() < 0.28) L(layer, cx + i, cy + h - 2, 1, 3, shades[Math.max(0, shade - 1)]);
      if (bloom && r() < 0.23) {
        L(layer, cx + i, top + 1, 2, 2, ROSE);
        Lp(layer, cx + i, top, SAND);
      }
    }
  }
}

/** Clustered shade under a spreading tree. */
export function shadeTree(layer: Layer, x: number, ground: number, h: number, radius: number) {
  const fork = ground - Math.round(h * 0.48);
  L(layer, x - 3, fork, 7, ground - fork, BARK);
  L(layer, x - 2, fork, 2, ground - fork, WOOD);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 5; i++) stroke(layer, x - 2 + i, fork + 8, x + dir * (radius >> 1) + i, ground - h, i === 0 ? WOOD : BARK);
    stroke(layer, x, ground - 8, x + 6 * dir, ground, BARK);
  }
  canopy(layer, x, ground - h, radius);
}

export function bed(layer: Layer, x: number, y: number, w: number) {
  const r = mulberry32(x * 91 + y);
  L(layer, x, y - 3, w, 4, SLATE);
  L(layer, x + 1, y - 3, w - 3, 3, PAVER);
  L(layer, x - 1, y - 4, w + 1, 2, CHURCHL);
  for (let i = 0; i < w; i++) {
    const h = Math.round(r() * 5);
    const xx = x + i;
    L(layer, xx, y - 5 - h, 1, h + 1, i % 2 ? JADE : FOREST);
    L(layer, xx, y - 6 - h, 1, 2, r() < 0.4 ? LIME : MOSS);
    if (r() < 0.23) { L(layer, xx, y - 7 - h, 2, 2, ROSE); Lp(layer, xx, y - 7 - h, IVORY); }
    if (i % 8 === 1) Lp(layer, xx, y - 1, STONE);
  }
}

export function bench(layer: Layer, x: number, y: number) {
  L(layer, x - 1, y, 25, 1, SLATE);
  for (const dx of [1, 18]) {
    L(layer, x + dx, y - 9, 2, 9, BNEAR);
    L(layer, x + dx + 1, y - 9, 1, 9, STEEL);
  }
  for (const dy of [-8, -6, -3]) {
    L(layer, x, y + dy, 22, 2, WOOD);
    L(layer, x, y + dy, 21, 1, COPPER);
    Lp(layer, x + 2, y + dy, IVORY);
  }
}

/** Feathered, wind-driven fronds for the taller royal palms. */
export function royalPalm(p: Palm) {
  const t = S.ms / 1000, wind = windStrength(S.wind), dir = windDir(S.wind);
  const sway = dir * wind * 6 + Math.sin(t * (0.9 + wind) + p.ph) * (0.8 + 4 * wind);
  const crown = p.ground - p.h;
  for (let i = 0; i < p.h; i++) {
    const x = Math.round(p.x + (p.lean + sway) * (i / p.h) ** 2);
    const y = p.ground - i;
    put(x - 1, y, i % 5 ? STONEL : CBEIGE);
    put(x, y, i % 6 ? STONE : WOOD); put(x + 1, y, i % 6 ? WOOD : BARK);
    if (i < 24) put(x + 2, y, BARK);
    if (S.natal && i > 0 && i % 4 === 0) put(x + (i % 8 ? 1 : -1), y, FILAMENT);
  }
  const cx = p.x + p.lean + sway;
  for (let k = 0; k < 17; k++) {
    const a = k * 2.4 + p.ph, dx = Math.sin(a) * 38 + dir * 10 * wind;
    const rise = 6 + (k * 7) % 28, fall = 12 + 20 * Math.cos(a * 2);
    for (let i = 1; i <= 34; i++) {
      const u = i / 34, x = cx + dx * u;
      const y = crown - rise * Math.sin(u * 2.4) + fall * u * u + Math.sin(t * 2 + k) * (0.7 + 4 * wind) * u;
      const c = k % 3 ? JADE : FOREST;
      if (i > 4 && i % 3) for (let j = 1; j < 1 + 7 * Math.sin(u * 3); j++) {
        put(x + Math.sign(dx) * j * 0.42, y + j, j < 3 && k % 3 ? MOSS : c);
      }
      put(x, y, i % 4 ? MOSS : LIME);
    }
  }
  for (let i = -2; i <= 2; i++) put(cx + i, crown + (i & 1), GOLD);
}
