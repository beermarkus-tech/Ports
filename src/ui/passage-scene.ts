// "Watch her sail": a ship of yours at sea in the Age of Sail, drawn from the side under full
// sail, heeling to the real wind, under the sky of the hour (stars and the moon's true phase at
// night), with a coast on the horizon near land, squalls and storms when the voyage has them,
// and the landfall at the end. Opened by a button only; animated lightly while it's open.

import type { SceneShip, TimeOfDay } from './port-scene';
import { SKY, WATER, drawShipAt, setFlagWind, setUnderSail, shipDims } from './port-scene-sail';

export interface PassageInput {
  ship: SceneShip;
  time: TimeOfDay;
  /** 0 calm .. 1 strong; and where it comes from relative to her course (0 dead astern, π dead ahead). */
  wind: number;
  windAngle: number;
  weather: 'fair' | 'cloudy' | 'calm' | 'squall' | 'storm';
  /** 0 new moon, 0.5 full. */
  moon: number;
  /** Land in sight: how near (0 just on the horizon .. 1 close), and whether it's the landfall ahead. */
  coast: { near: number; ahead: boolean; seed: number } | null;
  /** The info chips. */
  hud: string[];
}

export class PassageScene {
  readonly el: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private hud: HTMLElement;
  private input: PassageInput | null = null;
  private raf = 0;
  private last = 0;
  private flash = 0;
  private drops: { x: number; y: number; l: number }[] = [];
  onLightning: (() => void) | null = null;

  constructor(container: HTMLElement, onMap: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'port-scene passage';
    this.el.hidden = true;
    this.el.innerHTML = `
      <canvas aria-label="Your ship at sea"></canvas>
      <div class="ps-hud"></div>
      <div class="ps-tools"><button class="ps-btn" data-pa="map" title="Back to the world map">Map</button></div>`;
    container.appendChild(this.el);
    this.canvas = this.el.querySelector('canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.hud = this.el.querySelector('.ps-hud')!;
    this.el.querySelector('[data-pa=map]')!.addEventListener('click', onMap);
    new ResizeObserver(() => this.frame(performance.now())).observe(this.el);
  }

  get visible(): boolean { return !this.el.hidden; }

  show(input: PassageInput): void {
    const hudKey = input.hud.join('|');
    if (this.hud.dataset.key !== hudKey) {
      this.hud.innerHTML = input.hud.map((h, i) => `<span class="${i ? '' : 'strong'}">${h}</span>`).join('');
      this.hud.dataset.key = hudKey;
    }
    this.input = input;
    if (this.el.hidden) { this.el.hidden = false; this.frame(performance.now()); }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && !this.raf) this.loop();
    if (reduce) this.frame(performance.now());
  }

