import { h, sleep, toast, burst, shrinkImage } from './util.js';
import { artEl, characterEl } from './art.js';

// ---------------------------------------------------------------------------
// THE DAYS
// Each day has a title, a short intro and its activity.
// The choices and points for each day also live in the database
// (advent.day_options), so a new choice must be added in both places.
// ---------------------------------------------------------------------------

const CHARACTERS = [
  { id: 'frog', label: 'Frog' },
  { id: 'bunny', label: 'Bunny' },
  { id: 'dog', label: 'Dog' },
  { id: 'reindeer', label: 'Reindeer' },
];

const label = (list, id) => (list.find((o) => o.id === id) || {}).label || id;
const pickOf = (player, day) => player && player.picks.find((p) => p.day === day);

export const DAYS = {
  1: {
    title: 'Choose your character',
    door: '🐸',
    render: renderDay1,
  },
  2: {
    title: 'Pick an accessory',
    door: '🎅',
    intro: 'Every festive friend needs a little flair. What will your character wear?',
    options: [
      { id: 'santa-hat', label: 'Santa hat' },
      { id: 'red-scarf', label: 'Red scarf' },
      { id: 'beard', label: 'Beard' },
      { id: 'glasses', label: 'Glasses' },
    ],
    optionArt: (o, player) => characterEl(player.character, o.id, 'option-character'),
    reveal: async (o, res, ctx) =>
      h('div', { class: 'reveal' },
        characterEl(ctx.player.character, o.id, 'big-character pop'),
        h('p', { class: 'reveal-text' }, `Looking sharp, ${ctx.player.name}!`)),
  },
  3: {
    title: 'The bakery’s holiday treats',
    door: '🧁',
    intro: 'The local bakery just released a new line of holiday baked goods. Choose a treat to get in the holiday spirit!',
    options: [
      { id: 'cinnamon-bun', label: 'Cinnamon bun' },
      { id: 'cookies-and-milk', label: 'Santa cookies & milk' },
      { id: 'eggnog-ice-cream', label: 'Eggnog ice cream' },
      { id: 'reindeer-droppings', label: 'Reindeer droppings', note: '(chocolates!)' },
    ],
    reveal: async (o, res) => {
      const special = o.id === 'reindeer-droppings';
      return h('div', { class: 'reveal' },
        artEl(o.id, { className: 'big-art pop', alt: o.label }),
        h('p', { class: 'reveal-text' }, special ? 'Don’t worry… they’re chocolate. We swear!' : `Mmm, ${o.label.toLowerCase()}. Delicious!`),
        special && h('p', { class: 'bonus' }, '🌟 Brave choice! +5 bonus points'));
    },
  },
  4: {
    title: 'Holiday movie night',
    door: '🍿',
    intro: 'Choose a Christmas movie to watch, and enjoy some popcorn!',
    options: [
      { id: 'grome-alone', label: 'Grome Alone' },
      { id: 'live-hard', label: 'Live Hard' },
      { id: 'hate-actually', label: 'Hate Actually' },
      { id: 'gramch', label: 'The Gramch' },
    ],
    reveal: async (o) => {
      const gram = o.id === 'gramch';
      const screen = h('div', { class: 'tv-screen' }, artEl(o.id, { className: 'tv-art', alt: o.label }), h('div', { class: 'tv-title' }, o.label));
      const tv = h('div', { class: 'tv' }, screen, h('div', { class: 'tv-stand' }));
      const el = h('div', { class: 'reveal' }, tv,
        h('p', { class: 'reveal-text' }, `Now showing: ${o.label}`));
      popcornRain(el);
      if (gram) {
        setTimeout(() => {
          screen.replaceChildren(artEl('gram', { className: 'tv-art gram-cameo', alt: 'Gram' }), h('div', { class: 'tv-title' }, 'Special guest appearance!'));
          el.append(h('p', { class: 'bonus' }, '🌟 Gram makes a cameo! +5 bonus points'));
          burst('💚', 16);
        }, 1800);
      }
      return el;
    },
  },
  5: {
    title: 'Hot chocolate',
    door: '☕',
    intro: 'It’s a cold day. Pick a topping for your hot chocolate!',
    options: [
      { id: 'candy-cane', label: 'Candy cane' },
      { id: 'carrot', label: 'Carrot' },
      { id: 'toffee', label: 'Toffee' },
      { id: 'gingerbread', label: 'Gingerbread' },
    ],
    reveal: async (o, res, ctx, fresh) => {
      const mug = h('div', { class: 'mug-wrap' },
        artEl(o.id, { className: 'mug-topping', alt: o.label }),
        artEl('mug', { className: 'mug', alt: 'Hot chocolate' }),
        h('div', { class: 'spill' }));
      const text = h('p', { class: 'reveal-text' }, `Hot chocolate with ${o.label.toLowerCase()}… yum!`);
      const el = h('div', { class: 'reveal' }, mug, text);
      const spill = () => {
        mug.classList.add('tipped');
        text.textContent = 'Oops! You spilt it. 😬 (It still counts!)';
      };
      if (fresh) setTimeout(spill, 1600); else spill();
      return el;
    },
  },
  6: {
    title: 'Chop down a Christmas tree',
    door: '🪓',
    render: renderChop,
  },
  7: {
    title: 'Holiday photo contest',
    door: '📸',
    render: renderPhoto,
  },
};

