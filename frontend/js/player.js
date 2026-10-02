const Player=(()=>{
  const a=new Audio();a.preload='metadata';
  let s={queue:[],i:0,t:0};
  try{Object.assign(s,JSON.parse(localStorage.getItem('ev_state')||'{}'))}catch{}
  if(!Array.isArray(s.queue))s.queue=[];if(!Number.isInteger(s.i))s.i=0;
  const v=parseFloat(localStorage.getItem('ev_vol'));a.volume=Number.isFinite(v)?v:.8;
  const cur=()=>s.queue[s.i]||null;
  const fmt=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';
  let lastSave=0;
  const save=()=>{try{localStorage.setItem('ev_state',JSON.stringify({queue:s.queue,i:s.i,t:a.currentTime||0}))}catch{}};
  function ui(){
    const m=cur();
    document.querySelectorAll('[data-player]').forEach(r=>{
      const g=k=>r.querySelector(`[data-role="${k}"]`);
      r.classList.toggle('hidden',!m);
      if(m){
        const t=g('title'),ar=g('artist'),p=g('poster');
        if(t){t.textContent=m.title||'Untitled';if(t.tagName==='A')t.href='/player.html?id='+m.id}
        if(ar)ar.textContent=m.artist||"Elder'sVeil Studio";
        if(p){p.onerror=()=>{p.onerror=null;p.src='/assets/elder-veil-logo.png';p.classList.add('fallback-poster')};p.src=m.poster_url||'/assets/elder-veil-logo.png';p.alt='Poster for '+m.title}
      }
      if(g('play')){g('play').textContent=a.paused?'▶':'⏸';g('play').setAttribute('aria-label',a.paused?'Play':'Pause')}
      if(g('seek'))g('seek').value=a.duration?(a.currentTime/a.duration)*1000:0;
      if(g('cur'))g('cur').textContent=fmt(a.currentTime);if(g('dur'))g('dur').textContent=fmt(a.duration);
      if(g('vol'))g('vol').value=a.volume*100;
      if(g('mute')){g('mute').textContent=a.muted||a.volume===0?'🔇':'🔊';g('mute').setAttribute('aria-label',a.muted?'Unmute':'Mute')}
    });
  }
  function load(i,play=false){
    const m=s.queue[i];if(!m)return;s.i=i;s.t=0;a.src=m.audio_url;a.load();
    if(play)a.play().catch(()=>toast('Unable to play this track.'));
    document.dispatchEvent(new CustomEvent('trackchange',{detail:m}));ui();save();
  }
  function setQueue(list,id,play=true){
    if(!Array.isArray(list))return;const i=list.findIndex(m=>Number(m.id)===Number(id));if(i<0)return;s.queue=[...list];load(i,play)
  }
  function next(){if(s.queue.length)load((s.i+1)%s.queue.length,true)}
  function prev(){if(!s.queue.length)return;if(a.currentTime>3)a.currentTime=0;else load((s.i-1+s.queue.length)%s.queue.length,true)}
  function toggle(){if(!cur())return;a.paused?a.play().catch(()=>toast('Unable to play this track.')):a.pause()}
  a.addEventListener('play',ui);a.addEventListener('pause',()=>{ui();save()});a.addEventListener('loadedmetadata',()=>{ui();document.dispatchEvent(new CustomEvent('player:metadata',{detail:{duration:a.duration}}))});a.addEventListener('volumechange',ui);
  a.addEventListener('timeupdate',()=>{
    ui();document.dispatchEvent(new CustomEvent('player:timeupdate',{detail:{currentTime:a.currentTime,duration:a.duration}}));
    if(Date.now()-lastSave>2000){lastSave=Date.now();save()}
  });
  a.addEventListener('ended',next);a.addEventListener('error',()=>{if(a.src)toast('Unable to load this track.')});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-role]');if(!b)return;({play:toggle,next,prev,mute:()=>{a.muted=!a.muted}})[b.dataset.role]?.()});
  document.addEventListener('input',e=>{
    if(e.target.dataset.role==='seek'&&a.duration)a.currentTime=(Number(e.target.value)/1000)*a.duration;
    if(e.target.dataset.role==='vol'){a.muted=false;a.volume=Number(e.target.value)/100;localStorage.setItem('ev_vol',String(a.volume))}
  });
  window.addEventListener('ev:set-current-time',e=>{const t=Number(e.detail?.time);if(Number.isFinite(t)&&Number.isFinite(a.duration))a.currentTime=Math.max(0,Math.min(t,a.duration))});
  document.addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(document.activeElement?.tagName||'')&&cur()){e.preventDefault();toggle()}});
  const controls=`<div class="pl-main"><div class="pl-btns"><button class="ic" type="button" data-role="prev" aria-label="Previous">⏮</button><button class="ic big" type="button" data-role="play" aria-label="Play">▶</button><button class="ic" type="button" data-role="next" aria-label="Next">⏭</button></div><div class="pl-seek"><span data-role="cur">0:00</span><input type="range" min="0" max="1000" value="0" data-role="seek" aria-label="Seek"><span data-role="dur">0:00</span></div></div>`;
  const volume=`<div class="pl-vol"><button class="ic" type="button" data-role="mute" aria-label="Mute">🔊</button><input type="range" min="0" max="100" value="80" data-role="vol" aria-label="Volume"></div>`;
  window.playerControls=controls+volume;
  function init(){
    if(document.body.classList.contains('full'))return;
    document.body.classList.add('has-player');
    document.body.insertAdjacentHTML('beforeend',`<div class="bar hidden" data-player role="region" aria-label="Music player"><div class="now"><img data-role="poster" alt=""><div><a data-role="title" href="/player.html"></a><span data-role="artist"></span></div></div>${controls}${volume}</div>`);
    if(cur()){a.src=cur().audio_url;a.addEventListener('loadedmetadata',()=>{if(s.t)try{a.currentTime=s.t}catch{}},{once:true})}
    ui();
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
  return{setQueue,load,toggle,get current(){return cur()},get queue(){return s.queue},get currentTime(){return a.currentTime},get duration(){return a.duration}};
})();

