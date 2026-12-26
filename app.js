const SUPABASE_URL = 'https://rjuqaudtidgdgiawable.supabase.co';
const SUPABASE_KEY = 'sb_publishable_4fSZXFPajzsP-w2u9kZKuQ_cYzep1fd';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let currentProfile = null, currentUser = null, deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
function installApp(){ if(deferredPrompt){ deferredPrompt.prompt(); } else { alert('On phone: Share → Add to Home Screen'); } }
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function toast(m){ const t = $('toast'); if(!t) return; t.textContent = m; t.style.opacity = 1; setTimeout(()=> t.style.opacity = 0, 2500); }
function openLogin(){ const m = $('memberModal'); if(m) m.style.display = 'flex'; }

async function me(){
  const { data: { user } } = await db.auth.getUser();
  if(!user) return null;
  currentUser = user;
  const { data } = await db.from('profiles').select('*').eq('id', user.id).single();
  return data || null;
}

async function updateAuthArea(){
  const p = await me();
  const area = $('authArea');
  if(area){
    if(p){
      currentProfile = p;
      area.innerHTML = `<span style="font-size:13px;font-weight:700">Welcome ${esc(p.full_name)} ✅</span> <button class="btn" onclick="doLogout()">Logout</button>`;
      const st = $('memberStatus');
      if(st) st.innerHTML = p.is_approved ? `<p style="color:green">✅ Approved</p>` : `<p style="color:#B45309">⏳ Waiting approval</p>`;
      const dash = $('dash');
      if(dash){
        dash.style.display = 'block';
        $('dashName').textContent = p.full_name;
        $('dashRole').textContent = p.instrument || '';
        $('dashStatus').textContent = p.is_approved ? '✅ Approved Member' : '⏳ Pending';
        if(p.photo_url) $('dashPhoto').src = p.photo_url;
        if($('profPhoto')) $('profPhoto').value = p.photo_url || '';
      }
    } else {
      area.innerHTML = `<button class="btn" onclick="openLogin()">Login</button>`;
    }
  }
  showPracticeByRole();
  loadAdminGate();
}

async function doLogout(){ await db.auth.signOut(); location.reload(); }

async function register(){
  const n = $('regName').value.trim(), e = $('regEmail').value.trim(), inst = $('regRole').value, p = $('regPass').value;
  if(!n || !e || !p) return toast('Fill all');
  const { data, error } = await db.auth.signUp({ email: e, password: p });
  if(error) return toast(error.message);
  const { error: profErr } = await db.from('profiles').insert({ id: data.user.id, full_name: n, email: e, instrument: inst, role: 'member', is_approved: false, is_admin: false });
  if(profErr) return toast(profErr.message);
  toast('Created — Waiting for Admin approval ✅');
  if($('regMsg')) $('regMsg').textContent = 'Created — Waiting approval';
}

async function login(){
  const e = $('loginEmail').value.trim(), p = $('loginPass').value;
  const { error } = await db.auth.signInWithPassword({ email: e, password: p });
  if(error){ if($('loginMsg')) $('loginMsg').textContent = error.message; return; }
  toast('Welcome back ✅');
  const mm = document.getElementById('memberModal'); if(mm) mm.style.display = 'none';
  updateAuthArea(); loadAll();
}

async function saveProfile(){
  if(!currentProfile) return toast('Login first');
  const photo = $('profPhoto').value;
  const { error } = await db.from('profiles').update({ photo_url: photo }).eq('id', currentProfile.id);
  if(error) return toast(error.message);
  toast('Profile photo saved ✅');
  updateAuthArea();
}

async function sendRequest(){
  if(!currentProfile) return toast('Login to send request');
  const n = $('reqName').value || currentProfile.full_name, t = $('reqType').value, x = $('reqText').value;
  if(!x) return toast('Write request');
  const { error } = await db.from('requests').insert({ name: n, type: t, text: x });
  if(error) return toast(error.message);
  toast('Request sent to Admin ✅'); $('reqText').value = ''; loadRequests();
}

async function loadRequests(){
  const p = currentProfile || await me();
  const el = $('reqList');
  if(el){
    if(p?.is_admin){
      const { data } = await db.from('requests').select('*').order('created_at', { ascending: false }).limit(10);
      el.innerHTML = (data || []).map(r => `<div class="card"><b>${esc(r.name)}</b> • <span class="pill">${esc(r.type)}</span><p>${esc(r.text)}</p></div>`).join('') || '<div class="empty">No requests yet</div>';
    } else if(p){
      el.innerHTML = '<div class="empty">Your requests go to Admin only.</div>';
    } else {
      el.innerHTML = '<div class="empty">Login to send a request.</div>';
    }
  }
  const a = $('adminRequests');
  if(a && p?.is_admin){
    const { data } = await db.from('requests').select('*').order('created_at', { ascending: false }).limit(20);
    a.innerHTML = (data || []).map(r => `<p><b>${esc(r.name)}</b> [${esc(r.type)}] ${esc(r.text)}</p>`).join('') || 'No requests';
  }
}

