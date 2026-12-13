(() => {
 'use strict';
 const keys=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
 const storeKey='matgamsa_funnel_session_v2',queuePrefix='mg_funnel_v2:',params=new URLSearchParams(location.search);
 const clean=v=>/^[a-zA-Z0-9_.-]{1,100}$/.test(v||'')?v:'';
 let entry={},memoryQueue={},sending=false;
 try{entry=JSON.parse(sessionStorage.getItem(storeKey)||'{}');}catch(_){}
 // Carry the anonymous visit across application navigation/new tabs when tab storage is unavailable.
 const handoffId=params.get('mg_visit'),handoffAt=Number(params.get('mg_at'));
 if(/^FV-[a-f0-9-]{36}$/i.test(handoffId||'')&&handoffAt> Date.now()-86400000&&handoffAt<=Date.now()+300000){
   entry={session_id:handoffId,started_at:handoffAt,test:params.get('qa')==='1'};
   keys.forEach(k=>{const v=clean(params.get(k));if(v)entry[k]=v;});
 }
 const changed=keys.some(k=>clean(params.get(k))&&clean(params.get(k))!==entry[k]);
 if(!entry.session_id||Date.now()-entry.started_at>86400000||changed){
   entry={session_id:'FV-'+crypto.randomUUID(),started_at:Date.now(),test:false};
   keys.forEach(k=>{const v=clean(params.get(k));if(v)entry[k]=v;});
 }
 entry.test=entry.test===true||params.get('qa')==='1';
 function save(){try{sessionStorage.setItem(storeKey,JSON.stringify(entry));}catch(_){}}
 save();
 function context(){const d={session_id:entry.session_id,started_at:entry.started_at,test:entry.test};keys.forEach(k=>{if(clean(entry[k]))d[k]=entry[k];});return d;}
 function origin(course){const q=new URLSearchParams({course});keys.forEach(k=>{if(clean(entry[k]))q.set(k,entry[k]);});return '/application.html?'+q;}
 function applicationHref(course){return origin(course)+'&mg_visit='+encodeURIComponent(entry.session_id)+'&mg_at='+entry.started_at+(entry.test?'&qa=1':'');}
 function put(k,p){memoryQueue[k]=p;try{localStorage.setItem(k,JSON.stringify(p));}catch(_){}}
 async function flush(){
   if(sending||!navigator.onLine)return;sending=true;
   try{
     try{Object.keys(localStorage).filter(k=>k.startsWith(queuePrefix)).forEach(k=>{try{memoryQueue[k]=JSON.parse(localStorage.getItem(k));}catch(_){}});}catch(_){}
     for(const [k,p] of Object.entries(memoryQueue).slice(0,20)){
       if(!p||Date.now()-p.started_at>7*86400000){delete memoryQueue[k];try{localStorage.removeItem(k);}catch(_){}continue;}
       try{
         const response=await fetch('/api/course-events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p),keepalive:true});
         if(!response.ok)break;
         const ack=await response.json();if(!ack.stored)break;
         delete memoryQueue[k];try{localStorage.removeItem(k);}catch(_){}
       }catch(_){break;}
     }
   }finally{sending=false;}
 }
 function event(name,course,options={}){
   if(options.test===true){entry.test=true;save();}
   const payload={...context(),event:name,course};
   if(name==='reservation_confirmed')payload.submission_id=options.submissionId;
   const key=queuePrefix+entry.session_id+':'+course+':'+name;
   window.courseFunnelEvents ||= [];window.courseFunnelEvents.push(payload);
   put(key,payload);flush();
 }
 window.CourseAttribution={origin,event,context};
 function prepareLink(a){
   if(!a)return;
   const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname!=='/application.html')return;
   const course=u.searchParams.get('course');if(!['matganda','live'].includes(course))return;
   a.href=applicationHref(course);return course;
 }
 document.querySelectorAll('a[href*="application.html"]').forEach(prepareLink);
 // Delegation also covers CTAs inserted after the initial deferred script and keyboard activation.
 ['pointerdown','focusin','click','auxclick'].forEach(type=>document.addEventListener(type,e=>{
   const a=e.target.closest?.('a[href]'),course=prepareLink(a);
   if(course&&(type==='click'||(type==='auxclick'&&e.button===1)))event('application_click',course);
 },true));
 addEventListener('online',flush);document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush();});
 setInterval(flush,15000);
 event(location.pathname.includes('application.html')?'form_view':'landing_view',params.get('course')==='live'||location.pathname.includes('live-course.html')?'live':'matganda');
})();