if(document.body.dataset.page==='player'){
  const root=$('#full'),bg=$('#bg'),cover=$('#cover'),title=$('#t'),meta=$('#meta'),about=$('#about'),panel=$('#lyrics-panel'),badge=$('#lyrics-badge');
  const ctl=$('#ctl');
  if(ctl) ctl.innerHTML=window.playerControls;
  let activeLyrics=[],synced=false;
  const parseLRC=text=>{
    const out=[];
    String(text||'').replace(/\r\n/g,'\n').split('\n').forEach(line=>{
      const matches=[...line.matchAll(/\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g)];
      if(!matches.length)return;
      const lyric=line.replace(/\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g,'').trim();
      matches.forEach(m=>out.push({time:Number(m[1])*60+Number(m[2]),text:lyric}));
    });
    return out.filter(x=>Number.isFinite(x.time)).sort((a,b)=>a.time-b.time);
  };
  function renderLyrics(text){
    activeLyrics=parseLRC(text);synced=activeLyrics.length>0;if(badge)badge.hidden=!synced;
    if(!String(text||'').trim()){panel.innerHTML='<div class="lyrics-empty"><span class="lyrics-empty-mark">♪</span><h3>Lyrics unavailable</h3><p>Lyrics for this song have not been added yet.</p></div>';return}
    if(synced){panel.innerHTML=activeLyrics.map((x,i)=>`<button class="lyric-line" type="button" data-lyric-index="${i}">${esc(x.text)}</button>`).join('');return}
    panel.innerHTML=`<div class="lyrics-plain">${esc(text)}</div>`;
  }
  function show(m){
    if(!m)return;document.title=m.title+" – Elder'sVeil Music";if(bg)bg.style.backgroundImage=`url("${m.poster_url}")`;if(cover){cover.src=m.poster_url||'/assets/elder-veil-logo.png';cover.alt='Poster for '+m.title}if(title)title.textContent=m.title||'Untitled';if(meta)meta.textContent=[m.artist,m.album,m.genre].filter(Boolean).join(' • ');if(about)about.textContent=m.description||'';renderLyrics(m.lyrics||'');
  }
  function activeLine(time){
    if(!synced)return;let i=-1;for(let n=0;n<activeLyrics.length;n++){if(activeLyrics[n].time<=time)i=n;else break}
    panel.querySelectorAll('.lyric-line').forEach((el,n)=>el.classList.toggle('active',n===i));
    const el=panel.querySelector('.lyric-line.active');if(el&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)el.scrollIntoView({behavior:'smooth',block:'center'});
  }
  panel?.addEventListener('click',e=>{const b=e.target.closest('[data-lyric-index]');if(!b)return;const x=activeLyrics[Number(b.dataset.lyricIndex)];if(x)window.dispatchEvent(new CustomEvent('ev:set-current-time',{detail:{time:x.time}}))});
  document.addEventListener('player:timeupdate',e=>activeLine(e.detail?.currentTime||0));
  (async()=>{
    const id=parseInt(new URLSearchParams(location.search).get('id'),10);
    if(!id){root.hidden=false;root.innerHTML='<div class="state player-error">Choose a song from the <a href="/music.html">music library</a>.</div>';return}
    try{
      const track=await api('/api/music/'+id);
      const queue=Array.isArray(Player.queue)?Player.queue:[];
      const merged=queue.length?[...queue.filter(x=>Number(x.id)!==Number(track.id)),track]:[track];
      Player.setQueue(merged,track.id,false);show(track);root.hidden=false;
    }catch(e){root.hidden=false;root.innerHTML=`<div class="state player-error">${esc(e?.message||'Unable to load this song.')}</div>`}
  })();
}
