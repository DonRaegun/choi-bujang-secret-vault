// decide 결과를 받아 알림 기록과 거부 규칙 후보를 남깁니다. decide.mjs 는 건드리지 않습니다.
// 판정기(src/decider.mjs)의 기존 규칙은 고치지 않고, 만료 시각과 근거 경보 번호가 붙은 별도 거부 목록만 씁니다.
import { readFile, writeFile } from 'node:fs/promises';

const MODULE = 'web-injection';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TTL_MS = 60 * 60 * 1000;

export async function respond({ now = new Date() } = {}) {
  const result = JSON.parse(await readFile(join(root, 'xdr', 'web-injection', 'result.json'), 'utf8'));
  const fixture = JSON.parse(await readFile(join(root, 'xdr', 'fixtures', 'web-injection.json'), 'utf8'));
  const byId = new Map(fixture.alerts.map((a) => [a.id, a]));
  const rules = [];
  const lines = [];
  const blockedIps = new Set();
  const normalIps = new Set(result.decisions.filter((d) => d.action === 'record').map((d) => byId.get(d.alertId)?.data?.srcip));
  for (const d of result.decisions) {
    if (d.action === 'record') continue;
    lines.push(`${now.toISOString()} ${MODULE} ${d.action} ${d.alertId} confidence=${d.confidence} ${d.reason}`);
    const ip = byId.get(d.alertId)?.data?.srcip;
    // 정상 이벤트와 같은 주소는 사람을 막을 수 있어 규칙으로 넣지 않고 알림만 남깁니다.
    if (d.action === 'block' && ip && !normalIps.has(ip) && !blockedIps.has(ip)) {
      blockedIps.add(ip);
      rules.push({ effect: 'deny', srcip: ip, evidenceAlertId: d.alertId, reason: d.reason,
        expiresAt: new Date(now.getTime() + TTL_MS).toISOString() });
    }
  }
  await writeFile(join(root, 'xdr', 'web-injection', 'deny-rules.json'), `${JSON.stringify({ schema: 'aleph.xdr.deny-rules.v1', rules }, null, 2)}\n`);
  // alerts.log 는 모듈 여섯 개가 함께 쓰므로, 이 모듈의 이전 줄만 바꿔 넣습니다.
  const logPath = join(root, 'xdr', 'alerts.log');
  const kept = (await readFile(logPath, 'utf8').catch(() => '')).split('\n').filter((l) => l && l.split(' ')[1] !== MODULE);
  await writeFile(logPath, `${[...kept, ...lines].join('\n')}${kept.length + lines.length ? '\n' : ''}`);
  return { rules: rules.length, alerts: lines.length };
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) console.log(JSON.stringify(await respond()));
