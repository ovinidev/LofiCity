/* CENTRO: CASA DE AMIGOS (Esperança, PB), the frontage across the wide avenue (the PB-121 through
   the centre), drawn from the owner's photo (a Street View capture, used as reference only; it is not
   in the repo). In the middle the tall cream-tiled block with two bands of dark glass, a white canopy
   over the open shop floor, red-white-blue bands on its pillars, and on top a white billboard with
   the "DECORAMA" logo (blue lettering beneath a red roof), "CASA DE AMIGOS" under it, small brand panels
   either side, a rounded parapet and a row of floodlights. On the left: an orange house with tiled
   roofs and the "ZARB" board, the lilac building with "JM BOLOS", the red "ÓTICAS DINIZ" signs, a
   yellow sign and a grey building, a concrete pole and a street light. On the right: the white
   colonial front with red pilasters and four roll-up doors, "TUDO 10" and "LOJÃO" signs, a tall red
   sign at the edge, motorcycles parked at the far kerb, and in the foreground the corner of the near
   sidewalk with the traffic-light pole. A zebra crosses the avenue on the left, as in the photo.

   The avenue is one-way here, left to right (both lanes). A fixed-time traffic light controls the
   zebra (signal-rules.ts): a signal post at the far kerb just past the stripes, repeated on the head
   hanging from the arm of the near pole, and a pedestrian head on that pole. Vehicles stop at the
   stop line on red, and on yellow when they can stop in time; people step out only while vehicles
   have red (never in the clearance seconds) and the road by the stripes is clear.

   The photo shows no theatre sign, so none is drawn. The small brand panels on the billboard and the
   red sign at the right edge are not legible in the photo and are left without lettering. */
import { L, Lget, Lp, WW, blitLayer, getW, newLayer, put, rect, sx, sy } from '../engine/gfx';
import { bay, hashf, mulberry32 } from '../engine/math';
import {
  CHURCHL, FILAMENT, GLASS, GLAZE, INK, IVORY, LIT, PAVER, ROSE, SIENNA, SLATE, WINE,
  ASPH, BFAR, BMID, BNEAR, CBEIGE, CBLUE, CGREEN, CNAVY, CRED, CYELL, FBLUE, FLILAC, FORNG, GOLD, LIGHT, MAGD, STEEL, STONE,
  STONEL, TERRA, TILEW, VOID, WDIM, WHITE, WOOD, SKIN1, SKIN2, SKIN3, SKIN4, HAIR1, HAIR2, HAIR3, FPINK, AMB, FWG, SIGR, HALOOK, UMB,
} from '../engine/palette';
import { opensUmbrella } from '../actors/rain-rules';
import { type SignalState, cycleLength, pedestrianLight, pedestrianMayStart, signalAt } from '../actors/signal-rules';
import { configure, drawFarPrecip, drawNearPrecip, drawRipples, precip } from '../fx/precip';
import { drawFireworks, drawLightning } from '../fx/sky-events';
import { drawAnimalsGround, drawAnimalsPerched, drawAnimalsSky, setupAnimals, updateAnimals } from '../actors/animals';
import { drawPeople, peopleCount, setLanes, tickSpawns, updatePeople } from '../actors/people';
import { drawShopFronts, setShopFronts, shopFrontDebug, updateShopFronts } from '../actors/shopfront';
import { drawCars, setCarLanes, updateCars } from '../actors/cars';
import {
  brQueued, brSignalStats, setBrCrossing, setBrOneWay, setBrSignal, vehicleBetween, vehicleNearCrossing,
} from '../actors/br-traffic';
import { S, hourIn } from '../sky/state';
import { drawFog, drawSky, drawStreet, type Street } from './common';
import {
  type Lamp, type Opening, bandeirolas, drawOpenings, isNight, lampLight, lampPool, lampPost, lampRoadPool, nightSpill, pole,
  text, textW, wire, wireCurve,
} from './br-kit';
import { Christmas } from './esperanca-christmas';
import { bed, highSky, roof, sash, stroke, town } from './esperanca-street';
import type { Scene } from './types';

const HORIZON = 110, STREET = 147, SH = 180 - STREET, GROUND = 140;
/** The zebra on the left of the avenue (world x), as in the photo. */
const ZEBRA0 = 70, ZEBRA1 = 96;
/** The stop line, a few px before the stripes (br-traffic's STOP_GAP), and the signal post at the far kerb. */
const STOP_X = ZEBRA0 - 3, SIG_X = ZEBRA1 + 4;
const wr = mulberry32(0xca5a);
const far = newLayer(), mid = newLayer(), litMid = newLayer(), front = newLayer(), near = newLayer(), parked = newLayer();
const street: Street = { y0: STREET, base: new Uint8Array(SH * WW), pud: new Uint8Array(SH * WW), jit: precip.jit };
const LAMPS: Lamp[] = [{ x: 150, top: 70, ground: GROUND, arms: 1 }];
/** Shop fronts (drawn open or shut each frame) and the dark glass bands of the tall block. */
const shops: Opening[] = [];
const glass: Opening[] = [], sideWindows: Opening[] = [];
// the tall block
const B0 = 190, B1 = 295, BX = 242;

function buildFar() {
  town(far, 7, 51);
  for (let x = -4; x < WW;) { const w = 14 + ((wr() * 22) | 0), top = 72 + ((wr() * 18) | 0); L(far, x, top, w, GROUND - top, BFAR); x += w + ((wr() * 3) | 0); }
}

