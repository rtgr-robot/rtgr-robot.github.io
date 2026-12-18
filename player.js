const film=document.querySelector('#film');
const chapters=[...document.querySelectorAll('[data-sec]')];
const clips=document.querySelectorAll('.trial, #ramen video');
const motion=document.getElementById('motion');
const warning=document.getElementById('play-warning');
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
  if(film.getBoundingClientRect().bottom<=0)film.scrollIntoView({block:'center'});
  film.currentTime=Number(button.dataset.sec);
  film.play().catch(()=>{warning.hidden=false;});
});
film.addEventListener('timeupdate',chapter);
film.addEventListener('seeked',chapter);
film.addEventListener('playing',()=>{warning.hidden=true;});
// Playback speed and shortened waits are baked into the rollout files.
function updateClip(clip){
  if(!onscreen.has(clip) || document.hidden || !film.paused){
    clip.pause();
  }else if(autoplay && clip.paused){
    clip.play().catch(()=>{ /* native controls remain available */ });
  }
}
function refresh(){
  motion.textContent=autoplay && film.paused?'Pause clips':'Play clips';
  for(const clip of clips)updateClip(clip);
}
motion.addEventListener('click',()=>{
  autoplay=!autoplay || !film.paused;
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
    if(entry.intersectionRatio>=.5)onscreen.add(clip);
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
