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
  // 16단계: 연결되지 않은 조치는 비활성 버튼과 안내만 둡니다. 클릭 동작도 요청도 없습니다.
  const actions = Array.isArray(event.supportedActions) ? event.supportedActions.filter((action) => typeof action === 'string' && action) : [];
  if (actions.length) {
    add(detail, 'h4', '조치');
    for (const action of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = true;
      button.textContent = `${action} 미지원`;
      detail.append(button);
    }
    add(detail, 'p', '아직 지원하지 않는 조치입니다. 조치 실행 연결은 준비 중이며, 아무 요청도 보내지 않았습니다.');
  }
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

// ---------- 16단계: 기기·세션·알림·도움정보 ----------
const RESOURCE_TEXT = {
  me: '로그인 정보', apps: '업무 앱 목록', access: '접속 판정', events: '보안 기록',
  devices: '기기 목록', sessions: '세션', diagnostics: '도움정보',
};
const RETRY_TEXT = '다시 시도는 위쪽 다시 불러오기 버튼을 직접 누르세요. 자동으로 다시 요청하지 않습니다.';

// 도움정보에서 정해 둔 항목만 꺼냅니다. 목록에 없는 값(열쇠·토큰 등)은 표시하지도 복사하지도 않습니다.
function safeDiagnostics(data) {
  return [
    ['requestId', data?.requestId], ['component', data?.component], ['version', data?.version],
    ['checkedAt', data?.checkedAt], ['engine.mode', data?.engine?.mode], ['engine.code', data?.engine?.code],
  ].map(([name, value]) => `${name}: ${textOf(value)}`);
}

// 상태가 바뀔 때마다 새로 그립니다. 다시 불러와 성공하면 이전 실패 안내는 남지 않습니다.
function renderStatus({ devices, sessions, notifications, diagnostics, mode } = {}) {
  const root = document.createElement('div');
  const line = (parent, tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  const section = (title) => {
    const box = document.createElement('section');
    line(box, 'h3', title);
    root.append(box);
    return box;
  };
  const failure = (box, name, error, retry) => {
    const timeout = error?.code === 'TIMEOUT';
    line(box, 'p', `${name} 불러오지 못했습니다${timeout ? '(시간 초과)' : ''}: ${textOf(error?.message)}`);
    line(box, 'p', retry);
  };
  const resource = (title, name, result, empty, itemText, note) => {
    const box = section(title);
    if (note) line(box, 'p', note);
    if (result?.status === 'loading') line(box, 'p', `${name} 불러오는 중`);
    else if (result?.status === 'error') failure(box, name, result.error, RETRY_TEXT);
    else if (result?.status !== 'ok' || !Array.isArray(result.data)) line(box, 'p', `${name} 확인할 수 없습니다(확인 불가). ${RETRY_TEXT}`);
    else if (!result.data.length) line(box, 'p', empty);
    else {
      const list = document.createElement('ul');
      for (const item of result.data) line(list, 'li', itemText(item));
      box.append(list);
    }
  };

  if (Object.hasOwn(MODE_NOTE, mode ?? '')) line(root, 'p', `자료 상태: ${MODE_NOTE[mode]}`);
  resource('기기', '기기 목록을', devices, '등록된 기기가 없습니다',
    (d) => `${d?.status === 'compliant' ? '' : '[주의] '}${textOf(d?.label)} · ${rawText(DEVICE_STATUS, d?.status)}`);
  resource('세션', '세션을', sessions, '현재 연결이 없습니다',
    (s) => `${s?.status === 'active' ? '' : '[주의] '}${textOf(s?.id)} · ${rawText(SESSION_STATUS, s?.status)}`,
    '지금 확인된 연결 하나만 표시합니다.');

  const alerts = section('알림');
  if (!Array.isArray(notifications)) line(alerts, 'p', '알림을 확인할 수 없습니다(확인 불가)');
  else if (!notifications.length) {
    // 아직 불러오는 중이거나 실패했을 때 '알림 없음'을 정상 확인처럼 보이지 않게 합니다.
    const settled = devices?.status === 'ok' && sessions?.status === 'ok';
    line(alerts, 'p', settled ? '주의할 알림이 없습니다' : '자료를 모두 확인하기 전이라 알림 여부를 아직 알 수 없습니다');
  } else {
    const list = document.createElement('ul');
    for (const item of notifications) {
      const name = Object.hasOwn(RESOURCE_TEXT, item?.resource ?? '') ? `${RESOURCE_TEXT[item.resource]}(${item.resource})` : textOf(item?.resource);
      line(list, 'li', `${name} · 코드 ${textOf(item?.code)} · ${item?.code === 'TIMEOUT' ? '시간 초과: ' : ''}${textOf(item?.message)}`);
    }
    alerts.append(list);
  }

  const help = section('도움정보');
  const ready = diagnostics?.status === 'ok' && Boolean(diagnostics.data);
  const lines = ready ? safeDiagnostics(diagnostics.data) : [];
  if (ready) for (const text of lines) line(help, 'p', text);
  else if (diagnostics?.status === 'loading') line(help, 'p', '도움정보를 불러오는 중');
  else if (diagnostics?.status === 'error') failure(help, '도움정보를', diagnostics.error, '다시 시도는 도움정보 불러오기 버튼을 직접 누르세요. 자동으로 다시 요청하지 않습니다.');
  else line(help, 'p', '아직 불러온 도움정보가 없습니다. 도움정보 불러오기 버튼을 먼저 누르세요.');
  line(help, 'p', '도움을 요청할 때 붙여 넣을 수 있도록 위에 보이는 항목만 복사합니다. 열쇠·토큰은 들어가지 않습니다.');
  const copy = line(help, 'button', '도움정보 복사');
  copy.type = 'button';
  copy.disabled = !ready;
  const result = line(help, 'p', '');
  result.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      result.textContent = '도움정보를 복사했습니다.';
    } catch {
      result.textContent = '자동으로 복사하지 못했습니다. 위 항목을 직접 선택해 복사하세요.';
    }
  });
  return root;
}