/** The tall block with the billboard. */
function buildBlock() {
  // rounded parapet behind the billboard
  for (let i = -13; i <= 13; i++) { const y = Math.round(-16 - Math.sqrt(1 - (i / 13) ** 2) * 8); L(mid, BX + i, y, 1, -14 - y, CBEIGE); L(mid, BX + i, y, 1, 2, CRED); }
  // facade: cream tiles
  L(mid, B0, 36, B1 - B0, GROUND - 36, CBEIGE);
  for (let y = 36; y < 111; y += 4) L(mid, B0, y, B1 - B0, 1, STONEL);
  // two bands of dark glass, each in two panels
  for (const [y0, y1] of [[39, 66], [74, 103]] as const) for (const [x0, x1] of [[B0 + 2, 248], [257, B1 - 2]] as const) {
    L(mid, x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2, STONE);
    for (let x = x0; x < x1; x += 8) glass.push({ x, y: y0, w: Math.min(7, x1 - x), h: y1 - y0, kind: 'win', rank: wr(), tv: false });
  }
  // white canopy, the open shop floor in two bays, pillars with red-white-blue bands
  L(mid, 181, 111, 122, 3, TILEW); L(mid, 181, 114, 122, 1, STONE);
  shops.push({ x: B0 + 3, y: 116, w: 248 - B0 - 3, h: GROUND - 116, kind: 'shop', rank: 0, tv: false });
  shops.push({ x: 258, y: 116, w: B1 - 261, h: GROUND - 116, kind: 'shop', rank: 0.1, tv: false });
  for (const px of [B0, 248, B1 - 3]) { L(mid, px, 114, px === 248 ? 10 : 3, GROUND - 114, CBEIGE); L(mid, px, 121, px === 248 ? 10 : 3, 3, CRED); L(mid, px, 124, px === 248 ? 10 : 3, 2, TILEW); L(mid, px, 126, px === 248 ? 10 : 3, 3, CBLUE); }
  // the billboard
  L(mid, B0 - 1, -16, B1 - B0 + 2, 52, TILEW); L(mid, B0 - 1, -16, B1 - B0 + 2, 1, CRED);
  L(mid, B0 - 1, 35, B1 - B0 + 2, 1, STONE);
  for (const x of [B0 + 2, B1 - 15]) {
    for (const [y, c] of [[-10, CNAVY], [2, CGREEN], [14, CRED]] as const) {
      L(mid, x, y, 12, 6, STONEL);
      L(mid, x + 1, y, 10, 5, TILEW);
      for (let j = 0; j < 8; j++) L(mid, x + 2 + j, y + 2, 1, j % 3 ? 2 : 1, c);
    }
  }
  for (let x = B0 + 4; x < B1; x += 13) {
    L(mid, x, -33, 1, 17, STEEL);
    L(mid, x - 2, -35, 5, 3, BNEAR);
    L(mid, x - 1, -34, 3, 1, LIT);
    L(mid, x + 2, -15, 3, 2, STONEL);
  }
  logo();
}

/** Pitched red surround, yellow inset and the tall blue shop lettering. */
function logo() {
  for (let dx = -37; dx <= 37; dx++) {
    const roof = -10 + Math.round(Math.abs(dx) / 5);
    L(mid, BX + dx, roof, 1, 3, CRED);
    if (Math.abs(dx) > 35) continue;
    L(mid, BX + dx, roof + 3, 1, 22 - roof, CRED);
    if (Math.abs(dx) < 33) L(mid, BX + dx, roof + 3, 1, 20 - roof, CYELL);
  }
  // The lower-case word mark follows the roof pitch. Draw the relief first.
  for (const offset of [1, 0]) {
    let x = BX - 32 + offset;
    for (const ch of 'decorama') {
      const y = -3 + Math.round(Math.abs(x - offset + 3 - BX) / 5) + offset;
      const h = 21 + offset - y;
      const ink = offset ? VOID : CBLUE;
      const stroke = (dx: number, dy: number, w: number, height: number) => L(mid, x + dx, y + dy, w, height, ink);
      stroke(0, ch === 'a' ? 5 : 1, 2, h - (ch === 'a' ? 5 : 1));
      stroke(1, 0, 4, 2);
      if (ch !== 'r' && ch !== 'm') stroke(1, h - 2, 5, 2);
      if (ch === 'a' || ch === 'e') stroke(1, ch === 'a' ? 5 : 9, 5, 2);
      if (ch === 'd') stroke(4, -7, 2, h + 7);
      if (ch === 'e') stroke(4, 1, 2, 9);
      if (ch === 'o' || ch === 'a' || ch === 'm') stroke(4, 1, 2, h - 1);
      if (ch === 'm') { stroke(5, 0, 4, 2); stroke(8, 1, 2, h - 1); }
      x += ch === 'm' ? 11 : ch === 'r' ? 6 : 8;
    }
  }
  for (const d of [-1, 1]) stroke(mid, BX - d * 5, -12, BX + d * 37, -2, CRED);
  const label = 'CASA DE AMIGOS';
  for (const dx of [1, 0]) text(mid, label, BX - (textW(label) >> 1) + dx, 28, dx ? SLATE : INK);
}

/** Continuous diagonal reflections across the panes, retaining the shared night lighting. */
function buildDayGlass() {
  for (const pane of glass) {
    const { x, y, w, h } = pane;
    L(mid, x, y, w, h, GLASS);
    for (let j = 1; j < h - 2; j++) for (let i = 0; i < w; i++) {
      const stripe = (x + i + (j >> 1)) % 41;
      if (stripe < 12 || stripe === 15) Lp(mid, x + i, y + j, stripe === 0 ? FBLUE : GLAZE);
    }
    paneDetails(pane, false);
  }
}

function shopWindows() {
  drawOpenings(sideWindows, false);
  if (!isNight()) return;
  drawOpenings(glass, false);
  for (const pane of glass) paneDetails(pane, true);
}

function paneDetails(pane: Opening, night: boolean) {
  const paint = night ? rect : dayRect;
  const dot = night ? put : dayPoint;
  const { x, y, w, h } = pane;
  paint(x, y, w, 2, INK);
  paint(x, y + 2, w, 1, BMID);
  paint(x, y + h - 2, w, 2, INK);
  const level = y + h - 3;
  if (w >= 5) {
    if (pane.rank < 0.34) {
      paint(x + 1, level - 11, 5, 12, BNEAR); paint(x + 2, level - 10, 4, 10, SLATE);
      paint(x + 2, level - 7, 4, 1, STONEL); dot(x + 4, level - 5, INK);
    } else if (pane.rank < 0.76) {
      paint(x, level - 4, w, 5, CNAVY);
      paint(x + 1, level - 5, w - 2, 4, night ? SIENNA : STEEL);
      paint(x + 1, level - 2, w - 1, 1, PAVER);
    }
    paint(x + 1, y + 4, 4, 1, night && pane.rank < 0.25 ? LIGHT : WDIM);
    paint(x, y + 7, w, 1, BNEAR);
    dot(x + 1, y + 8, TILEW);
  }
}

