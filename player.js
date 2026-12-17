const film=document.querySelector('#film');
const chapters=[...document.querySelectorAll('[data-sec]')];
const trials=[...document.querySelectorAll('.trial')];
const clips=[...trials,...document.querySelectorAll('#ramen video')];
const motion=document.getElementById('motion');
const speed=document.getElementById('speed');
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
  film.currentTime=Number(button.dataset.sec);
  film.play().catch(()=>{warning.hidden=false;});
});
film.addEventListener('timeupdate',chapter);
film.addEventListener('seeked',chapter);
film.addEventListener('playing',()=>{warning.hidden=true;});
function rate(){
  // The ramen footage already includes its intended playback speed.
  for(const clip of trials)clip.defaultPlaybackRate=clip.playbackRate=Number(speed.value);
}
function play(clip){
  if(autoplay && onscreen.has(clip) && !document.hidden && film.paused){
    clip.muted=true;
    clip.playbackRate=clip.defaultPlaybackRate;
    clip.play().catch(()=>{ /* native controls remain available */ });
  }else clip.pause();
}
function refresh(){
  motion.textContent=autoplay?'Pause clips':'Play clips';
  for(const clip of clips)play(clip);
}
motion.addEventListener('click',()=>{
  autoplay=!autoplay;
  if(autoplay)film.pause();
  refresh();
});
speed.addEventListener('change',rate);
film.addEventListener('play',refresh);
film.addEventListener('pause',refresh);
document.addEventListener('visibilitychange',refresh);
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const clip=entry.target;
    if(entry.intersectionRatio>=.25)onscreen.add(clip);
    else onscreen.delete(clip);
    play(clip);
  }
},{threshold:[0,.25]});
for(const clip of clips){
  clip.muted=true;
  clip.addEventListener('play',()=>{ if(!film.paused)film.pause(); });
  observer.observe(clip);
}
rate();
refresh();
