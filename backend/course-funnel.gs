// First-party anonymous funnel. No names, phone numbers, IPs or form answers.
var FUNNEL_RAW = '유입_누적기록';
var FUNNEL_DAILY = '맛간다_날짜별';
var FUNNEL_HEADERS = ['저장시각(KST)','첫방문일(KST)','방문ID','단계','과정','소스','매체','캠페인','소재','키워드','테스트','중복키'];
function doPost(e) {
  var b;
  try { b=JSON.parse(e&&e.postData&&e.postData.contents||'{}'); } catch(_) {return courseJson_({ok:false,error:'invalid_json'});}
  if(b.action==='courseFunnel') {
    var secret=PropertiesService.getScriptProperties().getProperty('COURSE_WEBHOOK_SECRET');
    if(!secret||b.token!==secret)return courseJson_({ok:false,error:'unauthorized'});
    try {return courseJson_(saveCourseFunnel_(b.data||{}));}catch(_){return courseJson_({ok:false,error:'funnel_save_failed'});}
  }
  var result=courseIntakePost_(e);
  // Booking success never depends on analytics. Client retries an independently verified completion.
  try {
    var ack=JSON.parse(result.getContent()), d=b.data||{};
    if(ack.ok&&ack.stored&&d.funnel) {
      var f=d.funnel;f.event='reservation_confirmed';f.course=d.course;f.submission_id=d.submission_id;
      saveCourseFunnel_(f);
    }
  } catch(_) {}
  return result;
}
function funnelTab_(book,name,headers) {
  var s=book.getSheetByName(name);
  if(!s) {
    s=book.insertSheet(name);
    s.getRange(1,1,1,headers.length).setValues([headers]).setBackground('#eeeeee').setFontWeight('bold').setWrap(true);
    s.setFrozenRows(1);s.setColumnWidths(1,headers.length,140);s.setRowHeight(1,44);
  }
  var h=s.getRange(1,1,1,headers.length).getValues()[0];
  if(h.join('|')!==headers.join('|'))throw Error('funnel_header_conflict');
  return s;
}
function saveCourseFunnel_(d) {
  var stages=['landing_view','application_click','form_view','form_start','form_error','reservation_confirmed','test_mark'];
  if(stages.indexOf(d.event)<0||['matganda','live'].indexOf(d.course)<0||!/^FV-[a-f0-9-]{36}$/i.test(d.session_id||''))throw Error('invalid_event');
  var at=Number(d.started_at),now=Date.now();
  if(!isFinite(at)||at<now-8*86400000||at>now+300000)throw Error('invalid_time');
  var book=SpreadsheetApp.openById(COURSE_SHEET_ID),test=d.test===true;
  if(d.event==='reservation_confirmed') {
    if(!/^(TEST-)?EDU-[A-F0-9-]{36}$/.test(d.submission_id||''))throw Error('invalid_receipt');
    var intake=book.getSheetByName('Form Responses 1');
    var hit=intake.getRange(2,16,Math.max(1,intake.getLastRow()-1),1).createTextFinder(d.submission_id).matchEntireCell(true).findNext();
    if(!hit)throw Error('receipt_not_stored');
    var saved=intake.getRange(hit.getRow(),16,1,9).getValues()[0];
    if(saved[1]!==d.course||!saved[7])throw Error('receipt_mismatch');
    test=test||saved[2]==='TEST'||String(saved[0]).indexOf('TEST-')===0;
  }
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try {
    var s=funnelTab_(book,FUNNEL_RAW,FUNNEL_HEADERS),key=d.session_id+'|'+d.course+'|'+d.event;
    var found=s.getLastRow()>1?s.getRange(2,12,s.getLastRow()-1,1).createTextFinder(key).matchEntireCell(true).findNext():null;
    if(found) {
      if(test)s.getRange(found.getRow(),11).setValue(true);
    } else {
      function tag(k){return /^[a-zA-Z0-9_.-]{1,100}$/.test(d[k]||'')?d[k]:'';}
      s.appendRow([Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM-dd HH:mm:ss'),Utilities.formatDate(new Date(at),'Asia/Seoul','yyyy-MM-dd'),d.session_id,d.event,d.course,tag('utm_source'),tag('utm_medium'),tag('utm_campaign'),tag('utm_content'),tag('utm_term'),test,key]);
    }
    refreshCourseFunnel_(book,s);
    SpreadsheetApp.flush();
    return {ok:true,stored:true,replay:!!found};
  } finally {lock.releaseLock();}
}
function funnelDateKst_(value) {
  // Sheets may return a Date even when appendRow received an ISO date string.
  if(Object.prototype.toString.call(value)==='[object Date]'&&!isNaN(value.getTime()))
    return Utilities.formatDate(value,'Asia/Seoul','yyyy-MM-dd');
  var text=String(value||'').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(text)?text:'';
}
function refreshCourseFunnel_(book,raw) {
  var rows=raw.getLastRow()>1?raw.getRange(2,1,raw.getLastRow()-1,12).getValues():[], sessions={};
  rows.forEach(function(r){
    var date=funnelDateKst_(r[1]);if(!date)return;
    var key=r[2]+'|'+r[4],v=sessions[key]||(sessions[key]={date:date,course:r[4],source:r[5],medium:r[6],campaign:r[7],test:false,stages:{}});
    v.test=v.test||r[10]===true||r[10]==='TRUE';v.stages[r[3]]=true;
  });
  var days={};
  Object.keys(sessions).forEach(function(k){
    var v=sessions[k];
    if(v.course!=='matganda'||v.test||v.source!=='meta'||v.medium!=='paid_social'||!/^matganda_/.test(v.campaign))return;
    var a=days[v.date]||(days[v.date]=[0,0,0,0,0,0]);
    // Strict same-session funnel; direct form visitors are not fabricated as landing visits.
    if(v.stages.landing_view){a[0]++;if(v.stages.application_click){a[1]++;if(v.stages.form_start){a[2]++;if(v.stages.reservation_confirmed)a[3]++;}}}
    if(v.stages.form_error)a[4]++;
    if(v.stages.reservation_confirmed)a[5]++;
  });
  var headers=['첫방문일(KST)','상세 방문','신청 클릭','입력 시작','접수 완료(순서충족)','방문→클릭 이탈','클릭→입력 이탈','입력→완료 이탈','방문→완료율','오류 경험 방문','확인된 완료 전체'];
  var s=funnelTab_(book,FUNNEL_DAILY,headers),today=Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM-dd');
  if(!days[today])days[today]=[0,0,0,0,0,0];
  var output=Object.keys(days).sort().map(function(date){var a=days[date];return [date,a[0],a[1],a[2],a[3],a[0]-a[1],a[1]-a[2],a[2]-a[3],a[0]?a[3]/a[0]:0,a[4],a[5]];});
  // Only the derived report is rebuilt; raw event rows are never deleted.
  if(s.getLastRow()>1)s.getRange(2,1,s.getLastRow()-1,headers.length).clearContent();
  s.getRange(2,1,output.length,1).setNumberFormat('@');
  s.getRange(2,1,output.length,headers.length).setValues(output);
  s.getRange(2,9,output.length,1).setNumberFormat('0.0%');
  s.getRange(1,1).setNote('한국시간 첫 방문일 기준 · 익명 방문ID별 단계 중복 제거 · meta/paid_social/matganda_ 캠페인만 · 테스트 방문 전체 제외 · 24시간 방문 세션 · 이탈은 다음 단계 미도달(이후 진행 시 갱신) · 실제 인원/결제 수와 다름 · 2026-12-12 연결 이후 수집 · 차단/오프라인 영구 종료는 누락 가능');
}
