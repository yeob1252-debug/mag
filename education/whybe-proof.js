(()=>{'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const short=matchMedia('(max-width:768px) and (max-height:760px)');
const items=[...document.querySelectorAll('[data-whybe-proof]')].map(root=>({root,pin:root.querySelector('.whybe-proof__pin'),scenes:[...root.querySelectorAll('[data-proof-scene]')],buttons:[...root.querySelectorAll('[data-proof-jump]')]}));
let raf=0;
function render(){raf=0;for(const s of items){
 const enabled=!reduce.matches&&!short.matches;
 s.root.classList.toggle('is-scroll',enabled);
 const rect=s.root.getBoundingClientRect(),travel=Math.max(1,rect.height-s.pin.offsetHeight);
 const progress=Math.max(0,Math.min(1,-rect.top/travel)),step=Math.min(2,Math.floor(progress*3));
 s.root.dataset.proofActive=String(step);
 const chapter=Math.min(1,progress*3-step);
 s.root.dataset.proofPhase=enabled&&chapter<.18?'headline':'detail';
 s.scenes.forEach((el,i)=>{el.classList.toggle('is-current',i===step);el.inert=enabled&&i!==step;el.setAttribute('aria-hidden',String(enabled&&i!==step))});
 s.buttons.forEach((b,i)=>{b.setAttribute('aria-current',i===step?'step':'false');b.style.setProperty('--chapter-progress',String(Math.max(0,Math.min(1,progress*3-i))))});
}}
function queue(){if(!raf)raf=requestAnimationFrame(render)}
items.forEach(s=>s.buttons.forEach((b,i)=>b.addEventListener('click',()=>{
 const top=s.root.getBoundingClientRect().top+scrollY,travel=Math.max(1,s.root.offsetHeight-s.pin.offsetHeight);
 scrollTo({top:top+travel*(i+.12)/3,behavior:reduce.matches?'instant':'smooth'});
})));
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);addEventListener('load',queue);reduce.addEventListener('change',queue);short.addEventListener('change',queue);render();
})();