function dayRect(x: number, y: number, w: number, h: number, c: number) { L(mid, x, y, w, h, c); }
function dayPoint(x: number, y: number, c: number) { Lp(mid, x, y, c); }

/** A shop board with lettering centred on it. */
function board(x: number, y: number, w: number, h: number, bg: number, str: string, fg: number, s = 1, ty = -1) {
  L(mid, x, y, w, h, bg); L(mid, x, y + h, w, 1, VOID);
  if (str) text(mid, str, x + ((w - textW(str, s)) >> 1), ty < 0 ? y + ((h - 5 * s) >> 1) : ty, fg, s);
}

function buildLeft() {
  // orange house with tiled roofs and the ZARB board
  L(mid, 0, 66, 57, GROUND - 66, FORNG);
  for (let x = 0; x < 58; x++) { L(mid, x, 60 + Math.round(x * 0.08), 1, 3, TERRA); if (x % 3 === 0) Lp(mid, x, 61 + Math.round(x * 0.08), WOOD); }
  for (let x = 0; x < 50; x++) { L(mid, x, 86 + Math.round(x * 0.1), 1, 3, TERRA); if (x % 3 === 1) Lp(mid, x, 87 + Math.round(x * 0.1), WOOD); }
  L(mid, 6, 72, 10, 10, WDIM); L(mid, 24, 72, 10, 10, WDIM); L(mid, 6, 76, 10, 1, TILEW); L(mid, 24, 76, 10, 1, TILEW);
  board(2, 100, 40, 15, TILEW, 'ZARB', VOID, 2);
  L(mid, 0, 115, 57, 2, STONE);
  shops.push({ x: 4, y: 118, w: 48, h: GROUND - 118, kind: 'shop', rank: 0.2, tv: false });
  // lilac building, three storeys, with JM BOLOS
  L(mid, 57, 64, 67, GROUND - 64, FLILAC); L(mid, 56, 63, 69, 2, TILEW);
  for (const x of [71, 83, 95]) { L(mid, x - 1, 74, 9, 10, TILEW); sideWindows.push({ x, y: 75, w: 7, h: 8, kind: 'win', rank: wr(), tv: wr() < 0.3 }); }
  for (const x of [64, 108]) { L(mid, x - 1, 86, 9, 9, TILEW); sideWindows.push({ x, y: 87, w: 7, h: 7, kind: 'win', rank: wr(), tv: false }); }
  board(76, 100, 35, 15, MAGD, 'JM BOLOS', GOLD);
  Lp(mid, 78, 102, GOLD); Lp(mid, 79, 101, GOLD); Lp(mid, 80, 102, GOLD); // the little crown over the name
  shops.push({ x: 60, y: 118, w: 50, h: GROUND - 118, kind: 'shop', rank: 0.3, tv: false });
  // grey building behind, red ÓTICAS DINIZ signs
  L(mid, 124, 70, 28, GROUND - 70, STONE); L(mid, 130, 76, 6, 8, BNEAR); L(mid, 141, 76, 6, 8, BNEAR);
  L(mid, 111, 96, 41, 20, CRED); L(mid, 111, 116, 41, 1, VOID);
  text(mid, 'OTICAS', 113, 98, TILEW); text(mid, 'DINIZ', 112, 104, TILEW, 2);
  board(128, 117, 24, 7, CRED, 'DINIZ', TILEW);
  shops.push({ x: 113, y: 125, w: 36, h: GROUND - 125, kind: 'shop', rank: 0.4, tv: false });
  // the yellow sign (not legible in the photo) and the grey building next to the tall block
  L(mid, 152, 84, 34, GROUND - 84, STONE); L(mid, 160, 90, 7, 9, BNEAR); L(mid, 172, 90, 7, 9, BNEAR);
  L(mid, 150, 110, 34, 9, CYELL); L(mid, 150, 119, 34, 1, VOID); L(mid, 153, 112, 6, 5, VOID);
  shops.push({ x: 154, y: 122, w: 26, h: GROUND - 122, kind: 'shop', rank: 0.5, tv: false });
}

