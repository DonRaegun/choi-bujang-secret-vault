// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.

// ---------- 13단계: 로그인 사용자·기기·세션 ----------
const DEVICE_STATUS = { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족', unknown: '확인 불가' };
const SESSION_STATUS = { active: '활성', expired: '만료', revoked: '철회됨', unknown: '확인 불가' };
const MODE_NOTE = { demo: '예제 자료', disconnected: '연결 없음', unknown: '확인 불가' };
const statusText = (map, value) => (Object.hasOwn(map, value ?? '') ? map[value] : '확인 불가');
// 서버가 주지 않은 값을 정상값으로 채우지 않습니다.
const textOf = (value) => (typeof value === 'string' && value.trim() ? value : '확인 불가');

function renderIdentity({ me, devices, sessions } = {}) {
  const line = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  // 호출할 때마다 새 요소를 만듭니다. 이전 사용자 값은 어디에도 보관하지 않습니다.
  const section = (title, result, renderOk) => {
    const box = document.createElement('section');
    box.append(line('h3', title));
    if (Object.hasOwn(MODE_NOTE, result?.mode ?? '')) box.append(line('p', `자료 상태: ${MODE_NOTE[result.mode]}`));
    if (result?.status === 'loading') box.append(line('p', '불러오는 중'));
    else if (result?.status === 'error') box.append(line('p', `연결 실패: ${textOf(result.error?.message)}`));
    else if (result?.status === 'ok' && result.data) box.append(...renderOk(result.data));
    else box.append(line('p', '확인 불가'));
    return box;
  };
  const deviceLine = (d) => line('p', `${d?.status === 'compliant' ? '' : '[주의] '}기기: ${textOf(d?.label)} (${textOf(d?.id)}) · ${statusText(DEVICE_STATUS, d?.status)}`);
  const sessionLine = (s) => line('p', `${s?.status === 'active' ? '' : '[주의] '}세션: ${textOf(s?.id)} · ${statusText(SESSION_STATUS, s?.status)}`);
  const list = (data, render, empty) => (!Array.isArray(data) ? [line('p', '확인 불가')]
    : data.length ? data.map(render) : [line('p', empty)]);

  const root = document.createElement('div');
  root.append(
    section('현재 로그인', me, (data) => [
      line('p', `사용자: ${textOf(data.user?.label)} (${textOf(data.user?.id)})`),
      deviceLine(data.device), sessionLine(data.session)]),
    section('내 기기', devices, (data) => list(data, deviceLine, '등록된 기기가 없습니다')),
    section('내 세션', sessions, (data) => list(data, sessionLine, '표시할 세션이 없습니다')),
  );
  return root;
}

// ---------- 14단계: 업무 앱 접속 판정 ----------
// 서버 판정 네 가지만 인정합니다. 그 밖의 값은 모두 확인 불가(unknown)로 표시합니다.
const DECISION_TEXT = {
  allow: ['허용(allow)', '서버가 이 접속 요청을 허용했습니다. 업무 앱이 실제로 열렸는지는 따로 확인해야 합니다.'],
  deny: ['거부(deny)', '서버가 이 접속 요청을 거부했습니다.'],
  challenge: ['추가 확인 필요(challenge)', '추가 확인이 필요합니다. 이 앱은 확인 절차를 대신하지 않으며, 아직 인증이 끝난 상태가 아닙니다.'],
  unknown: ['확인 불가(unknown)', '서버 판정을 확인할 수 없습니다. 접속이 허용된 상태가 아닙니다.'],
};

// 시각은 한국 시각과 서버가 준 원래 값을 함께 적습니다. 읽을 수 없으면 추측하지 않습니다.
function timeText(value) {
  const time = typeof value === 'string' && value ? new Date(value) : null;
  if (!time || Number.isNaN(time.getTime())) return '확인 불가';
  return `${time.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', hour12: false })} (한국 시각, 원래 값 ${value})`;
}

function renderDecision({ status, mode, data, error, appId } = {}) {
  const root = document.createElement('div');
  const line = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    root.append(node);
  };
  if (Object.hasOwn(MODE_NOTE, mode ?? '')) line('p', `자료 상태: ${MODE_NOTE[mode]}`);
  if (status === 'idle') {
    line('p', '앱을 골라 접속을 요청하세요');
    return root;
  }
  line('p', `요청한 앱: ${textOf(appId ?? data?.appId)}`);
  if (status === 'loading') {
    line('p', '판정 확인 중');
  } else if (status === 'error') {
    line('h3', `요청 실패: ${textOf(error?.message)}`);
    line('p', '서버의 판정을 받지 못했습니다. 이것은 거부 판정이 아니며, 접속이 허용된 것도 아닙니다.');
    line('p', '필요하면 앱 버튼을 직접 눌러 다시 요청하세요.');
  } else {
    const known = status === 'ok' && Object.hasOwn(DECISION_TEXT, data?.decision ?? '');
    const [label, note] = DECISION_TEXT[known ? data.decision : 'unknown'];
    line('h3', `판정: ${label}`);
    line('p', note);
    line('p', `이유: ${textOf(data?.reason)}`);
    line('p', `판정 시각: ${timeText(data?.checkedAt)}`);
  }
  return root;
}

export function createStudentView() {
  return {
    renderIdentity,
    renderDecision,
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
