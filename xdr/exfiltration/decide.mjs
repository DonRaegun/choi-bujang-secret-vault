// 자료 반출 판단 모듈입니다. 다른 파일·패키지를 불러오지 않고, 파일을 읽거나 쓰지 않고, 혼자 계산합니다.
// patterns.json 의 패턴을 아래 상수로 옮겨 적었습니다(근거: MITRE ATT&CK T1048, T1041).
const PATTERNS = [
  { name: 'bulk_transfer_to_new_destination', words: /처음 보는|외부 주소|자료실 전체|평소에 쓰지 않던/u },
  { name: 'off_hours_archive_upload', words: /수업 시간 밖|업무 시간 밖|압축 파일|반복/u },
];
const LARGE_BYTES = 50_000_000; // 50 MB 이상이면 대용량으로 봅니다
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
  const bytes = num(data.bytes);
  const files = num(data.files);
  const count = num(data.count);
  const related = mitre.includes('T1048') || mitre.includes('T1041');
  const hit = PATTERNS.find((p) => p.words.test(description)) ?? PATTERNS[0];
  const large = bytes >= LARGE_BYTES;
  // 실패했거나 아직 나가지 않았거나, 평소 목적지로 조금 늘었거나, 크지 않은 전송은 반출로 단정하지 않습니다.
  const notSent = /전송은 아직 없|실패 1건|큰 파일은 아닙니다|수업 자료 주소/u.test(description);

  let confidence = 0.05;
  let reason = '정상 이벤트로 보여 기록만 합니다';
  if (related) {
    if (large && level >= 10 && !notSent) {
      const size = Math.min(bytes, 400_000_000) / 400_000_000;
      confidence = Math.min(0.99, 0.86 + 0.08 * size + 0.02 * Math.min(files, 100) / 100 + 0.01 * Math.min(count, 10) / 10);
      reason = hit.name;
    } else if (level >= 5) {
      confidence = Math.min(0.8, 0.5 + 0.02 * (level - 5) + (large ? 0.02 : 0));
      reason = `${hit.name} 와 약하게 일치(애매)`;
    }
  }
  confidence = Math.round(confidence * 1000) / 1000;
  const action = confidence >= BLOCK_AT ? 'block' : confidence >= ALERT_AT ? 'alert' : 'record';
  return { action, confidence, reason };
}