// ---------------------------------------------------------------- helpers

function points(n) {
  return h('p', { class: 'points-earned' }, `+${n} points`);
}

function lockedForNewcomer(ctx) {
  return h('div', { class: 'center' },
    h('p', {}, 'First, open Door 1 to choose your character.'),
    h('button', { class: 'btn', onclick: () => ctx.openDay(1) }, 'Go to Door 1'));
}

// Generic "pick one" day used by days 2 to 5.
export function renderChoiceDay(day, ctx) {
  const cfg = DAYS[day];
  const { player } = ctx;
  if (!player) return lockedForNewcomer(ctx);
  const done = pickOf(player, day);
  const root = h('div', { class: 'day' }, h('p', { class: 'intro' }, cfg.intro));

  if (done) {
    const o = cfg.options.find((x) => x.id === done.choice) || { id: done.choice, label: done.choice };
    cfg.reveal(o, done, ctx, false).then((r) => root.append(r, h('p', { class: 'muted center' }, `You earned ${done.points} points on this day.`)));
    return root;
  }

  const grid = h('div', { class: 'options' });
  for (const o of cfg.options) {
    const art = cfg.optionArt ? cfg.optionArt(o, player) : artEl(o.id, { className: 'option-art', alt: o.label });
    const btn = h('button', { class: 'option', onclick: () => choose(o, btn) },
      art, h('span', { class: 'option-label' }, o.label), o.note && h('span', { class: 'option-note' }, o.note));
    grid.append(btn);
  }
  root.append(grid);

  let busy = false;
  async function choose(o, btn) {
    if (busy) return;
    busy = true;
    btn.classList.add('chosen');
    try {
      const res = await ctx.api.pick(ctx.token, day, o.id, ctx.test);
      const reveal = await cfg.reveal(o, res, ctx, true);
      grid.replaceWith(reveal);
      reveal.append(points(res.points));
      burst('✨');
      ctx.refresh();
    } catch (e) {
      toast(e.message, 'error');
      btn.classList.remove('chosen');
      busy = false;
    }
  }
  return root;
}

function popcornRain(container) {
  for (let i = 0; i < 18; i++) {
    const p = artEl('popcorn', { className: 'falling', alt: '' });
    p.style.left = `${Math.random() * 95}%`;
    p.style.animationDelay = `${Math.random() * 2.5}s`;
    p.style.animationDuration = `${2 + Math.random() * 2}s`;
    container.append(p);
  }
  container.classList.add('has-falling');
}

// ---------------------------------------------------------------- Day 1

