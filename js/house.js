import { h } from './util.js';
import { characterEl } from './art.js';
import { DAYS } from './days.js';

// ---------------------------------------------------------------------------
// THE ADVENT HOUSE
// Each week is a house. Its six windows and its front door are that week's
// doors. Week 4 only has Dec 22-24, so it uses two windows and the front door.
// Coordinates are in the drawing's 600 x 760 space.
// ---------------------------------------------------------------------------

export const WEEKS = [
  { days: [1, 2, 3, 4, 5, 6, 7], color: '#f6b9d5', name: 'Week 1' },
  { days: [8, 9, 10, 11, 12, 13, 14], color: '#bfe4d0', name: 'Week 2' },
  { days: [15, 16, 17, 18, 19, 20, 21], color: '#bfd8f2', name: 'Week 3' },
  { days: [22, 23, null, null, null, null, 24], color: '#f8e2a3', name: 'Week 4' },
];

const W = 600, H = 760;
// The visible part of the drawing (crops the edges so the house fills the screen).
const VB = { x: 78, y: 40, w: 444, h: 722 };
const WINDOWS = [
  { x: 178, y: 288, w: 72, h: 88 }, { x: 264, y: 288, w: 72, h: 88 }, { x: 350, y: 288, w: 72, h: 88 },
  { x: 178, y: 402, w: 72, h: 88 }, { x: 264, y: 402, w: 72, h: 88 }, { x: 350, y: 402, w: 72, h: 88 },
];
const FRONT_DOOR = { x: 248, y: 588, w: 104, h: 150 };

const flake = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="#8fb3d4" stroke-width="2.4" stroke-linecap="round">
     <path d="M0 -14 V14 M-12 -7 L12 7 M-12 7 L12 -7"/></g>`;

function houseSvg(color) {
  const ink = '#1f1b1a';
  return `
<svg class="house-svg" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" aria-hidden="true">
  <g class="doodles">
    ${flake(70, 150, 1.2)}${flake(150, 70, .9)}${flake(470, 60, 1)}${flake(540, 170, 1.3)}
    ${flake(40, 330, .9)}${flake(560, 330, 1)}${flake(520, 470, .8)}${flake(80, 470, .8)}
    <circle cx="110" cy="250" r="4" fill="#bcd2e6"/><circle cx="500" cy="250" r="5" fill="none" stroke="#9bbad6" stroke-width="2"/>
    <circle cx="430" cy="110" r="3" fill="#bcd2e6"/><circle cx="200" cy="120" r="4" fill="none" stroke="#9bbad6" stroke-width="2"/>
  </g>
  <!-- mountains -->
  <g stroke="${ink}" stroke-width="4" stroke-linejoin="round">
    <path d="M10 740 L95 470 L120 500 L190 740 Z" fill="#a9b9c6"/>
    <path d="M410 740 L490 480 L515 505 L595 740 Z" fill="#a9b9c6"/>
  </g>
  <g stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9">
    <path d="M95 478 L80 540 M95 478 L108 530 M75 560 L68 600 M112 545 L122 590"/>
    <path d="M490 488 L478 545 M490 488 L505 540 M470 565 L462 610 M508 560 L520 600"/>
  </g>
  <g fill="#2f5b3a" stroke="${ink}" stroke-width="3" stroke-linejoin="round">
    <path d="M30 740 l18 -70 l18 70 z M60 740 l22 -95 l22 95 z M100 740 l16 -60 l16 60 z"/>
    <path d="M470 740 l18 -65 l18 65 z M505 740 l22 -95 l22 95 z M545 740 l16 -60 l16 60 z"/>
  </g>
  <!-- house body -->
  <g stroke="${ink}" stroke-width="5" stroke-linejoin="round">
    <path d="M152 236 C150 190 168 168 205 170 C222 140 262 116 300 116 C338 116 378 140 395 170 C432 168 450 190 448 236 Z" fill="${color}"/>
    <rect x="152" y="230" width="296" height="515" rx="6" fill="${color}"/>
  </g>
  <rect x="166" y="250" width="268" height="480" rx="4" fill="none" stroke="${ink}" stroke-width="2.5" opacity=".7"/>
  <path d="M152 236 H448" stroke="${ink}" stroke-width="5"/>
  <!-- curls -->
  <g fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round">
    <path d="M222 196 C206 196 200 180 212 174 C224 168 232 182 222 186"/>
    <path d="M378 196 C394 196 400 180 388 174 C376 168 368 182 378 186"/>
  </g>
  <!-- round attic window -->
  <circle cx="300" cy="180" r="33" fill="#f4c13d" stroke="${ink}" stroke-width="6"/>
  <path d="M300 148 V212 M268 180 H332" stroke="${ink}" stroke-width="5"/>
  <!-- hearts + lantern -->
  <g fill="none" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round">
    <path d="M232 520 C214 504 214 488 228 486 C236 485 240 492 240 496 C240 492 244 485 252 486 C266 488 266 504 248 520 L240 528 Z"/>
    <path d="M352 520 C334 504 334 488 348 486 C356 485 360 492 360 496 C360 492 364 485 372 486 C386 488 386 504 368 520 L360 528 Z"/>
    <path d="M226 540 q-12 10 -2 22 M374 540 q12 10 2 22" opacity=".7"/>
  </g>
  <g stroke="${ink}" stroke-width="4" stroke-linejoin="round">
    <path d="M300 500 v10" />
    <path d="M286 518 h28 l-6 -10 h-16 z" fill="#2a2420"/>
    <rect x="288" y="518" width="24" height="34" rx="4" fill="#f4c13d"/>
    <path d="M284 556 h32" />
  </g>
  <!-- tall side windows -->
  <g stroke="${ink}" stroke-width="4.5">
    <rect x="176" y="530" width="48" height="170" fill="#f4c13d"/>
    <rect x="376" y="530" width="48" height="170" fill="#f4c13d"/>
    <path d="M200 530 V700 M176 615 H224 M400 530 V700 M376 615 H424"/>
  </g>
  <!-- bushes -->
  <g fill="#3d6b45" stroke="${ink}" stroke-width="3.5">
    <path d="M150 760 q0 -30 30 -30 q10 -18 32 -10 q22 -6 30 14 q6 26 -4 26 z"/>
    <path d="M450 760 q0 -30 -30 -30 q-10 -18 -32 -10 q-22 -6 -30 14 q-6 26 4 26 z"/>
  </g>
  <path d="M0 758 H600" stroke="${ink}" stroke-width="4"/>