function buildRight() {
  // white colonial front with red pilasters, stepped parapet, blind panels and four roll-up doors
  L(mid, 297, 98, 68, GROUND - 98, TILEW);
  for (let x = 297; x < 365; x += 4) L(mid, x, 94 + ((x >> 2) % 2) * 2, 3, 4, (x >> 2) % 3 ? TILEW : CRED);
  L(mid, 296, 100, 70, 2, CRED); L(mid, 296, 104, 70, 1, CRED);
  for (const x of [297, 319, 341, 362]) L(mid, x, 100, 3, GROUND - 100, CRED);
  for (const x of [302, 324, 346]) { L(mid, x, 107, 13, 10, CRED); L(mid, x + 1, 108, 11, 8, TILEW); }
  for (const [x, w] of [[300, 10], [310, 9], [322, 18], [344, 17]] as const) {
    L(mid, x, 120, w, GROUND - 120, TILEW);
    for (let y = 121; y < GROUND; y += 2) L(mid, x, y, w, 1, STONEL);
  }
  // TUDO 10: teal upper floor, blue sign with a yellow disc
  L(mid, 365, 88, 43, GROUND - 88, FBLUE); L(mid, 364, 87, 45, 1, TILEW);
  L(mid, 372, 94, 28, 9, STONEL); // upper sign, not legible in the photo
  board(366, 110, 42, 10, CBLUE, '', TILEW);
  text(mid, 'TUDO', 369, 112, TILEW);
  for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) if ((i / 6) ** 2 + (j / 5) ** 2 <= 1) Lp(mid, 398 + i, 115 + j, CYELL);
  text(mid, '10', 395, 113, CRED);
  shops.push({ x: 369, y: 123, w: 36, h: GROUND - 123, kind: 'shop', rank: 0.15, tv: false });
  // the big grey building behind, LOJÃO
  L(mid, 408, 81, 72, GROUND - 81, BMID); for (let y = 86; y < 108; y += 6) for (let x = 412; x < 456; x += 8) L(mid, x, y, 5, 3, BNEAR);
  L(mid, 408, 98, 50, GROUND - 98, TILEW); L(mid, 408, 98, 50, 1, STONE);
  board(408, 110, 50, 11, CRED, '', TILEW);
  for (let j = -4; j <= 4; j++) for (let i = -13; i <= 13; i++) if ((i / 13) ** 2 + (j / 4) ** 2 <= 1) Lp(mid, 431 + i, 115 + j, CYELL);
  text(mid, 'LOJAO', 431 - (textW('LOJAO') >> 1), 113, CRED); Lp(mid, 436, 111, CRED); Lp(mid, 437, 112, CRED); Lp(mid, 438, 111, CRED); // the tilde of LOJÃO
  shops.push({ x: 411, y: 124, w: 44, h: GROUND - 124, kind: 'shop', rank: 0.25, tv: false });
  // the tall red sign at the right edge (its lettering is cut off in the photo)
  L(mid, 458, 44, 22, 57, CRED); L(mid, 458, 44, 1, 57, VOID);
  for (let y = 50; y < 96; y++) Lp(mid, 462 +Math.round(Math.sin(y / 8) * 3), y, TILEW);
  L(mid, 458, 101, 22, GROUND - 101, STONEL);
  shops.push({ x: 460, y: 122, w: 20, h: GROUND - 122, kind: 'shop', rank: 0.6, tv: false });
}

function buildFront() {
  L(front, 0, GROUND, WW, 7, STONE);
  for (let x = 0; x < WW; x += 8) L(front, x, GROUND + 1, 1, 5, STONEL);
  L(front, 0, 146, WW, 1, STONEL);
  for (const l of LAMPS) lampPost(front, l);
  pole(front, 165, GROUND, 74);
  // wires from the pole across to the traffic-light pole and off the frame, as in the photo
  for (const [x0, y0, x1, y1, s] of [[166, 68, 480, 40, 10], [166, 70, 480, 50, 12], [166, 72, 380, 58, 6], [0, 46, 166, 68, 6], [0, 52, 166, 70, 8], [0, 40, 480, 30, 27]] as const) wire(front, x0, y0, x1, y1, s);
  // the near sidewalk corner (bottom right) and the traffic-light pole standing on it
  for (let x = 356; x < WW; x++) { const top = 176 + (x < 372 ? Math.round(((372 - x) / 16) ** 2 * 4) : 0); if (top < 180) { L(near, x, top, 1, 180 - top, STONEL); Lp(near, x, top, TILEW); } }
  for (let x = 356; x < WW; x++) { const top = 176 + (x < 372 ? Math.round(((372 - x) / 16) ** 2 * 4) : 0); if (top < 180) L(near, x, top, 1, 1, CYELL); }
  L(near, 378, 36, 4, 144, STEEL); L(near, 381, 36, 1, 144, BMID);
  for (let i = 0; i < 64; i++) L(near, 378 - i, 36 + Math.round(i * 0.3), 1, 2, STEEL); // arm reaching over the avenue
  L(near, 305, 55, 7, 17, VOID); L(near, 305, 55, 7, 1, BMID); L(near, 307, 54, 3, 1, STEEL); // signal head hanging from the arm (repeats the post's phase)
  // the signal post at the far kerb just past the zebra: a vehicle head on top, a pedestrian head below
  L(front, SIG_X, 106, 2, GROUND - 106, STEEL); L(front, SIG_X + 1, 106, 1, GROUND - 106, BMID); L(front, SIG_X - 1, GROUND - 2, 4, 2, STONE);
  L(front, SIG_X - 2, 92, 6, 15, VOID); L(front, SIG_X - 2, 92, 6, 1, BMID);
  L(front, SIG_X + 2, 110, 4, 8, VOID);
  L(near, 318, 44, 12, 18, CGREEN); L(near, 319, 45, 10, 16, CGREEN); L(near, 318, 44, 12, 1, TILEW); // street-name sign, not legible
  L(near, 375, 118, 4, 9, VOID); // pedestrian signal box
}

function buildGround() {
  for (let d = 0; d < SH; d++) for (let x = 0; x < WW; x++) street.base[d * WW + x] = wr() < 0.035 ? STEEL : d < 3 || d > 30 ? BNEAR : ASPH;
  for (let x = 6; x < WW; x += 24) for (let i = 0; i < 12; i++) if (x + i < ZEBRA0 - 4 || x + i > ZEBRA1 + 4) street.base[14 * WW + x + i] = TILEW; // lane dashes
  for (let d = 1; d < SH; d++) for (let x = ZEBRA0; x < ZEBRA1; x++) street.base[d * WW + x] = (d + 1) % 5 < 3 ? TILEW : ASPH;
  for (let d = 1; d < SH; d++) street.base[d * WW + STOP_X] = street.base[d * WW + STOP_X + 1] = TILEW; // stop line, just ahead of a stopped front
  for (let p = 0; p < 6; p++) {
    const cx = wr() * WW, cy = 2 + wr() * (SH - 4), rx = 8 + wr() * 18, ry = 2 + wr() * 2;
    for (let d = 0; d < SH; d++) for (let x = 0; x < WW; x++) { const a = (x - cx) / rx, b = (d - cy) / ry; if (a * a + b * b < 1) street.pud[d * WW + x] = 1; }
  }
}

// ---------- dynamic ----------
const shopsOpen = () => S.cal.weekday !== 0 && hourIn(S.cal.hour, 8, 18);

