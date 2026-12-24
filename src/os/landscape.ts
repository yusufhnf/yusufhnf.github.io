import type { Phase } from './prayer';

/** What the sky is doing, each strength from 0 to 1. */
export interface Conditions {
  clouds: number;
  rain: number;
  snow: number;
  fog: number;
  storm: boolean;
  wind: number;
}

/** WMO weather codes, as Open-Meteo reports them. */
export const conditionsOf = (code: number, windKmh: number): Conditions => {
  const base = { clouds: 0, rain: 0, snow: 0, fog: 0, storm: false, wind: Math.min(1, windKmh / 50) };
  const light = (n: number) => (n === 1 ? 0.4 : n === 3 ? 0.7 : 1);
  if (code === 0) return base;
  if (code <= 3) return { ...base, clouds: [0.25, 0.5, 0.95][code - 1] };
  if (code <= 48) return { ...base, clouds: 0.5, fog: 1 };
  if (code <= 57) return { ...base, clouds: 0.8, rain: 0.25 };
  if (code <= 67) return { ...base, clouds: 0.95, rain: light(code % 10) };
  if (code <= 77) return { ...base, clouds: 0.85, snow: light(code % 10) };
  if (code <= 82) return { ...base, clouds: 0.8, rain: [0.45, 0.7, 1][code - 80] };
  if (code <= 86) return { ...base, clouds: 0.8, snow: code === 85 ? 0.5 : 1 };
  return { ...base, clouds: 1, rain: code === 95 ? 0.8 : 1, storm: true };
};

export type Rgb = [number, number, number];
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as Rgb;
export const css = (c: Rgb, alpha = 1) => `rgba(${c.join(',')},${alpha})`;

interface Palette {
  sky: [string, string, string];
  hills: [string, string, string];
  pine: string;
  cloud: [string, string];
  /** What the scene fades towards under heavy cloud. */
  grey: string;
  light: string;
  /** Size of the sun or moon. */
  orb: number;
}

const PALETTES: Record<Phase, Palette> = {
  dawn: {
    sky: ['#34457f', '#b97d9e', '#ffd6ad'],
    hills: ['#a287a8', '#6f6492', '#434a75'],
    pine: '#20294a',
    cloud: ['#ffe0d0', '#b48bab'],
    grey: '#85818f',
    light: '#ffe2b4',
    orb: 0.045,
  },
  day: {
    sky: ['#2a7dcf', '#7dbfee', '#dff2fb'],
    hills: ['#8db2cd', '#5b8dac', '#3c7672'],
    pine: '#1c4a44',
    cloud: ['#ffffff', '#bccfe0'],
    grey: '#8a97a3',
    light: '#fff7d6',
    orb: 0.04,
  },
  dusk: {
    sky: ['#1f275b', '#a04c79', '#ffa768'],
    hills: ['#8c577a', '#5b3c6a', '#352a52'],
    pine: '#181535',
    cloud: ['#ffbb95', '#7c4c7a'],
    grey: '#57536a',
    light: '#ffc583',
    orb: 0.05,
  },
  night: {
    sky: ['#040a1c', '#0f2149', '#2d4a7b'],
    hills: ['#2e456c', '#1d3156', '#122240'],
    pine: '#081022',
    cloud: ['#5a7099', '#1f2e4e'],
    grey: '#1b2433',
    light: '#e6edff',
    orb: 0.034,
  },
};

/** Seeded, so the landscape is the same on every visit. */
export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const ridge = (seed: number) => {
  const random = seeded(seed);
  const knots = Array.from({ length: 256 }, random);
  const at = (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const s = f * f * (3 - 2 * f);
    return knots[i & 255] * (1 - s) + knots[(i + 1) & 255] * s;
  };
  return (x: number) => at(x) * 0.55 + at(x * 2.1 + 9) * 0.27 + at(x * 4.7 + 31) * 0.13 + at(x * 11 + 77) * 0.05;
};