function renderDay1(ctx) {
  const { player } = ctx;
  if (player) {
    return h('div', { class: 'day reveal' },
      characterEl(player.character, player.accessory, 'big-character'),
      h('p', { class: 'reveal-text' }, `You’re ${player.name} the ${label(CHARACTERS, player.character)}!`),
      h('p', { class: 'muted' }, 'You earned 10 points for joining.'));
  }

  let selected = null;
  const nameInput = h('input', { class: 'name-input', maxlength: 24, placeholder: 'Your name', autocomplete: 'given-name' });
  const grid = h('div', { class: 'options' });
  const buttons = CHARACTERS.map((c) => {
    const b = h('button', {
      class: 'option',
      onclick: () => {
        selected = c.id;
        buttons.forEach((x) => x.classList.toggle('chosen', x === b));
      },
    }, characterEl(c.id, null, 'option-character'), h('span', { class: 'option-label' }, c.label));
    return b;
  });
  grid.append(...buttons);

  const joinBtn = h('button', { class: 'btn big', onclick: join }, 'Let’s go! 🎄');
  const root = h('div', { class: 'day' },
    h('p', { class: 'intro' }, 'Welcome! Collect points all through December. First, tell us your name and pick your character.'),
    h('label', { class: 'field' }, h('span', {}, 'Your name'), nameInput),
    h('p', { class: 'field-label' }, 'Your character'),
    grid,
    h('div', { class: 'center' }, joinBtn));

  let busy = false;
  async function join() {
    const name = nameInput.value.trim();
    if (!name) return toast('Please enter your name', 'error');
    if (!selected) return toast('Please pick a character', 'error');
    if (busy) return;
    busy = true;
    joinBtn.disabled = true;
    try {
      const res = await ctx.api.join(name, selected, ctx.test);
      ctx.saveToken(res.token);
      await ctx.refresh();
      burst('🎉', 20);
      root.replaceWith(h('div', { class: 'day reveal' },
        characterEl(selected, null, 'big-character pop'),
        h('p', { class: 'reveal-text' }, `Welcome, ${name} the ${label(CHARACTERS, selected)}!`),
        points(res.points),
        h('p', { class: 'muted' }, 'Come back tomorrow for Door 2.')));
    } catch (e) {
      toast(e.message, 'error');
      busy = false;
      joinBtn.disabled = false;
    }
  }
  return root;
}

// ---------------------------------------------------------------- Day 6

const TREES = [
  { id: 'tall-pine', label: 'Tall pine' },
  { id: 'little-fir', label: 'Little fir' },
  { id: 'scraggly-spruce', label: 'Scraggly spruce' },
];
const TAPS_NEEDED = 4;

function renderChop(ctx) {
  const { player } = ctx;
  if (!player) return lockedForNewcomer(ctx);
  const done = pickOf(player, 6);
  if (done) {
    return h('div', { class: 'day reveal' },
      h('div', { class: 'tree-stage' }, h('div', { class: 'tree fallen' }, artEl(done.choice, { className: 'tree-art', alt: '' }))),
      h('p', { class: 'reveal-text' }, `You chopped down the ${label(TREES, done.choice).toLowerCase()}. Timber! 🌲`),
      h('p', { class: 'muted center' }, `You earned ${done.points} points on this day.`));
  }

  const root = h('div', { class: 'day' }, h('p', { class: 'intro' }, 'Time to get a tree! Pick one, then tap it 4 times to chop it down.'));
  const grid = h('div', { class: 'options' });
  for (const t of TREES) {
    grid.append(h('button', { class: 'option', onclick: () => startChop(t) },
      artEl(t.id, { className: 'option-art', alt: t.label }), h('span', { class: 'option-label' }, t.label)));
  }
  root.append(grid);

  function startChop(t) {
    let taps = 0;
    let finished = false;
    const counter = h('p', { class: 'reveal-text' }, `Tap the tree! ${TAPS_NEEDED} chops to go`);
    const tree = h('button', { class: 'tree', 'aria-label': 'Chop the tree' }, artEl(t.id, { className: 'tree-art', alt: t.label }));
    const axe = artEl('axe', { className: 'axe', alt: '' });
    const stage = h('div', { class: 'tree-stage' }, tree, axe);
    grid.replaceWith(h('div', { class: 'reveal' }, stage, counter));

    tree.addEventListener('click', async () => {
      if (finished) return;
      taps++;
      tree.classList.remove('shake'); void tree.offsetWidth; tree.classList.add('shake');
      axe.classList.remove('swing'); void axe.offsetWidth; axe.classList.add('swing');
      tree.style.setProperty('--crack', taps / TAPS_NEEDED);
      if (navigator.vibrate) navigator.vibrate(40);
      if (taps < TAPS_NEEDED) {
        counter.textContent = `Chop! ${TAPS_NEEDED - taps} to go`;
        return;
      }
      finished = true;
      counter.textContent = 'TIMBER! 🌲';
      await sleep(250);
      tree.classList.add('falling-tree');
      burst('❄️', 18);
      try {
        const res = await ctx.api.pick(ctx.token, 6, t.id, ctx.test);
        counter.after(points(res.points));
        ctx.refresh();
      } catch (e) {
        toast(e.message, 'error');
      }
    });
  }
  return root;
}

