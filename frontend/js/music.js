const loadingHTML='<p class="loading" role="status">Loading music…</p>';
function setHTML(el,html){if(!el)return false;el.innerHTML=html;return true}
function showState(el,msg){if(el)el.innerHTML=`<p class="state">${esc(msg)}</p>`}
function hideSection(el){const s=el?.closest('section');if(s)s.hidden=true}
function showSection(el){const s=el?.closest('section');if(s)s.hidden=false}
async function initHome(){
  const featured=$('#featured'),recent=$('#recent');if(!featured||!recent)return;
  setHTML(featured,loadingHTML);setHTML(recent,loadingHTML);
  try{
    const [allRes,featRes]=await Promise.all([api('/api/music?limit=10'),api('/api/music?featured=true&limit=5')]);
    const all=Array.isArray(allRes)?allRes:[],feat=Array.isArray(featRes)?featRes:[];
    if(!all.length){showState(recent,'No music beyond the veil yet.');hideSection(featured);return}
    window.currentTracks=[...new Map([...feat,...all].map(x=>[x.id,x])).values()];
    if(feat.length){showSection(featured);featured.innerHTML=feat.map(card).join('')}else hideSection(featured);
    recent.innerHTML=all.map(card).join('');
  }catch(e){showState(recent,e?.message||'Unable to load music.');showState(featured,'Unable to load featured music.')}
}
async function initLibrary(){
  const q=$('#q'),genre=$('#genre'),album=$('#album'),sort=$('#sort'),grid=$('#grid');if(!grid)return;
  const params=new URLSearchParams(location.search);if(genre&&params.get('genre'))genre.dataset.want=params.get('genre');
  try{
    const meta=await api('/api/music/meta');
    if(genre)genre.innerHTML='<option value="">All genres</option>'+(meta.genres||[]).map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
    if(album)album.innerHTML='<option value="">All albums</option>'+(meta.albums||[]).map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
    if(genre?.dataset.want)genre.value=genre.dataset.want;
  }catch{}
  async function load(){
    grid.innerHTML=loadingHTML;const p=new URLSearchParams();
    if(sort?.value)p.set('sort',sort.value);if(q?.value.trim())p.set('q',q.value.trim());if(genre?.value)p.set('genre',genre.value);if(album?.value)p.set('album',album.value);
    try{
      const list=await api('/api/music?'+p.toString());
      if(!Array.isArray(list)||!list.length){showState(grid,(q?.value||genre?.value||album?.value)?'No music found.':'No music beyond the veil yet.');window.currentTracks=[];return}
      renderGrid(grid,list);
    }catch(e){showState(grid,e?.message||'Unable to load music.')}
  }
  let timer;if(q)q.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(load,250)});
  [genre,album,sort].filter(Boolean).forEach(x=>x.addEventListener('change',load));
  if(location.hash==='#search'&&q)setTimeout(()=>q.focus(),50);await load();
}
document.addEventListener('DOMContentLoaded',()=>{if(document.body.dataset.page==='home')initHome();if(document.body.dataset.page==='library')initLibrary()});
