// 비공개 사본(notes_backup)에서 메모 한 건만 복원합니다. 사본의 ID·소유자·내용 해시를 대조하고,
// 다른 메모는 건드리지 않으며, 감사 기록(notes_audit)에는 추가만 합니다. 메모 본문은 기록하지 않습니다.
import { createHash, timingSafeEqual } from 'node:crypto';
import config from '../aleph.config.json' with { type: 'json' };
import { deviceApproved } from './device-api.mjs';
import { createLoginVerifier } from './verify-login.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
let verify;

export const noteHash = ({ uid, owner_id: owner, title, content }) =>
  createHash('sha256').update(`${uid}\n${owner}\n${title}\n${content}`, 'utf8').digest('hex');

async function rest(table, query, init = {}) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const response = await fetch(new URL(`/rest/v1/${table}?${query}`, process.env.SUPABASE_URL), {
    ...init, signal: AbortSignal.timeout(8000),
    headers: { apikey: key, 'content-type': 'application/json', prefer: 'return=representation' },
  });
  if (!response.ok) throw Object.assign(new Error('db'), { status: response.status });
  return response.json();
}

const audit = (action, uid, owner, detail) => rest('notes_audit', 'select=id', { method: 'POST',
  body: JSON.stringify({ action, uid, owner_id: owner, detail }) });

export async function handleRestore(request, response, pathId) {
  response.setHeader('Cache-Control', 'no-store');
  const send = (status, value) => response.status(status).json(value);
  if (request.method !== 'POST') return send(405, { error: 'METHOD_NOT_ALLOWED' });
  try {
    verify ??= createLoginVerifier({ config, supabaseSecretKey: process.env.SUPABASE_SECRET_KEY });
    const user = await verify(request.headers.authorization);
    if (!user) return send(401, { error: 'LOGIN_REQUIRED' });
    if (!await deviceApproved(request, user.userId)) return send(403, { error: 'DEVICE_NOT_APPROVED' });
    const id = pathId ?? request.body?.id;
    if (typeof id !== 'string' || !UUID.test(id)) return send(400, { error: 'INVALID_ID' });
    const owner = user.userId;
    // 사본은 요청한 사용자의 소유일 때만 읽습니다. 남의 사본은 있는지조차 알려 주지 않습니다.
    const [saved] = await rest('notes_backup', `uid=eq.${id}&owner_id=eq.${owner}&select=*`);
    if (!saved) { await audit('restore_denied', null, owner, 'no_backup_for_owner'); return send(404, { error: 'NOT_FOUND' }); }
    const expected = Buffer.from(noteHash(saved), 'hex');
    const stored = Buffer.from(String(saved.content_sha256), 'hex');
    if (expected.length !== stored.length || !timingSafeEqual(expected, stored)) {
      await audit('restore_refused', saved.uid, owner, 'backup_hash_mismatch');
      return send(409, { error: 'BACKUP_HASH_MISMATCH' });
    }
    const [current] = await rest('notes', `uid=eq.${id}&select=owner_id`);
    if (current && current.owner_id !== owner) {
      await audit('restore_refused', saved.uid, owner, 'owner_mismatch');
      return send(409, { error: 'OWNER_MISMATCH' });
    }
    await audit('restore_started', saved.uid, owner, 'hash_verified');
    if (current) {
      await rest('notes', `uid=eq.${id}&owner_id=eq.${owner}&select=uid`, { method: 'PATCH',
        body: JSON.stringify({ title: saved.title, content: saved.content }) });
    } else {
      await rest('notes', 'select=uid', { method: 'POST', body: JSON.stringify(
        { uid: saved.uid, owner_id: owner, title: saved.title, content: saved.content }) });
    }
    // 복원 직후 실제 메모를 다시 읽어 ID·소유자·내용 해시를 검증된 사본과 비교합니다.
    // 세 값이 모두 같을 때만 완료로 기록합니다. 다르면 성공으로 기록하지 않습니다.
    const [after] = await rest('notes', `uid=eq.${id}&select=uid,owner_id,title,content`);
    const same = after && after.uid === saved.uid && after.owner_id === saved.owner_id
      && after.owner_id === owner && noteHash(after) === saved.content_sha256;
    if (!same) {
      await audit('restore_mismatch', saved.uid, owner, 'after_restore_check_failed');
      return send(409, { error: 'RESTORE_VERIFY_FAILED' });
    }
    await audit('note_restored', saved.uid, owner, current ? 'updated_verified' : 'recreated_verified');
    return send(200, { id, restored: true, verified: true });
  } catch {
    return send(502, { error: 'RESTORE_UNAVAILABLE' });
  }
}
