// 서버가 검증한 사용자 ID와 owner_id가 같은 행만 다룹니다. 요청의 owner_id는 믿지 않습니다.
import { randomUUID } from 'node:crypto';
import config from '../aleph.config.json' with { type: 'json' };
import { deviceApproved } from './device-api.mjs';
import { createLoginVerifier } from './verify-login.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const COLUMNS = 'id:uid,title,body:content';
let verify;

async function db(query, init = {}) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const response = await fetch(new URL(`/rest/v1/notes?${query}`, process.env.SUPABASE_URL), {
    ...init, signal: AbortSignal.timeout(8000),
    headers: { apikey: key, 'content-type': 'application/json', prefer: 'return=representation' },
  });
  if (!response.ok) throw Object.assign(new Error('db'), { status: response.status });
  return response.json();
}

function input(body) {
  const { id, title, body: content } = body && typeof body === 'object' ? body : {};
  if (typeof title !== 'string' || !title.trim() || title.length > 200
      || typeof content !== 'string' || content.length > 4000) return null;
  return { id, title, content };
}

export async function handleNotes(request, response, id) {
  response.setHeader('Cache-Control', 'no-store');
  const send = (status, value) => response.status(status).json(value);
  try {
    verify ??= createLoginVerifier({ config, supabaseSecretKey: process.env.SUPABASE_SECRET_KEY });
    const user = await verify(request.headers.authorization);
    if (!user) return send(401, { error: 'LOGIN_REQUIRED' });
    // 메모를 읽거나 바꾸기 전에(DB 접근 전에) 서버가 이 기기를 승인된 기기로 확인합니다.
    if (!await deviceApproved(request, user.userId)) return send(403, { error: 'DEVICE_NOT_APPROVED' });
    const method = request.method;
    if (id === undefined) {
      if (method === 'GET') {
        return send(200, await db(`select=${COLUMNS}&owner_id=eq.${user.userId}&order=id`));
      }
      if (method !== 'POST') return send(405, { error: 'METHOD_NOT_ALLOWED' });
      const note = input(request.body);
      if (!note || (note.id !== undefined && !UUID.test(note.id))) return send(400, { error: 'INVALID_NOTE' });
      const uid = note.id ?? randomUUID();
      await db('select=uid', { method: 'POST', body: JSON.stringify(
        { uid, owner_id: user.userId, title: note.title, content: note.content }) });
      return send(201, { id: uid });
    }
    if (!UUID.test(id)) return send(404, { error: 'NOT_FOUND' });
    const query = `uid=eq.${id}&owner_id=eq.${user.userId}&select=${COLUMNS}`;
    let rows;
    if (method === 'GET') rows = await db(query);
    else if (method === 'DELETE') rows = await db(query, { method: 'DELETE' });
    else if (method === 'PUT') {
      const note = input(request.body);
      if (!note) return send(400, { error: 'INVALID_NOTE' });
      rows = await db(query, { method: 'PATCH', body: JSON.stringify({ title: note.title, content: note.content }) });
    } else return send(405, { error: 'METHOD_NOT_ALLOWED' });
    if (rows.length) return send(200, rows[0]);
    console.warn('notes_denied', method, 'not_owner_or_missing'); // 토큰·ID는 기록하지 않습니다.
    return send(404, { error: 'NOT_FOUND' });
  } catch (error) {
    if (error.status === 409) return send(409, { error: 'ALREADY_EXISTS' });
    return send(502, { error: 'DATA_UNAVAILABLE' });
  }
}