// ---------- 17단계: AI 연결 점검 ----------
// 화면 한 칸을 새로 만드는 도우미입니다. 부를 때마다 빈 칸에서 시작해 이전 결과가 남지 않습니다.
function newPanel() {
  const root = document.createElement('div');
  const line = (tag, text, parent = root) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  return { root, line };
}

// 안전한 오류 코드로만 원인을 나눕니다. 목록에 없는 코드는 추측하지 않고 확인 불가로 안내합니다.
const RECHECK_TEXT = '잠시 뒤 AI 연결 점검 버튼을 직접 눌러 다시 점검하세요.';
const AI_CAUSES = [
  ['계정 연결 필요', '포털 계정 연결과 로그인 상태를 확인한 뒤 직접 다시 점검하세요.',
    ['ON_AI_LOGIN_REQUIRED', 'ON_AI_LOGIN_EXPIRED', 'ON_AI_LOGIN_REJECTED', 'SUBJECT_SCOPE_UNVERIFIED']],
  ['권한 준비 중', '학생 잘못이 아닙니다. AI 앱 승인을 마쳤는지 확인하고, 마쳤다면 담당자에게 계정 연결과 앱 권한 확인을 요청하세요.',
    ['ON_AI_PROVISIONING_PENDING', 'ON_AI_TRANSPORT_PENDING', 'ON_AI_AUTHORIZATION_CHANGED']],
  ['인증 실패', '계정 연결을 다시 확인하고, 계속되면 담당자에게 확인을 요청하세요. 다른 프로그램의 API 키를 복사해 붙이지 마세요.',
    ['WB_CLCO_AUTH_REQUIRED']],
  ['접근 제한', 'AI 이용이 제한된 상태입니다. 계정 연결을 확인하고 담당자에게 확인을 요청하세요.',
    ['WB_CLCO_ACCESS_BLOCKED']],
  ['사용량·이용 한도 도달', '반 사용량이나 이용 한도를 담당자에게 확인하세요.',
    ['WB_CLCO_COHORT_BUDGET_EXHAUSTED', 'WB_CLCO_LIMIT_REACHED']],
  ['이용 시간 아님', 'AI 이용 시간을 확인한 뒤 그 시간에 직접 다시 점검하세요.', ['WB_CLCO_SESSION_CLOSED']],
  ['요청 제한', `짧은 시간에 요청이 몰렸습니다. ${RECHECK_TEXT}`, ['WB_CLCO_RATE_LIMITED']],
  ['시간 초과', RECHECK_TEXT, ['ON_AI_LOGIN_TIMEOUT', 'WB_CLCO_TIMEOUT', 'REQUEST_TIMEOUT', 'ENGINE_TIMEOUT', 'TIMEOUT']],
  ['네트워크 연결 문제', RECHECK_TEXT, ['ON_AI_LOGIN_UNAVAILABLE', 'NETWORK_ERROR']],
  ['취소됨', '점검을 취소했습니다. 이전 결과는 현재 결과가 아닙니다. 필요하면 직접 다시 점검하세요.',
    ['CANCELLED', 'REQUEST_CANCELLED', 'WB_CLCO_CANCELLED']],
  ['쓸 수 있는 모델 없음', '담당자에게 모델 허용 설정 확인을 요청하세요.', ['ON_AI_MODEL_LIST_EMPTY', 'MODEL_NOT_CONFIGURED']],
];
const AI_CAUSE_UNKNOWN = ['확인 불가', '원인을 확인하지 못했습니다. 담당자에게 계정 연결과 앱 권한 확인을 요청하세요.'];
const AUTHORIZATION_TEXT = { test: '시험 연결 점검(test)', verified: '앱 권한 확인 후 점검(verified)' };

