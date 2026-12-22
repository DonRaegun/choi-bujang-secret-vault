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

export function createStudentView() {
  return {
    renderIdentity,
    renderDecision() { return '학생 구현 대기: 서버의 판정과 이유를 연결하세요.'; },
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
