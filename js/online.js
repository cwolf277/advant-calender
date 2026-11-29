// ---------------------------------------------------------------------------
// ONLINE LAYER for Moodle's Advent
//
// Molly's game (index.html) works on its own with progress saved on the device.
// This file adds what a group needs:
//   - doors unlock by the server's date (from Dec 1, Toronto time), not the phone's clock
//   - points are recorded online so everyone shares one leaderboard
//   - progress is saved online, so "Save my link" lets people continue on another device
//   - test mode (?test=KEY) opens every door without touching the real game
// The database only exposes the advent_* functions, which check dates and cap points.
// ---------------------------------------------------------------------------
(function () {
  const URL_ = 'https://ssrtdldqiuawbyckqfke.supabase.co';
  const KEY_ = 'sb_publishable_iBJw74abywLk6oalHNKf4g_eozvCIx-';
  const START = { y: 2026, m: 11, d: 1 }; // December 1 (month is 0-based)

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };

  // ---- URL options: ?test=KEY (test mode), ?me=TOKEN (continue on this device)
  const params = new URLSearchParams(location.search);
  if (params.has('test')) store.set('advent_test', params.get('test') || null);
  const testKey = store.get('advent_test');
  const tokenKey = testKey ? 'advent_token_test' : 'advent_token';
  const restoring = params.has('me');
  if (restoring) store.set(tokenKey, params.get('me'));
  if (params.has('me') || params.has('test')) history.replaceState(null, '', location.pathname + location.hash);

  let token = store.get(tokenKey);
  let currentDay = null; // from the server; null until it answers
  let awarded = new Set();
  let ready = false;

  async function rpc(fn, args, opts) {
    const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, Object.assign({
      method: 'POST',
      headers: { apikey: KEY_, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    }, opts || {}));
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error((data && data.message) || 'Network problem');
    return data;
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hasProgress = (st) => !!(st && (st.named || st.pts > 0 || Object.keys(st.done || {}).length));

  // ---- door locking
  function isOpen(n) {
    if (currentDay != null) return n <= currentDay;
    return new Date() >= new Date(START.y, START.m, START.d + n - 1);
  }

  // ---- player
  async function register(name, character) {
    if (!name || !character) return;
    try {
      const r = await rpc('advent_register', { p_token: token || null, p_name: name, p_character: character, p_test: testKey });
      token = r.token;
      store.set(tokenKey, token);
      await syncUp();
    } catch (e) { console.warn('register failed', e); }
  }

  // ---- points
  async function award(key, points) {
    if (awarded.has(key)) return;
    if (!token) { if (S.named) await register(S.name, S.char); if (!token) return; }
    try {
      await rpc('advent_award', { p_token: token, p_key: key, p_points: points, p_test: testKey });
      awarded.add(key);
    } catch (e) { console.warn('award failed (will retry next visit)', key, e); }
  }

  // Make sure everything the game counted locally is recorded online
  // (covers flaky connections and progress made before joining).
  async function syncUp() {
    if (!token) return;
    const dp = S.dp || {};
    for (const n of Object.keys(S.done || {})) await award('door' + n, dp[n] || 10);
    if (S.revPts) await award('review3', 5);
    if (S.photoSent) await award('photo7', 15);
    saveNow();
  }

  // ---- saving progress online
  let saveTimer = null;
  function save() {
    if (!token) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 1500);
  }
  function saveNow(keepalive) {
    clearTimeout(saveTimer);
    if (!token || !hasProgress(S)) return;
    rpc('advent_save', { p_token: token, p_state: S }, keepalive ? { keepalive: true } : undefined)
      .catch((e) => console.warn('save failed', e));
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(true); });

  // ---- start-up: ask the server for today's door and this player's saved progress
  async function init() {
    try {
      const st = await rpc('advent_state', { p_token: token || null, p_test: testKey });
      currentDay = st.current_day;
      const p = st.player;
      if (token && !p) { token = null; store.set(tokenKey, null); }
      if (p) {
        awarded = new Set(p.awards || []);
        // Restore saved progress when this device has none (new phone, or a "Save my link" link).
        if (p.state && (restoring || !hasProgress(S))) {
          S = Object.assign(fresh(), p.state);
          try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
          if (restoring) toast(`Welcome back, ${S.name || 'friend'}!`);
        }
      }
      ready = true;
      if (!view) render();
      if (p) syncUp();
      else if (S.named) register(S.name, S.char);
    } catch (e) {
      console.warn('Could not reach the calendar server; using this device only for now.', e);
    }
  }

  // ---- home screen extras: countdown, leaderboard, personal link
  function homeExtras() {
    const parts = [];
    if (currentDay === 0 && !testKey) {
      const ms = new Date(START.y, START.m, START.d) - new Date();
      const d = Math.max(0, Math.floor(ms / 864e5)), h = Math.max(0, Math.floor(ms / 36e5) % 24);
      parts.push(`<p class="ol-count">The first door opens December 1st<br><b>${d} day${d === 1 ? '' : 's'}, ${h} hour${h === 1 ? '' : 's'} to go</b></p>`);
    }
    parts.push(`<div class="ol-row"><button class="ol-btn" onclick="ONLINE.leaderboard()">🏆 Leaderboard</button>${token ? '<button class="ol-btn ol-alt" onclick="ONLINE.shareLink()">🔗 Save my link</button>' : ''}</div>`);
    return parts.join('');
  }

  async function leaderboard() {
    modal('<div class="ol-lb"><h3>🏆 Leaderboard</h3><ol id="ol-list"><li class="ol-muted">Loading…</li></ol></div>');
    try {
      const rows = await rpc('advent_leaderboard', { p_test: testKey });
      const list = document.getElementById('ol-list');
      if (!list) return;
      list.innerHTML = rows.length ? rows.map((r, i) =>
        `<li class="${S.named && r.name === S.name ? 'me' : ''}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(r.character)}<span class="nm">${esc(r.name)}</span><b>${r.points}</b></li>`).join('')
        : '<li class="ol-muted">Nobody has joined yet. Be the first!</li>';
    } catch (e) {
      const list = document.getElementById('ol-list');
      if (list) list.innerHTML = '<li class="ol-muted">Couldn’t load the leaderboard. Check your connection.</li>';
    }
  }

  async function shareLink() {
    const url = `${location.origin}${location.pathname}?me=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('Your personal link is copied! Open it on another device to keep playing.');
    } catch (e) {
      window.prompt('Your personal link. Open it on another phone or computer to keep playing as you. Keep it to yourself!', url);
    }
  }

  window.ONLINE = { isOpen, testMode: () => !!testKey, register, award, save, init, homeExtras, leaderboard, shareLink, get ready() { return ready; } };
})();
