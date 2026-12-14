// 확인용 읽기 모듈입니다. decide.mjs가 불러오지 않습니다. 원본 경보는 고치지 않습니다.
// 시각·출발 주소·계정·규칙 수준·설명만 뽑고, 비밀값처럼 보이는 값은 가립니다.
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SECRET = /(?:password|passwd|token|secret|api[_-]?key|authorization)\s*[:=]\s*\S+|Bearer\s+[A-Za-z0-9._~+/-]{12,}|\b[A-Za-z0-9+/_-]{32,}\b/giu;
const mask = (text) => String(text ?? '').replace(SECRET, '[가림]');

export async function readAlerts(file) {
  const path = file ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'web-injection.json');
  const fixture = JSON.parse(await readFile(path, 'utf8'));
  if (!Array.isArray(fixture?.alerts)) throw new Error('경보 묶음 형식이 아닙니다.');
  const rows = fixture.alerts.map((alert) => ({
    id: mask(alert.id),
    at: mask(alert.timestamp),
    srcip: mask(alert.data?.srcip),
    user: mask(alert.data?.srcuser),
    level: alert.rule?.level ?? null,
    description: mask(alert.rule?.description),
  }));
  if (rows.length !== fixture.alerts.length) throw new Error('뽑은 줄 수가 경보 건수와 다릅니다.');
  return { alertCount: fixture.alerts.length, rows };
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const { alertCount, rows } = await readAlerts();
  for (const r of rows) console.log(`${r.id}\t${r.at}\t${r.srcip}\t${r.user}\tL${r.level}\t${r.description}`);
  console.log(`경보 ${alertCount}건 · 뽑은 줄 ${rows.length}줄`);
}