</svg>`;
}

const px = (x) => `${((x - VB.x) / VB.w) * 100}%`;
const py = (y) => `${((y - VB.y) / VB.h) * 100}%`;
const pw = (w) => `${(w / VB.w) * 100}%`;
const ph = (v) => `${(v / VB.h) * 100}%`;

export function houseEl({ week, currentDay, player, fmt, onOpen, onLocked }) {
  const cfg = WEEKS[week];
  const wrap = h('div', { class: 'house' });
  wrap.innerHTML = houseSvg(cfg.color);

  cfg.days.forEach((d, i) => {
    const isFront = i === 6;
    const box = isFront ? FRONT_DOOR : WINDOWS[i];
    if (d == null) {
      // A plain lit window, just decoration.
      wrap.append(h('span', {
        class: 'deco-window',
        style: { left: px(box.x), top: py(box.y), width: pw(box.w), height: ph(box.h) },
      }));
      return;
    }
    const unlocked = d <= currentDay;
    const opened = !!(player && player.picks.some((p) => p.day === d));
    const inside = opened && d === 1
      ? characterEl(player.character, player.accessory, 'door-character')
      : h('span', { class: 'door-icon' }, opened ? (DAYS[d] && DAYS[d].door) || '⭐' : DAYS[d] ? '🎁' : '🎀');

    const btn = h('button', {
      class: ['hdoor', isFront ? 'front' : 'window', unlocked ? 'unlocked' : 'locked', opened ? 'opened' : '', d === currentDay ? 'today' : ''].join(' '),
      style: { left: px(box.x), top: py(box.y), width: pw(box.w), height: ph(box.h) },
      'aria-label': `Door ${d}${unlocked ? '' : ', opens ' + fmt(d)}`,
      onclick: () => {
        if (!unlocked) {
          btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope');
          onLocked(d);
          return;
        }
        if (opened || matchMedia('(prefers-reduced-motion: reduce)').matches) return onOpen(d);
        btn.classList.add('opening');
        setTimeout(() => onOpen(d), 650);
      },
    },
    h('span', { class: 'hdoor-inside' }, inside),
    h('span', { class: 'shutter left' }),
    h('span', { class: 'shutter right' }),
    h('span', { class: 'hdoor-face' },
      h('span', { class: 'hdoor-num' }, d),
      !unlocked && h('span', { class: 'hdoor-lock', 'aria-hidden': 'true' }),
      h('span', { class: 'hdoor-date' }, unlocked ? (opened || !isFront ? '' : 'Open me!') : fmt(d))));
    wrap.append(btn);
  });
  return wrap;
}