function renderAiConnection({ status, mode, data, error, checkedAt } = {}) {
  const { root, line } = newPanel();
  if (Object.hasOwn(MODE_NOTE, mode ?? '')) line('p', `자료 상태: ${MODE_NOTE[mode]}`);
  if (status === 'idle') {
    line('p', 'AI 연결 점검 전');
    line('p', '점검은 AI 연결 점검 버튼을 직접 누를 때만 실행합니다.');
  } else if (status === 'loading') {
    line('p', 'AI 연결 점검 중');
    line('p', '아직 결과가 없습니다.');
  } else if (status === 'ok' && data?.transportChecked === true && Object.hasOwn(AUTHORIZATION_TEXT, data.audienceAuthorization ?? '')) {
    line('h3', AUTHORIZATION_TEXT[data.audienceAuthorization]);
    line('p', `응답 모델 수: ${Number.isInteger(data.modelCount) ? data.modelCount : '확인 불가'}`);
    line('p', `점검 시각: ${timeText(checkedAt)}`);
    line('p', '연결만 점검했습니다. 사건 설명은 아직 실행하지 않았습니다.');
    line('p', '사건 설명은 보안 기록에서 기록을 골라 따로 요청하고 결과를 확인하세요.');
    line('p', '자동으로 다시 점검하지 않습니다. 다시 점검하려면 버튼을 직접 누르세요.');
  } else {
    const code = status === 'error' ? error?.code : undefined;
    const [cause, guide] = AI_CAUSES.find(([, , codes]) => codes.includes(code)) ?? AI_CAUSE_UNKNOWN;
    line('h3', `AI 연결 점검 실패: ${cause}`);
    line('p', `코드: ${textOf(code)}`);
    line('p', `내용: ${textOf(error?.message)}`);
    line('p', guide);
    line('p', '자동으로 다시 점검하지 않습니다. 업무 앱 판정과 보안 기록은 그대로 쓸 수 있습니다.');
  }
  return root;
}