function trim() {
  roof(mid, 0, 55, 57, 3, 0.08); roof(mid, 0, 84, 56, 2, 0.1);
  for (const x of [6, 24]) sash(mid, x, 70, 11, 13, x === 24);
  for (const x of [130, 141, 160, 172]) sash(mid, x, x < 152 ? 75 : 90, 7, 10, x % 2 === 1);
  for (const [x, w, y] of [[57, 67, 64], [124, 28, 70], [152, 34, 84], [365, 43, 88]]) {
    L(mid, x, y, w, 1, TILEW); L(mid, x + 1, y + 1, w - 1, 2, SLATE);
    L(mid, x, y + 3, 2, 94 - y, STONEL);
    for (let i = x + 3; i < x + w; i += 5) L(mid, i, y + 1, 2, 2, STONE);
  }
  for (const x of [296, 319, 341, 362]) {
    L(mid, x, 100, 1, 40, WINE); L(mid, x + 3, 106, 1, 34, SIENNA);
    for (const y of [101, 118, 135]) {
      L(mid, x - 1, y, 6, 3, WINE); L(mid, x - 1, y, 6, 1, ROSE);
    }
  }
  for (const x of [302, 324, 346]) {
    L(mid, x + 1, 108, 11, 1, SIENNA); L(mid, x + 1, 109, 1, 7, STONEL);
    L(mid, x + 4, 110, 5, 3, CBEIGE); Lp(mid, x + 6, 111, TILEW);
    L(mid, x - 1, 121, 17, 2, STONE);
    L(mid, x - 1, 138, 17, 2, SLATE);
    L(mid, x + 5, 135, 4, 1, INK);
  }
  for (const [x, w, y] of [[1, 54, 114], [58, 53, 114], [111, 40, 123], [366, 41, 120], [409, 47, 121]]) {
    L(mid, x, y, w, 3, INK);
    for (let i = 0; i < w; i++) {
      L(mid, x + i, y, 1, 2, i % 8 < 4 ? TILEW : x < 55 || x > 360 ? CBLUE : CRED);
      if (i % 7 < 3) Lp(mid, x + i, y + 2, FILAMENT);
    }
  }
  for (const x of [58, 69, 118, 147, 184, 291, 364, 406, 456]) {
    L(mid, x, 122, 1, 18, SLATE);
    for (let y = 125; y < 140; y += 6) L(mid, x - 1, y, 2, 1, STEEL);
  }
  for (const [x, y] of [[57, 91], [82, 92], [411, 100], [435, 100]]) bed(mid, x, y + 9, 14);
  for (const [x, w] of [[5, 45], [62, 48], [114, 34], [194, 52], [258, 32], [371, 31], [413, 42]]) {
    L(front, x, 140, w, 1, SLATE);
    for (let i = 3; i < w; i += 11) {
      L(front, x + i, 119 + (x > 300 || x === 114 ? 7 : 0), 4, 1, LIT);
    }
  }
  for (let x = B0; x < B1; x += 7) {
    L(mid, x, 36, 1, 75, CHURCHL);
    for (let y = 37; y < 111; y += 4) Lp(mid, x + 1, y, STONE);
  }
  for (const y of [36, 71, 106]) {
    L(mid, B0, y, B1 - B0, 2, STONEL);
    L(mid, B0, y, B1 - B0, 1, TILEW);
    L(mid, B0, y + 2, B1 - B0, 1, SLATE);
  }
  L(mid, 248, 36, 9, 74, CHURCHL);
  for (let y = 36; y < 110; y += 4) L(mid, 248, y, 9, 1, CBEIGE);
  L(mid, 252, 36, 1, 74, STONEL);
  L(mid, 256, 36, 1, 74, SLATE);
  for (const x of [4, 178, 298, 450]) bed(front, x, 142, 8);
}

function christmasAvenue() {
  const c = new Christmas();
  c.curtain(0, -78, 190, -57, 24); c.curtain(294, -57, 480, -78, 24);
  L(c.layer, 188, -57, 110, 1, GOLD);
  c.banner(BX, -57, 2);
  c.swag(0, -14, 150, 70, 15); c.swag(150, 70, 190, 0, 7);
  c.swag(294, 0, 378, 36, 10); c.swag(378, 36, 480, -15, 10);
  c.post(150, 70, 140);
  for (let y = 42; y <= 109; y += 4) c.bulb(377, y);
  for (const [x, y, w] of [[0, 95, 54], [57, 65, 67], [190, 103, 61], [251, 103, 45], [296, 96, 69], [366, 102, 43], [409, 99, 48]]) {
    c.swag(x, y, x + w, y, 6, true); c.bow(x, y);
  }
  for (const x of [190, 294]) for (let y = -16; y < 110; y += 3) c.bulb(x, y);
  for (let x = 190; x < 296; x += 4) c.bulb(x, -17);
  for (const x of [26, 90, 331, 435]) c.wreath(x, x === 331 ? 112 : 84, 7);
  c.wreath(252, 71, 10);
  c.tree(176, 141, 49);
  c.tree(354, 140, 36);
  return c;
}
let decorations: Christmas | undefined;

