const fmtDate=d=>d?new Date(d).toLocaleDateString():'—';
const NAV=`<nav class="admin-nav" aria-label="Admin navigation"><div class="wrap"><a class="logo" href="/">ELDER'SVEIL</a><a href="/admin/dashboard.html" data-k="admin-dashboard">Dashboard</a><a href="/admin/add-music.html" data-k="admin-add">Add Music</a><a href="/admin/manage-music.html" data-k="admin-manage">Manage Music</a><span class="sp"></span><button class="link" type="button" data-logout>Logout</button></div></nav>`;
document.body.insertAdjacentHTML('afterbegin',NAV);
const active=document.querySelector(`.admin-nav a[data-k="${page}"]`);if(active){active.classList.add('on');active.setAttribute('aria-current','page')}
function send(method,url,form,onProgress){
  if(window.EV_LOCAL_MODE && window.EVLocalStore){
    if(onProgress)onProgress(10);
    return window.EVLocalStore.handle(url,{method,body:form}).then(result=>{if(onProgress)onProgress(100);return result});
  }
  return new Promise((resolve,reject)=>{
    const target = /^https?:\/\//i.test(url)
  ? url
  : window.EV_API_BASE + url;

const x=new XMLHttpRequest();
x.open(method,target);
    x.withCredentials=true;
    x.upload.onprogress=e=>{if(e.lengthComputable&&onProgress)onProgress(Math.round(e.loaded/e.total*100))};
    x.onload=()=>{let d={};try{d=JSON.parse(x.responseText)}catch{};x.status<300?resolve(d):reject(new Error(d.error||'Upload failed. Please check the file and try again.'))};
    x.onerror=()=>reject(new Error('Upload failed. Please check the file and try again.'));x.send(form)
  })
}
(async()=>{
 await requireAdmin();
 if(page==='admin-dashboard'){
  const stats=$('#stats'),recent=$('#recent');
  try{
   const [st,list]=await Promise.all([api('/api/music/stats'),api('/api/music?limit=5')]);
   stats.innerHTML=[['songs','Songs'],['albums','Albums'],['artists','Artists'],['genres','Genres']].map(([k,l])=>`<div class="stat"><b>${Number(st?.[k]||0)}</b><span>${l}</span></div>`).join('');
   recent.innerHTML=list.length?`<div class="table-scroll"><table><thead><tr><th>Poster</th><th>Title</th><th>Artist</th><th>Added</th></tr></thead><tbody>${list.map(m=>`<tr><td><img src="${esc(m.poster_url)}" alt=""></td><td>${esc(m.title)}</td><td>${esc(m.artist)}</td><td>${fmtDate(m.created_at)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="state">Your music archive is empty.</p>';
  }catch(e){recent.innerHTML=`<p class="state">${esc(e.message)}</p>`}
 }
 if(page==='admin-add'){
  const f=$('#add-form'),msg=$('#msg'),prog=$('.bar-progress'),fill=$('.bar-progress i');
  f.addEventListener('submit',async e=>{
   e.preventDefault();msg.className='msg';msg.textContent='Checking files…';
   const mp3=f.audio.files[0],img=f.poster.files[0];
   if(!f.title.value.trim()||!f.artist.value.trim()){msg.className='msg err';msg.textContent='Title and artist are required.';return}
   if(!mp3||!/\.mp3$/i.test(mp3.name)){msg.className='msg err';msg.textContent='Choose an MP3 file.';return}
   if(mp3.size>30*1024*1024){msg.className='msg err';msg.textContent='MP3 must be 30 MB or smaller.';return}
   if(!img||!/\.(jpe?g|png|webp)$/i.test(img.name)){msg.className='msg err';msg.textContent='Choose a JPG, PNG or WebP poster.';return}
   if(img.size>5*1024*1024){msg.className='msg err';msg.textContent='Poster must be 5 MB or smaller.';return}
   const btn=$('button[type="submit"]',f);btn.disabled=true;prog.style.display='block';fill.style.width='0%';
   try{await send('POST','/api/music',new FormData(f),p=>{fill.style.width=p+'%';msg.textContent=`Uploading… ${p}%`});msg.className='msg ok';msg.textContent='Music published successfully.';f.reset()}
   catch(err){msg.className='msg err';msg.textContent=err.message}
   finally{btn.disabled=false;setTimeout(()=>{prog.style.display='none';fill.style.width='0%'},900)}
  });
 }
 if(page==='admin-manage'){
  const body=$('#rows'),dlg=$('#edit'),ef=$('#edit-form'),picker=$('#picker');let list=[],pending=null;
  const load=async()=>{
   body.innerHTML='<tr><td colspan="7" class="loading">Loading music…</td></tr>';
   try{
    list=await api('/api/music');
    body.innerHTML=list.length?list.map(m=>`<tr data-id="${m.id}"><td><img src="${esc(m.poster_url)}" alt="Poster for ${esc(m.title)}"></td><td>${esc(m.title)}${m.featured?' ★':''}</td><td>${esc(m.artist)}</td><td>${esc(m.album||'—')}</td><td>${esc(m.genre||'—')}</td><td>${fmtDate(m.created_at)}</td><td><div class="row"><button class="admin-action" type="button" data-a="edit">Edit</button><button class="admin-action" type="button" data-a="poster">Poster</button><button class="admin-action" type="button" data-a="audio">MP3</button><button class="admin-action danger" type="button" data-a="del">Delete</button></div></td></tr>`).join(''):'<tr><td colspan="7"><p class="state">Your music archive is empty.</p></td></tr>';
   }catch(e){body.innerHTML=`<tr><td colspan="7"><p class="state">${esc(e.message)}</p></td></tr>`}
  };
  body.addEventListener('click',async e=>{
   const b=e.target.closest('[data-a]');if(!b)return;const row=b.closest('tr'),id=Number(row.dataset.id),m=list.find(x=>Number(x.id)===id);if(!m)return;
   if(b.dataset.a==='edit'){ef.title.value=m.title||'';ef.artist.value=m.artist||'';ef.album.value=m.album||'';ef.genre.value=m.genre||'';ef.description.value=m.description||'';ef.lyrics.value=m.lyrics||'';ef.release_date.value=m.release_date?m.release_date.slice(0,10):'';ef.featured.checked=!!m.featured;ef.dataset.id=id;$('#edit-msg').textContent='';dlg.showModal();return}
   if(b.dataset.a==='del'){if(!confirm(`Delete "${m.title}" permanently?`))return;try{await api('/api/music/'+id,{method:'DELETE'});toast('Music deleted.');await load()}catch(err){toast(err.message)}return}
   if(b.dataset.a==='poster'||b.dataset.a==='audio'){pending={id,kind:b.dataset.a};picker.accept=b.dataset.a==='audio'?'audio/mpeg,.mp3':'image/jpeg,image/png,image/webp';picker.value='';picker.click()}
  });
  picker.addEventListener('change',async()=>{if(!picker.files[0]||!pending)return;const fd=new FormData();fd.append(pending.kind,picker.files[0]);toast('Uploading replacement…');try{await send('POST',`/api/music/${pending.id}/replace-${pending.kind}`,fd);toast('Replacement uploaded.');await load()}catch(e){toast(e.message)}finally{pending=null;picker.value=''}});
  ef.addEventListener('submit',async e=>{e.preventDefault();const data={title:ef.title.value,artist:ef.artist.value,album:ef.album.value,genre:ef.genre.value,description:ef.description.value,lyrics:ef.lyrics.value,release_date:ef.release_date.value,featured:ef.featured.checked};try{await api('/api/music/'+ef.dataset.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});dlg.close();toast('Music saved.');await load()}catch(err){const msg=$('#edit-msg');msg.className='msg err';msg.textContent=err.message}});
  $('#edit-cancel')?.addEventListener('click',()=>dlg.close());load();
 }
})();