// ---------- 18단계: 근거가 있는 AI 사건 설명 ----------
// 설명이 이 기록에 맞는지 확인하고, 맞지 않으면 쓸 수 없는 까닭을 돌려줍니다. 맞으면 null 입니다.
function explanationProblem(event, data) {
  const known = new Set((Array.isArray(event.evidence) ? event.evidence : []).map((item) => item.id));
  const cited = (ids) => Array.isArray(ids) && ids.length > 0 && ids.every((id) => known.has(id));
  if (!data || typeof data.summary !== 'string' || !data.summary.trim()) return '설명 내용이 없습니다';
  if (data.executed !== false) return 'AI가 조치를 이미 실행했다고 답했습니다. AI는 조치를 실행할 수 없습니다';
  if (data.requiresHumanConfirmation !== true) return '사람 확인이 필요하다는 표시가 없습니다';
  if (!cited(data.evidenceIds)) return '근거가 맞지 않습니다. 이 기록에 없는 근거를 들었거나 근거가 없습니다';
  if (!Array.isArray(data.proposals)) return '제안 형식을 확인할 수 없습니다';
  const supported = Array.isArray(event.supportedActions) ? event.supportedActions : [];
  if (!data.proposals.every((item) => supported.includes(item?.action) && cited(item?.evidenceIds))) {
    return '이 기록에서 지원하지 않는 조치이거나 제안의 근거가 맞지 않습니다';
  }
  return null;
}

// 새 기록을 고르거나 다시 불러오면 새로 그립니다. 이전 설명은 보관하지 않습니다.
// 성공 표식(data-student-explanation-event)은 확인을 모두 통과한 설명에만 붙입니다.
function renderExplanation({ event, explanation, checkedAt } = {}) {
  const { root, line } = newPanel();
  const list = (title, items, empty) => {
    line('h4', title);
    if (!items.length) return line('p', empty);
    const box = document.createElement('ul');
    for (const item of items) line('li', item, box);
    root.append(box);
    return box;
  };
  const kept = () => line('p', '기록은 그대로입니다. AI 설명 실패는 과제 실패가 아니며, 업무 앱 판정과 보안 기록은 계속 쓸 수 있습니다.');
  const status = explanation?.status;
  // 근거가 부족한 기록은 event 없이 오류만 올 수 있으므로, 실패 이유를 먼저 보여 줍니다.
  if (status === 'error') {
    const code = explanation.error?.code;
    line('h3', `AI 설명 실패: ${textOf(explanation.error?.message)}`);
    line('p', `사건 ID: ${textOf(event?.id)} · 코드: ${textOf(code)}`);
    if (code === 'ON_AI_INVALID_OUTPUT') line('p', '이 설명은 쓸 수 없습니다. 근거가 이 기록과 맞지 않거나, 지원하지 않는 조치를 냈거나, 이미 실행했다고 답한 응답이라 내용을 보여 주지 않습니다.');
    if (code === 'ON_AI_INVALID_INPUT') line('p', '선택한 기록은 근거나 규칙이 부족해 설명할 수 없습니다. 없는 근거를 지어내지 않습니다.');
    kept();
    return root;
  }
  if (!event) {
    line('p', '보안 기록에서 기록을 먼저 고르세요');
    return root;
  }
  if (status === 'loading') {
    line('p', `AI 설명 요청 중: 사건 ID ${event.id}`);
    return root;
  }
  if (status !== 'ok') {
    line('p', `아직 AI 설명을 요청하지 않았습니다: 사건 ID ${event.id}`);
    return root;
  }
  const data = explanation.data;
  const problem = explanationProblem(event, data);
  if (problem) {
    line('h3', `이 설명은 쓸 수 없습니다: ${problem}`);
    line('p', `사건 ID: ${event.id}${explanation.error?.code ? ` · 코드: ${explanation.error.code}` : ''}`);
    kept();
    return root;
  }

  root.setAttribute('data-student-explanation-event', event.id);
  if (Object.hasOwn(MODE_NOTE, explanation.mode ?? '')) line('p', `자료 상태: ${MODE_NOTE[explanation.mode]}`);
  line('p', `사건 ID: ${event.id}`);
  line('h3', 'AI 설명(참고용)');
  line('p', data.summary);
  line('p', 'AI의 해석입니다. 사실은 아래 근거와 서버가 알려 준 상태로 판단하세요.');
  line('p', `설명 받은 시각: ${timeText(checkedAt)}`);
  const evidence = new Map(event.evidence.map((item) => [item.id, item.text]));
  list('인용한 근거', data.evidenceIds.map((id) => `${id} — ${textOf(evidence.get(id))}`), '없음');
  list('적용된 규칙', (Array.isArray(event.rules) ? event.rules : []).map((item) => `${textOf(item?.id)} — ${textOf(item?.text)}`), '없음');
  // 알려진 값이 아니면 모두 확인 불가로 봅니다. 정상이나 안전으로 바꾸지 않습니다.
  const unknown = [['접속', 'access', ACCESS_TEXT], ['세션', 'session', SESSION_STATUS], ['기기', 'device', DEVICE_STATUS]]
    .filter(([, key, map]) => event.state?.[key] === 'unknown' || !Object.hasOwn(map, event.state?.[key] ?? ''))
    .map(([name]) => `${name}: 확인 불가(unknown)`);
  list('확인할 수 없는 상태', unknown, '없음');
  const none = Array.isArray(event.supportedActions) && event.supportedActions.length
    ? 'AI가 제안한 조치가 없습니다' : '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상)';
  list('조치 제안', data.proposals.map((item) => `${item.action} — ${textOf(item.reason)} (근거: ${item.evidenceIds.join(', ')})`), none);
  if (data.proposals.length) line('p', '사람 확인이 필요하며 실행되지 않았습니다. 이 칸에서는 조치를 실행할 수 없습니다.');
  return root;
}

