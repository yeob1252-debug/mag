const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Sheet {
 constructor(){this.cells=[];}
 getLastRow(){let n=this.cells.length;while(n&&this.cells[n-1].every(v=>v===''))n--;return n;}
 getRange(r,c,n=1,m=1){const s=this;const api={
 getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>s.cells[r-1+i]?.[c-1+j]??'')),
 setValues:a=>{a.forEach((row,i)=>{s.cells[r-1+i]||=[];row.forEach((v,j)=>s.cells[r-1+i][c-1+j]=v)});return api;},
 setValue:v=>api.setValues([[v]]),
 clearContent:()=>api.setValues(Array.from({length:n},()=>Array(m).fill(''))),
 createTextFinder:id=>({matchEntireCell:()=>({findNext:()=>{const i=s.cells.findIndex((row,i)=>i>=r-1&&i<r-1+n&&row[c-1]===id);return i<0?null:{getRow:()=>i+1};}})})
 };['setBackground','setFontWeight','setWrap','setNumberFormat','setNote'].forEach(k=>api[k]=()=>api);return api;}
 appendRow(row){this.cells.push(row);}
 setFrozenRows(){} setColumnWidths(){} setRowHeight(){}
}
const sheets={},book={getSheetByName:n=>sheets[n],insertSheet:n=>sheets[n]=new Sheet()};
let lock=false;
const ctx={console,Date,JSON,COURSE_SHEET_ID:'test',SpreadsheetApp:{openById:()=>book,flush(){}},Utilities:{formatDate:(d,z,f)=>new Date(+d+9*3600000).toISOString().slice(0,f==='yyyy-MM-dd'?10:19).replace('T',' ')},LockService:{getScriptLock:()=>({waitLock:()=>{assert.equal(lock,false);lock=true},releaseLock:()=>lock=false})}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('backend/course-funnel.gs','utf8'),ctx);
const base={session_id:'FV-00000000-0000-0000-0000-000000000001',started_at:Date.now(),course:'matganda',utm_source:'meta',utm_medium:'paid_social',utm_campaign:'matganda_daegu_20261221',test:false};
const send=(event,opts={})=>ctx.saveCourseFunnel_({...base,event,...opts});
send('landing_view');send('landing_view');send('application_click');send('form_start');
assert.equal(sheets['유입_누적기록'].cells.length,4,'retry deduplicated');
assert.deepEqual(Array.from(sheets['맛간다_날짜별'].cells[1].slice(1,8)),[1,1,1,0,0,0,1]);
const intake=book.insertSheet('Form Responses 1');intake.cells=[Array(24).fill(''),Array(24).fill('')];
intake.cells[1][15]='EDU-00000000-0000-0000-0000-000000000000';intake.cells[1][16]='matganda';intake.cells[1][17]='사전예약';intake.cells[1][22]='맛간다-001';
assert.throws(()=>send('reservation_confirmed',{submission_id:'EDU-00000000-0000-0000-0000-000000000099'}));
send('reservation_confirmed',{submission_id:intake.cells[1][15]});
assert.equal(sheets['맛간다_날짜별'].cells[1][4],1);
send('test_mark',{test:true});
assert.deepEqual(Array.from(sheets['맛간다_날짜별'].cells[1].slice(1,8)),[0,0,0,0,0,0,0],'whole test session excluded');
send('landing_view',{session_id:base.session_id.replace(/1$/,'2'),utm_source:'direct'});
assert.equal(sheets['맛간다_날짜별'].cells[1][1],0,'non-ad excluded');
send('landing_view',{session_id:base.session_id.replace(/1$/,'3'),started_at:Date.now()-86400000});
assert.equal(sheets['맛간다_날짜별'].cells.length,3,'daily cohorts retained');
assert.equal(lock,false);
// Match native Sheets automatic date conversion, including mixed string/Date rows.
const raw=sheets['유입_누적기록'];
raw.cells.slice(1).forEach((r,i)=>{if(i%2===0)r[1]=new Date(r[1]+'T00:00:00+09:00');});
ctx.refreshCourseFunnel_(book,raw);
const daily=sheets['맛간다_날짜별'].cells.slice(1).filter(r=>r[0]);
assert.equal(daily.length,2,'same KST date is one row, not Date.toString plus ISO');
daily.forEach(r=>assert.match(r[0],/^\d{4}-\d{2}-\d{2}$/));
assert.equal(ctx.funnelDateKst_(new Date('2026-12-12T15:05:00Z')),'2026-12-13','KST midnight boundary');
console.log('PASS: durable rows, stage dedup, cohort date, drop-offs, whole-session test exclusion, ad-only filter, receipt verification, booking untouched');
