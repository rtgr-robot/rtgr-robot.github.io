const film=document.querySelector('#film');
const chapters=[...document.querySelectorAll('[data-sec]')];
const clips=document.querySelectorAll('.trial, #ramen video');
const motion=document.getElementById('motion');
const warning=document.getElementById('play-warning');
const compact=matchMedia('(max-width:790px), (max-width:960px) and (max-height:540px)');
let autoplay=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const onscreen=new Set();
function chapter(){
  const active=chapters.filter(button=>+button.dataset.sec<=film.currentTime+0.002).pop();
  for(const button of chapters) {
    if(button===active)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  }
}
for(const button of chapters)button.addEventListener('click',()=>{
  warning.hidden=true;
  const bounds=film.getBoundingClientRect();
  if(compact.matches && (bounds.top<0 || bounds.bottom>innerHeight))film.scrollIntoView({block:'start'});
  else if(bounds.bottom<=0)film.scrollIntoView({block:'center'});
  film.currentTime=Number(button.dataset.sec);
  film.play().catch(()=>{warning.hidden=false;});
});
film.addEventListener('timeupdate',chapter);
film.addEventListener('seeked',chapter);
film.addEventListener('playing',()=>{warning.hidden=true;});

// Keep the wrist view unobstructed. Native controls stay available on desktop
// and in full screen, including the system player on iOS.
const dock=document.querySelector('.clip-dock');
const toolbar=document.getElementById('clip-toolbar');
const individuallyPaused=new Set();
function clock(seconds){
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
}
function addControls(clip){
  const bar=toolbar.content.firstElementChild.cloneNode(true);
  const play=bar.querySelector('.clip-play');
  const expand=bar.querySelector('.clip-expand');
  const seek=bar.querySelector('input');
  const time=bar.querySelector('span');
  bar.setAttribute('aria-label',clip.getAttribute('aria-label'));
  expand.hidden=!(document.fullscreenEnabled && clip.requestFullscreen || clip.webkitEnterFullscreen);
  function updateButton(){
    play.setAttribute('aria-label',clip.paused?'Play':'Pause');
    play.querySelector('path').setAttribute('d',clip.paused?'M6 3v18l15-9z':'M5 3h5v18H5zm9 0h5v18h-5z');
  }
  function updatePosition(){
    if(!compact.matches || !Number.isFinite(clip.duration))return;
    seek.disabled=false;
    seek.max=clip.duration;
    seek.value=clip.currentTime;
    time.textContent=clock(clip.currentTime)+' / '+clock(clip.duration);
    seek.setAttribute('aria-valuetext',time.textContent);
  }
  function toggle(){
    if(clip.paused){
      individuallyPaused.delete(clip);
      clip.play().catch(()=>{if(clip.paused)clip.controls=true;});
    }else{
      individuallyPaused.add(clip);
      clip.pause();
    }
  }
  play.onclick=toggle;
  clip.addEventListener('click',()=>{if(!clip.controls)toggle();});
  seek.oninput=()=>{clip.currentTime=Number(seek.value);};
  expand.onclick=async()=>{
    try{
      if(document.fullscreenEnabled && clip.requestFullscreen)await clip.requestFullscreen();
      else clip.webkitEnterFullscreen();
    }catch{clip.controls=true;}
  };
  clip.addEventListener('play',updateButton);
  clip.addEventListener('pause',updateButton);
  clip.addEventListener('durationchange',updatePosition);
  clip.addEventListener('timeupdate',updatePosition);
  compact.addEventListener('change',updatePosition);
  clip.after(bar);
}
function layout(){
  if(compact.matches)dock.append(motion);
  else document.querySelector('#rollouts .intro').after(motion);
  individuallyPaused.clear();
  for(const clip of clips)clip.controls=!compact.matches;
}
for(const clip of clips)addControls(clip);
layout();
compact.addEventListener('change',layout);
document.addEventListener('fullscreenchange',()=>{
  for(const clip of clips)clip.controls=!compact.matches || document.fullscreenElement===clip;
  refresh();
});
// The sticky dock must not cover the rollouts heading as it enters the screen.
const dockObserver=new IntersectionObserver(([entry])=>{
  dock.classList.toggle('visible',entry.isIntersecting);
},{rootMargin:'0px 0px -235px 0px'});
dockObserver.observe(document.querySelector('.demos'));

// Playback speed and shortened waits are baked into the rollout files.
function updateClip(clip){
  if(!onscreen.has(clip) || document.hidden || !film.paused ||
     (document.fullscreenElement && document.fullscreenElement!==clip)){
    clip.pause();
  }else if(autoplay && clip.paused && !individuallyPaused.has(clip)){
    clip.play().catch(()=>{ /* the user can still press Play */ });
  }
}
function refresh(){
  motion.textContent=autoplay && film.paused?'Pause clips':'Play clips';
  for(const clip of clips)updateClip(clip);
}
motion.addEventListener('click',()=>{
  autoplay=!autoplay || !film.paused;
  individuallyPaused.clear();
  if(autoplay)film.pause();
  else for(const clip of clips)clip.pause();
  refresh();
});
film.addEventListener('play',refresh);
film.addEventListener('pause',refresh);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)film.pause();
  refresh();
});
// Stop the long film when it leaves the viewport so it cannot block the clips below.
const filmObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)film.pause();
});
filmObserver.observe(film);
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const clip=entry.target;
    if(entry.intersectionRatio>=.5){
      onscreen.add(clip);
      if(compact.matches && !autoplay)clip.preload='metadata';
    }
    else onscreen.delete(clip);
    updateClip(clip);
  }
},{threshold:.5});
for(const clip of clips){
  clip.muted=true;
  clip.addEventListener('play',()=>{ if(!clip.paused && !film.paused)film.pause(); });
  observer.observe(clip);
}
refresh();
