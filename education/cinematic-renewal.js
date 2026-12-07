(()=>{'use strict';
const reduce=matchMedia('(prefers-reduced-motion:reduce)'),clamp=n=>Math.max(0,Math.min(1,n)),hero=document.querySelector('[data-hero]'),stories=[...document.querySelectorAll('[data-story]')],toggle=document.querySelector('.motion-toggle');
let paused=false,raf=0,lastWidth=innerWidth;
const nodes=[hero,...stories].filter(Boolean).map(el=>({el,pin:el.querySelector('.hero-pin,.story-sticky'),top:0,travel:1}));
function measure(){nodes.forEach(s=>{s.top=s.el.getBoundingClientRect().top+scrollY;s.travel=Math.max(1,s.el.offsetHeight-s.pin.offsetHeight)})}
document.querySelectorAll('[data-loop-start]').forEach(v=>{const start=Number(v.dataset.loopStart);const seed=()=>{if(v.currentTime<start)v.currentTime=start};v.addEventListener('loadedmetadata',seed);if(v.readyState)seed();v.addEventListener('timeupdate',()=>{if(v.currentTime<start||v.currentTime>v.duration-.15)v.currentTime=start;const canvases=(v.closest('[data-story]')?.querySelectorAll('canvas')||[]);canvases.forEach((c,i)=>{if(v.readyState>=2){const x=c.getContext('2d');const vw=v.videoWidth,vh=v.videoHeight;const cropH=vw*9/16;x.drawImage(v,0,Math.max(0,(vh-cropH)*(.4+i*.1)),vw,cropH,0,0,c.width,c.height)}})});});
function render(){raf=0;let preferred=null;const heroVideo=document.querySelector('.course-hero-film video');if(heroVideo&&heroVideo.getBoundingClientRect().bottom>0&&heroVideo.getBoundingClientRect().top<innerHeight)preferred=heroVideo;
 nodes.forEach(s=>{const p=reduce.matches?0:clamp((scrollY-s.top)/s.travel),active=Math.min(3,Math.floor(p*4)),visible=scrollY+innerHeight>s.top+innerHeight*.35&&scrollY<s.top+s.el.offsetHeight-innerHeight*.25;s.el.style.setProperty('--progress',p);s.el.style.setProperty('--segment',clamp(p*4-active));
 if(s.el===hero){const i=p>=.45?1:0;hero.dataset.active=i;hero.querySelectorAll('[data-hero-scene]').forEach((e,j)=>e.classList.toggle('is-current',j===i));if(visible&&(innerWidth>768||i===1))preferred=hero.querySelector('video')}
 else{s.el.dataset.stage=active;s.el.querySelector('.story-count').textContent=String(active+1).padStart(2,'0')+' / 04';s.el.querySelectorAll('[data-story-copy]').forEach((el,i)=>{el.classList.toggle('is-current',i===active);el.setAttribute('aria-hidden',String(!reduce.matches&&i!==active))});s.el.querySelectorAll('.story-bottom li').forEach((el,i)=>el.classList.toggle('is-current',i===active));if(visible)preferred=s.el.querySelector('video')}
 });
 document.querySelectorAll('[data-motion-video]').forEach(v=>{const play=v===preferred&&!paused&&!reduce.matches&&!document.hidden;if(play&&v.paused)v.play().catch(()=>{});else if(!play&&!v.paused)v.pause()});
}
function queue(){if(!raf)raf=requestAnimationFrame(render)}
toggle?.addEventListener('click',()=>{paused=!paused;toggle.textContent=paused?'영상 재생':'영상 일시정지';toggle.setAttribute('aria-pressed',String(paused));render()});
addEventListener('scroll',queue,{passive:true});addEventListener('resize',()=>{if(innerWidth!==lastWidth){lastWidth=innerWidth;measure()}queue()});addEventListener('load',()=>{measure();render()});document.addEventListener('visibilitychange',queue);reduce.addEventListener('change',()=>{measure();render()});
const reveal=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');reveal.unobserve(e.target)}}),{threshold:.08});
if(!reduce.matches)document.documentElement.classList.add('motion-ready');document.querySelectorAll('[data-reveal]').forEach(e=>reveal.observe(e));
measure();render();
})();
