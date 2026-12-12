// Durable first-party analytics; no Meta settings, pixels, names, phone or IP storage.
const events=new Set(['landing_view','application_click','form_view','form_start','form_error','reservation_confirmed','test_mark']);
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
 const reply=(status,value)=>{res.statusCode=status;res.end(JSON.stringify(value));};
 const host=String(req.headers['x-forwarded-host']||req.headers.host||'').split(',')[0].trim();
 try{if(!req.headers.origin||new URL(req.headers.origin).host!==host)return reply(403,{ok:false});}catch(_){return reply(403,{ok:false});}
 if(req.method!=='POST')return reply(405,{ok:false});
 let b;try{b=typeof req.body==='string'?JSON.parse(req.body):req.body;}catch(_){return reply(400,{ok:false});}
 if(!b||JSON.stringify(b).length>4000||!events.has(b.event)||!['matganda','live'].includes(b.course)||!/^FV-[a-f0-9-]{36}$/i.test(b.session_id||''))return reply(400,{ok:false});
 const at=Number(b.started_at);if(!Number.isFinite(at)||at<Date.now()-8*86400000||at>Date.now()+300000)return reply(400,{ok:false});
 const data={event:b.event,course:b.course,test:b.test===true,session_id:b.session_id,started_at:at};
 for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'])if(/^[a-zA-Z0-9_.-]{1,100}$/.test(b[k]||''))data[k]=b[k];
 if(b.event==='reservation_confirmed'){
   if(!/^(TEST-)?EDU-[A-F0-9-]{36}$/.test(b.submission_id||''))return reply(400,{ok:false});
   data.submission_id=b.submission_id;
 }
 if(!process.env.COURSE_WEBHOOK_URL||!process.env.COURSE_WEBHOOK_SECRET)return reply(503,{ok:false});
 try{
   const response=await fetch(process.env.COURSE_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'courseFunnel',token:process.env.COURSE_WEBHOOK_SECRET,data}),signal:AbortSignal.timeout(25000)});
   const result=await response.json();if(!response.ok||!result.ok||!result.stored)throw Error('not_stored');
   return reply(200,{ok:true,stored:true,replay:!!result.replay});
 }catch(_){return reply(503,{ok:false,error:'storage_retry'});}
}
