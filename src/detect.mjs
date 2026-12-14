// 9단계 탐지 함수: 같은 가명 사용자(identity.sub)의 GET 사건이 어느 10분 구간에서든 120건을 넘으면
// 회수 제안을 돌려줍니다. 사건에서 at·method·identity.sub 세 값만 읽습니다(네트워크·기기·지역은 쓰지 않음).
// 반 엔진이 검증한 사건만 전달해야 하며, 브라우저가 보낸 사용자 번호는 받지 않습니다.
const WINDOW_MS = 10 * 60 * 1000; // 구간: [시작, 시작 + 10분)
const LIMIT = 120;                // 정확히 120건은 의심이 아닙니다.
export const DETECT_RULE = Object.freeze({ id: 'burst_read', limit: LIMIT, windowMinutes: WINDOW_MS / 60000 });

function reads(events) {
  const bySubject = new Map();
  for (const event of events) {
    const sub = event?.identity?.sub;
    const time = typeof event?.at === 'string' ? Date.parse(event.at) : NaN;
    if (event?.method !== 'GET' || typeof sub !== 'string' || !sub || !Number.isFinite(time)) continue;
    if (!bySubject.has(sub)) bySubject.set(sub, []);
    bySubject.get(sub).push(time);
  }
  return bySubject;
}

function burst(times) {
  times.sort((a, b) => a - b);
  let start = 0;
  for (let end = 0; end < times.length; end += 1) {
    while (times[end] - times[start] >= WINDOW_MS) start += 1;
    if (end - start + 1 > LIMIT) return true;
  }
  return false;
}

export function detect(events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_detection_events');
  for (const [subject, times] of [...reads(events)].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (burst(times)) return { action: 'propose_revocation', reasonCode: 'burst_read', subject };
  }
  return { action: 'observe' };
}
