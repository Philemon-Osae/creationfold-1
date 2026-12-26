const SUPABASE_URL='https://rjuqaudtidgdgiawable.supabase.co';
const SUPABASE_KEY='sb_publishable_4fSZXFPajzsP-w2u9kZKuQ_cYzep1fd';
const db=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const say=t=>{const e=$('#toast');if(!e)return alert(t);e.textContent=t;e.style.opacity='1';clearTimeout(say.t);say.t=setTimeout(()=>e.style.opacity='0',4500);};
const fileUrl=p=>db.storage.from('media').getPublicUrl(p).data.publicUrl;
const getMediaUrl=m=>m.file_url||(m.path?fileUrl(m.path):'hero.jpg');
const getKind=m=>m.kind||m.type||'photo';
const position=()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(p=>ok(p.coords),()=>{say('Allow location access, then try again.');no();},{enableHighAccuracy:true,timeout:20000,maximumAge:0}));
function dist(a,b,c,d){const R=6371000,la=(c-a)*Math.PI/180,lo=(d-b)*Math.PI/180;const x=Math.sin(la/2)**2+Math.cos(a*Math.PI/180)*Math.cos(c*Math.PI/180)*Math.sin(lo/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(x)));}
let allSongs=[],currentProfile=null,currentSession=null;
async function me(){const {data}=await db.auth.getSession();if(!data.session)return null;try{const {data:p}=await db.from('profiles').select('*').eq('id',data.session.user.id).single();return p;}catch{return null;}}
async function loadAll(){
  const [songs,media,members,events,ann,sess]=await Promise.all([
    db.from('songs').select('*').order('created_at',{ascending:false}).then(r=>r.data||[]),
    db.from('media').select('*').order('created_at',{ascending:false}).then(r=>r.data||[]),
    db.from('profiles').select('*').eq('is_active',true).order('created_at').then(r=>r.data||[]),
    db.from('events').select('*').order('event_date').then(r=>r.data||[]),
    db.from('announcements').select('*').order('created_at',{ascending:false}).limit(3).then(r=>r.data||[]),
    db.from('attendance_sessions').select('*').eq('is_open',true).order('created_at',{ascending:false}).limit(1).maybeSingle().then(r=>r.data||null)
  ]);
  allSongs=songs;currentSession=sess;
  if($('#statSongs'))$('#statSongs').textContent=songs.length;
  if($('#statMedia'))$('#statMedia').textContent=media.length;
  if($('#statMembers'))$('#statMembers').textContent=members.filter(m=>m.is_approved).length;
  const mg=$('#mediaGrid');if(mg)mg.innerHTML=media.length?media.map(m=>`<div class="card">${getKind(m)==='video'?`<video controls src="${esc(getMediaUrl(m))}"></video>`:`<img src="${esc(getMediaUrl(m))}">`}<h3>${esc(m.title)}</h3></div>`).join(''):`<div class="empty">No performances yet. Admin will upload our real ministrations after rehearsal.</div>`;
  const memG=$('#memberGrid');if(memG)memG.innerHTML=members.filter(m=>m.is_approved).length?members.filter(m=>m.is_approved).map(m=>`<div class="card"><b>${esc(m.full_name)}</b><br><span style="color:#666">${esc(m.instrument||'Member')} • ${m.role==='admin'||m.role==='super_admin'?'Leader':'Member'}</span></div>`).join(''):`<div class="empty">Members will appear here after admin approves them.</div>`;
  renderSongs();
  const evL=$('#eventList');if(evL)evL.innerHTML=events.length?events.map(e=>`<div class="card"><span class="pill">${esc((e.type||'rehearsal').toUpperCase())}</span><h3>${esc(e.title)}</h3><p>📅 ${e.event_date} • ${esc(e.event_time||'')}</p><p>${esc(e.description||'')}</p></div>`).join(''):`<div class="empty">No rehearsals yet. Check back soon.</div>`;
  const anL=$('#announceList');if(anL)anL.innerHTML=ann.length?ann.map(a=>`<div style="border-top:1px solid #333;padding:10px 0"><b>${esc(a.title)}</b><p style="color:#CFC6A8">${esc(a.message)}</p></div>`).join(''):`<p style="color:#CFC6A8">No announcements yet.</p>`;
  if(currentSession){const b=$('#attendanceBox');if(b){b.style.display='block';$('#sessionInfo').textContent=`${currentSession.title} — Open now. Within ${currentSession.radius_meters||100}m of admin.`;}}
}
function renderSongs(){const can=currentProfile&&currentProfile.is_approved;const g=$('#songGrid');if(!g)return;g.innerHTML=allSongs.length?allSongs.map(s=>`<div class="card"><span class="pill">${esc(s.category||'Worship')} • Key ${esc(s.key_signature||'-')}</span><h3>${esc(s.title)}</h3><p style="color:#666">${esc(s.artist||'')}</p><div class="lyrics">${can?esc(s.lyrics):esc(String(s.lyrics||'').slice(0,120))+'...\n\n[Login as approved member]'}</div></div>`).join(''):`<div class="empty">No songs yet. Admin will add the real songs we are doing this week.</div>`;}
async function register(){const {data,error}=await db.auth.signUp({email:$('#regEmail').value,password:$('#regPass').value});if(error)return say(error.message);await db.from('profiles').insert({id:data.user.id,full_name:$('#regName').value,email:$('#regEmail').value,instrument:$('#regRole').value,role:'member',is_approved:false});say('Account created! Wait for admin approval.');}
async function login(){const {error}=await db.auth.signInWithPassword({email:$('#loginEmail').value,password:$('#loginPass').value});if(error)return say(error.message);const m=$('#memberModal');if(m)m.style.display='none';await checkMember();}
async function checkMember(){currentProfile=await me();if(currentProfile){const el=$('#memberStatus');if(el)el.innerHTML=currentProfile.is_approved?`<p style="color:green">✅ Welcome ${esc(currentProfile.full_name)} — Approved.</p>`:`<p style="color:#B45309">⏳ Welcome ${esc(currentProfile.full_name)} — Waiting for admin approval.</p>`;renderSongs();}}
function openLogin(){const m=$('#memberModal');if(m)m.style.display='flex';checkMember();}
document.getElementById("markBtn")?.addEventListener("click",async()=>{if(!currentProfile)return say("Please login first.");if(!currentProfile.is_approved)return say("Wait for admin approval first.");if(!currentSession)return say("No open session.");try{const pos=await position();const d=dist(pos.latitude,pos.longitude,currentSession.admin_lat,currentSession.admin_lng);if(d>(currentSession.radius_meters||100))return say(`You are ${d}m away. Must be within ${currentSession.radius_meters||100}m.`);const {error}=await db.from('attendance').insert({session_id:currentSession.id,user_id:currentProfile.id,full_name:currentProfile.full_name,distance_meters:d});say(error?"You already marked present ✅":`Marked Present ✅ — ${d}m from admin`);}catch(e){}});
checkMember();loadAll();