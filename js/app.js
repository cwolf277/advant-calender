import { api } from './api.js';
import { h, toast } from './util.js';
import { characterEl } from './art.js';
import { DAYS, renderChoiceDay } from './days.js';

// ---------------------------------------------------------------- state
const params = new URLSearchParams(location.search);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ignore */ } },
};

// ?test=KEY turns on test mode (every door open, separate test players).
if (params.has('test')) store.set('advent_test', params.get('test') || null);
const test = store.get('advent_test');
const tokenKey = test ? 'advent_token_test' : 'advent_token';

// ?me=TOKEN restores a player on a new device (from "Save my link").
if (params.has('me')) store.set(tokenKey, params.get('me'));
if (params.has('me') || params.has('test')) history.replaceState(null, '', location.pathname + location.hash);

const S = { token: store.get(tokenKey), day: 0, player: null, testMode: false, startDate: '2026-12-01' };

const ctx = {
  api,
  test,
  get token() { return S.token; },
  get player() { return S.player; },
  saveToken(t) { S.token = t; store.set(tokenKey, t); },
  refresh,
  openDay: (d) => (location.hash = `#day-${d}`),
};

async function refresh() {
  const st = await api.state(S.token, test);
  S.day = st.current_day;
  S.testMode = st.test_mode;
  S.startDate = st.start_date;
  S.player = st.player;
  if (S.token && !st.player) { S.token = null; store.set(tokenKey, null); }
  renderHeader();
  if (!location.hash) renderHome();
  return st;
}

// ---------------------------------------------------------------- header
function renderHeader() {
  const el = document.getElementById('player-bar');
  el.replaceChildren();
  if (S.testMode) {
    document.getElementById('test-banner').hidden = false;
  }
  if (!S.player) return;
  el.append(
    h('button', { class: 'player-chip', onclick: () => (location.hash = '') },
      characterEl(S.player.character, S.player.accessory, 'mini-character'),
      h('span', { class: 'player-name' }, S.player.name),
      h('span', { class: 'player-points' }, `★ ${S.player.points}`)));
}

// ---------------------------------------------------------------- home
// Doors are scattered like a real advent calendar.
const DOOR_ORDER = [7, 13, 2, 20, 10, 24, 5, 16, 1, 22, 11, 18, 3, 9, 14, 21, 6, 17, 12, 4, 19, 23, 8, 15];