function buildStorefronts() {
  for (const { x, y, w, h } of shops) {
    L(mid, x, y, w, h, BNEAR); L(mid, x, y, w, 2, STEEL);
  }
  for (const [x, w, y] of [[4, 48, 121], [60, 50, 121], [113, 36, 127], [154, 26, 124],
    [193, 55, 119], [258, 34, 119], [369, 36, 125], [411, 44, 126], [460, 20, 124]]) {
    L(mid, x, y, w, 140 - y, GLASS);
    L(mid, x + 1, y + 2, w - 2, 138 - y, INK);
    L(mid, x + (w >> 1) - 3, y + 1, 7, 139 - y, BNEAR);
    L(mid, x, 139, w, 1, STONEL);
    for (let i = 3; i < w - 4; i += 9) L(mid, x + i, y + 1, 5, 1, IVORY);
    if (x === 193 || x === 258) continue;
    for (let i = 2; i < w - 4; i += 5) {
      if (Math.abs(i - w / 2) < 5) continue;
      const u = x + i;
      if (x === 4) {
        L(mid, u + 1, 126, 2, 2, PAVER);
        L(mid, u, 128, 4, 5, i % 2 ? ROSE : FBLUE); L(mid, u + 1, 133, 2, 5, STEEL);
      } else {
        for (let j = 0; j < 2; j++) {
          const v = 137 - j * 5;
          L(mid, u - 1, v, 5, 1, STONEL);
          const c = x === 60 ? FPINK : i % 2 ? FBLUE : CYELL;
          L(mid, u, v - 2, 4, 2, c);
          if (x === 60) { L(mid, u, v - 3, 4, 1, IVORY); Lp(mid, u + 1, v - 4, ROSE); }
          if (x === 113) { Lp(mid, u, v - 2, INK); Lp(mid, u + 3, v - 2, INK); }
        }
      }
    }
  }
  for (const x of [197, 206, 215, 260, 269]) {
    L(mid, x, 125, 7, 14, STEEL); L(mid, x, 125, 6, 13, TILEW);
    L(mid, x, 129, 6, 1, SLATE); L(mid, x + 4, 131, 1, 4, STEEL); Lp(mid, x + 1, 126, CBLUE);
  }
  L(mid, 280, 126, 10, 8, VOID); L(mid, 281, 127, 8, 5, GLAZE);
  L(mid, 278, 134, 13, 3, WOOD); L(mid, 278, 137, 2, 3, INK); L(mid, 289, 137, 2, 3, INK);
  L(mid, 228, 130, 16, 9, CNAVY);
  for (const x of [229, 236]) { L(mid, x, 130, 6, 5, CBLUE); L(mid, x, 135, 6, 2, FBLUE); }
}

function parkedRow() {
  for (let i = 0; i < 12; i++) {
    const x = 329 + i * 10, y = 151 - i % 2, c = [GLASS, CRED, TILEW, INK, CBLUE][i % 5];
    L(parked, x, y, 10, 2, VOID);
    for (const dx of [0, 6]) {
      L(parked, x + dx, y - 3, 4, 4, VOID);
      L(parked, x + dx + 1, y - 2, 2, 2, STEEL);
    }
    L(parked, x + 1, y - 6, 6, 3, c); L(parked, x, y - 7, 4, 2, INK);
    stroke(parked, x + 6, y - 7, x + 8, y - 2, STONEL);
    Lp(parked, x + 6, y - 8, VOID); Lp(parked, x + 7, y - 9, STEEL);
    Lp(parked, x + 1, y - 5, ROSE); Lp(parked, x + 7, y - 5, IVORY);
    Lp(parked, x + 4, y - 6, TILEW);
  }
  L(parked, 450, 151, 30, 2, VOID); L(parked, 450, 145, 30, 6, TILEW);
  L(parked, 455, 140, 18, 6, TILEW); L(parked, 454, 142, 21, 4, TILEW);
  L(parked, 456, 141, 16, 5, GLASS); L(parked, 458, 141, 13, 1, GLAZE);
  L(parked, 463, 140, 2, 10, STONEL); L(parked, 450, 149, 30, 2, STEEL);
  L(parked, 450, 145, 2, 3, ROSE); L(parked, 477, 146, 3, 2, IVORY);
  for (const x of [452, 472]) {
    L(parked, x, 148, 5, 5, VOID); L(parked, x + 1, 149, 3, 3, STEEL); Lp(parked, x + 2, 150, INK);
  }
}

/** At night the floodlights on top light up the billboard. */
function buildLitFrontage() {
  litMid.set(mid);
  for (let y = -15; y < 35; y++) for (let x = B0; x < B1; x++) {
    const face = Lget(mid, x, y);
    if (face === TILEW) Lp(litMid, x, y, Math.abs((x - B0 + 2) % 13 - 6) < (y + 23) / 5 ? WHITE : STONEL);
    if (face === CYELL) Lp(litMid, x, y, AMB);
    if (face === CBLUE) Lp(litMid, x, y, GLASS);
  }
  for (let x = B0 + 4; x < B1; x += 13) L(litMid, x - 1, -34, 3, 1, LIGHT);
  text(litMid, 'ZARB', 6, 102, IVORY, 2);
  text(litMid, 'JM BOLOS', 78, 105, FILAMENT);
  text(litMid, 'OTICAS', 113, 98, WHITE);
  text(litMid, 'DINIZ', 112, 104, WHITE, 2);
  text(litMid, 'TUDO', 369, 112, WHITE);
  text(litMid, 'LOJAO', 422, 113, FILAMENT);
  for (const x of [297, 319, 341, 362]) {
    L(litMid, x, 102, 3, 1, LIT);
    L(litMid, x + 1, 106, 1, 11, ROSE);
  }
}

function shutterLights() {
  for (const { x, w, y } of shops) {
    for (let i = 1; i < w; i += 8) {
      rect(x + i, y, 4, 1, FILAMENT);
      for (let j = 1; j < 10; j++) if (j % 2) rect(x + i - 1, y + j, 5, 1, j < 4 ? SIENNA : SLATE);
    }
  }
}

// ---------- people crossing on the zebra ----------
// As at Praça da Cultura: some walk the sidewalk to the kerb, wait and cross toward the viewer (off
// the bottom); others come up from the near side and walk off along the sidewalk. They step out only
// when no vehicle is on the stripes or past a stop line, and traffic stops while one waits or crosses.
type XPhase = 'approach' | 'wait' | 'cross' | 'leave';
interface Crosser { on: boolean; phase: XPhase; x: number; y: number; tx: number; dir: number; vy: number; sp: number; ph: number; wait: number; top: number; low: number; skin: number; hair: number; seed: number }
const xr = mulberry32(0xce17a);
const xpick = <T>(a: readonly T[]): T => a[(xr() * a.length) | 0];
const CROSSERS: Crosser[] = Array.from({ length: 3 }, () => ({ on: false, phase: 'approach' as XPhase, x: 0, y: 0, tx: 0, dir: 1, vy: 1, sp: 10, ph: 0, wait: 0, top: TILEW, low: VOID, skin: SKIN2, hair: HAIR1, seed: 0 }));
const KERB = 146, FAR_KERB = 188;
/** Spawn counter: each crosser's fixed umbrella roll (rain-rules.ts), without drawing from xr. */
let crossSeq = 0;
let crossT = 3, crossings = 0, conflicts = 0;

