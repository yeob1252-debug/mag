(()=>{'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduced&&'IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{entries.filter(e=>e.isIntersecting).forEach((e,i)=>{e.target.style.setProperty('--path-delay',Math.min(i,2)*100+'ms');e.target.classList.add('route-visible');observer.unobserve(e.target);});},{threshold:.15});document.querySelectorAll('[data-route]').forEach(el=>observer.observe(el));}
const checks=[...document.querySelectorAll('[data-check]')],counter=document.querySelector('[data-check-count]'),progress=document.querySelector('[data-check-progress]');
function update(){const n=checks.filter(el=>el.checked).length;if(counter)counter.textContent=n+' / '+checks.length+'개 확인';if(progress){progress.max=checks.length;progress.value=n;}}
checks.forEach(el=>el.addEventListener('change',update));update();
document.querySelector('[data-print]')?.addEventListener('click',()=>window.print());
const calc=document.querySelector('[data-calculator]');
if(calc){const result=calc.querySelector('output');const recalc=()=>{const values=[...calc.querySelectorAll('input')].map(el=>Number(el.value));if(values.some(n=>!Number.isFinite(n)||n<0)){result.textContent='0 이상의 금액을 입력해 주세요.';return;}result.textContent=(values[0]-values.slice(1).reduce((a,b)=>a+b,0)).toLocaleString('ko-KR')+'원';};calc.addEventListener('input',recalc);recalc();}
// Local funnel diagnostics only: no personal data, pixel, ads or external tracking.
document.querySelectorAll('[data-guide]').forEach(el=>el.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('education:metric',{detail:{event:'guide_open',course:el.dataset.guide}}))));
})();
