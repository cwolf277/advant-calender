import { api } from './api.js';
import { h, toast } from './util.js';
import { characterEl } from './art.js';
import { DAYS, renderChoiceDay } from './days.js';
import { houseEl, WEEKS } from './house.js';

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
  if (S.testMode) document.getElementById('test-banner').hidden = false;
}

function playerBar() {
  const p = S.player;
  return h('button', { class: 'player-bar', onclick: () => (location.hash = p ? '#leaderboard' : '#day-1') },
    p ? characterEl(p.character, p.accessory, 'mini-character') : null,
    h('span', { class: 'player-name' }, p ? p.name : 'No character yet'),
    h('span', { class: 'player-points' }, h('span', { class: 'star', 'aria-hidden': 'true' }, '★'), p ? p.points : 0));
}

// ---------------------------------------------------------------- home
let shownWeek = null;

function renderHome() {
  document.body.classList.add('is-home');
  const main = document.getElementById('app');
  const start = new Date(`${S.startDate}T00:00:00`);
  const fmt = (d) => new Date(start.getTime() + (d - 1) * 86400000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const currentWeek = Math.min(3, Math.max(0, Math.floor((Math.max(S.day, 1) - 1) / 7)));
  if (shownWeek == null) shownWeek = currentWeek;

  const status = S.day < 1
    ? h('div', { class: 'status' }, h('p', { class: 'status-title' }, 'Doors open December 1st!'), countdown())
    : !S.player
      ? h('div', { class: 'status' }, h('p', { class: 'status-title' }, 'Tap Door 1 to choose your character 🎁'))
      : h('div', { class: 'status' }, h('p', { class: 'status-title' }, nextHint()));

  const houseSlot = h('div', { class: 'house-slot' });
  const tabs = h('div', { class: 'week-tabs', role: 'tablist' });
  const drawHouse = () => {
    tabs.replaceChildren(...WEEKS.map((w, i) => h('button', {
      class: `week-tab ${i === shownWeek ? 'on' : ''}`, role: 'tab', 'aria-selected': String(i === shownWeek),
      onclick: () => { shownWeek = i; drawHouse(); },
    }, w.name)));
    houseSlot.replaceChildren(houseEl({
      week: shownWeek, currentDay: S.day, player: S.player, fmt,
      onOpen: (d) => (location.hash = `#day-${d}`),
      onLocked: (d) => toast(`Door ${d} opens ${fmt(d)}. No peeking! 👀`),
    }));
  };
  drawHouse();

  main.replaceChildren(...[
    h('p', { class: 'tagline' }, 'Collect points to win a prize. Bring some joy!'),
    playerBar(),
    status,
    tabs,
    houseSlot,
    S.player ? h('div', { class: 'row center-row' },
      h('button', { class: 'btn small', onclick: () => (location.hash = '#leaderboard') }, '🏆 Leaderboard'),
      h('button', { class: 'btn small ghost', onclick: shareLink }, '🔗 Save my link')) : null,
  ].filter(Boolean));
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
    h('div', { class: 'day-seal', 'aria-hidden': 'true' }, h('span', {}, d)),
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
  document.body.classList.remove('is-home');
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
