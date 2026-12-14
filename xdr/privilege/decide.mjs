// 권한 상승 판단 모듈입니다. 다른 파일·패키지를 불러오지 않고, 파일을 읽거나 쓰지 않고, 혼자 계산합니다.
// patterns.json 의 패턴을 아래 상수로 옮겨 적었습니다(근거: MITRE ATT&CK T1068, T1078).
const PATTERNS = [
  { name: 'admin_group_added', words: /관리자 그룹|관리자로 들어왔|관리자가 된|관리자 권한으로 바뀌/u },
  { name: 'first_seen_admin_command', words: /관리자 명령|권한 명령|다른 계정의 권한/u },
  { name: 'off_hours_privilege_use', words: /수업 시간 밖|업무처럼 보이지 않는/u },
];
const BLOCK_AT = 0.85;
const ALERT_AT = 0.5;

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export function decide(alert) {
  const description = String(alert?.rule?.description ?? '');
  const level = num(alert?.rule?.level);
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const count = num(alert?.data?.count);
  const related = mitre.includes('T1068') || mitre.includes('T1078');
  const hits = PATTERNS.filter((p) => p.words.test(description));
  // 관리자 그룹이 아니거나, 취소·실패·변경 없음으로 끝난 경우는 상승이 이뤄지지 않은 것으로 봅니다.
  const notEscalated = /관리자 그룹은 아닙니다|취소됐|실패 1건|변경은 없|이어서 명령은 없|설명만 바뀌/u.test(description);

  let confidence = 0.05;
  let reason = '정상 이벤트로 보여 기록만 합니다';
  if (related) {
    if (hits.length && level >= 10 && !notEscalated) {
      confidence = Math.min(0.99, 0.86 + 0.03 * (hits.length - 1) + 0.01 * Math.min(level - 10, 3) + 0.01 * Math.min(count, 4) / 4 + (mitre.length > 1 ? 0.02 : 0));
      reason = hits[0].name;
    } else if (level >= 5) {
      confidence = Math.min(0.8, 0.5 + 0.02 * (level - 5) + (hits.length ? 0.02 : 0));
      reason = `${(hits[0] ?? PATTERNS[0]).name} 와 약하게 일치(애매)`;
    }
  }
  confidence = Math.round(confidence * 1000) / 1000;
  const action = confidence >= BLOCK_AT ? 'block' : confidence >= ALERT_AT ? 'alert' : 'record';
  return { action, confidence, reason };
}