  hide(): void {
    this.el.hidden = true;
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  private loop(): void {
    this.raf = requestAnimationFrame((now) => {
      this.raf = 0;
      if (this.el.hidden) return;
      // About 20 frames a second is plenty for the sea, and kind to a phone's battery.
      if (now - this.last > 48 && !document.hidden) { this.last = now; this.frame(now); }
      this.loop();
    });
  }

  private frame(now: number): void {
    const input = this.input;
    if (!input || this.el.hidden) return;
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (w < 10 || h < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    }
    const c = this.ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = now / 1000;
    const t = input.time, night = t === 'night';
    const dark = input.weather === 'storm' ? 0.55 : input.weather === 'squall' ? 0.35 : input.weather === 'cloudy' ? 0.15 : 0;
    const yH = h * 0.56;                                   // the horizon

    // Sky, darker under a storm.
    const sky = c.createLinearGradient(0, 0, 0, yH);
    sky.addColorStop(0, SKY[t][0]); sky.addColorStop(1, SKY[t][1]);
    c.fillStyle = sky; c.fillRect(0, 0, w, yH + 1);
    if (dark) { c.fillStyle = `rgba(${night ? 10 : 70},${night ? 14 : 76},${night ? 22 : 88},${dark})`; c.fillRect(0, 0, w, yH + 1); }
    if (night && dark < 0.3) this.stars(c, w, yH, input.moon);
    // The wind along her course (+ from astern): clouds and rain go with it, relative to her own way.
    const along = Math.cos(input.windAngle);
    this.clouds(c, w, yH, s, t, dark, input.wind, along);

    // Land in sight: hills on the horizon, nearer as she closes it; the landfall lies ahead (right).
    if (input.coast) this.coast(c, w, yH, input.coast, t);

    // The sea, waves moving past her (she sails to the right), bigger in a stronger wind.
    const sea = c.createLinearGradient(0, yH, 0, h);
    sea.addColorStop(0, shadeHex(WATER[t], 0.12)); sea.addColorStop(1, shadeHex(WATER[t], -0.25));
    c.fillStyle = sea; c.fillRect(0, yH, w, h - yH);
    if (dark) { c.fillStyle = `rgba(15,22,30,${dark * 0.6})`; c.fillRect(0, yH, w, h - yH); }
    const amp = 1.5 + input.wind * 5 + (input.weather === 'storm' ? 6 : 0);
    c.strokeStyle = night ? 'rgba(190,205,225,0.18)' : 'rgba(255,255,255,0.35)'; c.lineWidth = 1.2;
    for (let row = 0; row < 9; row++) {
      const y = yH + 6 + (row * row * (h - yH)) / 85;
      const k = 0.35 + row * 0.12;                         // nearer rows: bigger and faster
      const len = 18 + row * 9, gap = len * 2.4;
      const off = ((s * (20 + input.wind * 40) * k) % gap);
      for (let x = -gap + ((row * 37) % gap) - off; x < w + gap; x += gap) {
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len / 2, y - amp * k, x + len, y); c.stroke();
      }
    }

    // The ship: as big as fits, heeled by the wind on her beam, rising and falling on the swell.
    const ship = input.ship;
    const d = shipDims(ship);
    const m = Math.min((w * 0.5) / (d.L * 1.3), (h * 0.62) / (d.H + d.D + 2));
    const x0 = w * 0.5 - (d.L * m) / 2, keelY = yH + (h - yH) * 0.32 + d.draft * m;
    const beam = Math.abs(Math.sin(input.windAngle));
    const heel = (input.weather === 'calm' ? 0.5 : 2 + input.wind * 7 * beam + (input.weather === 'storm' ? 4 : 0)) * (Math.PI / 180);
    const roll = Math.sin(s * 1.1) * (0.6 + input.wind * 1.4) * (Math.PI / 180);
    const bob = Math.sin(s * 0.9) * (1 + input.wind * 2.5);
    const pivotX = x0 + (d.L * m) / 2, pivotY = keelY - d.draft * m;
    c.save();
    c.translate(pivotX, pivotY + bob);
    c.rotate(heel * 0.9 + roll);                            // she leans away from the wind (to starboard here)
    c.translate(-pivotX, -pivotY);
    // Flags stream downwind: forward with the wind from astern, aft with it from ahead, short on the beam.
    setFlagWind(Math.cos(input.windAngle)); setUnderSail(true);
    drawShipAt(c, ship, x0, keelY, m, t);
    setFlagWind(-1); setUnderSail(false);
    this.sails(c, d, x0, keelY - d.D * m, m, t, input);
    c.restore();
    // The sea over her lower hull (only around her, in the sea's own colours, so no seam shows), the bow wave and the wake.
    c.save();
    c.fillStyle = sea; c.globalAlpha = 0.88;
    c.fillRect(x0 - 4 * m, pivotY + bob + 1, d.L * m * 1.25 + 8 * m, h);
    if (dark) { c.fillStyle = `rgba(15,22,30,${dark * 0.6})`; c.fillRect(x0 - 4 * m, pivotY + bob + 1, d.L * m * 1.25 + 8 * m, h); }
    c.restore();
    const foam = night ? 'rgba(200,215,230,0.4)' : 'rgba(255,255,255,0.75)';
    c.strokeStyle = foam; c.lineWidth = 1.5;
    const bowX = x0 + d.L * m * 0.98, wy = pivotY + bob + 2;
    for (let k = 0; k < 3; k++) {
      c.beginPath(); c.moveTo(bowX - k * 6, wy - 1); c.quadraticCurveTo(bowX + 10 + k * 4, wy - 4 - input.wind * 3, bowX + 22 + k * 6, wy + 2); c.stroke();
    }
    for (let k = 0; k < 6; k++) {
      const x = x0 - k * 26 - ((s * 30) % 26);
      c.globalAlpha = 0.6 - k * 0.09;
      c.beginPath(); c.moveTo(x, wy + 1); c.lineTo(x - 18, wy + 3 + k); c.stroke();
    }
    c.globalAlpha = 1;

    // Rain in a squall or storm, and the storm's lightning.
    if (input.weather === 'squall' || input.weather === 'storm') this.rain(c, w, h, input.weather === 'storm' ? 1 : 0.5, night, along);
    if (input.weather === 'storm') {
      if (this.flash <= 0 && Math.random() < 0.004) { this.flash = 1; this.onLightning?.(); }
      if (this.flash > 0) { c.fillStyle = `rgba(235,240,255,${(this.flash * 0.5).toFixed(2)})`; c.fillRect(0, 0, w, h); this.flash -= 0.15; }
    }
  }

