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

// ---------- 15단계: 내 접속 기록과 저장된 XDR 경보 ----------
const KIND_TEXT = { access: '접속 기록(access)', xdr: 'XDR 경보(xdr)' };
const ACCESS_TEXT = { allowed: '허용됨(allowed)', denied: '거부됨(denied)', unknown: '확인 불가(unknown)' };
const NO_APP = '(앱 ID 없음)'; // 앱 ID가 비어 있는 옛 기록을 고르는 선택값

// 원래 값과 한국어 설명을 함께 적습니다. 목록에 없는 값은 정상으로 바꾸지 않습니다.
const rawText = (map, value) => (Object.hasOwn(map, value ?? '') ? `${map[value]}(${value})` : '확인 불가(unknown)');
const kindText = (kind) => (Object.hasOwn(KIND_TEXT, kind ?? '') ? KIND_TEXT[kind] : '종류 확인 불가');
const accessText = (value) => (Object.hasOwn(ACCESS_TEXT, value ?? '') ? ACCESS_TEXT[value] : ACCESS_TEXT.unknown);
const appText = (appId) => (typeof appId === 'string' && appId ? appId : '앱을 확인할 수 없음');
const timeOf = (event) => {
  const time = Date.parse(event?.at);
  return Number.isNaN(time) ? -Infinity : time;
};

function renderEventDetail(event) {
  const detail = document.createElement('div');
  detail.setAttribute('data-student-event-detail', event.id);
  const add = (parent, tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
  };
  const entries = (title, items) => {
    add(detail, 'h4', title);
    if (!Array.isArray(items) || !items.length) return add(detail, 'p', '없음');
    const list = document.createElement('ul');
    for (const item of items) add(list, 'li', `${textOf(item?.id)}: ${textOf(item?.text)}`);
    detail.append(list);
  };
  add(detail, 'p', `사건 ID: ${event.id}`);
  add(detail, 'p', `앱: ${appText(event.appId)}`);
  entries('근거', event.evidence);
  entries('규칙', event.rules);
  add(detail, 'h4', '상태');
  add(detail, 'p', `접속: ${accessText(event.state?.access)}`);
  add(detail, 'p', `세션: ${rawText(SESSION_STATUS, event.state?.session)}`);
  add(detail, 'p', `기기: ${rawText(DEVICE_STATUS, event.state?.device)}`);
  return detail;
}

// 호출할 때마다 목록·걸러 보기·상세를 새로 만듭니다. 이전 기록은 보관하지 않습니다.
function renderEvents({ status, mode, data, error } = {}) {
  const root = document.createElement('div');
  const line = (parent, tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  if (Object.hasOwn(MODE_NOTE, mode ?? '')) line(root, 'p', `자료 상태: ${MODE_NOTE[mode]}`);
  if (status === 'loading') {
    line(root, 'p', '기록을 불러오는 중');
    return root;
  }
  if (status !== 'ok' || !Array.isArray(data)) {
    line(root, 'p', `기록을 불러오지 못했습니다: ${textOf(error?.message)}`);
    if (error?.code === 'CONTRACT_MISMATCH') line(root, 'p', '확인 불가: 받은 기록의 형식이 맞지 않아 표시하지 않습니다.');
    line(root, 'p', '기록이 없다는 뜻이 아닙니다. 기록이 있는지 아직 확인하지 못했습니다.');
    return root;
  }
  if (!data.length) {
    line(root, 'p', '표시할 기록이 없습니다');
    return root;
  }

  const events = [...data].sort((a, b) => (timeOf(b) > timeOf(a) ? 1 : timeOf(b) < timeOf(a) ? -1 : 0));
  const filters = document.createElement('div');
  const select = (name, options) => {
    const label = line(filters, 'label', `${name} `);
    const box = document.createElement('select');
    box.setAttribute('aria-label', name);
    for (const [value, text] of [['all', '전체'], ...options]) {
      const option = line(box, 'option', text);
      option.value = value;
    }
    box.addEventListener('change', () => draw());
    label.append(box);
    return box;
  };
  const appIds = [...new Set(events.map((event) => event.appId || NO_APP))].sort();
  const kindBox = select('기록 종류', Object.entries(KIND_TEXT));
  const appBox = select('업무 앱', appIds.map((id) => [id, id === NO_APP ? appText(null) : id]));
  const accessBox = select('접속 상태', Object.entries(ACCESS_TEXT));
  const count = document.createElement('p');
  count.setAttribute('role', 'status');
  const list = document.createElement('ol');
  root.append(filters, count, list);

  const row = (event) => {
    const item = document.createElement('li');
    item.setAttribute('data-student-event-id', event.id);
    line(item, 'p', textOf(event.summary));
    line(item, 'p', `사건 ID: ${event.id} · 종류: ${kindText(event.kind)} · 앱: ${appText(event.appId)}`);
    line(item, 'p', `시각: ${timeText(event.at)}`);
    const button = line(item, 'button', `${event.id} 상세`);
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    let detail = null;
    button.addEventListener('click', () => {
      if (detail) {
        detail.remove();
        detail = null;
      } else {
        detail = renderEventDetail(event);
        item.append(detail);
      }
      button.setAttribute('aria-expanded', String(Boolean(detail)));
    });
    return item;
  };
  // 서버에 다시 묻지 않고, 받은 배열 안에서만 거릅니다.
  function draw() {
    const shown = events.filter((event) => (kindBox.value === 'all' || event.kind === kindBox.value)
      && (appBox.value === 'all' || (event.appId || NO_APP) === appBox.value)
      && (accessBox.value === 'all' || (event.state?.access ?? 'unknown') === accessBox.value));
    count.textContent = shown.length ? `받은 기록 ${events.length}건 중 ${shown.length}건 표시` : '선택한 조건에 맞는 기록이 없습니다. 조건을 바꿔 보세요.';
    list.replaceChildren(...shown.map(row));
  }
  draw();
  return root;
}

export function createStudentView() {
  return {
    renderIdentity,
    renderDecision,
    renderEvents,
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
