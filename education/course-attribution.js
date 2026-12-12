(() => {
 'use strict';
 const keys=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
 const key='matgamsa_course_attribution_v1', params=new URLSearchParams(location.search);
 const clean=v=>/^[a-zA-Z0-9_.-]{1,100}$/.test(v||'')?v:'';
 let entry={};
 try { const stored=JSON.parse(sessionStorage.getItem(key)||'{}'); if(Date.now()-stored.at<86400000)entry=stored; } catch(_){}
 if(keys.some(k=>clean(params.get(k)))) {
  entry={at:Date.now(),landing:location.pathname};
  keys.forEach(k=>{const v=clean(params.get(k));if(v)entry[k]=v;});
  try{sessionStorage.setItem(key,JSON.stringify(entry));}catch(_){}
 }
 function origin(course){
  const q=new URLSearchParams({course});
  keys.forEach(k=>{if(clean(entry[k]))q.set(k,entry[k]);});
  return '/application.html?'+q.toString();
 }
 function event(name,course,options={}){
  const payload={event:name,course,test:params.get('qa')==='1'||options.test===true};
  keys.forEach(k=>{if(clean(entry[k]))payload[k]=entry[k];});
  // First-party operational counts only. Never send name, phone or form values.
  window.courseFunnelEvents ||= [];window.courseFunnelEvents.push(payload);
  fetch('/api/course-events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});
 }
 window.CourseAttribution={origin,event};
 function links(){document.querySelectorAll('a[href*="application.html"]').forEach(a=>{
  const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;
  const course=u.searchParams.get('course');if(!['matganda','live'].includes(course))return;
  a.href=origin(course);if(params.get('qa')==='1')a.href+='&qa=1';
  a.addEventListener('click',()=>event('application_click',course));
 });}
 links();
 event(location.pathname.includes('application.html')?'form_view':'landing_view',params.get('course')==='live'?'live':'matganda');
})();
