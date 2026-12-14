// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 계약(docs/DECIDER_REQUEST.md)에 있는 이름만 읽습니다. 사용자 번호·역할·토큰은 읽지 않습니다.
export const RULE_IDS = Object.freeze(['device_registered', 'step_up_required']);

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

export async function decide(request) {
  const answer = (decision, reasonCode, ruleId) => ({
    schema: 'aleph.decision.v1', requestId: request?.requestId,
    decision, reasonCode, ruleIds: [ruleId],
  });
  if (request?.deviceRegistered !== true) {
    return answer('deny', 'device_not_registered', 'device_registered');
  }
  if (unusualCombination(request) && request?.stepUp?.verified !== true) {
    return answer('step_up', 'step_up_required', 'step_up_required');
  }
  return answer('allow', 'approved', 'device_registered');
}
