import { SUPABASE_URL, SUPABASE_KEY, PHOTO_BUCKET } from './config.js';

async function call(fn, args = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && data.message) || 'Something went wrong. Please try again.');
  return data;
}

export const api = {
  state: (token, test) => call('advent_state', { p_token: token || null, p_test: test || null }),
  join: (name, character, test) => call('advent_join', { p_name: name, p_character: character, p_test: test || null }),
  pick: (token, day, choice, test) => call('advent_pick', { p_token: token, p_day: day, p_choice: choice, p_test: test || null }),
  submitPhoto: (token, path, test) => call('advent_submit_photo', { p_token: token, p_path: path, p_test: test || null }),
  photos: (token, test) => call('advent_photos', { p_token: token || null, p_test: test || null }),
  vote: (token, photoId, test) => call('advent_vote', { p_token: token, p_photo_id: photoId, p_test: test || null }),
  leaderboard: (test) => call('advent_leaderboard', { p_test: test || null }),

  async uploadPhoto(blob, ext) {
    const path = `${uuid()}.${ext}`;
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${PHOTO_BUCKET}/${path}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': blob.type || 'image/jpeg' },
      body: blob,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error((data && data.message) || 'The photo upload failed. Please try again.');
    }
    return path;
  },

  photoUrl: (path) => `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`,
};

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const hx = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20)}`;
}