  /** Sails set on the yards: square sails bellying forward, a lateen on the mizzen; a junk's battened sails. */
  private sails(c: CanvasRenderingContext2D, d: ReturnType<typeof shipDims>, x0: number, deck: number, m: number, t: TimeOfDay,
    input: PassageInput): void {
    const L = d.L * m;
    const X = (f: number) => x0 + f * L;
    const night = t === 'night';
    const cloth = night ? '#8f8a7c' : '#efe6cf', shadow = night ? '#6f6a5e' : '#d6cbb0', seam = night ? 'rgba(60,50,40,0.35)' : 'rgba(120,100,70,0.35)';
    // The sails belly downwind: forward with the wind abaft the beam; close-hauled (the wind forward
    // of the beam) they belly aft and show narrower, the yards braced round.
    const along = Math.cos(input.windAngle);
    const closeHauled = along < -0.15;
    const belly = (input.weather === 'calm' ? 0.15 : 0.5 + input.wind * 0.7) * m * (closeHauled ? -1 : 1) * (0.6 + 0.4 * Math.abs(along));
    const wf = closeHauled ? 0.72 : Math.abs(along) < 0.35 ? 0.86 : 1;
    if (d.junk) {
      const masts = d.masts === 2 ? [{ f: 0.48, h: 1 }, { f: 0.8, h: 0.74 }] : [{ f: 0.15, h: 0.55 }, { f: 0.5, h: 1 }, { f: 0.8, h: 0.72 }];
      for (const mm of masts) {
        const mx = X(mm.f), H = d.H * mm.h * m, sw = L * (d.masts === 2 ? 0.3 : 0.25) * mm.h * wf;
        const top = deck - H * 0.96, bot = deck - H * 0.12;
        c.fillStyle = night ? '#6a4a2e' : '#b0773f';
        c.beginPath();
        c.moveTo(mx - sw * 0.35, top + H * 0.05); c.lineTo(mx + sw * 0.55, top);
        c.quadraticCurveTo(mx + sw * 0.65 + belly * 3, (top + bot) / 2, mx + sw * 0.62, bot);
        c.lineTo(mx - sw * 0.4, bot); c.closePath(); c.fill();
        c.strokeStyle = night ? '#2a1c10' : '#4a2f18'; c.lineWidth = Math.max(1, 0.25 * m);
        for (let k = 1; k < 7; k++) {
          const y = top + ((bot - top) * k) / 7;
          c.beginPath(); c.moveTo(mx - sw * 0.38, y); c.lineTo(mx + sw * 0.6 + belly * 2 * Math.sin((k / 7) * Math.PI), y - 0.3 * m); c.stroke();
        }
      }
      return;
    }
    const masts = d.masts === 2 ? [{ f: 0.42, h: 1, miz: false }, { f: 0.76, h: 0.86, miz: false }]
      : [{ f: 0.2, h: 0.68, miz: true }, { f: 0.5, h: 1, miz: false }, { f: 0.77, h: 0.88, miz: false }];
    for (const mm of masts) {
      const mx = X(mm.f), H = d.H * mm.h * m;
      if (mm.miz) {
        // A lateen: a triangle from the long yard down to the deck aft.
        c.fillStyle = cloth;
        c.beginPath(); c.moveTo(mx - 0.22 * L, deck - H * 0.25); c.lineTo(mx + 0.08 * L, deck - H * 0.95);
        c.quadraticCurveTo(mx + 0.1 * L + belly * 2, deck - H * 0.5, mx + 0.02 * L, deck - H * 0.12); c.closePath(); c.fill();
        continue;
      }
      // Course, topsail and topgallant: each from its yard down to the one below.
      const yards = [0.42, 0.72, 0.92];
      const half = (yf: number) => (d.L * (0.2 - (yf - 0.4) * 0.12)) * m * mm.h;
      const levels = [0.12, ...yards];
      for (let i = 1; i < levels.length; i++) {
        const yTop = deck - H * levels[i], yBot = deck - H * levels[i - 1] - 0.4 * m;
        const hwT = half(levels[i]) * 0.95 * wf, hwB = (i === 1 ? half(0.42) * 1.05 : half(levels[i - 1]) * 0.95) * wf;
        const b = belly * (1.2 - i * 0.15);
        const g = c.createLinearGradient(mx - hwB, 0, mx + hwB + b, 0);
        g.addColorStop(0, shadow); g.addColorStop(0.6, cloth); g.addColorStop(1, shadow);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(mx - hwT, yTop); c.lineTo(mx + hwT, yTop);
        c.quadraticCurveTo(mx + hwT + b * 2.2, (yTop + yBot) / 2, mx + hwB + b, yBot);
        c.quadraticCurveTo(mx, yBot + Math.abs(b) * 0.9, mx - hwB + b * 0.3, yBot);
        c.quadraticCurveTo(mx - hwT + b * 1.2, (yTop + yBot) / 2, mx - hwT, yTop);
        c.fill();
        c.strokeStyle = seam; c.lineWidth = 0.7;
        for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(mx + k * hwT * 0.5, yTop); c.quadraticCurveTo(mx + k * hwT * 0.5 + b, (yTop + yBot) / 2, mx + k * hwB * 0.5 + b * 0.6, yBot); c.stroke(); }
      }
    }
    // The spritsail under the bowsprit.
    c.fillStyle = cloth;
    c.beginPath(); c.moveTo(X(1.02), deck - d.D * m * 0.6); c.lineTo(X(1.14), deck - d.D * m * 0.85);
    c.lineTo(X(1.13) + belly, deck + d.D * m * 0.1); c.lineTo(X(1.0), deck + d.D * m * 0.05); c.closePath(); c.fill();
  }

  private stars(c: CanvasRenderingContext2D, w: number, yH: number, moon: number): void {
    let a = 12345;
    const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    c.fillStyle = 'rgba(255,250,235,0.8)';
    for (let i = 0; i < 110; i++) c.fillRect(r() * w, r() * yH * 0.8, 1.2, 1.2);
    // The moon in her true phase: lit from the right while waxing, from the left while waning.
    const mx = w * 0.78, my = yH * 0.22, rr = Math.max(8, w * 0.018);
    const lit = Math.cos(moon * Math.PI * 2);              // 1 new .. -1 full
    if (moon > 0.03 && moon < 0.97) {
      c.save();
      c.fillStyle = 'rgba(250,245,225,0.95)';
      c.beginPath(); c.arc(mx, my, rr, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0b1322';
      c.beginPath();
      const waxing = moon < 0.5;
      c.arc(mx, my, rr + 0.5, waxing ? Math.PI / 2 : -Math.PI / 2, waxing ? -Math.PI / 2 : Math.PI / 2);
      c.ellipse(mx, my, Math.abs(lit) * rr + 0.5, rr + 0.5, 0, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? Math.PI / 2 : -Math.PI / 2, lit < 0);
      c.fill();
      c.restore();
    }
  }

  private clouds(c: CanvasRenderingContext2D, w: number, yH: number, s: number, t: TimeOfDay, dark: number, wind: number, along: number): void {
    const v = Math.round((t === 'night' ? 70 : t === 'dusk' ? 200 : 250) - dark * 120);
    c.fillStyle = t === 'dusk' && !dark ? 'rgba(255,200,170,0.4)' : `rgba(${v},${v},${v + 6},${0.45 + dark * 0.5})`;
    const n = 7 + Math.round(dark * 10);
    for (let i = 0; i < n; i++) {
      const sz = 30 + ((i * 53) % 50);
      // The wind's speed along her course less her own: from astern they overtake her, from ahead they come at her.
      const drift = (4 + wind * 14) * along - 4;
      const x = ((((i * 211) % (w + 300)) + s * drift * (0.5 + (i % 3) * 0.3)) % (w + 300) + w + 300) % (w + 300) - 150;
      const y = yH * (0.1 + ((i * 37) % 45) / 100);
      for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + k * sz * 0.5, y - (k % 2) * sz * 0.18, sz * 0.6, sz * 0.26, 0, 0, Math.PI * 2); c.fill(); }
    }
  }

  private coast(c: CanvasRenderingContext2D, w: number, yH: number, coast: NonNullable<PassageInput['coast']>, t: TimeOfDay): void {
    let a = coast.seed % 2147483647 || 7;
    const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const night = t === 'night';
    const height = 6 + coast.near * 40;
    const from = coast.ahead ? w * (0.55 - coast.near * 0.25) : w * (r() < 0.5 ? -0.1 : 0.6), to = coast.ahead ? w * 1.1 : from + w * (0.35 + coast.near * 0.3);
    c.fillStyle = night ? '#141c24' : `rgba(${110 - coast.near * 30},${130 - coast.near * 30},${120 - coast.near * 30},${0.55 + coast.near * 0.4})`;
    c.beginPath(); c.moveTo(from, yH);
    for (let x = from; x <= to; x += 14) c.lineTo(x, yH - height * (0.4 + r() * 0.6) * Math.sin(Math.min(1, (x - from) / (to - from)) * Math.PI) ** 0.5);
    c.lineTo(to, yH); c.closePath(); c.fill();
  }

  private rain(c: CanvasRenderingContext2D, w: number, h: number, k: number, night: boolean, along: number): void {
    const n = Math.round((w * h) / (k >= 1 ? 1100 : 2200));
    if (this.drops.length !== n) this.drops = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, l: 8 + Math.random() * 10 }));
    c.strokeStyle = night ? 'rgba(170,185,205,0.35)' : 'rgba(225,232,240,0.5)'; c.lineWidth = 1;
    c.beginPath();
    for (const d of this.drops) {
      const dx = 5 * along - 2;                          // slanting downwind
      d.y += 14; d.x += dx;
      if (d.y > h) { d.y = -d.l; d.x = Math.random() * (w + 120) - 60; }
      if (d.x > w + 60) d.x -= w + 120; else if (d.x < -60) d.x += w + 120;
      c.moveTo(d.x, d.y); c.lineTo(d.x - (dx / 14) * d.l, d.y - d.l);
    }
    c.stroke();
  }
}

function shadeHex(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
