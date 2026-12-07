(() => {
'use strict';
// Keep existing advertiser campaign deep links working after the home renewal.
if((location.pathname==='/'||location.pathname==='/index.html')&&location.hash==='#owner-apply'){
 location.replace('/owner.html#owner-apply');
 return;
}
const allowedCourses = new Set(['matganda','live']);
const event = (name, course) => {
 const payload={event:name,page:location.pathname.split('/').pop()||'index.html'};
 if(allowedCourses.has(course)) payload.course=course;
 // Preview-only diagnostics. No contact/name/query-string is sent to analytics.
 window.educationPreviewEvents ||= [];
 window.educationPreviewEvents.push(payload);
 window.dispatchEvent(new CustomEvent('education:metric',{detail:payload}));
};
event('visit');
document.querySelectorAll('[data-course]').forEach(a=>a.addEventListener('click',()=>event('course_select',a.dataset.course)));
document.querySelectorAll('[data-apply]').forEach(a=>a.addEventListener('click',()=>event('application_start',a.dataset.apply)));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if('IntersectionObserver' in window && !reduced.matches) {
 document.documentElement.classList.add('motion');
 const observer=new IntersectionObserver(entries=>entries.forEach((entry,i)=>{
  if(!entry.isIntersecting)return;
  entry.target.style.setProperty('--delay',Math.min(i,3)*100+'ms');
  entry.target.classList.add('ready');observer.unobserve(entry.target);
 }),{threshold:.15});
 document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
 const progressObserver=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('is-current',entry.isIntersecting)),{rootMargin:'-15% 0px -20% 0px',threshold:.4});
 document.querySelectorAll('[data-flow]').forEach(el=>progressObserver.observe(el));
}
document.querySelectorAll('video').forEach(video=>video.addEventListener('play',()=>document.querySelectorAll('video').forEach(other=>{if(other!==video)other.pause();})));

})();
