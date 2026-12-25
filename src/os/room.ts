import { css, layer, mix, rgb, seeded, softBlob, type Conditions, type Rgb } from './landscape';
import type { Phase } from './prayer';

type Ctx = CanvasRenderingContext2D;
type Line = [text: string, color: string][];

const INK = { plain: '#d6dbe6', key: '#c792ea', type: '#ffcb6b', text: '#c3e88d', call: '#82aaff', dim: '#697098' };
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** The app colour being edited; saving it hot reloads every device on the desk. */
const ACCENTS = [
  { name: 'indigo', color: '#5b6cff' },
  { name: 'teal', color: '#16b8a6' },
  { name: 'orange', color: '#ff8a3d' },
  { name: 'pink', color: '#f0569a' },
];
const CYCLE = 12;

const CODE: Line[] = [
  [['import ', INK.key], ["'package:flutter/material.dart'", INK.text], [';', INK.plain]],
  [],
  [['void ', INK.key], ['main', INK.call], ['() => ', INK.plain], ['runApp', INK.call], ['(', INK.plain], ['const ', INK.key], ['MeetUcup', INK.type], ['());', INK.plain]],
  [],
  [['class ', INK.key], ['MeetUcup ', INK.type], ['extends ', INK.key], ['StatelessWidget ', INK.type], ['{', INK.plain]],
  [['  const ', INK.key], ['MeetUcup', INK.type], ['({', INK.plain], ['super', INK.key], ['.key});', INK.plain]],
  [],
  [['  @override', INK.dim]],
  [['  Widget ', INK.type], ['build', INK.call], ['(', INK.plain], ['BuildContext ', INK.type], ['context) {', INK.plain]],
  [['    return ', INK.key], ['MaterialApp', INK.type], ['(', INK.plain]],
  [['      theme: ', INK.plain], ['ThemeData', INK.type], ['(', INK.plain]],
  [],
  [['      ),', INK.plain]],
  [['      home: ', INK.plain], ['const ', INK.key], ['HomePage', INK.type], ['(),', INK.plain]],
  [['    );', INK.plain]],
  [['  }', INK.plain]],
  [['}', INK.plain]],
];
const EDITED = 11;

/** Where the edit stands at `t`: what is typed so far and what the devices show. */
const editAt = (t: number) => {
  const n = Math.floor(t / CYCLE);
  const at = t - n * CYCLE;
  const from = ACCENTS[n % ACCENTS.length];
  const to = ACCENTS[(n + 1) % ACCENTS.length];
  const erased = Math.max(0, Math.floor((at - 5) * 12));
  const typed = Math.max(0, Math.floor((at - 6.2) * 6));
  const saved = at > 8.6;
  return {
    word: at < 6.2 ? from.name.slice(0, Math.max(0, from.name.length - erased)) : to.name.slice(0, typed),
    accent: saved ? to.color : from.color,
    reloads: n + (saved ? 1 : 0),
    saving: at > 7.8 && !saved,
    caret: (at > 5 && at < 7.8) || Math.floor(t * 1.8) % 2 === 0,
  };
};

export interface Room {
  /** Height of the landscape behind the glass; the desk covers the rest. */
  viewHeight: number;
  draw: (t: number) => void;
}

