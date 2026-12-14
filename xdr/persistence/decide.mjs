// 지속성 판단 모듈입니다. 다른 파일·패키지를 불러오지 않고, 파일을 읽거나 쓰지 않고, 혼자 계산합니다.
// patterns.json 의 패턴을 아래 상수로 옮겨 적었습니다(근거: MITRE ATT&CK T1543, T1053).
const PATTERNS = [
  { name: 'unsigned_new_service', mitre: 'T1543', words: /서명 없는|서명이 없|서비스 실행 파일이 바뀌|다시 켜도 남도록/u },
  { name: 'unfamiliar_scheduled_task', mitre: 'T1053', words: /처음 보는 예약|임의 문자열|예약 작업.{0,12}임시 폴더/u },
  { name: 'startup_folder_change', mitre: 'T1543', words: /시작 폴더에.{0,16}목록에 없|시작 프로그램.{0,20}임시 파일/u },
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
  const path = String(alert?.data?.path ?? '');
  const related = mitre.some((id) => id === 'T1543' || id === 'T1053');
  const hit = PATTERNS.find((p) => p.words.test(description));
  const temp = /\\Temp\\|임시 폴더/iu.test(`${path} ${description}`);
  const unsureSignature = /서명은 (?:확인되지|아직 모릅)|서명된 채/u.test(description);

  let confidence = 0.05;
  let reason = '정상 이벤트로 보여 기록만 합니다';
  if (related) {
    if (hit && level >= 10 && !unsureSignature) {
      confidence = Math.min(0.99, 0.87 + (temp ? 0.04 : 0) + 0.01 * Math.min(level - 10, 3) + (mitre.length > 1 ? 0.02 : 0));
      reason = hit.name;
    } else if (level >= 5) {
      confidence = Math.min(0.8, 0.5 + 0.02 * (level - 5) + (temp ? 0.03 : 0));
      reason = `${(hit ?? PATTERNS[0]).name} 와 약하게 일치(애매)`;
    }
  }
  confidence = Math.round(confidence * 1000) / 1000;
  const action = confidence >= BLOCK_AT ? 'block' : confidence >= ALERT_AT ? 'alert' : 'record';
  return { action, confidence, reason };
}