// ---------- the traffic light ----------
/** Seconds into the signal cycle, advanced with the simulation. */
let sigT = 0;
const sig = (): SignalState => signalAt(sigT);
/** The slowest crosser covers the 42 px between the kerbs in under 6 s. */
const CROSS_TIME = 6;
/** People who stepped out while the light did not allow it (should stay 0; debug). */
let badStarts = 0;

/** A 3x3 lamp; lit ones glow round the head at night. */
function lamp(x: number, y: number, on: boolean, c: number) {
  rect(x, y, 3, 3, on ? c : BNEAR);
  if (!on || !isNight()) return;
  for (let j = -3; j <= 5; j++) for (let i = -3; i <= 5; i++) {
    const g = getW(x + i, y + j), d = Math.hypot(i - 1, j - 1) / 4.5;
    if (d < 1 && g !== 255 && (HALOOK[g] || g === VOID) && bay(sx(x + i), sy(y + j)) < 0.35 * (1 - d)) put(x + i, y + j, c);
  }
  rect(x, y, 3, 3, c);
}
/** Vehicle head: red, yellow, green from the top; pedestrian head: red figure over green figure. */
function vehicleHead(x: number, y: number, s: SignalState) {
  lamp(x, y, s.phase === 'red', SIGR); lamp(x, y + 5, s.phase === 'yellow', AMB); lamp(x, y + 10, s.phase === 'green', FWG);
}
function pedHead(x: number, y: number, walk: boolean) {
  rect(x, y, 2, 3, walk ? BNEAR : SIGR); rect(x, y + 3, 2, 3, walk ? FWG : BNEAR);
}
function drawSignals() {
  const s = sig(), walk = pedestrianLight(s, CROSS_TIME) === 'walk';
  vehicleHead(SIG_X - 1, 93, s); pedHead(SIG_X + 3, 111, walk);
}
function drawNearSignals() {
  const s = sig();
  vehicleHead(307, 57, s); pedHead(376, 119, pedestrianLight(s, CROSS_TIME) === 'walk');
}

function spawnCrosser() {
  const c = CROSSERS.find((o) => !o.on);
  if (!c) return;
  c.top = xpick([TILEW, CBLUE, CRED, CYELL, FPINK, CGREEN, STEEL]); c.low = xpick([VOID, BNEAR, CNAVY, STONE]);
  c.skin = xpick([SKIN1, SKIN2, SKIN3, SKIN3, SKIN4]); c.hair = xpick([HAIR1, HAIR1, HAIR2, HAIR3]);
  c.sp = 9 + xr() * 5; c.ph = xr() * 4; c.tx = ZEBRA0 + 5 + xr() * (ZEBRA1 - ZEBRA0 - 10); c.on = true; c.seed = ++crossSeq;
  if (xr() < 0.55) { c.dir = xr() < 0.5 ? 1 : -1; c.x = c.dir > 0 ? -8 : WW + 8; c.y = KERB; c.vy = 1; c.phase = 'approach'; }
  else { c.x = c.tx; c.y = FAR_KERB; c.vy = -1; c.dir = xr() < 0.5 ? 1 : -1; c.phase = 'wait'; c.wait = 0.6 + xr(); }
}
/** Someone on the stripes: vehicles hold at the line until they are across, whatever the light
    (people waiting at the kerb do not stop traffic here; the light does). */
const zebraBusy = () => CROSSERS.some((c) => c.on && c.phase === 'cross');

function updateCrossers(dt: number) {
  crossT -= dt * (0.08 + 0.5 * S.busy);
  if (crossT <= 0) { crossT = 4 + xr() * 6; spawnCrosser(); }
  for (const c of CROSSERS) {
    if (!c.on) continue;
    if (c.phase === 'approach' || c.phase === 'leave') {
      const d = c.tx - c.x;
      c.x += c.dir * c.sp * dt; c.ph += dt * c.sp * 0.42;
      if (c.phase === 'approach' && d * c.dir <= 0) { c.x = c.tx; c.phase = 'wait'; c.wait = 0.6 + xr(); }
      if (c.phase === 'leave' && (c.x < -12 || c.x > WW + 12)) c.on = false;
    } else if (c.phase === 'wait') {
      c.wait -= dt;
      // step out only in the pedestrian phase (vehicles have red), and only once the road by the stripes is clear
      if (c.wait <= 0 && pedestrianMayStart(sig(), CROSS_TIME) && !vehicleNearCrossing()) c.phase = 'cross';
    } else {
      c.y += c.vy * c.sp * 0.8 * dt; c.ph += dt * c.sp * 0.42;
      if (c.vy > 0 && c.y > FAR_KERB) { c.on = false; crossings++; }
      if (c.vy < 0 && c.y <= KERB) { c.y = KERB; c.phase = 'leave'; c.tx = c.dir > 0 ? WW + 20 : -20; crossings++; }
    }
  }
}
const onRoad = () => CROSSERS.filter((c) => c.on && c.phase === 'cross' && c.y > STREET && c.y < FAR_KERB).length;