// ---------- 19단계: 조치 제안과 서버 처리 결과 ----------
// 서버가 받았다는 것(ACK)과 실제 효과를 구분합니다. 효과는 연동 시스템이 관측해 알려 준 경우에만 확인으로 적습니다.
const ACTION_TEXT = {
  idle: ['아직 미실행(idle)', '이 화면에서 진행 중인 조치가 없습니다. 지원하는 조치가 없는 기록에는 조치 준비 버튼이 나오지 않으며, 이것이 정상입니다.'],
  loading: ['조치 준비 또는 결과 조회 중(loading)', '아직 결과가 없습니다.'],
  prepared: ['준비됨·미실행(prepared)', '아직 실행하지 않았습니다. 대상과 확인 기한을 직접 확인한 뒤, 제공 화면의 집행 버튼을 사람이 눌러야 합니다.'],
  executing: ['서버에 전달 중(executing)', '아직 결과가 확인되지 않았습니다. 완료가 아닙니다.'],
  pending: ['서버 접수·처리 중(pending)', '서버가 요청을 받았다는 뜻(ACK)일 뿐 효과가 확인된 것이 아닙니다. 완료가 아닙니다.'],
  succeeded: ['효과 확인(succeeded)', '연동 시스템이 실제 효과를 관측했습니다.'],
  denied: ['거절(denied)', '연동 시스템이 이 조치를 거절했습니다. 아래 사유를 확인하세요.'],
  failed: ['실패(failed)', '연동 시스템이 조치 처리에 실패했다고 알렸습니다.'],
  unknown: ['결과 불명(unknown)', '성공으로도, 효과 없음으로도 판단하지 마세요. 다시 집행하지 말고 제공 화면에서 결과만 재조회하세요.'],
  expired: ['확인 기한 지남(expired)', '이번 준비로는 집행할 수 없습니다. 제공 화면에서 조치를 다시 준비하세요.'],
  error: ['요청 처리 안 됨(error)', '요청이 처리되지 않았습니다. 아래 원인을 확인하세요.'],
};

