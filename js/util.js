// Tiny helper for building page elements: h('div', { class: 'x', onclick: fn }, 'text', child)
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let toastTimer;
export function toast(message, kind = '') {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = 'toast'), 3200);
}

export function burst(emoji = '✨', count = 14) {
  for (let i = 0; i < count; i++) {
    const s = h('span', { class: 'burst' }, emoji);
    s.style.left = `${50 + (Math.random() - 0.5) * 40}%`;
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 300}px`);
    s.style.setProperty('--dy', `${-120 - Math.random() * 220}px`);
    s.style.animationDelay = `${Math.random() * 0.2}s`;
    document.body.append(s);
    setTimeout(() => s.remove(), 1600);
  }
}

// Shrinks a phone photo to a sensible size before uploading.
export async function shrinkImage(file, maxSide = 1600) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
    if (blob) return { blob, ext: 'jpg' };
  } catch (e) { /* fall through to original file */ }
  const ext = { 'image/png': 'png', 'image/webp': 'webp' }[file.type] || 'jpg';
  return { blob: file, ext };
}
