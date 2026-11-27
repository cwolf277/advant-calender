// ---------------------------------------------------------------------------
// ARTWORK
//
// Every picture in the game has a name (like "frog" or "santa-hat").
// To use Molly's drawing, save it as  art/<name>.png  (e.g. art/frog.png).
// The game uses her PNG automatically; until it exists, it shows the
// placeholder listed below (a simple drawing or an emoji).
// ---------------------------------------------------------------------------

export const ART = {
  // Characters and accessories: 1000 x 1000 canvas, transparent background.
  frog: { placeholder: 'svg' },
  bunny: { placeholder: 'svg' },
  dog: { placeholder: 'svg' },
  reindeer: { placeholder: 'svg' },
  'santa-hat': { placeholder: 'svg' },
  'red-scarf': { placeholder: 'svg' },
  beard: { placeholder: 'svg' },
  glasses: { placeholder: 'svg' },

  // Day 3: bakery treats
  'cinnamon-bun': { emoji: '🥐' },
  'cookies-and-milk': { emoji: '🍪' },
  'eggnog-ice-cream': { emoji: '🍨' },
  'reindeer-droppings': { emoji: '🟤' },

  // Day 4: movies (posters) + scene
  'grome-alone': { emoji: '🏠' },
  'live-hard': { emoji: '💥' },
  'hate-actually': { emoji: '💔' },
  gramch: { emoji: '💚' },
  gram: { emoji: '👵' }, // Gram's photo for her TV appearance
  popcorn: { emoji: '🍿' },

  // Day 5: hot chocolate
  mug: { emoji: '☕' },
  'candy-cane': { emoji: '🍬' },
  carrot: { emoji: '🥕' },
  toffee: { emoji: '🍯' },
  gingerbread: { emoji: '🫚' },

  // Day 6: trees
  'tall-pine': { emoji: '🌲' },
  'little-fir': { emoji: '🎄' },
  'scraggly-spruce': { emoji: '🌳' },
  axe: { emoji: '🪓' },

  // Day 7: photo contest
  camera: { emoji: '📸' },
};

// Accessories are drawn on the same 1000 x 1000 canvas as the characters.
// If an accessory sits in the wrong spot on one character, nudge it here
// (in canvas pixels: negative y = move up, positive x = move right).
// If Molly draws all four animals with their heads in the same place,
// these can all be set to 0.
export const ACCESSORY_OFFSETS = {
  frog: { 'santa-hat': { x: 0, y: -85, scale: 1 }, glasses: { x: 0, y: -150, scale: 1 }, beard: { x: 0, y: 10, scale: 1 } },
  bunny: { 'santa-hat': { x: 0, y: -10, scale: 1 } },
  dog: {},
  reindeer: {},
};

// Returns an element showing the artwork with the given name.
export function artEl(name, { className = '', alt = '' } = {}) {
  const info = ART[name] || { emoji: '🎁' };
  const img = document.createElement('img');
  img.className = `art ${className}`;
  img.alt = alt;
  img.draggable = false;
  img.src = `art/${name}.png`;
  img.addEventListener('error', function onErr() {
    img.removeEventListener('error', onErr);
    if (info.placeholder === 'svg') {
      img.src = `art/placeholders/${name}.svg`;
    } else {
      const span = document.createElement('span');
      span.className = `art art-emoji ${className}`;
      span.setAttribute('role', 'img');
      span.setAttribute('aria-label', alt || name);
      span.textContent = info.emoji || '🎁';
      img.replaceWith(span);
    }
  });
  return img;
}

// A character with (optionally) an accessory layered on top.
export function characterEl(character, accessory, className = '') {
  const wrap = document.createElement('div');
  wrap.className = `character ${className}`;
  if (!character) return wrap;
  wrap.append(artEl(character, { className: 'character-base', alt: character }));
  if (accessory) {
    const acc = artEl(accessory, { className: 'character-accessory', alt: accessory });
    const o = (ACCESSORY_OFFSETS[character] || {})[accessory] || { x: 0, y: 0, scale: 1 };
    acc.style.transform = `translate(${o.x / 10}%, ${o.y / 10}%) scale(${o.scale ?? 1})`;
    wrap.append(acc);
  }
  return wrap;
}
