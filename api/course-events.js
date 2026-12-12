// Non-identifying operational funnel events; not Meta Lead/Purchase events.
const events=new Set(['landing_view','application_click','form_view','form_start','form_error','reservation_confirmed']);
export default function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 const host=String(req.headers['x-forwarded-host']||req.headers.host||'').split(',')[0].trim();
 try{if(!req.headers.origin||new URL(req.headers.origin).host!==host){res.statusCode=403;return res.end();}}catch(_){res.statusCode=403;return res.end();}
 if(req.method!=='POST'){res.statusCode=405;return res.end();}
 let b;try{b=typeof req.body==='string'?JSON.parse(req.body):req.body;}catch(_){res.statusCode=400;return res.end();}
 if(!b||!events.has(b.event)||!['matganda','live'].includes(b.course)){res.statusCode=400;return res.end();}
 const data={event:b.event,course:b.course,test:b.test===true};
 for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'])if(/^[a-zA-Z0-9_.-]{1,100}$/.test(b[k]||''))data[k]=b[k];
 console.info('COURSE_FUNNEL',JSON.stringify(data));
 res.statusCode=204;res.end();
}