// 새 값이 올 때마다 새로 그립니다. 확인 번호는 받지도, 만들지도, 저장하지도 않습니다.
function renderAction({ status, event, actionId, target, receipt, observation, message, confirmationExpiresAt, error } = {}) {
  const { root, line } = newPanel();
  const observed = observation?.effectApplied === true && !Number.isNaN(Date.parse(observation.observedAt));
  let state = Object.hasOwn(ACTION_TEXT, status ?? '') ? status : 'unknown';
  if (state === 'succeeded' && !observed) state = 'unknown'; // 효과 관측이 없으면 성공이라고 적지 않습니다.
  const [title, note] = ACTION_TEXT[state];
  line('h3', title);
  line('p', note);
  if (status === 'succeeded' && !observed) line('p', '서버 상태는 succeeded 이지만 실제 효과 관측이 없어 결과 불명으로 표시합니다.');

  if (event?.id) {
    root.setAttribute('data-student-action-event', event.id);
    line('p', `사건 ID: ${event.id}`);
    const ids = (Array.isArray(event.evidence) ? event.evidence : []).map((item) => item.id);
    if (ids.length) line('p', `근거 ID: ${ids.join(', ')}`);
  }
  if (actionId) line('p', `조치: ${actionId}`);
  if (target) line('p', `실제 대상: ${textOf(target.id)} · 세대(generation) ${target.generation ?? '확인 불가'}`);
  if (state === 'prepared') line('p', `확인 기한: ${timeText(confirmationExpiresAt)}`);
  if (receipt?.requestId) {
    root.setAttribute('data-student-action-request', receipt.requestId);
    line('p', `요청 ID: ${receipt.requestId}`);
  }
  if (receipt?.receiptId) line('p', `접수 ID: ${receipt.receiptId}`);
  if (receipt?.version != null) line('p', `접수 버전: ${receipt.version}`);
  if (receipt?.replayed === true) line('p', '같은 요청의 기존 결과입니다. 조치를 다시 실행하지 않았습니다.');
  if (state === 'succeeded') {
    line('p', `관측 시각: ${timeText(observation.observedAt)}`);
    line('p', 'effectApplied: true');
  } else if (observation) {
    line('p', `연동 시스템 관측: ${timeText(observation.observedAt)} · effectApplied: ${observation.effectApplied === true ? 'true' : observation.effectApplied === false ? 'false' : '확인 불가'}`);
  }
  if (error) line('p', `코드: ${textOf(error.code)} · 내용: ${textOf(error.message)}`);
  if (message && state !== 'prepared') line('p', `안내: ${message}`);
  line('p', '이 칸은 상태만 보여 줍니다. 조치 준비·집행·결과 재조회·취소는 제공 화면의 버튼을 직접 누르세요.');
  return root;
}

// ---------- 20단계: 설치 패키지와 OSV 취약점 정보 대조 ----------
const SCAN_TEXT = {
  complete: ['모두 조회(complete)', '조회 대상 패키지를 모두 확인했습니다.'],
  partial: ['일부 조회 실패(partial)', '확인하지 못한 패키지가 있습니다. 전체에 취약점이 없다는 뜻이 아닙니다.'],
  not_checked: ['아직 조회 안 함(not_checked)', '취약점 정보를 조회하지 않았습니다. 취약점이 없다는 뜻이 아닙니다.'],
  not_configured: ['조회 준비 미완료(not_configured)', '조회할 프로젝트나 허용 목록이 설정되지 않았습니다. 취약점이 없다는 뜻이 아닙니다.'],
  unverifiable: ['lock 파일 확인 불가(unverifiable)', '설치 버전을 확인하지 못했습니다. 취약점이 없다는 뜻이 아닙니다.'],
};
const PACKAGE_TEXT = {
  known_vulnerabilities: '알려진 항목 있음(known_vulnerabilities)',
  none_found: '알려진 항목 없음(none_found)',
  unverifiable: '조회 확인 불가(unverifiable)',
};

