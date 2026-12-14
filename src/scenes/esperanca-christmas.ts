import { L, Lp, blitLayer, newLayer, put, type Layer } from '../engine/gfx';
import { mulberry32 } from '../engine/math';
import {
  BARK, CBLUE, COPPER, CRED, FILAMENT, FOREST, GOLD, ICE, IVORY, JADE, LIGHT,
  LIME, MINT, MOSS, ROSE, RUBY, WHITE, WINE,
} from '../engine/palette';
import { S } from '../sky/state';
import { isNight, text, textW } from './br-kit';
import { stroke } from './esperanca-street';

const lights = [FILAMENT, RUBY, FILAMENT, MINT, FILAMENT, ICE];
const greeting = 'FELIZ NATAL';

/** Build once, including the unlit daytime colours. Only the points of light change per frame. */
export class Christmas {
  readonly layer: Layer = newLayer();
  private readonly points: { x: number; y: number; phase: number }[] = [];

  draw() {
    blitLayer(this.layer);
    if (!isNight()) return;
    const beat = Math.floor(S.ms / 190);
    for (const p of this.points) {
      const step = (beat + p.phase) % 29;
      if (step === 0) {
        put(p.x, p.y, WHITE);
        if (p.phase % 3 === 0) {
          put(p.x - 1, p.y, LIGHT); put(p.x + 1, p.y, LIGHT);
          put(p.x, p.y - 1, LIGHT); put(p.x, p.y + 1, LIGHT);
        }
      } else if (step === 1 || step === 28) put(p.x, p.y, FILAMENT);
      else if (step === 15) put(p.x, p.y, COPPER);
    }
  }

  bulb(x: number, y: number, c = FILAMENT) {
    Lp(this.layer, x, y, c);
    this.points.push({ x, y, phase: Math.abs(17 * x + 11 * y + this.points.length * 7) });
  }