// ---------------------------------------------------------------- Day 7

function renderPhoto(ctx) {
  const { player } = ctx;
  if (!player) return lockedForNewcomer(ctx);
  const root = h('div', { class: 'day' },
    h('p', { class: 'intro' }, 'Take a holiday photo and submit it. Everyone votes, and the photo with the most holiday spirit wins!'),
    h('p', { class: 'sponsor' }, 'Sponsored by Afterglow ✨'),
    h('p', { class: 'muted center' }, '+10 points for entering, and +5 points for every vote your photo gets.'));

  const uploadBox = h('div', { class: 'upload' });
  const gallery = h('div', { class: 'gallery' }, h('p', { class: 'muted center' }, 'Loading photos…'));
  root.append(uploadBox, h('h3', { class: 'section-title' }, 'Vote for your favourite'), gallery);

  function drawUpload() {
    const has = !!ctx.player.photo;
    const input = h('input', { type: 'file', accept: 'image/*', class: 'hidden-input' });
    const btn = h('button', { class: 'btn big', onclick: () => input.click() }, has ? 'Replace my photo' : '📸 Choose a photo');
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      btn.disabled = true;
      btn.textContent = 'Uploading…';
      try {
        const { blob, ext } = await shrinkImage(file);
        const path = await ctx.api.uploadPhoto(blob, ext);
        const res = await ctx.api.submitPhoto(ctx.token, path, ctx.test);
        if (res.points) toast(`Photo entered! +${res.points} points`); else toast('Photo replaced!');
        burst('📸', 12);
        await ctx.refresh();
        drawUpload();
        loadGallery();
      } catch (e) {
        toast(e.message, 'error');
        btn.disabled = false;
        btn.textContent = has ? 'Replace my photo' : '📸 Choose a photo';
      }
    });
    uploadBox.replaceChildren(
      has ? h('div', { class: 'my-photo' }, h('img', { src: ctx.api.photoUrl(ctx.player.photo), alt: 'Your photo' }), h('p', { class: 'muted' }, 'Your entry')) : null,
      h('div', { class: 'center' }, btn, input));
  }

  async function loadGallery() {
    try {
      const photos = await ctx.api.photos(ctx.token, ctx.test);
      const votedFor = ctx.player.voted_for;
      if (!photos.length) {
        gallery.replaceChildren(h('p', { class: 'muted center' }, 'No photos yet. Be the first!'));
        return;
      }
      gallery.replaceChildren(...photos.map((p) => {
        const mine = p.mine === true;
        const voted = votedFor === p.id;
        return h('figure', { class: `photo-card ${voted ? 'voted' : ''}` },
          h('img', { src: ctx.api.photoUrl(p.path), alt: `Photo by ${p.name}`, loading: 'lazy' }),
          h('figcaption', {},
            characterEl(p.character, p.accessory, 'mini-character'),
            h('span', { class: 'photo-name' }, p.name),
            h('span', { class: 'photo-votes' }, `${p.votes} ${p.votes === 1 ? 'vote' : 'votes'}`),
            mine ? h('span', { class: 'tag' }, 'Yours')
              : h('button', { class: `btn small ${voted ? 'on' : ''}`, onclick: () => vote(p.id), disabled: voted }, voted ? '✓ Your vote' : 'Vote')));
      }));
    } catch (e) {
      gallery.replaceChildren(h('p', { class: 'muted center' }, e.message));
    }
  }

  async function vote(id) {
    try {
      await ctx.api.vote(ctx.token, id, ctx.test);
      toast('Vote counted! 🗳️ You can change it any time.');
      await ctx.refresh();
      loadGallery();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  drawUpload();
  loadGallery();
  return root;
}