async function loadAll(){
  const p = await me();
  const approved = p?.is_approved;
  const isAdmin = p?.is_admin;
  const { data: mem } = await db.from('profiles').select('*').eq('is_approved', true);
  if($('statMembers')) $('statMembers').textContent = (mem || []).length;
  const approvedUser = (await me())?.is_approved;
  const { data: songs } = await db.from(approvedUser ? 'songs' : 'song_previews').select('*');
  const songsList = songs || [];
  if($('statSongs')) $('statSongs').textContent = songsList.length;
  let mediaQuery = db.from('media').select('*').order('created_at', { ascending: false }).limit(6);
  if(!approved && !isAdmin) mediaQuery = db.from('media').select('*').eq('show_public', true).order('created_at', { ascending: false }).limit(6);
  const { data: media } = await mediaQuery;
  if($('statMedia')) $('statMedia').textContent = (media || []).length;
  const { data: ann } = await db.from('announcements').select('*').order('created_at', { ascending: false }).limit(5);
  if($('announceList')) $('announceList').innerHTML = (ann || []).map(a => `<p style="padding:8px 0;border-bottom:1px solid #333">📣 ${esc(a.text)}</p>`).join('') || 'No announcements yet';
  const { data: ev } = await db.from('events').select('*').order('date', { ascending: true }).limit(6);
  if($('eventList')) $('eventList').innerHTML = (ev || []).map(e => `<div class="card"><b>${esc(e.title)}</b><p>📅 ${esc(e.date)} • 📍 ${esc(e.location || '')}</p></div>`).join('') || '<div class="empty">No events yet</div>';
  const med = media || [];
  if($('homeMedia')) $('homeMedia').innerHTML = med.map(m => `<div class="card"><video src="${esc(m.url)}" controls></video><b>${esc(m.title)}</b></div>`).join('') || '<div class="empty">No videos yet</div>';
  if($('mediaGrid')) $('mediaGrid').innerHTML = med.map(m => `<div class="card"><video src="${esc(m.url)}" controls></video><b>${esc(m.title)}</b></div>`).join('') || 'No media';
  if($('memberGrid')) $('memberGrid').innerHTML = (mem || []).map(m => `<div class="card"><img src="${esc(m.photo_url || 'hero.jpg')}"><b>${esc(m.full_name)}</b><br><span class="pill">${esc(m.instrument || '')}</span> ${m.is_leader ? '<span class="pill">Leader</span>' : ''}</div>`).join('') || 'No members';
  if($('songGrid')){
    $('songGrid').innerHTML = songsList.map(s => {
      return `<div class="card"><b>${esc(s.title)}</b><br><span class="pill">Key: ${esc(s.key || '')}</span> <span class="pill">${esc(s.category || '')}</span><div class="lyrics" style="margin-top:10px">${esc(s.lyrics || '')}${approved ? '' : '...'}</div>${approved ? '' : '<p style="font-size:12px;color:#B45309;margin-top:8px">🔒 Login as approved member for full lyrics</p>'}</div>`;
    }).join('') || 'No songs';
  }
  loadRequests(); loadAttendanceBox();
}

