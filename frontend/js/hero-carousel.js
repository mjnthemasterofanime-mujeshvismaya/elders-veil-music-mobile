(()=>{"use strict";
const root=document.querySelector('.hero-carousel');if(!root)return;
const track=root.querySelector('.hero-track'),dots=root.querySelector('.hero-dots'),prev=root.querySelector('[data-hero-prev]'),next=root.querySelector('[data-hero-next]');
const slides=[
{image:'/assets/hero/hero-01.png',alt:'The Sound Beyond the Veil',eyebrow:'FEATURED',title:'THE SOUND<br>BEYOND THE VEIL',kicker:"Elder'sVeil · Original Music",description:"Original themes, soundscapes and eternal stories created for the Elder'sVeil universe.",primaryText:'▶ EXPLORE MUSIC',primaryLink:'/music.html',secondaryText:'Featured Tracks',secondaryLink:'#featured-section'},
{image:'/assets/hero/hero-02.png',alt:'The Path of the Veil',eyebrow:'FEATURED',title:'THE PATH<br>OF THE VEIL',kicker:"Elder'sVeil · Original Soundscape",description:'Enter another musical chapter from the mysterious world beyond the veil.',primaryText:'▶ EXPLORE MUSIC',primaryLink:'/music.html',secondaryText:'Featured Tracks',secondaryLink:'#featured-section'}
];
const AUTO=3000,ANIM=700;let index=0,timer=null,busy=false;
function render(){
 track.innerHTML=slides.map((s,i)=>`<article class="hero-slide ${i===0?'active':''}">
 <div class="hero-bg" style="background-image:url('${s.image}')" aria-hidden="true"></div>
 <img class="hero-image" src="${s.image}" alt="${s.alt}" draggable="false">
 <div class="hero-shade" aria-hidden="true"></div>
 <div class="hero-content"><p class="hero-eyebrow">${s.eyebrow}</p><h1>${s.title}</h1><p class="hero-kicker">${s.kicker}</p><p class="hero-description">${s.description}</p>
 <div class="hero-actions"><a class="btn hero-btn" href="${s.primaryLink}">${s.primaryText}</a><a class="btn ghost hero-btn" href="${s.secondaryLink}">${s.secondaryText}</a></div></div>
 </article>`).join('');
 if(dots)dots.innerHTML=slides.map((_,i)=>`<button type="button" class="hero-dot ${i===0?'active':''}" data-dot="${i}" aria-label="Go to poster ${i+1}" aria-current="${i===0}"></button>`).join('');
}
function updateDots(){dots?.querySelectorAll('.hero-dot').forEach((d,i)=>{const a=i===index;d.classList.toggle('active',a);d.setAttribute('aria-current',String(a))})}
function goTo(target,direction=1){
 if(busy||slides.length<2)return;target=(target+slides.length)%slides.length;if(target===index)return;
 const current=track.children[index],incoming=track.children[target];if(!current||!incoming)return;busy=true;
 incoming.style.transition='none';incoming.style.transform=direction>0?'translate3d(100%,0,0)':'translate3d(-100%,0,0)';incoming.style.zIndex='3';current.style.zIndex='2';incoming.offsetWidth;
 incoming.style.transition=`transform ${ANIM}ms cubic-bezier(.76,0,.24,1)`;current.style.transition=`transform ${ANIM}ms cubic-bezier(.76,0,.24,1)`;
 requestAnimationFrame(()=>{current.style.transform=direction>0?'translate3d(-100%,0,0)':'translate3d(100%,0,0)';incoming.style.transform='translate3d(0,0,0)'});
 index=target;updateDots();
 setTimeout(()=>{[...track.children].forEach((s,i)=>{s.style.transition='';s.style.zIndex='';s.classList.toggle('active',i===index);s.style.transform=i===index?'translate3d(0,0,0)':'translate3d(100%,0,0)'});busy=false},ANIM+40);
}
function restart(){if(timer)clearInterval(timer);timer=setInterval(()=>goTo(index+1,1),AUTO)}
prev?.addEventListener('click',()=>{goTo(index-1,-1);restart()});
next?.addEventListener('click',()=>{goTo(index+1,1);restart()});
dots?.addEventListener('click',e=>{const d=e.target.closest('[data-dot]');if(!d)return;const target=Number(d.dataset.dot),forward=(target-index+slides.length)%slides.length;goTo(target,forward<=slides.length/2?1:-1);restart()});
root.addEventListener('mouseenter',()=>{if(timer)clearInterval(timer);timer=null});
root.addEventListener('mouseleave',restart);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(timer)clearInterval(timer);timer=null}else restart()});
render();restart();
})();