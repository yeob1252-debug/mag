const PROPERTY_KEY = 'MATGANDA_NOTIFICATION_RECIPIENT';

// Existing form trigger and sheet headers stay unchanged; only email presentation changes.
function onMatgandaFormSubmit(e) {
  const recipient = PropertiesService.getScriptProperties().getProperty(PROPERTY_KEY);
  if (!recipient) throw new Error('MATGANDA_NOTIFICATION_RECIPIENT_MISSING');
  if (!e || !e.namedValues) throw new Error('MATGANDA_FORM_EVENT_REQUIRED');
  const message = buildCourseNotification_(e.namedValues);
  MailApp.sendEmail({to: recipient, subject: message.subject, body: message.body});
  console.log(JSON.stringify({status: 'MAILAPP_SEND_CALLED', subject: message.subject}));
}

function buildCourseNotification_(values) {
  const get = function(keys) { return firstValue_(values, keys); };
  const applicant = get(['성함', '이름']) || '신청자';
  const cohort = get(['신청 기수']);
  const option = get(['신청 옵션']);
  const code = get(['과정코드']);
  const live = code === 'live' || (!code && /라이브/.test(cohort + ' ' + option));
  const course = live ? '라이브 원데이' : '맛간다챌린지';
  const receipt = get(['접수번호']);
  const test = /^TEST-/.test(receipt) || /^\[TEST\]/.test(applicant);
  const phone = get(['연락처(문자/카카오톡)', '연락처']).replace(/^'/, '');
  const fields = [
    ['접수번호', get(['예약번호']) || receipt], ['내부 접수 ID', receipt], ['신청 과정', course],
    ['교육일', get(['교육일'])], ['예약 상태', get(['처리상태'])], ['모집현황', get(['모집현황'])],
    ['교육 형태', '오프라인 원데이 · 교육·실습 8시간 (식사·휴식 별도)'],
    ['신청 옵션', option], ['성함', applicant], ['문자 안내 연락처', phone],
    ['거주 지역', get(['거주 지역'])], ['SNS 운영 경험', get(['SNS 운영 경험'])],
    ['운영 중인 채널', get(['운영 중인 SNS 채널 링크 (있는 경우)'])],
    ['배우고 싶은 것·참여 가능한 요일', get(['간단한 지원 동기 (선택)'])],
    ['개인정보 수집·이용 동의', get(['개인정보 수집·이용 동의'])],
    ['접수 구분', test ? '운영 테스트 · 문자 발송/정원 집계 제외 · 결제 없음' : '사전예약/대기 접수 · 결제 및 수강 미확정']
  ];
  const body = fields.filter(function(row) { return row[1]; })
    .map(function(row) { return row[0] + ': ' + row[1]; }).join('\n') +
    '\n\n[후속 안내]\n' +
    '교육 전: 과정별 10명 모집 후 문자로 결제를 안내합니다. 결제 확인 후 수강 확정됩니다. 대기자는 빈자리 발생 시 접수 순서대로 안내합니다. 문자 자동 발송은 하지 않습니다.\n' +
    '10/10명이면 운영자가 개강 조건과 신청자를 확인하고 결제 안내 문자를 발송하세요. 테스트는 모집 및 문자 대상에서 제외합니다.\n' +
    '교육 후: 현장에서 해당 과정의 오픈채팅 입장을 안내합니다.\n' +
    '4주 피드백: 교육 후 4주 동안 주 1회 질문 취합과 결과물 피드백 1회를 제공합니다. 운영 요일은 기수별 안내합니다.\n' +
    '4주 이후: 공지·활동 공유 중심의 커뮤니티를 계속 이용할 수 있으며, 정기·개별 피드백은 포함되지 않습니다.';
  return {subject: '[' + course + ' 사전예약] ' + (get(['예약번호']) || receipt) + ' · ' + applicant, body: body};
}

function firstValue_(values, keys) {
  for (let i = 0; i < keys.length; i += 1) {
    const current = values[keys[i]];
    if (current && current.length) return String(current[0]);
  }
  return '';
}

function verifyMatgandaNotificationSetup() {
  onMatgandaFormSubmit({namedValues: {
    '성함': ['[TEST] MATGANDA-NOTIFICATION'],
    '연락처(문자/카카오톡)': ['01000000000'],
    '과정코드': ['matganda'],
    '간단한 지원 동기 (선택)': ['운영 테스트 · 실제 신청 아님']
  }});
}
