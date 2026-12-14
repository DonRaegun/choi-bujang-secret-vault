// 무차별 로그인 판단 모듈입니다. 다른 파일·패키지를 불러오지 않고, 파일을 읽거나 쓰지 않고, 혼자 계산합니다.
// patterns.json 의 패턴을 아래 상수로 옮겨 적었습니다(근거: MITRE ATT&CK T1110, T1110.003).
const PATTERNS = [
  { name: 'same_source_failure_burst', evidence: 'T1110' },
  { name: 'many_accounts_same_password', evidence: 'T1110.003' },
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
  const data = alert?.data ?? {};
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const accounts = typeof data.accounts === 'string' ? data.accounts.split(',').filter(Boolean).length : 0;
  const listed = /(?:계정|account)\D{0,3}(\d+)\s*개/u.exec(description);
  const accountCount = Math.max(accounts, listed ? num(listed[1]) : 0);
  const count = Math.max(num(data.count), accountCount);

  const failure = /실패|비밀번호.{0,12}넣/u.test(description);
  const successAfter = failure && /성공했/u.test(description); // 실패 뒤 성공은 공격이라 단정하지 않습니다
  const related = mitre.includes('T1110') || failure;

  let confidence = 0.05;
  let reason = '정상 이벤트로 보여 기록만 합니다';
  if (related && failure) {
    const multi = accountCount >= 5 || /여러 계정|서로 다른 계정/u.test(description);
    const strong = level >= 10 && (count >= 15 || multi) && !successAfter;
    if (strong) {
      confidence = Math.min(0.99, 0.86 + 0.13 * Math.min(count, 90) / 90);
      reason = multi ? PATTERNS[1].name : PATTERNS[0].name;
    } else if (level >= 5 || count >= 3) {
      confidence = Math.min(0.8, 0.5 + 0.02 * Math.max(level - 5, 0) + 0.01 * Math.min(count, 10) - (successAfter ? 0.05 : 0));
      reason = `${PATTERNS[0].name} 와 약하게 일치(애매)`;
    }
  }
  confidence = Math.round(confidence * 1000) / 1000;
  const action = confidence >= BLOCK_AT ? 'block' : confidence >= ALERT_AT ? 'alert' : 'record';
  return { action, confidence, reason };
}
