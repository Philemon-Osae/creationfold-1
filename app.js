// Public browser values for the creation-fold project. Never put the service_role or secret key here.
const SUPABASE_URL = 'https://rjuqaudtidgdgiawable.supabase.co';
const SUPABASE_KEY = 'sb_publishable_4fSZXFPajzsP-w2u9kZKuQ_cYzep1fd';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const when = d => new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const say = t => { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('show'), 4500); };
async function run(query) { const { data, error } = await query; if (error) { say(error.message); throw error; } return data; }
const fileUrl = path => db.storage.from('media').getPublicUrl(path).data.publicUrl;
const mediaTile = m => `<figure>${m.kind === 'video' ? `<video controls preload="metadata" src="${esc(fileUrl(m.path))}"></video>` : `<img loading="lazy" alt="${esc(m.title)}" src="${esc(fileUrl(m.path))}">`}<figcaption>${esc(m.title)}</figcaption></figure>`;
const position = () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(p => ok(p.coords), () => { say('Allow location access, then try again.'); no(); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }));
async function me() {
  const { data } = await db.auth.getSession();
  if (!data.session) return null;
  return run(db.from('profiles').select('*').eq('id', data.session.user.id).single());
}
