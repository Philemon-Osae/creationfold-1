// Public browser values for creation-fold — publishable key only, safe for frontend
const SUPABASE_URL = 'https://rjuqaudtidgdgiawable.supabase.co';
const SUPABASE_KEY = 'sb_publishable_4fSZXFPajzsP-w2u9kZKuQ_cYzep1fd'; // publishable key, safe in the browser
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const when = d => new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const say = t => { const e = $('#toast'); if(!e) return alert(t); e.textContent = t; e.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('show'), 4500); };
async function run(query) { const { data, error } = await query; if (error) { say(error.message); throw error; } return data; }
const fileUrl = path => db.storage.from('media').getPublicUrl(path).data.publicUrl;
const getMediaUrl = m => m.file_url || (m.path ? fileUrl(m.path) : 'hero.jpg');
const getMediaKind = m => m.kind || m.type || 'photo';
const mediaTile = m => `<figure>${getMediaKind(m) === 'video' ? `<video controls preload="metadata" src="${esc(getMediaUrl(m))}"></video>` : `<img loading="lazy" alt="${esc(m.title)}" src="${esc(getMediaUrl(m))}">`}<figcaption>${esc(m.title)}</figcaption></figure>`;
const position = () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(p => ok(p.coords), () => { say('Allow location access, then try again.'); no(); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }));
function dist(lat1,lon1,lat2,lon2){const R=6371000,dLat=(lat2-lat1)*Math.PI/180,dLon=(lon2-lon1)*Math.PI/180;const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(a)));}

async function me() {
  const { data } = await db.auth.getSession();
  if (!data.session) return null;
  try { return await run(db.from('profiles').select('*').eq('id', data.session.user.id).single()); } catch { return null; }
}

let allSongs=[], currentProfile=null, currentSession=null;

async function loadAll(){
  const [songs, media, members, events, ann, sess] = await Promise.all([
    run(db.from('songs').select('*').order('created_at',{ascending:false})).catch(()=>[]),
    run(db.from('media').select('*').order('created_at',{ascending:false})).catch(()=>[]),
    run(db.from('profiles').select('*').eq('is_active',true).order('created_at')).catch(()=>[]),
    run(db.from('events').select('*').order('event_date')).catch(()=>[]),
    run(db.from('announcements').select('*').order('created_at',{ascending:false}).limit(3)).catch(()=>[]),
    run(db.from('attendance_sessions').select('*').eq('is_open',true).order('created_at',{ascending:false}).limit(1).maybeSingle()).catch(()=>null)
  ]);
  allSongs = songs||[]; currentSession = sess||null;
  const statSongs = $('#statSongs'); if(statSongs) statSongs.textContent = allSongs.length;
  const statMedia = $('#statMedia'); if(statMedia) statMedia.textContent = (media||[]).length;
  const statMembers = $('#statMembers'); if(statMembers) statMembers.textContent = (members||[]).length || 18;

  const mg = $('#mediaGrid'); if(mg) mg.innerHTML = (media||[]).length ? (media||[]).map(mediaTile).join('') : `<figure><img src="hero.jpg"><figcaption>First Ministration — Live at New Creation Chapel</figcaption></figure><figure><img src="hero.jpg"><figcaption>Rehearsal Session</figcaption></figure><figure><img src="hero.jpg"><figcaption>Youth Sunday Worship</figcaption></figure>`;

  const memG = $('#memberGrid'); if(memG) memG.innerHTML = (members||[]).filter(m=>m.is_approved).length ? (members||[]).filter(m=>m.is_approved).map(m=>`<div class="card"><b>${esc(m.full_name)}</b><br><span>${esc(m.instrument||'Member')} • ${m.role==='admin'||m.role==='super_admin'?'Leader':'Member'}</span></div>`).join('') : `<div class="card"><b>Philemon Osae</b><br><span>Leader / Founder</span></div>`;

  renderSongs();
  const evL = $('#eventList'); if(evL) evL.innerHTML = (events||[]).length ? (events||[]).map(e=>`<div class="card"><span class="pill">${esc((e.type||'rehearsal').toUpperCase())}</span><h3>${esc(e.title)}</h3><p>📅 ${e.event_date} • ${esc(e.event_time||'')}</p><p>${esc(e.description||'')}</p></div>`).join('') : `<div class="card"><span class="pill">REHEARSAL</span><h3>Saturday Rehearsal</h3><p>📅 Every Saturday • 4:00 PM<br>📍 New Creation Chapel</p></div>`;
  const anL = $('#announceList'); if(anL) anL.innerHTML = (ann||[]).length ? (ann||[]).map(a=>`<div style="border-top:1px solid #333;padding:10px 0"><b>${esc(a.title)}</b><p>${esc(a.message)}</p></div>`).join('') : `<div><b>Welcome to The Création Fold 🎶</b><p>Our official website is live.</p></div>`;
  if(currentSession){ const b=$('#attendanceBox'); if(b){ b.style.display='block'; $('#sessionInfo').textContent = `${currentSession.title} — Open now. Within ${currentSession.radius_meters||100}m of admin.`; } }
}

