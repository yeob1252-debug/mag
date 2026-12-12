// Website intake only. Existing Google Form trigger and rows are preserved.
const COURSE_SHEET_ID = '1sWG6cYRfiMtOyHen7HQKeW68dgxOi8X-zYiyn33ktzI';
function courseJson_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function courseText_(v,n) { var s=String(v||'').trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,n);return /^[=+@-]/.test(s)?"'"+s:s; }
function doGet() { return courseJson_({ok:true,service:'matgamsa-course-intake',version:'20261211-reservation'}); }
function courseIntakePost_(e) {
  var lock;
  try {
    var b=JSON.parse(e&&e.postData&&e.postData.contents||'{}');
    var secret=PropertiesService.getScriptProperties().getProperty('COURSE_WEBHOOK_SECRET');
    if(!secret||b.token!==secret||b.action!=='courseApplication')return courseJson_({ok:false,error:'unauthorized'});
    var d=b.data||{}, id=String(d.submission_id||'');
    var courses={matganda:['맛간다챌린지','100,000원'],live:['WHYBE 라이브 원데이','150,000원']};
    if(!/^(TEST-)?EDU-[A-F0-9-]{36}$/.test(id)||!courses[d.course]||!d.name||!/^01[016789]\d{7,8}$/.test(d.phone)||d.privacy_consent!==true||!d.region)return courseJson_({ok:false,error:'invalid_fields'});
    lock=LockService.getScriptLock();lock.waitLock(10000);
    var sheet=SpreadsheetApp.openById(COURSE_SHEET_ID).getSheetByName('Form Responses 1');
    if(!sheet)throw Error('sheet_missing');
    if(sheet.getMaxColumns()<24)sheet.insertColumnsAfter(sheet.getMaxColumns(),24-sheet.getMaxColumns());
    var extra=['접수번호','과정코드','처리상태','알림상태','유입페이지'];
    var previous=sheet.getRange(1,16,1,5).getValues()[0];
    for(var i=0;i<5;i++){if(previous[i]&&previous[i]!==extra[i])throw Error('header_conflict');}
    sheet.getRange(1,16,1,5).setValues([extra]);
    var added=['교육일','기수키','예약번호','접수순번'];
    var old=sheet.getRange(1,21,1,4).getValues()[0];
    added.forEach(function(h,i){if(old[i]&&old[i]!==h&&old[i]!=='Column '+(21+i))throw Error('reservation_header_conflict');});
    sheet.getRange(1,21,1,4).setValues([added]);
    var date=d.course==='live'?'2026-12-22':'2026-12-21', cohort=d.course+'-'+date;
    var test=id.indexOf('TEST-')===0;
    if(Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM-dd')>date)return courseJson_({ok:false,error:'cohort_closed'});
    var rows=sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,24).getValues():[];
    var found=sheet.getLastRow()>1?sheet.getRange(2,16,sheet.getLastRow()-1,1).createTextFinder(id).matchEntireCell(true).findNext():null;
    var duplicate=rows.findIndex(function(r){return !test&&r[21]===cohort&&String(r[4]).replace(/[^0-9]/g,'')===d.phone&&r[17]!=='TEST'&&r[17]!=='취소';});
    var existing=found?found.getRow():(duplicate>=0?duplicate+2:0);
    if(existing){
      var saved=sheet.getRange(existing,1,1,24).getValues()[0];
      return courseJson_({ok:true,stored:true,replay:true,submissionId:id,rowNumber:existing,alertSent:saved[18]==='발송',reservationNumber:saved[22],reservationStatus:saved[17],courseDate:date});
    }
    var active=rows.filter(function(r){return r[21]===cohort&&['사전예약','결제안내','수강확정'].indexOf(r[17])>=0;}).length;
    var sequence=test?0:rows.reduce(function(n,r){return r[21]===cohort&&r[17]!=='TEST'?Math.max(n,Number(r[23])||0):n;},0)+1;
    var hasWaitlist=rows.some(function(r){return r[21]===cohort&&r[17]==='대기접수';});
    var state=test?'TEST':active>=10||hasWaitlist?'대기접수':'사전예약';
    var receipt=(test?'TEST-':'')+(d.course==='live'?'라이브':'맛간다')+'-'+date.replace(/-/g,'')+'-'+(test?id.slice(-8):('000'+sequence).slice(-3));
    var c=courses[d.course];
    var values=[new Date(),c[0]+' · 다음 기수 일정 확인',c[0]+' · 교육·실습 8시간 · '+c[1],courseText_(d.name,50),"'"+d.phone,courseText_(d.gender,20),courseText_(d.age,20),courseText_(d.region,80),courseText_(d.introduction,500),courseText_(d.sns_experience,20),courseText_(d.channel_url,300),'일정 안내 후 확인',courseText_(d.motivation,700),'동의합니다',test?'테스트 · 결제 없음':'미결제',id,d.course,test?'TEST':'신규','대기',courseText_(d.origin_page,160)];
    values[1]=c[0]+' · '+date;
    values[11]='10명 모집 후 문자 결제 안내 · 결제 확인 후 수강 확정';
    values[17]=state;
    values=values.concat([date,cohort,receipt,sequence]);
    var row=sheet.getLastRow()+1;
    sheet.getRange(row,5).setNumberFormat('@');
    sheet.getRange(row,1,1,24).setValues([values]);
    sheet.getRange(row,1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    SpreadsheetApp.flush();
    if(sheet.getRange(row,16).getValue()!==id)throw Error('readback_failed');
    var sent=false;
    try {
      var headers=sheet.getRange(1,1,1,24).getValues()[0],named={};
      headers.forEach(function(h,i){named[h]=[String(values[i])];});
      named['모집현황']=[test?'테스트 · 정원 제외':String(Math.min(active+(state==='사전예약'?1:0),10))+'/10명'];
      onMatgandaFormSubmit({namedValues:named});
      sent=true;sheet.getRange(row,19).setValue('발송');
    } catch(mailError){sheet.getRange(row,19).setValue('알림 확인 필요');}
    SpreadsheetApp.flush();
    return courseJson_({ok:true,stored:true,replay:false,submissionId:id,rowNumber:row,alertSent:sent,reservationNumber:receipt,reservationStatus:state,courseDate:date});
  }catch(err){return courseJson_({ok:false,error:'save_failed'});}
  finally{if(lock)lock.releaseLock();}
}

