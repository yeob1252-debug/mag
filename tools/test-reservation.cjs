const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const cells=[Array(24).fill('')];let mails=0,locked=false;
function range(row,col,n=1,m=1){return {getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>cells[row-1+i]?.[col-1+j]??'')),getValue:()=>cells[row-1]?.[col-1]??'',setValues:a=>{a.forEach((r,i)=>{cells[row-1+i]||=[];r.forEach((x,j)=>cells[row-1+i][col-1+j]=x)});return range(row,col,n,m)},setValue:x=>range(row,col).setValues([[x]]),setNumberFormat:()=>range(row,col,n,m),createTextFinder:id=>({matchEntireCell:()=>({findNext:()=>{let p=cells.findIndex((r,i)=>i>=row-1&&r[col-1]===id);return p<0?null:{getRow:()=>p+1}}})})};}
let columns=20;
const sheet={getRange:range,getLastRow:()=>cells.length,getMaxColumns:()=>columns,insertColumnsAfter:(col,n)=>{for(let i=col;i<col+n;i++)cells[0][i]='Column '+(i+1);columns+=n;}};
const ctx={console,Date,JSON,ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'secret'})},Utilities:{formatDate:()=> '2026-12-11'},LockService:{getScriptLock:()=>({waitLock:()=>{assert.equal(locked,false);locked=true},releaseLock:()=>locked=false})},SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet}),flush:()=>{}},onMatgandaFormSubmit:()=>mails++};vm.createContext(ctx);vm.runInContext(fs.readFileSync('backend/course-intake.gs','utf8'),ctx);
let n=0;function submit(course,phone,test=false,id){const data={submission_id:id||((test?'TEST-':'')+'EDU-'+String(++n).padStart(8,'0')+'-0000-0000-0000-000000000000'),course,name:test?'[TEST] QA':'QA',phone,region:'대구',privacy_consent:true,sns_experience:'없음'};return ctx.courseIntakePost_({postData:{contents:JSON.stringify({action:'courseApplication',token:'secret',data})}});}
for(let i=1;i<=10;i++){let r=submit('matganda','0101111'+String(i).padStart(4,'0'));assert.equal(r.reservationStatus,'사전예약');assert.ok(r.reservationNumber.endsWith(String(i).padStart(3,'0')));}
assert.equal(submit('matganda','01011110011').reservationStatus,'대기접수');
const before=cells.length;assert.equal(submit('matganda','01011110001').replay,true);assert.equal(cells.length,before);
assert.equal(submit('live','01011110001').reservationNumber,'라이브-20261222-001');
assert.equal(submit('live','01000000000',true).reservationStatus,'TEST');
assert.equal(submit('live','01011110002').reservationNumber,'라이브-20261222-002');
cells[1][17]='취소';assert.equal(submit('matganda','01011110012').reservationStatus,'대기접수');
assert.equal(locked,false);console.log(JSON.stringify({passed:true,checks:['10명 사전예약','11번째 대기','동일연락처 중복 제외','과정별 독립 순번','테스트 정원 제외','취소 제외','잠금 해제'],rows:cells.length-1,mails}));
