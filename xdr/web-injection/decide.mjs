// 웹 주입 판단 모듈입니다. 다른 파일·패키지를 불러오지 않고, 파일을 읽거나 쓰지 않고, 혼자 계산합니다.
// patterns.json 의 패턴을 아래 상수로 옮겨 적었습니다(근거: MITRE ATT&CK T1190).
const PATTERNS = [
  { name: 'sql_syntax_in_parameter', words: /SQL|데이터베이스|select/iu },
  { name: 'script_tag_marker', words: /스크립트|명령 구분자/u },
  { name: 'path_traversal_repeat', words: /경로|거슬러|이탈/u },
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
  const count = num(alert?.data?.count);
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const related = mitre.includes('T1190');
  // 수업 단어가 우연히 들어간 경우와 공격 표기 없음은 공격 일치로 세지 않습니다.
  const innocent = /수업|공격 표기는 없|표식은 아닙/u.test(description);
  const repeated = count >= 8 && /반복|번갈아|연속|번 /u.test(description) && !/반복되지 않|반복은 없/u.test(description);

  let confidence = 0.05;
  let reason = '정상 이벤트로 보여 기록만 합니다';
  if (related) {
    const hit = PATTERNS.find((p) => p.words.test(description));
    if (level >= 10 && repeated && !innocent) {
      confidence = Math.min(0.99, 0.86 + 0.13 * Math.min(count, 20) / 20);
      reason = (hit ?? PATTERNS[0]).name;
    } else if (level >= 5) {
      confidence = Math.min(0.8, Math.max(0.5, 0.5 + 0.02 * (level - 5) + 0.01 * Math.min(count, 10) - (innocent ? 0.04 : 0)));
      reason = `${(hit ?? PATTERNS[0]).name} 와 약하게 일치(애매)`;
    }
  }
  confidence = Math.round(confidence * 1000) / 1000;
  const action = confidence >= BLOCK_AT ? 'block' : confidence >= ALERT_AT ? 'alert' : 'record';
  return { action, confidence, reason };
}
