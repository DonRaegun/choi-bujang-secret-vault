// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 계약(docs/DECIDER_REQUEST.md)에 있는 이름만 읽습니다. 사용자 번호·역할·토큰은 읽지 않습니다.
export const RULE_IDS = Object.freeze(['device_registered', 'resource_zone', 'step_up_required']);

const BURST_COUNT = 10;      // 이 횟수 이상 몰린 위험 사건
const BURST_SECONDS = 600;   // 최근 10분 안
const unusualHour = hour => Number.isInteger(hour) && (hour < 6 || hour >= 23);

// 값이 없거나 'unknown'이면 이상으로 보지 않고, 정상값으로 채우지도 않습니다.
// 시각·네트워크·사건 급증이 모두 겹칠 때만 추가 확인을 요구합니다. 지역 하나만으로는 막지 않습니다.
function unusualCombination(request) {
  const signals = request?.signals;
  const burst = (Array.isArray(request?.recentEvents) ? request.recentEvents : [])
    .filter(event => event?.kind === 'risk_signal' && event.ageSeconds <= BURST_SECONDS)
    .reduce((sum, event) => sum + (Number.isFinite(event.count) ? event.count : 0), 0);
  return unusualHour(signals?.hour) && signals?.network === 'unusual' && burst >= BURST_COUNT;
}

// 구역 규칙: 서비스와 정확한 경로 모양(route)으로만 고릅니다. 쿼리·역할·메모 주인은 보지 않습니다.
// 메모 주인 비교와 강사의 공지 수정은 서버 API(src/notes-api.mjs)와 관리 경로가 맡습니다.
const ZONES = Object.freeze({
  notes: ['GET /notes/:id', 'PUT /notes/:id', 'DELETE /notes/:id'], // ID 하나를 고르는 경로만
  announcements: ['GET /announcements', 'GET /announcements/:id'],   // 반 공지는 읽기만
  // 강사 자료(instructor)와 알 수 없는 구역은 목록에 없으므로 모두 거부합니다.
});

function zoneAllowed(request) {
  const { service, route, path } = request ?? {};
  if (typeof service !== 'string' || typeof route !== 'string' || typeof path !== 'string') return false;
  if (!Object.hasOwn(ZONES, service) || !ZONES[service].includes(route)) return false;
  const shape = route.slice(route.indexOf(' ') + 1).split('/');
  const actual = path.split('/');
  return shape.length === actual.length && shape.every((part, index) =>
    part === ':id' ? actual[index].length > 0 : part === actual[index]);
}

export async function decide(request) {
  const answer = (decision, reasonCode, ruleId) => ({
    schema: 'aleph.decision.v1', requestId: request?.requestId,
    decision, reasonCode, ruleIds: [ruleId],
  });
  if (request?.deviceRegistered !== true) {
    return answer('deny', 'device_not_registered', 'device_registered');
  }
  if (!zoneAllowed(request)) return answer('deny', 'resource_not_allowed', 'resource_zone');
  if (unusualCombination(request) && request?.stepUp?.verified !== true) {
    return answer('step_up', 'step_up_required', 'step_up_required');
  }
  return answer('allow', 'approved', 'device_registered');
}