function drawCrosser(c: Crosser) {
  const X = Math.round(c.x), y = Math.round(c.y), walking = c.phase !== 'wait';
  const st = walking ? [1, 0, 1, 0][(c.ph | 0) & 3] : 0, across = c.phase === 'cross' || c.phase === 'wait';
  for (let r = 0; r < 5; r++) {
    const c2 = r === 4 ? VOID : c.low;
    if (across) { put(X - 1, y - 4 + r - (r >= 2 && st ? 1 : 0), c2); put(X + 1, y - 4 + r - (r >= 2 && !st && walking ? 1 : 0), c2); }
    else { const off = r >= 2 ? st : 0; put(X - 1 - off, y - 4 + r, c2); put(X + 1 + off, y - 4 + r, c2); }
  }
  rect(X - 1, y - 10, 3, 6, c.top); rect(X - 1, y - 14, 3, 3, c.skin); rect(X - 1, y - 15, 3, 1, c.hair);
  if (across && c.vy < 0) rect(X - 1, y - 14, 3, 2, c.hair); else if (!across) put(X - c.dir, y - 14, c.hair);
  // an umbrella only in real rain (as on the cinema front), from the crosser's fixed roll
  if (opensUmbrella(S.wxKind, S.rain, S.snow, hashf(c.seed * 7 + 9))) { rect(X - 3, y - 19, 7, 2, UMB); rect(X + 1, y - 17, 1, 6, STEEL); }
}

function update(dt: number) {
  updateAnimals(dt);
  sigT += dt;
  const before = CROSSERS.map((c) => c.on && c.phase === 'cross');
  tickSpawns(dt, S.festa || S.saoJoao || S.natal ? 2.1 : 1.55); updatePeople(dt); updateCrossers(dt); updateCars(dt, 1); updateShopFronts(dt);
  if (CROSSERS.some((c, i) => c.on && c.phase === 'cross' && !before[i]) && sig().phase !== 'red') badStarts++;
  if (onRoad() && vehicleBetween(ZEBRA0, ZEBRA1)) conflicts++;
}

const FOG = [{ y: 104, h: 9, sp: 0.5 }];
function render() {
  drawSky(HORIZON); highSky(HORIZON); drawAnimalsSky(); drawLightning();
  blitLayer(far); drawFireworks();
  const open = shopsOpen(), night = isNight();
  blitLayer(night ? litMid : mid);
  if (!open) {
    drawOpenings(shops, false);
    if (night) shutterLights();
  }
  shopWindows();
  drawFarPrecip();
  blitLayer(front);
  for (const l of LAMPS) { lampLight(l); lampPool(l); }
  nightSpill(shops, open); drawSignals();
  if (S.natal) (decorations ??= christmasAvenue()).draw();
  if (S.festa || S.saoJoao) bandeirolas(166, 76, 378, 62, 10, 3);
  drawAnimalsPerched(); drawPeople(S.natal); drawShopFronts(); drawAnimalsGround();
  drawStreet(street); for (const l of LAMPS) lampRoadPool(l, 158); blitLayer(parked); for (const c of CROSSERS) if (c.on) drawCrosser(c); drawCars();
  blitLayer(near); drawNearSignals();
  drawRipples(); drawFog(FOG); drawNearPrecip();
}

let built = false;
export const centroTeatro: Scene = {
  id: 'centro-teatro',
  name: 'Centro · Casa de Amigos',
  build() {
    if (!built) {
      buildFar(); buildLeft(); buildBlock(); buildRight(); buildFront(); trim(); parkedRow(); buildGround();
      buildStorefronts(); buildLitFrontage(); buildDayGlass();
      built = true;
    }
    // in real rain, people without an umbrella wait under the shop canopy (well clear of the zebra)
    setLanes([{ y: 142 }, { y: 144 }, { y: 146 }], { bikes: false, shelters: [{ x0: 5, x1: 51, cap: 2 }, { x0: 61, x1: 68, cap: 1 }, { x0: 114, x1: 145, cap: 2 }, { x0: 186, x1: 298, cap: 4 }, { x0: 368, x1: 405, cap: 2 }, { x0: 411, x1: 454, cap: 2 }] });
    // the shop floor under the canopy and the shops either side: staff out front, customers at every door
    setShopFronts([{ doors: shops.map((o) => o.x + (o.w >> 1)), y: 144, vendors: [108, 186, 365], weight: 1.8, open: shopsOpen, vest: CBLUE }]);
    setupAnimals({ ground: [143, 145], dogs: 2, rock: [142, 144], sleepSpots: [40, 330], lamps: LAMPS.map((l) => ({ x: l.x + 14, y: l.top })),
      wires: [wireCurve(166, 68, 480, 40, 10), wireCurve(0, 46, 166, 68, 6)],
      walls: [{ x0: 297, x1: 364, y: 93 }, { x0: 57, x1: 124, y: 62 }] });
    setCarLanes(160, 174, 'br');
    setBrCrossing({ x0: ZEBRA0, x1: ZEBRA1, occupied: zebraBusy }); // after setCarLanes, which clears it
    setBrOneWay(1); // one-way here: left to right
    sigT = (S.ms / 1000) % cycleLength();
    setBrSignal(() => sig().phase);
    for (const c of CROSSERS) c.on = false;
    configure({ roofs: [{ x0: B0, x1: B1, y: -16 }, { x0: 297, x1: 365, y: 93 }], tips: [{ x: 181, y: 114, end: GROUND }, { x: 302, y: 114, end: GROUND }],
      lamps: LAMPS.map((l) => ({ x: l.x + 14, y: l.top })), ground0: GROUND, horizon: HORIZON });
    for (let i = 0; i < 150; i++) update(1 / 30);
  },
  update,
  render,
  debug() {
    const s = sig(), st = brSignalStats();
    return `active  people x${peopleCount()}  ${shopFrontDebug()}  sinal ${s.phase} ${s.left.toFixed(0)}s pedestre ${pedestrianLight(s, CROSS_TIME) === 'walk' ? 'siga' : 'pare'}`
      + `  parados x${brQueued()} furou-vermelho ${st.redRuns} contramao ${st.wrongWay}`
      + `  faixa x${onRoad()} travessias ${crossings} conflitos ${conflicts} fora-de-fase ${badStarts}  lojas ${shopsOpen() ? 'abertas' : 'fechadas'}`;
  },
};