function renderSongs(){
  const can = currentProfile && currentProfile.is_approved;
  const g = $('#songGrid'); if(!g) return;
  g.innerHTML = allSongs.length ? allSongs.map(s=>`<div class="card"><span class="pill">${esc(s.category||'Worship')} • Key ${esc(s.key_signature||'-')}</span><h3>${esc(s.title)}</h3><p>${esc(s.artist||'')}</p><div class="lyrics">${can?esc(s.lyrics):esc(String(s.lyrics||'').slice(0,120))+'...\n\n[Login as approved member]'}</div></div>`).join('') : `<div class="card"><span class="pill">WORSHIP</span><h3>Way Maker</h3><div class="lyrics">You are here, moving in our midst...</div></div>`;
}

async function register(){
  const {data,error} = await db.auth.signUp({email:$('#regEmail').value,password:$('#regPass').value});
  if(error) return say(error.message);
  await db.from('profiles').insert({id:data.user.id,full_name:$('#regName').value,email:$('#regEmail').value,instrument:$('#regRole').value,role:'member',is_approved:false});
  say('Account created! Wait for admin approval.');
}
async function login(){
  const {error} = await db.auth.signInWithPassword({email:$('#loginEmail').value,password:$('#loginPass').value});
  if(error) return say(error.message);
  const modal=$('#memberModal'); if(modal) modal.style.display='none';
  await checkMember();
}
async function checkMember(){
  currentProfile = await me();
  if(currentProfile){
    const el=$('#memberStatus'); if(el) el.innerHTML = currentProfile.is_approved ? `<p style="color:green">✅ Welcome ${esc(currentProfile.full_name)} — Approved.</p>` : `<p style="color:#B45309">⏳ Welcome ${esc(currentProfile.full_name)} — Waiting for admin approval.</p>`;
    renderSongs();
  }
}
function openLogin(){ const m=$('#memberModal'); if(m) m.style.display='flex'; checkMember(); }

document.getElementById("markBtn")?.addEventListener("click", async()=>{
  if(!currentProfile) return say("Please login first.");
  if(!currentProfile.is_approved) return say("Wait for admin approval first.");
  if(!currentSession) return say("No open session.");
  try{
    const pos = await position();
    const d = dist(pos.latitude,pos.longitude,currentSession.admin_lat,currentSession.admin_lng);
    if(d > (currentSession.radius_meters||100)) return say(`You are ${d}m away. Must be within ${currentSession.radius_meters||100}m.`);
    const {error} = await db.from('attendance').insert({session_id:currentSession.id,user_id:currentProfile.id,full_name:currentProfile.full_name,distance_meters:d});
    say(error ? "You already marked present ✅" : `Marked Present ✅ — ${d}m from admin`);
  }catch(e){}
});
checkMember(); loadAll();