let activeSession = null;
async function loadAttendanceBox(){
  const { data } = await db.from('attendance_sessions').select('*').order('created_at', { ascending: false }).limit(1).single();
  if(!data || !$('attendanceBox')) return;
  activeSession = data;
  const today = new Date().toISOString().slice(0, 10);
  if(data.date === today){
    $('attendanceBox').style.display = 'block';
    $('sessionInfo').textContent = `Session: ${data.date} — ${data.title || 'Rehearsal'}`;
  }
}
async function startAttendance(){
  const { data: { user } } = await db.auth.getUser();
  if(!user) return toast('Login as admin');
  navigator.geolocation.getCurrentPosition(async pos => {
    const d = $('attDate').value || new Date().toISOString().slice(0, 10);
    const { error } = await db.from('attendance_sessions').insert({ date: d, title: 'Rehearsal', lat: pos.coords.latitude, lng: pos.coords.longitude, created_by: user.id });
    if(error) return toast(error.message);
    toast('Session started ✅');
  }, () => toast('Allow location'));
}
async function markPresent(){
  if(!activeSession) return toast('No session');
  if(!currentProfile) return toast('Login first');
  navigator.geolocation.getCurrentPosition(async pos => {
    const dist = getDist(pos.coords.latitude, pos.coords.longitude, activeSession.lat, activeSession.lng);
    if(dist > 100) return toast('You are ' + Math.round(dist) + 'm away — must be within 100m');
    // FIXED - LAST BUG: attendance table has NO instrument column. DB fills name + instrument itself.
    const { error } = await db.from('attendance').insert({ session_id: activeSession.id, profile_id: currentProfile.id, distance_m: Math.round(dist) });
    if(error) return toast(error.message);
    toast('Present ✅ — ' + Math.round(dist) + 'm');
  }, () => toast('Allow location'));
}
if($('markBtn')) $('markBtn').onclick = markPresent;

function getDist(a1, b1, a2, b2){
  const R = 6371000, dLat = (a2 - a1) * Math.PI / 180, dLng = (b2 - b1) * Math.PI / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
async function loadAttendanceTable(){
  const d = $('attFilterDate')?.value;
  let q = db.from('attendance').select('*').order('created_at', { ascending: false });
  if(d) q = q.eq('date', d);
  const { data } = await q.limit(200);
  if($('attTableBody')) $('attTableBody').innerHTML = (data || []).map(r => `<tr><td>${esc(r.date || r.created_at?.slice(0, 10))}</td><td>${esc(r.name)}</td><td>${esc(r.instrument || r.role || '')}</td><td>${new Date(r.created_at).toLocaleTimeString()}</td><td>${r.distance_m || ''}m</td></tr>`).join('') || '<tr><td colspan=5>No records</td></tr>';
}

function setPracticeRole(role){ localStorage.setItem('practice_role', role); showPracticeByRole(); toast('Role set: ' + role); }
function showPracticeByRole(){
  const r = localStorage.getItem('practice_role') || currentProfile?.instrument || '';
  const msg = $('roleMsg');
  if(msg) msg.textContent = r ? `Your instrument: ${r} — Showing YOUR tools.` : 'Login to see YOUR tools.';
  const isSinger = r === 'Vocals';
  const inst = $('instSection'), sing = $('singerSection');
  if(inst) inst.style.display = isSinger ? 'none' : 'block';
  if(sing) sing.style.display = isSinger ? 'block' : 'none';
}

let padCtx = null, padNodes = [], padMode = 'major', pedalOn = false;
const PAD_NOTES = { C:[130.81,196,261.63,329.63], 'C#':[138.59,207.65,277.18,349.23], D:[146.83,220,293.66,369.99], 'D#':[155.56,233.08,311.13,392], E:[164.81,246.94,329.63,415.3], F:[174.61,261.63,349.23,440], 'F#':[185,277.18,369.99,466.16], G:[196,293.66,392,493.88], 'G#':[207.65,311.13,415.3,523.25], A:[220,329.63,440,554.37], 'A#':[233.08,349.23,466.16,587.33], B:[246.94,369.99,493.88,622.25] };
function buildPad(){
  const g = $('padGrid'); if(!g) return;
  g.innerHTML = Object.keys(PAD_NOTES).map(k => `<button class="pad-btn" data-key="${k}" onclick="playPad('${k}',this)">${k}</button>`).join('');
}
function setPadMode(m){ padMode = m; if($('majBtn')) $('majBtn').style.background = m === 'major' ? '#C9A227' : '#0E0B06'; if($('minBtn')) $('minBtn').style.background = m === 'minor' ? '#C9A227' : '#333'; }
function togglePedal(){ pedalOn = !pedalOn; $('pedalBtn').textContent = 'Pedal: ' + (pedalOn ? 'ON' : 'OFF'); }
function playPad(key, btn){
  if(!padCtx) padCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(!pedalOn) stopPad();
  document.querySelectorAll('.pad-btn').forEach(b => b.classList.remove('playing'));
  btn.classList.add('playing');
  $('padPlaying').textContent = 'Playing: ' + key + ' ' + (padMode === 'major' ? 'Major' : 'Minor');
  const vol = ($('padVol')?.value || 87) / 100;
  let freqs = PAD_NOTES[key].slice();
  if(padMode === 'minor') freqs[2] = freqs[2] * 0.94;
  freqs.forEach((f) => {
    const o1 = padCtx.createOscillator(), o2 = padCtx.createOscillator(), g = padCtx.createGain();
    o1.type = 'sine'; o2.type = 'triangle'; o1.frequency.value = f; o2.frequency.value = f * 1.005;
    g.gain.setValueAtTime(0, padCtx.currentTime);
    g.gain.linearRampToValueAtTime(vol * 0.18, padCtx.currentTime + 0.8);
    g.gain.setValueAtTime(vol * 0.18, padCtx.currentTime + 3);
    o1.connect(g); o2.connect(g); g.connect(padCtx.destination);
    o1.start(); o2.start(); padNodes.push({ o1, o2, g });
  });
}
function stopPad(){
  padNodes.forEach(n => { try{ n.g.gain.linearRampToValueAtTime(0, padCtx.currentTime + 0.4); n.o1.stop(padCtx.currentTime + 0.5); n.o2.stop(padCtx.currentTime + 0.5); }catch(e){} });
  padNodes = [];
  document.querySelectorAll('.pad-btn').forEach(b => b.classList.remove('playing'));
  if($('padPlaying')) $('padPlaying').textContent = 'Playing: —';
}

let metroTimer = null, metroBeat = 0;
function metroClick(accent){
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'square'; o.frequency.value = accent ? 1800 : 1200;
  g.gain.setValueAtTime(accent ? 0.35 : 0.2, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.035);
}
function startMetro(){
  stopMetro(); metroBeat = 0;
  const bpm = +($('metroBpm').value || 80), beats = +($('metroBeats').value || 4);
  metroTimer = setInterval(() => {
    metroBeat = (metroBeat % beats) + 1;
    $('metroBeat').textContent = metroBeat === 1 ? '●' : '○';
    $('metroBeat').style.color = metroBeat === 1 ? '#C9A227' : '#fff';
    metroClick(metroBeat === 1);
  }, 60000 / bpm);
  toast('Metronome started — ' + bpm + ' BPM');
}
function stopMetro(){ if(metroTimer) clearInterval(metroTimer); metroTimer = null; }

let timerInt = null;
function startTimer(sec, label){
  clearInterval(timerInt); let s = sec;
  timerInt = setInterval(() => {
    s--; const m = Math.floor(s / 60), r = s % 60;
    $('timerLabel').textContent = `${label} — ${m}:${String(r).padStart(2, '0')}`;
    if(s <= 0){ clearInterval(timerInt); $('timerLabel').textContent = label + ' — Done ✅'; toast(label + ' done ✅'); }
  }, 1000);
}
function playScale(key){
  const base = { C: 261.63, G: 392, F: 349.23 }[key] || 261.63;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  [0,2,4,5,7,9,11,12,11,9,7,5,4,2,0].forEach((st, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = base * Math.pow(2, st / 12);
    g.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.35 + 0.3);
    o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + i * 0.35); o.stop(ctx.currentTime + i * 0.35 + 0.32);
  });
}
function playHarmony(){
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  [261.63, 329.63, 392].forEach(f => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 1.5);
  });
}
let rec = null, chunks = [];
async function startRec(){
  const s = await navigator.mediaDevices.getUserMedia({ audio: true });
  rec = new MediaRecorder(s); chunks = [];
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => { $('recAudio').src = URL.createObjectURL(new Blob(chunks, { type: 'audio/webm' })); };
  rec.start(); toast('Recording...');
}
function stopRec(){ if(rec) rec.stop(); }

