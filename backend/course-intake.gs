// Website intake only. Existing Google Form trigger and rows are preserved.
const COURSE_SHEET_ID = '1sWG6cYRfiMtOyHen7HQKeW68dgxOi8X-zYiyn33ktzI';
function courseJson_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function courseText_(v,n) { var s=String(v||'').trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,n);return /^[=+@-]/.test(s)?"'"+s:s; }
function doGet() { return courseJson_({ok:true,service:'matgamsa-course-intake',version:'20261207-phone-text'}); }
function doPost(e) {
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
    var extra=['접수번호','과정코드','처리상태','알림상태','유입페이지'];
    var previous=sheet.getRange(1,16,1,5).getValues()[0];
    for(var i=0;i<5;i++){if(previous[i]&&previous[i]!==extra[i])throw Error('header_conflict');}
    sheet.getRange(1,16,1,5).setValues([extra]);
    var found=sheet.getLastRow()>1?sheet.getRange(2,16,sheet.getLastRow()-1,1).createTextFinder(id).matchEntireCell(true).findNext():null;
    if(found)return courseJson_({ok:true,stored:true,replay:true,submissionId:id,rowNumber:found.getRow(),alertSent:sheet.getRange(found.getRow(),19).getValue()==='발송'});
    var c=courses[d.course], test=id.indexOf('TEST-')===0;
    var values=[new Date(),c[0]+' · 다음 기수 일정 확인',c[0]+' · 교육·실습 8시간 · '+c[1],courseText_(d.name,50),"'"+d.phone,courseText_(d.gender,20),courseText_(d.age,20),courseText_(d.region,80),courseText_(d.introduction,500),courseText_(d.sns_experience,20),courseText_(d.channel_url,300),'일정 안내 후 확인',courseText_(d.motivation,700),'동의합니다',test?'테스트 · 결제 없음':'미결제',id,d.course,test?'TEST':'신규','대기',courseText_(d.origin_page,160)];
    var row=sheet.getLastRow()+1;
    sheet.getRange(row,5).setNumberFormat('@');
    sheet.getRange(row,1,1,20).setValues([values]);
    sheet.getRange(row,1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    SpreadsheetApp.flush();
    if(sheet.getRange(row,16).getValue()!==id)throw Error('readback_failed');
    var sent=false;
    try {
      var headers=sheet.getRange(1,1,1,20).getValues()[0],named={};
      headers.forEach(function(h,i){named[h]=[String(values[i])];});
      onMatgandaFormSubmit({namedValues:named});
      sent=true;sheet.getRange(row,19).setValue('발송');
    } catch(mailError){sheet.getRange(row,19).setValue('알림 확인 필요');}
    SpreadsheetApp.flush();
    return courseJson_({ok:true,stored:true,replay:false,submissionId:id,rowNumber:row,alertSent:sent});
  }catch(err){return courseJson_({ok:false,error:'save_failed'});}
  finally{if(lock)lock.releaseLock();}
}