// 조회할 때마다 새로 그립니다. 조회 중이거나 실패했을 때 이전 표를 현재 결과처럼 남기지 않습니다.
function renderVulnerabilities({ status, mode, data, error } = {}) {
  const { root, line } = newPanel();
  if (Object.hasOwn(MODE_NOTE, mode ?? '')) line('p', `자료 상태: ${MODE_NOTE[mode]}`);
  if (status === 'idle') {
    line('p', '조회 전: 설치 패키지 조회 버튼을 직접 누르면 조회합니다.');
    return root;
  }
  if (status === 'loading') {
    line('p', '조회 중: 아직 결과가 없습니다.');
    return root;
  }
  if (status !== 'ok' || !data) {
    line('h3', `조회 실패: ${textOf(error?.message)}`);
    line('p', `코드: ${textOf(error?.code)}`);
    line('p', '취약점이 없다는 뜻이 아닙니다. 필요하면 조회 버튼을 직접 다시 누르세요.');
    return root;
  }
  const [title, note] = Object.hasOwn(SCAN_TEXT, data.status ?? '') ? SCAN_TEXT[data.status] : ['확인 불가', '조회 상태를 알 수 없습니다. 취약점이 없다는 뜻이 아닙니다.'];
  line('h3', `전체 조회: ${title}`);
  line('p', note);
  line('p', `lock 파일 버전: ${data.lockfileVersion ?? '확인 불가'}`);
  line('p', `lock 파일 해시: ${textOf(data.lockfileHash)}`);
  line('p', `조회 시각: ${timeText(data.checkedAt)}`);
  // 조회하지 않고 제외한 패키지가 있으면 숨기지 않습니다. 종류별 건수는 정수일 때만 더합니다.
  const excluded = Object.values(data.excluded ?? {}).filter(Number.isInteger).reduce((sum, count) => sum + count, 0);
  if (excluded > 0) line('p', `조회에서 제외한 패키지: ${excluded}개 (허용 목록에 없거나 확인할 수 없는 항목이며, 취약점이 없다는 뜻이 아닙니다)`);
  const packages = Array.isArray(data.packages) ? data.packages : [];
  if (!packages.length) {
    line('p', '표시할 패키지 조회 결과가 없습니다. 취약점이 없다는 뜻이 아닙니다.');
    return root;
  }
  const rows = document.createElement('ul');
  for (const item of packages) {
    const row = document.createElement('li');
    row.setAttribute('data-student-package-name', item.name);
    row.setAttribute('data-student-package-version', item.version);
    const found = Array.isArray(item.vulnerabilities) ? item.vulnerabilities : [];
    line('p', `${item.name} · 설치 버전 ${item.version}`, row);
    line('p', `결과: ${Object.hasOwn(PACKAGE_TEXT, item.status ?? '') ? PACKAGE_TEXT[item.status] : PACKAGE_TEXT.unverifiable}`, row);
    if (item.status === 'none_found') line('p', '조회 시각 기준으로 OSV에 등록된 항목이 없다는 뜻이며, 안전을 보장하지 않습니다.', row);
    else if (item.status !== 'known_vulnerabilities') {
      line('p', found.length ? '일부 확인·전체 조회 확인 불가: 아래 항목 말고 더 있을 수 있습니다.' : '이 패키지의 취약점 여부를 확인하지 못했습니다.', row);
    }
    if (found.length) {
      const ids = document.createElement('ul');
      for (const finding of found) line('li', `${textOf(finding?.id)} · 수정 시각 ${textOf(finding?.modified)}`, ids);
      row.append(ids);
    }
    line('p', `출처: ${textOf(item.source)} · 확인 시각: ${timeText(item.checkedAt)}`, row);
    rows.append(row);
  }
  root.append(rows);
  return root;
}

export function createStudentView() {
  return {
    renderIdentity,
    renderDecision,
    renderEvents,
    renderStatus,
    renderVulnerabilities,
    renderAiConnection,
    renderExplanation,
    renderAction,
  };
}