async function loadLoops(){
  const { data } = await db.from('loops').select('*').eq('is_approved', true).order('created_at', { ascending: false });
  const el = $('loopList'); if(!el) return;
  el.innerHTML = (data || []).map(l => `<div class="card"><b>${esc(l.name)}</b> <span class="pill">${esc(l.category)}</span><p>Original: ${l.bpm} BPM</p><audio id="audio_${l.id}" src="${esc(l.url)}" loop controls style="width:100%"></audio><div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap"><span>BPM:</span><button class="btn" onclick="changeBpm('${l.id}',-1)">−</button><b id="bpm_${l.id}">${l.bpm}</b><button class="btn" onclick="changeBpm('${l.id}',1)">+</button><span style="margin-left:8px">Pitch:</span><button class="btn" onclick="changePitch('${l.id}',-1)">−</button><b id="pitch_${l.id}">0</b><button class="btn" onclick="changePitch('${l.id}',1)">+</button></div><input type="range" min="50" max="140" value="${l.bpm}" oninput="setBpm('${l.id}',this.value)"></div>`).join('') || '<div class="empty">No approved loops yet</div>';
}
function setBpm(id, v){ const a = $('audio_' + id); if(a) a.playbackRate = v / 80; const b = $('bpm_' + id); if(b) b.textContent = v; }
function changeBpm(id, d){ const b = $('bpm_' + id); let v = (+b.textContent) + d; v = Math.max(50, Math.min(140, v)); setBpm(id, v); }
function changePitch(id, d){
  const p = $('pitch_' + id); let v = (+p.textContent) + d; v = Math.max(-6, Math.min(6, v)); p.textContent = v;
  const a = $('audio_' + id); if(a) a.playbackRate = Math.pow(2, v / 12) * (($('bpm_' + id)?.textContent || 80) / 80);
  toast('Pitch: ' + (v > 0 ? '+' + v : v));
}
async function uploadLoop(){
  if(!currentProfile?.is_approved) return toast('Only approved members can upload');
  const name = $('loopName').value, file = $('loopFile').files[0];
  if(!name || !file) return toast('Name + file');
  const path = 'loops/' + Date.now() + '_' + file.name;
  const { error: upErr } = await db.storage.from('media').upload(path, file);
  if(upErr) return toast(upErr.message);
  const { data: urlData } = db.storage.from('media').getPublicUrl(path);
  const { error } = await db.from('loops').insert({ name, category: $('loopCat').value, bpm: +$('loopBpm').value, url: urlData.publicUrl, is_approved: false });
  if(error) return toast(error.message);
  toast('Uploaded — Waiting for Admin ✅');
}