  star(x: number, y: number, r: number) {
    const l = this.layer;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const sector = Math.PI * 0.4;
      const a = Math.abs(Math.atan2(i, -j) / sector);
      const theta = Math.abs(a - Math.round(a)) * sector;
      const d = Math.hypot(i, j);
      const reach = r / (Math.cos(theta) + 2.3 * Math.sin(theta));
      if (d <= reach + 1) Lp(l, x + i, y + j, d > reach ? COPPER : i < 0 ? FILAMENT : GOLD);
    }
    L(l, x, y - (r >> 1), 1, r, FILAMENT);
    if (r > 4) {
      L(l, x - 1, y - 1, 3, 3, FILAMENT);
      L(l, x - (r >> 1), y - 1, r, 1, IVORY);
    }
    this.bulb(x, y, WHITE);
  }

  bow(x: number, y: number) {
    for (const dir of [-1, 1]) {
      stroke(this.layer, x, y + 1, x + dir * 3, y + 6, WINE);
      stroke(this.layer, x, y, x + dir * 2, y + 6, ROSE);
      for (let i = 1; i <= 5; i++) {
        const h = 1 + (i >> 2);
        L(this.layer, x + dir * i, y - h, 1, h * 2 + 1, i === 4 ? WINE : CRED);
        Lp(this.layer, x + dir * i, y - h, ROSE);
      }
    }
    L(this.layer, x - 1, y - 1, 3, 3, RUBY);
    Lp(this.layer, x, y - 1, FILAMENT);
  }

  wreath(x: number, y: number, r: number) {
    const n = 6 * r;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n, u = x + Math.round(r * Math.cos(a)), v = y + Math.round(r * Math.sin(a));
      L(this.layer, u - 2, v - 1, 5, 4, FOREST);
      L(this.layer, u - 1, v - 2, 3, 4, i % 3 ? JADE : MOSS);
      Lp(this.layer, u + 1, v - 1, LIME);
    }
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * i / 6;
      this.bulb(x + Math.round(r * Math.cos(a)), y + Math.round(r * Math.sin(a)), i % 3 ? FILAMENT : RUBY);
    }
    this.bow(x, y + r);
  }

  swag(x0: number, y0: number, x1: number, y1: number, sag: number, greenery = false) {
    const n = x1 - x0;
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = x0 + i, y = Math.round(y0 + (y1 - y0) * k + 4 * sag * k * (1 - k));
      if (greenery) {
        L(this.layer, x, y - 2, 1, 5 + i % 3, FOREST);
        L(this.layer, x, y - 2 - i % 2, 1, 4, i % 3 === 1 ? MOSS : JADE);
        if (i % 3) Lp(this.layer, x, y - 2, LIME);
      } else Lp(this.layer, x, y, BARK);
      if (i % 4 === 2) this.bulb(x, y + 1, lights[(i >> 2) % lights.length]);
      if (!greenery && i % 24 === 12) {
        const len = i % 48 === 12 ? 7 : 4;
        L(this.layer, x, y + 1, 1, len, COPPER);
        this.star(x, y + len + 2, 3);
      }
    }
  }

  /** Alternating drops and five-pointed stars suspended across the street. */
  curtain(x0: number, y0: number, x1: number, y1: number, sag: number) {
    const width = x1 - x0;
    for (let i = 0; i <= width; i++) {
      const t = i / width, x = x0 + i, y = Math.round(y0 + (y1 - y0) * t + 4 * sag * t * (1 - t));
      Lp(this.layer, x, y, COPPER);
      if (i % 2 === 1) this.bulb(x, y + 1);
      if (i % 10 !== 5) continue;
      const n = i % 40 === 25 ? 21 : 4 + (i * 3) % 13;
      L(this.layer, x, y + 2, 1, n, GOLD);
      for (let j = 3; j <= n; j += 3) this.bulb(x, y + j, j % 2 ? FILAMENT : ICE);
      if (i % 40 === 25) this.star(x, y + n + 4, 6);
      else L(this.layer, x - 1, y + n + 1, 3, 3, i % 40 === 5 ? RUBY : FILAMENT);
    }
  }

  post(x: number, top: number, ground: number) {
    for (let y = top + 4; y < ground - 6; y += 6) {
      stroke(this.layer, x - 1, y, x + 2, y - 3, JADE);
      this.bulb(x, y - 1, y % 12 < 6 ? FILAMENT : RUBY);
    }
    this.star(x, top - 10, 7);
    this.bow(x, top + 8);
  }

  banner(cx: number, y: number, scale = 1) {
    const l = this.layer, w = textW(greeting, scale), x = cx - (w >> 1), h = 5 * scale;
    for (let j = -4; j < h + 4; j++) {
      const tail = 14 - Math.round((h + 8) / 2 - Math.abs(j - h / 2));
      L(l, x - tail, y + j + 4, w + 2 * tail, 1, WINE);
      L(l, x - 5, y + j, w + 10, 1, j === -4 || j === h + 3 ? FILAMENT : j < 0 ? ROSE : CRED);
    }
    text(l, greeting, x + 1, y + 1, WINE, scale);
    text(l, greeting, x, y, FILAMENT, scale);
    for (const u of [x - 6, x + w + 5]) this.star(u, y + (h >> 1), 4);
  }

  tree(x: number, base: number, height: number) {
    const l = this.layer, top = base - height, r = mulberry32(x * 53);
    L(l, x - 3, top, 7, height, BARK);
    const tiers = Math.max(3, Math.floor(height / 14)), stride = Math.floor((height - 8) / tiers);
    for (let k = tiers - 1; k >= 0; k--) {
      const half = 6 + Math.round(k / (tiers - 1) * height * 0.24);
      const y = top + k * stride;
      for (let i = -half; i <= half; i++) {
        const u = Math.abs(i / half), edge = Math.round(y + stride + 4 + 3 * (1 - u) + r() * 3);
        const start = y + Math.round(u * stride * 1.3);
        L(l, x + i, start, 1, edge - start, FOREST);
        for (let v = start; v < edge - 2; v++) {
          const tuft = ((i + 64 + (v >> 2)) % 6) - 3;
          const shade = (v + Math.abs(tuft) + (k % 2) * 2) % 6;
          Lp(l, x + i, v, shade < 1 || r() < 0.13 ? FOREST : shade < 4 || i > half * 0.4 ? JADE : MOSS);
        }
        if (i % 2 && i < half / 2) Lp(l, x + i, edge - 5, LIME);
        const ribbon = y + stride + Math.round(3 * (1 - u * u) + 1.8 * i / half);
        if (i % 3) Lp(l, x + i, ribbon - 1, FILAMENT);
        Lp(l, x + i, ribbon, GOLD);
        if (i % 3 === 0) this.bulb(x + i, ribbon + 1, lights[Math.floor(r() * lights.length)]);
      }
    }
    for (let k = 1; k < tiers; k++) {
      const width = Math.round(height * 0.22 * k / (tiers - 1));
      for (let dx = -width + 2; dx < width; dx += 5) {
        const u = x + dx, v = top + k * stride + Math.round(stride * 0.64 + r() * 3);
        const c = lights[(dx + 90 + k * 5) % lights.length];
        if (height > 60 && (dx + width) % 10 === 2) {
          L(l, u - 1, v - 2, 3, 5, c); L(l, u - 2, v - 1, 5, 3, c);
          Lp(l, u - 1, v - 1, WHITE); Lp(l, u + 1, v + 1, COPPER);
        } else L(l, u - 1, v - 1, 3, 3, c);
        this.bulb(u, v, c);
      }
    }
    for (let k = 1; k < tiers; k += 2) this.bow(x + (k % 4 === 1 ? -1 : 1) * (4 + 2 * k), top + (k + 1) * stride + 2);
    this.star(x, top - 3, height > 55 ? 9 : 6);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 7, h = i % 2 ? 8 : 5, c = i % 2 ? CRED : i === 0 ? GOLD : CBLUE;
      L(l, u - 3, base - h, 7, h, c);
      L(l, u - 3, base - h + 1, 7, 1, WINE);
      L(l, u, base - h - 1, 1, h + 1, FILAMENT);
      Lp(l, u - 1, base - h - 2, GOLD); Lp(l, u + 1, base - h - 2, GOLD);
    }
  }
}
