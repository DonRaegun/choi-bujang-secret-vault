// 알려진 취약점 판단 모듈입니다. 다른 파일·패키지를 불러오지 않고, 파일을 읽거나 쓰지 않고, 혼자 계산합니다.
// patterns.json 의 패턴을 아래 상수로 옮겨 적었습니다(근거: CVE-2021-44228, MITRE ATT&CK T1190).
// 아래 모양은 '탐지용 서명'일 뿐이며, 조회 구문을 만들어 내거나 실행하지 않습니다.
const PATTERNS = [
  { name: 'jndi_lookup_in_request', signature: /\$\{\s*jndi\s*:\s*[a-z0-9]+\s*:\/\/[^}\s]+\}/iu },
  { name: 'known_scanner_trace', words: /점검 흔적|점검 도구의 흔적/u },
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
  const data = alert?.data && typeof alert.data === 'object' ? alert.data : {};
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const related = mitre.includes('T1190');
  const where = [data.url, data.useragent, data.referer].map((v) => String(v ?? ''));
  const fullLookup = where.some((v) => PATTERNS[0].signature.test(v));
  const scanner = PATTERNS[1].words.test(description);
  const harmless = /구문은 없|악용 구문은 없|완전한 구문은 아닙/u.test(description);
  const count = num(data.count);

  let confidence = 0.05;
  let reason = '정상 이벤트로 보여 기록만 합니다';
  if (related) {
    if (fullLookup && level >= 10 && !harmless) {
      const extra = 0.04 * ((scanner ? 1 : 0) + (where.filter((v) => PATTERNS[0].signature.test(v)).length > 1 ? 1 : 0)) + 0.02 * Math.min(count, 8) / 8;
      confidence = Math.min(0.99, 0.88 + extra);
      reason = PATTERNS[0].name;
    } else if (level >= 5) {
      confidence = Math.min(0.8, 0.5 + 0.02 * (level - 5) + 0.01 * Math.min(count, 10));
      reason = `${PATTERNS[0].name} 와 약하게 일치(애매)`;
    }
  }
  confidence = Math.round(confidence * 1000) / 1000;
  const action = confidence >= BLOCK_AT ? 'block' : confidence >= ALERT_AT ? 'alert' : 'record';
  return { action, confidence, reason };
}
