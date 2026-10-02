const page=document.body.dataset.page||'';
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

window.EV_API_BASE = 'https://elders-veil-music-mobile.onrender.com';

async function api(url,opts={}){
  // Android standalone mode uses the on-device IndexedDB music store.
  if(window.EV_LOCAL_MODE && window.EVLocalStore) return window.EVLocalStore.handle(url,opts);
  let r,d=null;
  const target = /^https?:\/\//i.test(url)
  ? url
  : window.EV_API_BASE + url;

try{
  r=await fetch(target,{
    credentials:'include',
    ...opts
  })
}
  catch{throw new Error('Something went wrong. Please try again.')}
  try{d=await r.json()}catch{}
  if(!r.ok)throw Object.assign(new Error(d?.error||'Something went wrong. Please try again.'),{status:r.status});
  return d;
}
function toast(msg){
  document.querySelectorAll('.toast').forEach(x=>x.remove());
  const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=msg;document.body.appendChild(t);
  setTimeout(()=>t.remove(),3500);
}
function card(m){
  const id=Number(m.id),title=esc(m.title||'Untitled'),artist=esc(m.artist||"Elder'sVeil Studio"),album=esc(m.album||''),poster=esc(m.poster_url||'/assets/elder-veil-logo.png');
  return `<article class="music-card" data-track-id="${id}">
    <button class="music-card-poster" type="button" data-play="${id}" aria-label="Play ${title}">
      <img src="${poster}" alt="Poster for ${title}" loading="lazy" data-fallback-poster>
      <span class="poster-play" aria-hidden="true">▶</span>
    </button>
    <div class="music-card-info">
      <h3><a href="/player.html?id=${id}" title="${title}">${title}</a></h3>
      <p class="artist">${artist}</p>
      ${album?`<p class="album">${album}</p>`:''}
      <div class="card-actions"><button class="music-card-play" type="button" data-play="${id}" aria-label="Play ${title}"><span>▶</span><span>Play</span></button></div>
    </div>
  </article>`;
}
document.addEventListener('error',e=>{
  const img=e.target;
  if(!(img instanceof HTMLImageElement))return;
  if(!img.matches('[data-fallback-poster]'))return;

  img.removeAttribute('data-fallback-poster');
  img.src='/assets/elder-veil-logo.png';
  img.classList.add('fallback-poster');
},true);
function renderGrid(el,list){
  if(!el)return;
  window.currentTracks=Array.isArray(list)?list:[];
  el.innerHTML=window.currentTracks.length?window.currentTracks.map(card).join(''):'<p class="state">No music beyond the veil yet.</p>';
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-play]');if(!b)return;
  e.preventDefault();const id=Number(b.dataset.play);
  if(!Number.isFinite(id))return;
  if(!Array.isArray(window.currentTracks)){toast('Music is still loading…');return}
  if(typeof Player==='undefined'||typeof Player.setQueue!=='function'){toast('Music player is not ready yet.');return}
  Player.setQueue(window.currentTracks,id,true);
});
document.addEventListener('DOMContentLoaded',()=>{
  if(!page||page.startsWith('admin'))return;
  const link=(h,t,k)=>`<a href="${h}" ${page===k?'class="on" aria-current="page"':''}>${t}</a>`;
  document.body.insertAdjacentHTML('afterbegin',`<header class="site-header"><div class="wrap header-inner">
    <a class="logo" href="/" aria-label="Elder'sVeil Music"><img src="/assets/elder-veil-logo.png" alt="Elder'sVeil Anime Studio"></a>
    <button class="burger" type="button" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>
    <nav class="nav" aria-label="Main navigation">${link('/','Home','home')}${link('/music.html','Music','library')}<a href="/music.html#search">Search</a>${link('/login.html','Admin Login','login')}</nav>
  </div></header>`);
  const burger=$('.burger'),nav=$('.nav');
  if(burger&&nav)burger.addEventListener('click',()=>{
    const open=nav.classList.toggle('open');burger.setAttribute('aria-expanded',String(open));burger.setAttribute('aria-label',open?'Close menu':'Open menu');
  });
  if(page!=='login'&&page!=='player')document.body.insertAdjacentHTML('beforeend',`<footer><div class="wrap"><p class="sub">Original Sound • Ancient Echoes • Eternal Stories</p><p>© Elder'sVeil Music</p></div></footer>`);
});