function renderHome() {
  const main = document.getElementById('app');
  const start = new Date(`${S.startDate}T00:00:00`);
  const fmt = (d) => new Date(start.getTime() + (d - 1) * 86400000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const intro = S.day < 1
    ? h('div', { class: 'card center' },
      h('h2', {}, 'The calendar opens December 1st'),
      h('p', {}, 'Come back then to open Door 1 and choose your character!'),
      countdown())
    : !S.player
      ? h('div', { class: 'card center' },
        h('h2', {}, 'Welcome!'),
        h('p', {}, 'A new surprise behind every door this December. Collect points, play along, and bring a little joy.'),
        h('button', { class: 'btn big', onclick: () => ctx.openDay(1) }, 'Open Door 1'))
      : h('div', { class: 'card hello' },
        characterEl(S.player.character, S.player.accessory, 'home-character'),
        h('div', {},
          h('h2', {}, `Hi, ${S.player.name}!`),
          h('p', {}, nextHint()),
          h('div', { class: 'row' },
            h('button', { class: 'btn small', onclick: () => (location.hash = '#leaderboard') }, '🏆 Leaderboard'),
            h('button', { class: 'btn small ghost', onclick: shareLink }, '🔗 Save my link'))));

  const grid = h('div', { class: 'calendar' });
  for (const d of DOOR_ORDER) {
    const unlocked = d <= S.day;
    const opened = S.player && S.player.picks.some((p) => p.day === d);
    const hasContent = !!DAYS[d];
    const door = h('button', {
      class: `door ${unlocked ? 'unlocked' : 'locked'} ${opened ? 'opened' : ''} ${d === S.day ? 'today' : ''}`,
      'aria-label': `Door ${d}${unlocked ? '' : ', opens ' + fmt(d)}`,
      onclick: () => {
        if (!unlocked) return toast(`Door ${d} opens ${fmt(d)}. No peeking! 👀`);
        location.hash = `#day-${d}`;
      },
    },
    h('span', { class: 'door-number' }, d),
    opened ? h('span', { class: 'door-icon' }, (DAYS[d] && DAYS[d].door) || '⭐')
      : unlocked ? h('span', { class: 'door-icon' }, hasContent ? '🎁' : '🎀') : h('span', { class: 'door-lock' }, fmt(d)));
    grid.append(door);
  }

  main.replaceChildren(intro, grid);
}

function nextHint() {
  for (let d = 1; d <= S.day; d++) {
    if (DAYS[d] && !S.player.picks.some((p) => p.day === d)) return `Door ${d} is waiting for you! 🎁`;
  }
  return S.day >= 24 ? 'Merry Christmas! 🎄' : 'All caught up. See you tomorrow for the next door!';
}

function countdown() {
  const el = h('p', { class: 'countdown' });
  const target = new Date(`${S.startDate}T00:00:00`);
  const tick = () => {
    const ms = target - new Date();
    if (ms <= 0) { el.textContent = 'It’s time! Refresh the page 🎉'; return; }
    const d = Math.floor(ms / 86400000), hr = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60;
    el.textContent = `${d} days, ${hr} hours, ${m} minutes to go`;
    setTimeout(tick, 30000);
  };
  tick();
  return el;
}

async function shareLink() {
  const url = `${location.origin}${location.pathname}?me=${S.token}`;
  const msg = 'This is your personal link. Open it on another phone or computer to keep playing as you. Keep it to yourself!';
  try {
    await navigator.clipboard.writeText(url);
    toast('Your personal link is copied! Open it on another device to keep playing as you.');
  } catch {
    window.prompt(msg, url);
  }
}

// ---------------------------------------------------------------- day + leaderboard pages
function renderDay(d) {
  const main = document.getElementById('app');
  const cfg = DAYS[d];
  const back = h('button', { class: 'back', onclick: () => (location.hash = '') }, '← Calendar');
  if (d > S.day) {
    main.replaceChildren(back, h('div', { class: 'card center' }, h('h2', {}, `Door ${d}`), h('p', {}, 'This door is still locked. No peeking! 👀')));
    return;
  }
  if (!cfg) {
    main.replaceChildren(back, h('div', { class: 'card center' }, h('h2', {}, `Door ${d}`), h('p', {}, 'Molly is still wrapping this one. Check back soon! 🎁')));
    return;
  }
  const body = cfg.render ? cfg.render(ctx) : renderChoiceDay(d, ctx);
  main.replaceChildren(back, h('div', { class: 'card day-card' },
    h('p', { class: 'day-kicker' }, `Day ${d}`),
    h('h2', {}, cfg.title),
    body));
  window.scrollTo(0, 0);
}

async function renderLeaderboard() {
  const main = document.getElementById('app');
  const list = h('ol', { class: 'leaderboard' }, h('p', { class: 'muted center' }, 'Loading…'));
  main.replaceChildren(
    h('button', { class: 'back', onclick: () => (location.hash = '') }, '← Calendar'),
    h('div', { class: 'card' }, h('h2', {}, '🏆 Leaderboard'), list));
  try {
    const rows = await api.leaderboard(test);
    if (!rows.length) { list.replaceChildren(h('p', { class: 'muted center' }, 'Nobody has joined yet.')); return; }
    list.replaceChildren(...rows.map((r, i) =>
      h('li', { class: `lb-row ${S.player && r.name === S.player.name && r.points === S.player.points ? 'me' : ''}` },
        h('span', { class: 'lb-rank' }, ['🥇', '🥈', '🥉'][i] || i + 1),
        characterEl(r.character, r.accessory, 'mini-character'),
        h('span', { class: 'lb-name' }, r.name),
        h('span', { class: 'lb-points' }, `★ ${r.points}`))));
  } catch (e) {
    list.replaceChildren(h('p', { class: 'muted center' }, e.message));
  }
}

function route() {
  const m = location.hash.match(/^#day-(\d+)$/);
  if (m) renderDay(Number(m[1]));
  else if (location.hash === '#leaderboard') renderLeaderboard();
  else renderHome();
}

// ---------------------------------------------------------------- start
document.getElementById('exit-test').addEventListener('click', () => {
  store.set('advent_test', null);
  location.href = location.pathname;
});
window.addEventListener('hashchange', route);
refresh().then(route).catch((e) => {
  document.getElementById('app').replaceChildren(h('div', { class: 'card center' },
    h('h2', {}, 'Oh no, a snowstorm! ❄️'),
    h('p', {}, 'We couldn’t reach the calendar. Check your internet and try again.'),
    h('p', { class: 'muted' }, e.message),
    h('button', { class: 'btn', onclick: () => location.reload() }, 'Try again')));
});