/** A mobile developer's desk in front of a big window. `px` is one CSS pixel. */
export const createRoom = (out: Ctx, W: number, H: number, px: number, phase: Phase, sky: Conditions): Room => {
  const u = Math.min(H, W * 1.25) / 900;
  // Phones hold app icons above the Dock, so the desk sits lower and has no monitor.
  const phone = W / px < 768;
  const desk = Math.round(H * (phone ? 0.86 : 0.79));
  const middle = W / 2;
  const wide = W > 1150 * u;
  const random = seeded(2027);

  const overcast = Math.min(1, Math.max(0, sky.clouds - 0.5) + sky.fog * 0.3);
  const dark = { dawn: 0.34, day: 0, dusk: 0.42, night: 0.68 }[phase] + overcast * 0.16;
  const shadow = rgb({ dawn: '#3d3552', day: '#2c3742', dusk: '#2c1c3a', night: '#070c1a' }[phase]);
  const daylight = rgb({ dawn: '#ffd2b0', day: '#eaf6ff', dusk: '#ffa96e', night: '#5a78b4' }[phase]);
  const lampOn = phase !== 'day' || overcast > 0.2;
  const tint = (hex: string) => mix(rgb(hex), shadow, Math.min(0.8, dark));
  const paint = (hex: string) => css(tint(hex));

  const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[], fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const poly = (ctx: Ctx, points: [number, number][], fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fill();
  };

  const beam = Math.round(40 * px);
  const curtain = Math.round((wide ? 62 : 34) * u);
  const bar = Math.round(5 * u);
  const panes = Math.max(2, Math.round((W / H) * 1.9));
  const bars = Array.from({ length: panes - 1 }, (_, i) => Math.round((W * (i + 1)) / panes));

  const monitor = { x: middle - 195 * u, y: desk - 238 * u, w: 390 * u, h: 222 * u };
  const laptop = phone
    ? { x: middle - 125 * u, y: desk - 108 * u, w: 250 * u, h: 142 * u }
    : { x: middle - 485 * u, y: desk - 108 * u, w: 226 * u, h: 142 * u };
  const phoneAt = wide ? [268, 342] : [226, 292];
  const phones = [
    { x: middle + phoneAt[0] * u, y: desk - 88 * u, w: 58 * u, h: 120 * u, ios: true },
    { x: middle + phoneAt[1] * u, y: desk - 80 * u, w: 54 * u, h: 114 * u, ios: false },
  ];
  const mug = { x: middle - (phone ? 186 : wide ? 236 : 262) * u, y: desk + 14 * u };
  const lamp = { x: middle + 480 * u, y: desk + 30 * u };

  // --- Everything that never moves: painted once --------------------------
  const still = layer(W, H);
  {
    const { ctx } = still;

    // Window frame
    ctx.fillStyle = paint('#3a4049');
    ctx.fillRect(0, 0, W, beam);
    ctx.fillStyle = css(mix(tint('#3a4049'), daylight, 0.3));
    ctx.fillRect(0, beam - 2 * px, W, 2 * px);
    for (const x of bars) {
      ctx.fillStyle = paint('#343a43');
      ctx.fillRect(x - bar, beam, bar * 2, desk - beam);
      ctx.fillStyle = css(mix(tint('#343a43'), daylight, 0.35));
      ctx.fillRect(x - bar, beam, Math.max(1, u * 1.5), desk - beam);
    }

    // Snow gathers on the ledge outside
    if (sky.snow > 0) {
      ctx.fillStyle = css(mix(tint('#ffffff'), [255, 255, 255], 0.35));
      ctx.beginPath();
      ctx.moveTo(0, desk);
      for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, desk - (18 + Math.sin(x / (70 * u)) * 4 + Math.sin(x / (23 * u)) * 2) * u);
      ctx.lineTo(W, desk);
      ctx.fill();
    }

    // Curtains
    for (const side of [0, 1]) {
      const folds = 5;
      for (let i = 0; i < folds; i++) {
        const w = curtain / folds;
        const x = side ? W - curtain + i * w : i * w;
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        const cloth = mix(tint('#b9b2a8'), daylight, 0.1);
        g.addColorStop(0, css(mix(cloth, shadow, 0.42)));
        g.addColorStop(0.55, css(cloth));
        g.addColorStop(1, css(mix(cloth, shadow, 0.35)));
        ctx.fillStyle = g;
        ctx.fillRect(Math.floor(x), beam, Math.ceil(w) + (i < folds - 1 ? 1 : 0), desk - beam);
      }
    }

    // Sill and desk, lit by the window
    ctx.fillStyle = css(mix(tint('#4a515b'), daylight, 0.18));
    ctx.fillRect(0, desk - 9 * u, W, 9 * u);
    const wood = ctx.createLinearGradient(0, desk, 0, H);
    wood.addColorStop(0, css(mix(tint('#a8764f'), daylight, 0.3)));
    wood.addColorStop(0.3, paint('#94643f'));
    wood.addColorStop(1, css(mix(tint('#6f472b'), shadow, 0.3)));
    ctx.fillStyle = wood;
    ctx.fillRect(0, desk, W, H - desk);
    ctx.lineWidth = Math.max(1, u);
    for (let i = 0; i < 26; i++) {
      const y = desk + (6 + random() * 180) * u;
      const x = random() * W;
      ctx.strokeStyle = css(shadow, 0.05 + random() * 0.08);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 90 * u, y - 3 * u, x + 210 * u, y + 4 * u, x + (260 + random() * 240) * u, y);
      ctx.stroke();
    }

    const grounded = (x: number, y: number, rx: number, ry = 7 * u) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      softBlob(ctx, 0, 0, rx, [10, 8, 14], 0.5);
      ctx.restore();
    };

    if (!phone) {
      // Desk mat, keyboard and mouse
      poly(ctx, [[middle - 190 * u, desk + 52 * u], [middle + 236 * u, desk + 52 * u], [middle + 256 * u, desk + 108 * u], [middle - 210 * u, desk + 108 * u]], paint('#39404d'));
      poly(ctx, [[middle - 142 * u, desk + 62 * u], [middle + 118 * u, desk + 62 * u], [middle + 128 * u, desk + 100 * u], [middle - 152 * u, desk + 100 * u]], paint('#d5d9df'));
      for (let row = 0; row < 4; row++) {
        const y = desk + (65 + row * 8.4) * u;
        const half = 127 + row * 2.4;
        const keys = row === 3 ? [2, 1, 1, 6, 1, 1, 2] : Array<number>(14).fill(1);
        const total = keys.reduce((a, b) => a + b);
        let x = middle - 12 * u - half * u;
        for (const k of keys) {
          const w = (half * 2 * u * k) / total;
          box(ctx, x + u, y, w - 2 * u, 6.6 * u, 1.4 * u, paint('#f7f8fa'));
          x += w;
        }
      }
      ctx.fillStyle = paint('#eef0f3');
      ctx.beginPath();
      ctx.ellipse(middle + 190 * u, desk + 82 * u, 15 * u, 19 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      box(ctx, middle + 188.6 * u, desk + 68 * u, 2.8 * u, 8 * u, 1.4 * u, paint('#a4abb5'));

      // Monitor
      grounded(middle, desk + 30 * u, 96 * u);
      const steel = ctx.createLinearGradient(middle - 20 * u, 0, middle + 20 * u, 0);
      steel.addColorStop(0, paint('#8d949e'));
      steel.addColorStop(0.5, paint('#cbd0d7'));
      steel.addColorStop(1, paint('#858c96'));
      ctx.fillStyle = steel;
      ctx.fillRect(middle - 19 * u, monitor.y + monitor.h, 38 * u, desk + 24 * u - monitor.y - monitor.h);
      box(ctx, middle - 62 * u, desk + 22 * u, 124 * u, 8 * u, 4 * u, paint('#b9bfc8'));
      box(ctx, monitor.x - 7 * u, monitor.y - 7 * u, monitor.w + 14 * u, monitor.h + 14 * u, 9 * u, paint('#14171c'));
    }

    // Laptop
    if (wide || phone) {
      const base = laptop.y + laptop.h;
      grounded(laptop.x + laptop.w / 2, base + 28 * u, 160 * u, 9 * u);
      box(ctx, laptop.x - 6 * u, laptop.y - 6 * u, laptop.w + 12 * u, laptop.h + 12 * u, 8 * u, paint('#1a1d23'));
      poly(ctx, [[laptop.x - 6 * u, base + 5 * u], [laptop.x + laptop.w + 6 * u, base + 5 * u], [laptop.x + laptop.w + 20 * u, base + 27 * u], [laptop.x - 20 * u, base + 27 * u]], paint('#b4bac3'));
      poly(ctx, [[laptop.x + 8 * u, base + 8 * u], [laptop.x + laptop.w - 8 * u, base + 8 * u], [laptop.x + laptop.w - 3 * u, base + 18 * u], [laptop.x + 3 * u, base + 18 * u]], paint('#30353e'));
      box(ctx, laptop.x - 20 * u, base + 27 * u, laptop.w + 40 * u, 4 * u, 2 * u, paint('#8f96a0'));
    }

    // Phones on their stands
    for (const p of phones) {
      grounded(p.x + p.w / 2, p.y + p.h + 8 * u, 42 * u);
      box(ctx, p.x + p.w * 0.2, p.y + p.h - 4 * u, p.w * 0.6, 13 * u, 3 * u, paint('#8e95a0'));
      box(ctx, p.x - 3 * u, p.y - 3 * u, p.w + 6 * u, p.h + 6 * u, (p.ios ? 12 : 8) * u, paint(p.ios ? '#5d646f' : '#23272e'));
    }

    // Mug
    grounded(mug.x, mug.y + 31 * u, 26 * u);
    ctx.strokeStyle = paint('#e8b04a');
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    ctx.arc(mug.x - 14 * u, mug.y + 14 * u, 8 * u, 0, Math.PI * 2);
    ctx.stroke();
    box(ctx, mug.x - 14 * u, mug.y, 28 * u, 32 * u, [2 * u, 2 * u, 7 * u, 7 * u], paint('#f2bd57'));
    ctx.fillStyle = paint('#4b2c1c');
    ctx.beginPath();
    ctx.ellipse(mug.x, mug.y + 1 * u, 13 * u, 3.2 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    // Plant
    const plant = { x: middle + (wide ? 618 : -318) * u, y: desk + (wide ? 34 : 26) * u, s: (wide ? 1 : 0.55) * u };
    grounded(plant.x, plant.y, 48 * plant.s);
    for (let i = 0; i < 13; i++) {
      const angle = -Math.PI / 2 + (i - 6) * 0.2;
      const reach = (108 + ((i * 37) % 5) * 13) * plant.s;
      const from = { x: plant.x + (i - 6) * 2 * plant.s, y: plant.y - 50 * plant.s };
      const tip = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach };
      const side = 13 * plant.s;
      ctx.fillStyle = paint(['#3f8f5f', '#2f7650', '#58a56f'][i % 3]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + tip.x) / 2 - Math.sin(angle) * side, (from.y + tip.y) / 2 + Math.cos(angle) * side, tip.x, tip.y);
      ctx.quadraticCurveTo((from.x + tip.x) / 2 + Math.sin(angle) * side, (from.y + tip.y) / 2 - Math.cos(angle) * side, from.x, from.y);
      ctx.fill();
    }
    const s = plant.s;
    poly(ctx, [[plant.x - 34 * s, plant.y - 54 * s], [plant.x + 34 * s, plant.y - 54 * s], [plant.x + 26 * s, plant.y], [plant.x - 26 * s, plant.y]], paint('#e9e4db'));
    box(ctx, plant.x - 37 * s, plant.y - 60 * s, 74 * s, 11 * s, 3 * s, paint('#f6f2ea'));

    // Lamp
    if (wide) {
      const elbow = { x: lamp.x + 42 * u, y: lamp.y - 118 * u };
      const head = { x: lamp.x - 26 * u, y: lamp.y - 196 * u };
      grounded(lamp.x, lamp.y + 2 * u, 46 * u);
      ctx.strokeStyle = paint('#272c34');
      ctx.lineWidth = 5 * u;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y - 4 * u);
      ctx.lineTo(elbow.x, elbow.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
      box(ctx, lamp.x - 32 * u, lamp.y - 7 * u, 64 * u, 9 * u, 4 * u, paint('#272c34'));
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(0.32);
      if (lampOn) {
        const beamLight = ctx.createLinearGradient(0, 18 * u, 0, 210 * u);
        beamLight.addColorStop(0, css([255, 214, 140], 0.055));
        beamLight.addColorStop(1, css([255, 214, 140], 0));
        // Nested cones, so the beam has soft sides.
        for (let i = 1; i <= 10; i++) {
          const reach = (40 + i * 8) * u;
          poly(ctx, [[-28 * u, 18 * u], [28 * u, 18 * u], [reach, 210 * u], [-reach, 210 * u]], beamLight);
        }
      }
      poly(ctx, [[-10 * u, -16 * u], [10 * u, -16 * u], [31 * u, 18 * u], [-31 * u, 18 * u]], paint('#343a44'));
      box(ctx, -29 * u, 16 * u, 58 * u, 4 * u, 2 * u, lampOn ? '#fff0c4' : paint('#c9c6bb'));
      ctx.restore();
      if (lampOn) {
        ctx.save();
        ctx.translate(lamp.x - 60 * u, desk + 40 * u);
        ctx.scale(1, 0.2);
        softBlob(ctx, 0, 0, 230 * u, [255, 196, 112], 0.42);
        ctx.restore();
      }
    }
    if (dark > 0.2) {
      // Screens light the desk once the room is dim.
      ctx.save();
      ctx.translate(middle, desk + 46 * u);
      ctx.scale(1, 0.16);
      softBlob(ctx, 0, 0, 330 * u, [120, 150, 255], 0.3);
      ctx.restore();
    }
  }

  // Only the parts that hold something are copied each frame.
  const low = Math.round(desk - 262 * u);
  const parts: [number, number, number, number][] = [
    [0, 0, W, beam],
    [0, beam, curtain, low - beam],
    [W - curtain, beam, curtain, low - beam],
    ...bars.map((x): [number, number, number, number] => [x - bar, beam, bar * 2, low - beam]),
    [0, low, W, H - low],
  ];

  // --- Screens: repainted only when something on them changes ---------------
  const app = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, accent: string, ios: boolean) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();
    ctx.fillStyle = '#f4f5fa';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, w, h * 0.3);
    const n = w / 58;
    box(ctx, x + 6 * n, y + h * 0.12, 24 * n, 4 * n, 2 * n, '#ffffff');
    box(ctx, x + 6 * n, y + h * 0.18, 36 * n, 2.6 * n, 1.3 * n, 'rgba(255,255,255,.65)');
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath();
    ctx.arc(x + w - 10 * n, y + h * 0.145, 4.4 * n, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const cy = y + h * (0.26 + i * 0.155);
      box(ctx, x + 5 * n, cy, w - 10 * n, h * 0.13, 3.5 * n, '#ffffff');
      ctx.globalAlpha = 1 - i * 0.2;
      box(ctx, x + 8 * n, cy + h * 0.03, h * 0.07, h * 0.07, 2 * n, accent);
      ctx.globalAlpha = 1;
      box(ctx, x + 20 * n, cy + h * 0.035, (22 - ((i * 5) % 9)) * n, 2.6 * n, 1.3 * n, '#4d5468');
      box(ctx, x + 20 * n, cy + h * 0.075, (16 + ((i * 4) % 7)) * n, 2 * n, n, '#b9bfcd');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y + h * 0.89, w, h * 0.11);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 0 ? accent : '#c3c8d4';
      ctx.beginPath();
      ctx.arc(x + w * (0.17 + i * 0.22), y + h * 0.935, 2.3 * n, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ios) box(ctx, x + w / 2 - 8 * n, y + 3 * n, 16 * n, 4.6 * n, 2.3 * n, '#0b0c10');
    else {
      ctx.fillStyle = '#0b0c10';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 5 * n, 2 * n, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const write = (ctx: Ctx, line: Line, x: number, y: number) => {
    for (const [text, color] of line) {
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width;
    }
    return x;
  };

  const editor = layer(monitor.w, monitor.h);
  const terminal = layer(laptop.w, laptop.h);
  const paintEditor = (e: ReturnType<typeof editAt>) => {
    const { ctx } = editor;
    const { w, h } = monitor;
    ctx.fillStyle = '#1b1e2b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#151823';
    ctx.fillRect(0, 0, 62 * u, h);
    ctx.fillRect(0, 0, w, 14 * u);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc((8 + i * 8) * u, 7 * u, 2.4 * u, 0, Math.PI * 2);
      ctx.fill();
    });
    box(ctx, 66 * u, 3 * u, 58 * u, 11 * u, 2 * u, '#1b1e2b');
    ctx.font = `${6.6 * u}px ${MONO}`;
    write(ctx, [['main.dart', INK.plain]], 72 * u, 10.6 * u);
    ['v lib', '  main.dart', '  home.dart', '  theme.dart', '  api.dart', '> android', '> ios', '> test', 'pubspec.yaml'].forEach((name, i) => {
      if (i === 1) {
        ctx.fillStyle = '#2a2f45';
        ctx.fillRect(0, (19 + i * 11) * u, 62 * u, 11 * u);
      }
      write(ctx, [[name, i === 1 ? INK.plain : '#8089ab']], 6 * u, (27 + i * 11) * u);
    });
    ctx.font = `${7.4 * u}px ${MONO}`;
    CODE.forEach((line, i) => {
      const y = (27 + i * 11.2) * u;
      if (i === EDITED) {
        ctx.fillStyle = 'rgba(130,150,255,.1)';
        ctx.fillRect(62 * u, y - 8 * u, 240 * u, 11 * u);
      }
      write(ctx, [[String(i + 1).padStart(2), '#4a5072']], 66 * u, y);
      const row: Line = i === EDITED ? [['        colorSchemeSeed: ', INK.plain], ['Colors', INK.type], [`.${e.word}`, INK.call]] : line;
      const end = write(ctx, row, 82 * u, y);
      if (i !== EDITED) return;
      if (e.caret) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(end, y - 7 * u, 1.2 * u, 9 * u);
      }
      write(ctx, [[',', INK.plain]], end + 1.5 * u, y);
    });
    ctx.fillStyle = '#10131c';
    ctx.fillRect(302 * u, 14 * u, 88 * u, h);
    box(ctx, 313 * u, 34 * u, 66 * u, 140 * u, 11 * u, '#050609');
    app(ctx, 316 * u, 37 * u, 60 * u, 134 * u, 8.5 * u, e.accent, true);
    ctx.font = `${6 * u}px ${MONO}`;
    write(ctx, [['Simulator', '#8089ab']], 329 * u, 27 * u);
    ctx.fillStyle = e.accent;
    ctx.fillRect(0, h - 10 * u, w, 10 * u);
    write(ctx, [[e.saving ? 'Hot reload...' : 'main   Flutter   0 errors', '#ffffff']], 6 * u, h - 3 * u);
  };
  const paintTerminal = (e: ReturnType<typeof editAt>) => {
    const { ctx } = terminal;
    ctx.fillStyle = '#0d1017';
    ctx.fillRect(0, 0, laptop.w, laptop.h);
    ctx.font = `${7.2 * u}px ${MONO}`;
    const log: Line[] = [
      [['~/meetucup ', INK.call], ['$ flutter run -d all', INK.plain]],
      [['Launching lib/main.dart on 2 devices', INK.dim]],
      [['✓ ', '#28c840'], ['Xcode build done.', INK.plain]],
      [['✓ ', '#28c840'], ['Built app-debug.apk', INK.plain]],
      [['Flutter run key commands.', INK.dim]],
      [['r ', INK.type], ['Hot reload.  ', INK.plain], ['R ', INK.type], ['Hot restart.', INK.plain]],
    ];
    for (let i = Math.max(0, e.reloads - 4); i < e.reloads; i++) {
      log.push([['Reloaded 1 of 812 libraries ', INK.text], [`in ${188 + ((i * 53) % 90)}ms`, INK.dim]]);
    }
    if (e.saving) log.push([['Performing hot reload...', INK.type]]);
    log.forEach((line, i) => write(ctx, line, 7 * u, (13 + i * 11.6) * u));
  };

  // --- Rain on the glass ---------------------------------------------------
  const beads = Array.from({ length: Math.round(sky.rain * 190) }, () => ({ x: random() * W, y: beam + random() * (desk - beam), r: (0.7 + random() * 1.9) * Math.max(px, u) }));
  const runners = Array.from({ length: Math.round(sky.rain * 22) }, () => ({ x: random() * W, off: random(), speed: 0.05 + random() * 0.09 }));
  const drawGlass = (t: number) => {
    if (!beads.length) return;
    const water = phase === 'night' ? [170, 190, 225] as Rgb : [238, 245, 252] as Rgb;
    out.fillStyle = css(water, 0.36);
    out.beginPath();
    for (const b of beads) {
      out.moveTo(b.x + b.r, b.y);
      out.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    }
    out.fill();
    out.strokeStyle = css(water, 0.24);
    out.lineWidth = 1.8 * u;
    out.lineCap = 'round';
    out.beginPath();
    for (const r of runners) {
      const y = beam + ((t * r.speed + r.off) % 1) * (desk - beam) * 1.2;
      const bend = (at: number) => r.x + Math.sin(at / (38 * u) + r.off * 9) * 3 * u;
      out.moveTo(bend(y - 70 * u), y - 70 * u);
      out.lineTo(bend(y - 35 * u), y - 35 * u);
      out.lineTo(bend(y), y);
    }
    out.stroke();
  };

  let painted = '';
  return {
    viewHeight: desk,
    draw: (t) => {
      const e = editAt(t);
      const key = JSON.stringify(e);
      if (key !== painted) {
        painted = key;
        paintEditor(e);
        if (wide) paintTerminal(e);
      }
      drawGlass(t);
      for (const [x, y, w, h] of parts) out.drawImage(still.canvas, x, y, w, h, x, y, w, h);
      const main = phone ? laptop : monitor;
      out.drawImage(editor.canvas, main.x, main.y, main.w, main.h);
      if (wide) out.drawImage(terminal.canvas, laptop.x, laptop.y, laptop.w, laptop.h);
      for (const p of phones) app(out, p.x, p.y, p.w, p.h, (p.ios ? 9.5 : 5.5) * u, e.accent, p.ios);
      for (let i = 0; i < 5; i++) {
        const age = (t * 0.22 + i / 5) % 1;
        softBlob(out, mug.x + Math.sin(t * 1.1 + i * 1.7) * 4 * u * age, mug.y - 4 * u - age * 42 * u, (4 + age * 9) * u, [255, 255, 255], 0.2 * (1 - age));
      }
    },
  };
};
