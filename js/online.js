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

  // Write the game's progress to this device (Molly's save() is named the same as ours, so call storage directly).
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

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
      await Promise.all([loadTrivia(), loadEmoji()]);
      await syncUp();
    } catch (e) { console.warn('register failed', e); }
  }

  // ---- points
  async function award(key, points) {
    if (awarded.has(key)) return;
    if (!token) { if (S.named) await register(S.name, S.char); if (!token) return; }
    try {
      const r = await rpc('advent_award', { p_token: token, p_key: key, p_points: points, p_test: testKey });
      awarded.add(key);
      if (r && typeof r.total === 'number' && r.total !== S.pts) { S.pts = r.total; persist(); if (!view) render(); }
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
      // The server's total is always right (it includes puzzle points); show that on this device too.
      if (p && typeof p.points === 'number' && p.points !== S.pts) { S.pts = p.points; persist(); save(); }
      ready = true;
      await Promise.all([loadTrivia(), loadEmoji()]);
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

  // ---- the Puzzle Shed: a little shed beside the house holding the daily bonus puzzles
  const todoCount = () => trivia.filter((q) => !q.answered).length + emojis.filter((q) => !q.done).length;
  const SHED_SVG = `<svg viewBox="0 0 200 190" aria-hidden="true"><g filter="url(#handS)" stroke="#1a1a1a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M28 92 L100 30 L172 92 Z" fill="#b8323f"/>
    <path d="M40 84 Q70 62 100 40 Q130 62 160 84 Q140 78 128 86 Q114 74 100 82 Q86 72 72 84 Q58 76 40 84 Z" fill="#fff"/>
    <rect x="42" y="90" width="116" height="84" fill="#5f8f6b"/>
    <path d="M42 112 H158 M42 134 H158 M42 156 H158" stroke-width="3" opacity=".55"/>
    <rect x="80" y="112" width="40" height="62" rx="4" fill="#f4b942"/>
    <circle cx="112" cy="146" r="3.5" fill="#1a1a1a"/>
    <rect x="50" y="102" width="22" height="20" fill="#cfe6f5"/>
    <rect x="128" y="102" width="22" height="20" fill="#cfe6f5"/>
    <path d="M8 178 Q100 166 192 178" fill="none" stroke-width="5"/>
  </g><text x="100" y="152" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="34" fill="#1a1a1a">?</text></svg>`;
  function shed() {
    if (!trivia.length && !emojis.length) return '';
    const n = todoCount();
    return `<button class="ol-shed" onclick="ONLINE.openShed()" aria-label="Puzzle shed${n ? `, ${n} puzzle${n === 1 ? '' : 's'} waiting` : ''}">${SHED_SVG}<span class="ol-sign">Puzzle Shed</span>${n ? `<span class="ol-badge ol-shed-badge">${n}</span>` : ''}</button>`;
  }
  function shedHTML() {
    const tTodo = trivia.filter((q) => !q.answered).length, eTodo = emojis.filter((q) => !q.done).length;
    const row = (fn, icon, title, sub, todo) => `<button class="ol-trivia" onclick="closeModal();ONLINE.${fn}()"><span class="ol-tq${icon === '?' ? '' : ' ol-eq'}">${icon}</span><span class="ol-tt"><b>${title}</b><small>${sub}</small></span>${todo ? `<span class="ol-badge">${todo}</span>` : '<span class="ol-done">✓</span>'}</button>`;
    return `<div class="ol-lb ol-tv"><h3>The Puzzle Shed</h3><p class="ol-tday">Bonus points, a new puzzle every day</p>
      ${row('trivia', '?', 'Daily trivia', tTodo ? `${tTodo} question${tTodo === 1 ? '' : 's'} waiting · +5 each` : 'All answered. New one tomorrow!', tTodo)}
      ${row('emoji', '🎬', 'Guess the emoji', eTodo ? `${eTodo} puzzle${eTodo === 1 ? '' : 's'} waiting · +5 each` : 'All solved. New one tomorrow!', eTodo)}</div>`;
  }
  function openShed() {
    if (!token) { toast('Meet your character on Day 1 first!'); return; }
    modal(shedHTML());
  }

  // ---- daily trivia (answers are checked on the server)
  let trivia = []; // newest first
  let tIdx = 0;
  async function loadTrivia() {
    try { trivia = await rpc('advent_trivia', { p_token: token || null, p_test: testKey }) || []; } catch (e) { trivia = []; }
  }
  function triviaHTML() {
    const q = trivia[tIdx];
    if (!q) return '<p>No questions yet!</p>';
    const done = q.answered;
    const opts = q.choices.map((c, i) => {
      let cls = '';
      if (done) cls = i === q.answer ? ' right' : (i === q.choice ? ' wrong' : ' dim');
      return `<button class="ol-opt${cls}" ${done ? 'disabled' : `onclick="ONLINE.answer(${q.day},${i})"`}>${esc(c)}</button>`;
    }).join('');
    const result = done ? `<p class="ol-res ${q.correct ? 'yes' : 'no'}">${q.correct ? '🎉 Correct! +5 points' : 'Not quite!'}</p><p class="ol-fact"><b>Fun fact</b>${esc(q.fact)}</p>` : '';
    const nav = trivia.length > 1 ? `<div class="ol-tnav"><button class="ol-link" ${tIdx >= trivia.length - 1 ? 'disabled' : ''} onclick="ONLINE.tnav(1)">← Earlier</button><span>Day ${q.day}</span><button class="ol-link" ${tIdx === 0 ? 'disabled' : ''} onclick="ONLINE.tnav(-1)">Later →</button></div>` : '';
    return `<h3>Daily trivia</h3><p class="ol-tday">${tIdx === 0 ? 'Today’s question' : 'Dec ' + q.day}</p><p class="ol-q">${esc(q.question)}</p><div class="ol-opts">${opts}</div>${result}${nav}`;
  }
  function trivia_() {
    if (!token) { toast('Meet your character on Day 1 first!'); return; }
    const firstTodo = trivia.findIndex((q) => !q.answered);
    tIdx = firstTodo >= 0 ? firstTodo : 0;
    modal(`<div class="ol-lb ol-tv" id="ol-tv">${triviaHTML()}</div>`);
  }
  function tnav(d) {
    tIdx = Math.max(0, Math.min(trivia.length - 1, tIdx + d));
    const el = document.getElementById('ol-tv'); if (el) el.innerHTML = triviaHTML();
  }
  let answering = false;
  async function answer(day, choice) {
    if (answering) return;
    answering = true;
    try {
      const r = await rpc('advent_trivia_answer', { p_token: token, p_day: day, p_choice: choice, p_test: testKey });
      const q = trivia.find((x) => x.day === day);
      Object.assign(q, { answered: true, choice, correct: r.correct, answer: r.answer, fact: r.fact });
      if (r.correct) { S.pts = typeof r.total === 'number' ? r.total : S.pts + 5; persist(); save(); toast('+5 points!'); confetti(); }
      const el = document.getElementById('ol-tv'); if (el) el.innerHTML = triviaHTML();
      if (!view) render();
    } catch (e) {
      toast(e.message);
    } finally { answering = false; }
  }

  // ---- guess the emoji (guesses are checked on the server, 3 tries each)
  let emojis = []; // newest first
  let eIdx = 0;
  async function loadEmoji() {
    try { emojis = await rpc('advent_emoji', { p_token: token || null, p_test: testKey }) || []; } catch (e) { emojis = []; }
  }
  function emojiHTML(msg) {
    const q = emojis[eIdx];
    if (!q) return '<p>No puzzles yet!</p>';
    const left = 3 - q.tries;
    const past = q.guesses.filter((g, i) => !(q.solved && i === q.guesses.length - 1))
      .map((g) => `<li>✗ ${esc(g)}</li>`).join('');
    let body;
    if (q.done) {
      body = `<p class="ol-res ${q.solved ? 'yes' : 'no'}">${q.solved ? '🎉 You got it! +5 points' : 'Out of tries!'}</p><p class="ol-ans">${esc(q.answer)}</p>`;
    } else {
      body = `<form class="ol-guess" onsubmit="ONLINE.guess(${q.day});return false"><input id="ol-gi" maxlength="80" autocomplete="off" autocapitalize="words" placeholder="Type the ${esc(q.category.toLowerCase())} name"><button class="ol-btn" type="submit">Guess</button></form>
        <p class="ol-left">${left} ${left === 1 ? 'try' : 'tries'} left${msg ? ` · <span class="ol-miss">${esc(msg)}</span>` : ''}</p>`;
    }
    const nav = emojis.length > 1 ? `<div class="ol-tnav"><button class="ol-link" ${eIdx >= emojis.length - 1 ? 'disabled' : ''} onclick="ONLINE.enav(1)">← Earlier</button><span>Day ${q.day}</span><button class="ol-link" ${eIdx === 0 ? 'disabled' : ''} onclick="ONLINE.enav(-1)">Later →</button></div>` : '';
    return `<h3>Guess the emoji</h3><p class="ol-tday">${eIdx === 0 ? 'Today’s puzzle' : 'Dec ' + q.day} · ${esc(q.category)}</p><p class="ol-clue">${q.clue}</p>${past ? `<ul class="ol-past">${past}</ul>` : ''}${body}${nav}`;
  }
  function drawEmoji(msg) {
    const el = document.getElementById('ol-em'); if (!el) return;
    el.innerHTML = emojiHTML(msg);
    const i = document.getElementById('ol-gi'); if (i) i.focus({ preventScroll: true });
  }
  function emoji_() {
    if (!token) { toast('Meet your character on Day 1 first!'); return; }
    const firstTodo = emojis.findIndex((q) => !q.done);
    eIdx = firstTodo >= 0 ? firstTodo : 0;
    modal(`<div class="ol-lb ol-tv" id="ol-em">${emojiHTML()}</div>`);
  }
  function enav(d) { eIdx = Math.max(0, Math.min(emojis.length - 1, eIdx + d)); drawEmoji(); }
  let guessing = false;
  async function guess(day) {
    const input = document.getElementById('ol-gi');
    const text = input ? input.value.trim() : '';
    if (!text) { toast('Type a guess first!'); return; }
    if (guessing) return;
    guessing = true;
    try {
      const r = await rpc('advent_emoji_guess', { p_token: token, p_day: day, p_guess: text, p_test: testKey });
      const q = emojis.find((x) => x.day === day);
      q.tries = r.tries; q.solved = r.correct; q.done = r.done; q.answer = r.answer; q.guesses = q.guesses.concat(text);
      if (r.correct) { S.pts = typeof r.total === 'number' ? r.total : S.pts + 5; persist(); save(); toast('+5 points!'); confetti(); }
      drawEmoji(r.correct || r.done ? '' : 'Not quite, try again!');
      if (!view) render();
    } catch (e) {
      toast(e.message);
    } finally { guessing = false; }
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

  window.ONLINE = { shed, openShed, emoji: emoji_, enav, guess, trivia: trivia_, tnav, answer, isOpen, testMode: () => !!testKey, register, award, save, init, homeExtras, leaderboard, shareLink, get ready() { return ready; } };
})();