export const layer = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return { canvas, ctx: canvas.getContext('2d')! };
};

const pine = (ctx: CanvasRenderingContext2D, x: number, y: number, h: number, lean = 0) => {
  const tiers = 6;
  ctx.fillRect(x - h * 0.018, y - h * 0.14, h * 0.036, h * 0.16);
  ctx.beginPath();
  for (let i = 0; i < tiers; i++) {
    const top = y - h + (h * 0.8 * i) / tiers;
    const base = y - h + (h * 0.9 * (i + 1.35)) / tiers;
    const half = h * (0.06 + 0.036 * i);
    ctx.moveTo(x + lean * (1 - i / tiers), top);
    ctx.quadraticCurveTo(x + half * 0.35, (top + base) / 2, x + half, base);
    ctx.quadraticCurveTo(x, base - h * 0.035, x - half, base);
    ctx.quadraticCurveTo(x - half * 0.35, (top + base) / 2, x + lean * (1 - i / tiers), top);
  }
  ctx.fill();
};

export const softBlob = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgb, alpha: number) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, css(color, alpha));
  g.addColorStop(0.55, css(color, alpha * 0.62));
  g.addColorStop(1, css(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

/** Light around the sun or moon, fading out with no visible rim. */
const glow = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgb, alpha: number) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (let i = 0; i <= 12; i++) {
    const d = i / 12;
    g.addColorStop(d, css(color, alpha * Math.exp(-4 * d * d) * (1 - d) ** 1.5));
  }
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

const cloudSprite = (seed: number, bright: Rgb, shade: Rgb) => {
  const random = seeded(seed);
  const { canvas, ctx } = layer(560, 240);
  const puffs = Array.from({ length: 26 }, () => {
    const u = random() * 2 - 1;
    const rise = 1 - u * u;
    return { x: 280 + u * 190, y: 168 - random() * 78 * rise, r: 34 + random() * 44 * rise };
  });
  puffs.forEach((p) => softBlob(ctx, p.x, p.y + 16, p.r * 1.1, shade, 0.5));
  puffs.forEach((p) => softBlob(ctx, p.x - 5, p.y - 10, p.r * 0.92, bright, 0.55));
  return canvas;
};

export interface Scene {
  /** Draws one frame; `t` is in seconds. */
  draw: (t: number) => void;
}

export const createScene = (out: CanvasRenderingContext2D, W: number, H: number, phase: Phase, orbit: number, sky: Conditions, calm: boolean): Scene => {
  const p = PALETTES[phase];
  const random = seeded(4711);
  // Sizes follow the shorter side so phones and wide screens both look right.
  const unit = Math.min(H, W * 0.8) / 900;
  const shore = Math.round(H * 0.68);

  const wet = Math.max(sky.rain, sky.snow * 0.7);
  const gloom = sky.storm ? 0.82 : Math.min(0.84, Math.max(0, sky.clouds - 0.4) * 1.15 + wet * 0.3 + sky.fog * 0.35);
  const grey = rgb(p.grey);
  const tone = (hex: string, amount = 1) => mix(rgb(hex), grey, gloom * amount);
  const white: Rgb = phase === 'night' ? [120, 140, 178] : phase === 'day' ? [240, 246, 250] : [206, 200, 222];
  const frost = (c: Rgb, amount: number) => mix(c, white, sky.snow > 0 ? amount * (0.55 + sky.snow * 0.35) : 0);

  // Rises beside the volcano, peaks at midday and sets on the right.
  const orb = {
    x: (0.56 + 0.32 * orbit) * W,
    y: (0.55 - 0.39 * Math.sin(Math.PI * orbit)) * H,
    r: Math.max(18, p.orb * 900 * unit),
  };
  const visible = Math.max(0, 1 - Math.max(sky.clouds - 0.45, 0) * 2.6 - sky.fog * 0.5);
  const light = rgb(p.light);

  // --- Sky: painted once -------------------------------------------------
  const back = layer(W, shore);
  {
    const { ctx } = back;
    const g = ctx.createLinearGradient(0, 0, 0, shore);
    p.sky.forEach((c, i) => g.addColorStop([0, 0.55, 1][i], css(tone(c, [1, 0.95, 0.8][i]))));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, shore);
    if (phase === 'night' || phase === 'dawn' || phase === 'dusk') {
      const strength = (phase === 'night' ? 0.9 : 0.25) * visible;
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = css([255, 255, 255], strength * (0.25 + random() * 0.75));
        const s = (0.6 + random() * 1.3) * Math.max(1, unit);
        ctx.fillRect(random() * W, Math.pow(random(), 1.3) * shore * 0.8, s, s);
      }
    }
    if (visible > 0) {
      glow(ctx, orb.x, orb.y, orb.r * (phase === 'night' ? 9 : 14), light, 0.6 * visible);
      ctx.globalAlpha = Math.min(1, visible * 1.4);
      ctx.fillStyle = css(light);
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
      ctx.fill();
      if (phase === 'night') {
        ctx.fillStyle = css([160, 178, 214], 0.35);
        for (const [dx, dy, r] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.28], [-0.1, 0.45, 0.16], [0.35, -0.45, 0.12]]) {
          ctx.beginPath();
          ctx.arc(orb.x + dx * orb.r, orb.y + dy * orb.r, r * orb.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  // --- Land up to the far shore: painted once -----------------------------
  const land = layer(W, shore);
  {
    const { ctx } = land;
    const haze = tone(p.sky[2], 0.8);
    const range = (color: Rgb, height: (x: number) => number, hazeAt: number) => {
      const top = shore - Math.max(...Array.from({ length: 60 }, (_, i) => height((i / 59) * W)));
      const g = ctx.createLinearGradient(0, top, 0, shore);
      g.addColorStop(0, css(color));
      g.addColorStop(1, css(mix(color, haze, hazeAt)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, shore);
      for (let x = 0; x <= W + 3; x += 3) ctx.lineTo(x, shore - height(x));
      ctx.lineTo(W, shore);
      ctx.fill();
    };
    const [a, b, c] = [ridge(11), ridge(23), ridge(57)];
    const far = frost(tone(p.hills[0]), 0.75);
    const s = 330 * unit;

    range(mix(far, haze, 0.35), (x) => (0.2 + a(x / s + 40) * 0.75) * 190 * unit, 0.7);

    // The volcano, with a lit flank on the side facing the sun or moon.
    const peak = { x: W * 0.4, h: 300 * unit, half: 520 * unit };
    const cone = (x: number) => {
      const d = Math.abs(x - peak.x) / peak.half;
      if (d >= 1) return 0;
      const slope = Math.pow(1 - d, 1.9) * 1.12;
      return Math.min(slope, 1 - 0.012 * Math.sin(x / (9 * unit))) * peak.h + a(x / (60 * unit)) * 12 * unit * (1 - d);
    };
    range(far, cone, 0.75);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(peak.x + 8 * unit, shore - cone(peak.x + 8 * unit));
    for (let x = peak.x + 8 * unit; x < peak.x + peak.half; x += 3) ctx.lineTo(x, shore - cone(x));
    for (let i = 24; i >= 0; i--) {
      const y = i / 24;
      ctx.lineTo(peak.x + (8 + y * 90 + (i % 2 ? 26 : 0) * y) * unit, shore - peak.h * (1 - y));
    }
    ctx.clip();
    const lit = ctx.createLinearGradient(0, shore - peak.h, 0, shore);
    lit.addColorStop(0, css(mix(light, far, 0.35), 0.34 * (0.35 + visible * 0.65)));
    lit.addColorStop(0.8, css(light, 0));
    ctx.fillStyle = lit;
    ctx.fillRect(0, 0, W, shore);
    ctx.restore();

    range(frost(tone(p.hills[1]), 0.6), (x) => (0.12 + b(x / s + 3) * 0.85) * 175 * unit, 0.5);
    const nearHill = (x: number) =>
      (0.05 + c(x / (s * 1.3) + 12) * 0.7 + 0.35 * Math.pow(Math.abs(x / W - 0.52) * 2, 2)) * 105 * unit;
    const near = frost(tone(p.hills[2]), 0.6);
    range(near, nearHill, 0.18);

    const trees = seeded(99);
    for (const [spread, shade] of [[0.85, 0.35], [0.3, 0.75]] as const) {
      ctx.fillStyle = css(frost(mix(near, tone(p.pine), shade), 0.35));
      for (let x = -10; x < W + 10; x += (7 + trees() * 13) * unit) {
        pine(ctx, x, shore - nearHill(x) * spread * trees() + 2, (20 + trees() * 24) * unit);
      }
    }

    // Cabin on the shore, lamps on whenever it is dim outside.
    const k = { x: W * 0.7, w: 46 * unit, h: 22 * unit };
    const wall = tone('#5b3a2c', 0.6);
    const dim = phase !== 'day' || gloom > 0.45;
    ctx.fillStyle = css(phase === 'night' ? mix(wall, [8, 12, 26], 0.6) : wall);
    ctx.fillRect(k.x, shore - k.h, k.w, k.h);
    ctx.fillStyle = css(frost(phase === 'night' ? [14, 18, 34] : tone('#33231f'), 0.95));
    ctx.beginPath();
    ctx.moveTo(k.x - 6 * unit, shore - k.h + 1);
    ctx.lineTo(k.x + k.w / 2, shore - k.h - 19 * unit);
    ctx.lineTo(k.x + k.w + 6 * unit, shore - k.h + 1);
    ctx.fill();
    ctx.fillRect(k.x + k.w * 0.7, shore - k.h - 20 * unit, 6 * unit, 14 * unit);
    for (const wx of [0.18, 0.6]) {
      if (dim) softBlob(ctx, k.x + k.w * (wx + 0.1), shore - k.h * 0.5, 26 * unit, [255, 190, 96], 0.5);
      ctx.fillStyle = dim ? '#ffd58a' : css(tone('#c9dbe6'));
      ctx.fillRect(k.x + k.w * wx, shore - k.h * 0.72, 9 * unit, 9 * unit);
    }

    const mist = ctx.createLinearGradient(0, shore - 90 * unit, 0, shore);
    mist.addColorStop(0, css(haze, 0));
    mist.addColorStop(1, css(haze, 0.22 + sky.fog * 0.4 + wet * 0.15));
    ctx.fillStyle = mist;
    ctx.fillRect(0, shore - 90 * unit, W, 90 * unit);
  }
  const chimney = { x: W * 0.7 + 46 * unit * 0.7 + 3 * unit, y: shore - 43 * unit };

  // --- Foreground bank and its swaying pines ------------------------------
  const pineColor = css(frost(tone(p.pine, 0.4), 0.3));
  const bankLine = ridge(83);
  const bankAt = (x: number) => {
    const edge = Math.pow(Math.abs(x / W - 0.5) * 2, 2.2);
    return H - (34 + edge * 78 + bankLine((x / (260 * unit)) + 5) * 34) * unit;
  };
  const bank = layer(W, H - shore);
  {
    const { ctx } = bank;
    ctx.translate(0, -shore);
    const g = ctx.createLinearGradient(0, H - 150 * unit, 0, H);
    g.addColorStop(0, css(frost(tone(p.pine, 0.4), 0.95)));
    g.addColorStop(1, css(frost(mix(tone(p.pine, 0.4), [0, 0, 0], 0.3), 0.8)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W + 4; x += 4) ctx.lineTo(x, bankAt(x));
    ctx.lineTo(W, H);
    ctx.fill();
    if (sky.snow === 0) {
      ctx.strokeStyle = pineColor;
      ctx.lineWidth = 1.4 * unit;
      ctx.beginPath();
      for (let x = 0; x < W; x += 5 * unit) {
        const y = bankAt(x) + 2;
        ctx.moveTo(x, y);
        ctx.lineTo(x + (random() - 0.4) * 7 * unit, y - (4 + random() * 9) * unit);
      }
      ctx.stroke();
    }
  }
  const bigPines = [0.012, 0.055, 0.1, 0.15, 0.205, 0.83, 0.875, 0.925, 0.965, 1]
    .map((fx, i) => ({ x: fx * W, h: (150 + ((i * 67) % 5) * 26 + Math.abs(fx - 0.5) * 130) * unit, off: i * 1.7 }))
    .sort((l, r) => l.h - r.h);

  // --- Moving parts --------------------------------------------------------
  const sprites = Array.from({ length: 5 }, (_, i) => cloudSprite(101 + i * 37, tone(p.cloud[0], 0.75), tone(p.cloud[1], 1.1)));
  const clouds = Array.from({ length: sky.clouds && Math.round(2 + sky.clouds * 15) }, (_, i) => {
    const depth = 0.45 + random() * 0.85;
    return {
      sprite: sprites[i % sprites.length],
      x: random(),
      y: (0.03 + random() * (0.22 + sky.clouds * 0.14)) * H,
      w: 560 * depth * unit * (0.9 + sky.clouds * 0.9),
      speed: (5 + sky.wind * 42) * depth * unit,
      alpha: 0.55 + random() * 0.4,
    };
  });
  const mistBank = layer(700, 200);
  for (let i = 0; i < 18; i++) {
    softBlob(mistBank.ctx, 120 + random() * 460, 100 + (random() - 0.5) * 30, 50 + random() * 38, tone(p.sky[2], 0.9), 0.3);
  }
  const mists = Array.from({ length: Math.round(sky.fog * 9 + (sky.rain > 0.6 ? 2 : 0)) }, () => ({
    x: random(),
    y: shore - (40 + random() * 210) * unit,
    w: (900 + random() * 900) * unit,
    speed: (6 + random() * 12 + sky.wind * 20) * unit,
  }));
  const twinkles = phase === 'night' && visible > 0.3
    ? Array.from({ length: 34 }, () => ({ x: random() * W, y: random() * shore * 0.5, off: random() * 7, r: (1 + random()) * Math.max(1, unit) }))
    : [];
  const birds = phase !== 'night' && wet === 0 && sky.fog === 0
    ? Array.from({ length: 6 }, (_, i) => ({ dx: (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 26 * unit, dy: Math.ceil(i / 2) * 13 * unit, off: i }))
    : [];
  const area = (W * H) / (1440 * 900 * unit * unit);
  const drops = Array.from({ length: Math.round(sky.rain * 480 * Math.min(1.6, area)) }, () => ({ x: random(), y: random(), z: 0.5 + random() * 0.5 }));
  const flakes = Array.from({ length: Math.round(sky.snow * 420 * Math.min(1.6, area)) }, () => ({ x: random(), y: random(), z: 0.35 + random() * 0.65, off: random() * 7 }));
  const rings = Array.from({ length: Math.round(sky.rain * 46) }, () => ({ x: random(), y: random(), off: random() }));

  const stage = layer(W, shore);
  const wrap = (n: number, size: number) => ((n % size) + size) % size;
  let strikeAt = 2.5;
  let bolt: [number, number][] = [];

  /** One soft flash per strike, far below rates that can trigger seizures. */
  const lightning = (ctx: CanvasRenderingContext2D, t: number) => {
    if (!sky.storm || calm) return;
    if (t > strikeAt + 0.6) {
      strikeAt = t + 5 + Math.random() * 8;
      let x = W * (0.3 + Math.random() * 0.6);
      bolt = [];
      for (let y = H * 0.16; y < shore - 60 * unit; y += (14 + Math.random() * 22) * unit) {
        bolt.push([x, y]);
        x += (Math.random() - 0.5) * 48 * unit;
      }
    }
    const age = t - strikeAt;
    if (age < 0 || age > 0.6) return;
    const power = Math.pow(1 - age / 0.6, 2);
    ctx.fillStyle = css([206, 216, 255], 0.36 * power);
    ctx.fillRect(0, 0, W, shore);
    if (bolt.length < 2) return;
    ctx.lineJoin = 'round';
    for (const [width, alpha] of [[9, 0.22], [2.4, 0.95]]) {
      ctx.strokeStyle = css([236, 240, 255], alpha * power);
      ctx.lineWidth = width * unit;
      ctx.beginPath();
      bolt.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  };

  const drawSky = (t: number) => {
    const { ctx } = stage;
    ctx.drawImage(back.canvas, 0, 0);
    ctx.fillStyle = '#fff';
    for (const s of twinkles) {
      ctx.globalAlpha = Math.max(0, Math.sin(t * 1.3 + s.off)) * 0.9 * visible;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    for (const c of clouds) {
      const span = W + c.w * 2;
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(c.sprite, wrap(c.x * span + t * c.speed, span) - c.w, c.y - c.w * 0.12, c.w, c.w * 0.43);
    }
    ctx.globalAlpha = 1;
    lightning(ctx, t);
    if (birds.length) {
      const bx = wrap(t * 26 * unit + W * 0.55, W * 1.5) - W * 0.2;
      const by = H * 0.33 + Math.sin(t * 0.25) * 18 * unit;
      ctx.strokeStyle = css(tone(p.pine), 0.75);
      ctx.lineWidth = 1.8 * unit;
      ctx.beginPath();
      for (const b of birds) {
        const flap = Math.sin(t * 6 + b.off) * 4 * unit;
        const x = bx + b.dx - b.dy;
        const y = by + b.dy;
        ctx.moveTo(x - 8 * unit, y - flap);
        ctx.quadraticCurveTo(x - 3 * unit, y - 3 * unit, x, y);
        ctx.quadraticCurveTo(x + 3 * unit, y - 3 * unit, x + 8 * unit, y - flap);
      }
      ctx.stroke();
    }
    ctx.drawImage(land.canvas, 0, 0);
    for (let i = 0; i < 7; i++) {
      const age = wrap(t * 0.11 + i / 7, 1);
      const drift = age * age * (18 + sky.wind * 90) * unit + Math.sin(t * 0.7 + i) * 3 * unit;
      softBlob(ctx, chimney.x + drift, chimney.y - age * 62 * unit * (1 - sky.wind * 0.5), (3 + age * 13) * unit, tone('#dfe3ea', 0.7), 0.32 * (1 - age));
    }
    for (const m of mists) {
      const span = W + m.w;
      ctx.globalAlpha = 0.8;
      ctx.drawImage(mistBank.canvas, wrap(m.x * span + t * m.speed, span) - m.w, m.y, m.w, m.w * 0.2);
    }
    ctx.globalAlpha = 1;
  };

  const drawLake = (t: number) => {
    const depth = H - shore;
    const strip = Math.max(3, Math.round(4 * unit));
    const choppy = 1 + sky.wind * 2.2 + sky.rain * 0.8;
    for (let y = 0; y < depth; y += strip) {
      const near = y / depth;
      const from = Math.max(0, shore - (y + strip) * 1.75);
      const shift = Math.sin(y * 0.16 / unit + t * 1.7) * Math.sin(y * 0.047 / unit - t * 0.8) * (1.5 + near * 9) * unit * choppy;
      // Drawn a little wide, so shifted strips never expose the edges.
      out.drawImage(stage.canvas, 0, from, W, strip * 1.75, shift - 24 * unit, shore + y, W + 48 * unit, strip + 1);
    }
    const water = out.createLinearGradient(0, shore, 0, H);
    water.addColorStop(0, css(tone(p.hills[1]), 0.16));
    water.addColorStop(1, css(mix(tone(p.sky[0]), [0, 0, 0], 0.25), 0.62));
    out.fillStyle = water;
    out.fillRect(0, shore, W, depth);

    if (visible > 0.15) {
      for (let i = 0; i < 44; i++) {
        const near = ((i * 0.618) % 1);
        const glint = Math.sin(t * 2.1 + i * 2.4);
        if (glint < 0) continue;
        out.fillStyle = css(light, glint * 0.42 * visible * (1 - near * 0.6));
        const w = (8 + near * 34) * unit * (0.5 + glint * 0.5);
        const x = orb.x + Math.sin(i * 12.9) * (16 + near * 78) * unit;
        out.fillRect(x - w / 2, shore + 4 * unit + near * depth * 0.72, w, (1 + near * 1.4) * unit);
      }
    }
    if (rings.length) {
      out.lineWidth = Math.max(1, unit);
      for (const r of rings) {
        const life = wrap(t * 0.9 + r.off, 1);
        const cycle = Math.floor(t * 0.9 + r.off);
        const near = wrap(r.y + cycle * 0.37, 1);
        const size = life * (4 + near * 15) * unit;
        out.strokeStyle = css([225, 235, 245], 0.4 * (1 - life));
        out.beginPath();
        out.ellipse(wrap(r.x + cycle * 0.61, 1) * W, shore + 6 * unit + near * depth * 0.8, size, size * 0.32, 0, 0, Math.PI * 2);
        out.stroke();
      }
    }
  };

  const drawFront = (t: number) => {
    out.fillStyle = pineColor;
    for (const tree of bigPines) {
      const sway = (Math.sin(t * (0.9 + sky.wind) + tree.off) + sky.wind * 1.6) * (0.006 + sky.wind * 0.03) * tree.h;
      pine(out, tree.x, bankAt(tree.x) + 10 * unit, tree.h, sway);
    }
    out.drawImage(bank.canvas, 0, shore);

    if (drops.length) {
      const slant = 0.05 + sky.wind * 0.45;
      for (const [min, max, alpha] of [[0.5, 0.75, 0.26], [0.75, 1.01, 0.42]]) {
        out.strokeStyle = css(phase === 'night' ? [160, 182, 220] : [226, 236, 246], alpha);
        out.lineWidth = (min < 0.7 ? 1 : 1.5) * Math.max(1, unit);
        out.beginPath();
        for (const d of drops) {
          if (d.z < min || d.z >= max) continue;
          const len = (15 + sky.rain * 15) * d.z * unit;
          const y = wrap(d.y * H * 1.1 + t * 1150 * d.z * unit, H * 1.1) - H * 0.05;
          const x = wrap(d.x * W + y * slant, W);
          out.moveTo(x, y);
          out.lineTo(x - len * slant, y - len);
        }
        out.stroke();
      }
    }
    if (flakes.length) {
      out.fillStyle = css([255, 255, 255], phase === 'night' ? 0.72 : 0.9);
      out.beginPath();
      for (const f of flakes) {
        const y = wrap(f.y * H * 1.05 + t * (34 + 62 * f.z) * unit, H * 1.05) - H * 0.02;
        const x = wrap(f.x * W + t * sky.wind * 190 * f.z * unit + Math.sin(t * 0.9 + f.off) * 16 * unit, W);
        const r = f.z * 3 * Math.max(0.8, unit);
        out.moveTo(x + r, y);
        out.arc(x, y, r, 0, Math.PI * 2);
      }
      out.fill();
    }
  };

  return {
    draw: (t) => {
      drawSky(t);
      out.drawImage(stage.canvas, 0, 0);
      drawLake(t);
      drawFront(t);
    },
  };
};
