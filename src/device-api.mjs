// 기기 승인: 서버가 등록 기기로 확인한 뒤에만 화면이 자료실을 엽니다.
// 기기 식별값은 서버가 만든 HttpOnly 쿠키에만 있고(JavaScript·브라우저 저장소에서 읽을 수 없음),
// DB에는 그 해시만 둡니다. 승인 요청은 대기 상태만 만들며, 승인은 계정 주인이 DB에서 따로 합니다.
import { createHash, randomBytes } from 'node:crypto';
import config from '../aleph.config.json' with { type: 'json' };
import { createLoginVerifier } from './verify-login.mjs';

const COOKIE = 'vault_dev';
let verify;

const hashOf = value => createHash('sha256').update(value).digest('hex');
const cookieOf = header => (typeof header === 'string' ? header.split(';') : [])
  .map(part => part.trim().split('=')).find(([key]) => key === COOKIE)?.[1];

export async function rest(path, init = {}) {
  const response = await fetch(new URL(`/rest/v1/${path}`, process.env.SUPABASE_URL), {
    ...init, signal: AbortSignal.timeout(8000),
    headers: { apikey: process.env.SUPABASE_SECRET_KEY, 'content-type': 'application/json', prefer: 'return=representation' },
  });
  if (!response.ok) throw Object.assign(new Error('db'), { status: response.status });
  return response.json();
}

// 보호 자료 API가 DB에 접근하기 전에 부릅니다. 이 기기(쿠키)와 로그인한 사용자 조합이
// 서버 DB에서 'approved'일 때만 true입니다. 쿠키가 없거나 대기·회수·없음이면 false입니다.
export async function deviceApproved(request, userId) {
  const secret = cookieOf(request.headers?.cookie);
  if (!/^[A-Za-z0-9_-]{43}$/u.test(secret ?? '')) return false;
  const [row] = await rest(`device_approvals?device_hash=eq.${hashOf(secret)}&user_id=eq.${userId}&select=status`);
  return row?.status === 'approved';
}

export async function handleDevice(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const send = (status, value) => response.status(status).json(value);
  if (request.method !== 'GET' && request.method !== 'POST') return send(405, { error: 'METHOD_NOT_ALLOWED' });
  try {
    verify ??= createLoginVerifier({ config, supabaseSecretKey: process.env.SUPABASE_SECRET_KEY });
    const user = await verify(request.headers.authorization);
    if (!user) return send(401, { error: 'LOGIN_REQUIRED' });
    let secret = cookieOf(request.headers.cookie);
    if (!/^[A-Za-z0-9_-]{43}$/u.test(secret ?? '')) secret = null;
    if (!secret && request.method === 'GET') return send(200, { status: 'none' });
    if (!secret) {
      secret = randomBytes(32).toString('base64url');
      response.setHeader('Set-Cookie',
        `${COOKIE}=${secret}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${60 * 60 * 24 * 365}`);
    }
    const hash = hashOf(secret);
    const where = `device_hash=eq.${hash}&user_id=eq.${user.userId}`;
    let [row] = await rest(`device_approvals?${where}&select=status`);
    if (!row && request.method === 'POST') {
      [row] = await rest('device_approvals?select=status', { method: 'POST',
        body: JSON.stringify({ device_hash: hash, user_id: user.userId, status: 'pending' }) });
      await rest('notes_audit?select=id', { method: 'POST', body: JSON.stringify(
        { action: 'device_requested', owner_id: user.userId, detail: `code ${hash.slice(0, 8)}` }) });
    }
    // 승인된 기기만 'approved'입니다. 없거나 대기·회수 상태는 자료를 열지 않습니다.
    const status = row ? (row.status === 'approved' ? 'approved' : row.status === 'revoked' ? 'revoked' : 'pending') : 'none';
    return send(200, { status, code: row ? hash.slice(0, 8) : undefined });
  } catch {
    return send(502, { error: 'DEVICE_UNAVAILABLE' });
  }
}