async function loadAdminGate(){
  const p = await me();
  const gate = $('adminGate'); if(!gate) return;
  if(!p){ gate.innerHTML = '<p>Login first</p>'; const b = $('adminBody'); if(b) b.style.display = 'none'; return; }
  if(!p.is_admin){
    gate.innerHTML = '<p>Admin only.</p>';
    const b = $('adminBody'); if(b) b.style.display = 'none';
    return;
  }
  gate.innerHTML = '';
  const body = $('adminBody'); if(body) body.style.display = 'block';
  loadAdminLists();
}
async function loadAdminLists(){
  const { data: pend } = await db.from('profiles').select('*').eq('is_approved', false);
  if($('pendingMembers')) $('pendingMembers').innerHTML = (pend || []).map(m => `<p>${esc(m.full_name)} — ${esc(m.instrument || '')} <button class="btn" onclick="approveMember('${m.id}')">Approve ✅</button></p>`).join('') || 'No pending';
  const { data: loops } = await db.from('loops').select('*').eq('is_approved', false);
  if($('pendingLoops')) $('pendingLoops').innerHTML = (loops || []).map(l => `<p>${esc(l.name)} <button class="btn" onclick="approveLoop('${l.id}')">Approve Loop ✅</button></p>`).join('') || 'No pending loops';
  loadAttendanceTable();
}
async function approveMember(id){ const { error } = await db.from('profiles').update({ is_approved: true }).eq('id', id); if(error) return toast(error.message); toast('Approved ✅'); loadAdminLists(); }
async function approveLoop(id){ const { error } = await db.from('loops').update({ is_approved: true }).eq('id', id); if(error) return toast(error.message); toast('Loop approved ✅'); loadAdminLists(); }
async function uploadVideo(){
  const f = $('vidFile').files[0], t = $('vidTitle').value;
  if(!f || !t) return toast('Title + file');
  const path = 'videos/' + Date.now() + '_' + f.name;
  const { error } = await db.storage.from('media').upload(path, f);
  if(error) return toast(error.message);
  const { data } = db.storage.from('media').getPublicUrl(path);
  const { error: insErr } = await db.from('media').insert({ title: t, url: data.publicUrl, show_public: $('vidPublic').checked });
  if(insErr) return toast(insErr.message);
  toast('Video uploaded ✅');
}
async function addSong(){
  const { error } = await db.from('songs').insert({ title: $('songTitle').value, key: $('songKey').value, category: $('songCat').value, lyrics: $('songLyrics').value });
  if(error) return toast(error.message); toast('Song added ✅');
}
async function addEvent(){
  const { error } = await db.from('events').insert({ title: $('evTitle').value, date: $('evDate').value, location: $('evLoc').value });
  if(error) return toast(error.message); toast('Event added ✅');
}
async function postAnn(){
  const { error } = await db.from('announcements').insert({ text: $('annText').value });
  if(error) return toast(error.message); toast('Posted ✅'); loadAll();
}

updateAuthArea(); loadAll(); buildPad(); loadLoops();
if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(() => {}); }