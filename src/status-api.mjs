// 탈환 작전실이 읽는 실제 서버 기록 요약입니다. 로그인과 승인된 기기가 필요하고, 메모 본문은 돌려주지 않습니다.
import config from '../aleph.config.json' with { type: 'json' };
import snapshot from '../backup/policy-snapshot.json' with { type: 'json' };
import { RULE_IDS } from './decider.mjs';
import { DETECT_RULE } from './detect.mjs';
import { deviceApproved, rest } from './device-api.mjs';
import { createLoginVerifier } from './verify-login.mjs';

let verify;
const count = (rows, key) => rows.reduce((sum, row) => ({ ...sum, [row[key]]: (sum[row[key]] ?? 0) + 1 }), {});

export async function handleStatus(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const send = (status, value) => response.status(status).json(value);
  if (request.method !== 'GET') return send(405, { error: 'METHOD_NOT_ALLOWED' });
  try {
    verify ??= createLoginVerifier({ config, supabaseSecretKey: process.env.SUPABASE_SECRET_KEY });
    const user = await verify(request.headers.authorization);
    if (!user) return send(401, { error: 'LOGIN_REQUIRED' });
    if (!await deviceApproved(request, user.userId)) return send(403, { error: 'DEVICE_NOT_APPROVED' });
    const me = `owner_id=eq.${user.userId}`;
    const [backups, audit, devices] = await Promise.all([
      rest(`notes_backup?${me}&select=backed_up_at&order=backed_up_at.desc`),
      rest(`notes_audit?${me}&select=action,at&order=id.desc&limit=200`),
      rest(`device_approvals?user_id=eq.${user.userId}&select=status`),
    ]);
    return send(200, {
      generatedAt: new Date().toISOString(),
      step: config.step,
      decider: { ruleIds: RULE_IDS },
      detection: DETECT_RULE,
      allowedRoutes: config.allowedRoutes,
      policySnapshot: { sha256: snapshot.sha256 },
      backup: { notes: backups.length, latest: backups[0]?.backed_up_at ?? null },
      audit: { counts: count(audit, 'action'), latest: audit[0] ?? null },
      devices: count(devices, 'status'),
    });
  } catch {
    return send(502, { error: 'STATUS_UNAVAILABLE' });
  }
}
