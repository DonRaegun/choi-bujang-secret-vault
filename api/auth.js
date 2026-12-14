// 로그인·갱신·로그아웃을 서버에서 대신 부릅니다. 비밀번호와 토큰은 기록하지 않습니다.
// 갱신 토큰은 JavaScript가 읽을 수 없는 HttpOnly 쿠키에만 두고, 화면에는 접근 토큰만 줍니다(브라우저 저장소 미사용).
import config from '../aleph.config.json' with { type: 'json' };

// 공개(publishable) 키입니다. 화면 코드에는 두지 않습니다.
const PUBLIC_KEY = 'sb_publishable_gvzXekHWZCcqylQFWVN-Bw_RgM7HXEa';
const COOKIE = 'vault_rt';
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 4096;
const cookieOf = (header, name) => (typeof header === 'string' ? header.split(';') : [])
  .map(part => part.trim().split('=')).find(([key]) => key === name)?.[1];
const setCookie = (value, maxAge) => `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=${maxAge}`;

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const send = (status, value) => response.status(status).json(value);
  if (request.method !== 'POST') return send(405, { error: 'METHOD_NOT_ALLOWED' });
  const { action, email, password } = request.body ?? {};
  const call = (path, body, authorization) => fetch(`${config.identityProvider.issuer}/${path}`, {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json', ...(authorization && { authorization }) },
    body: body && JSON.stringify(body),
  });
  try {
    if (action === 'logout') {
      const { authorization } = request.headers;
      if (authorization) await call('logout?scope=local', undefined, authorization);
      response.setHeader('Set-Cookie', setCookie('', 0));
      return send(200, {});
    }
    let result;
    if (action === 'login' && text(email) && text(password)) {
      result = await call('token?grant_type=password', { email, password });
    } else if (action === 'refresh') {
      const refreshToken = cookieOf(request.headers.cookie, COOKIE);
      if (!/^[A-Za-z0-9_-]{4,512}$/u.test(refreshToken ?? '')) return send(401, { error: 'LOGIN_REQUIRED' });
      result = await call('token?grant_type=refresh_token', { refresh_token: refreshToken });
    } else return send(400, { error: 'INVALID_REQUEST' });
    if (!result.ok) {
      response.setHeader('Set-Cookie', setCookie('', 0));
      return send(401, { error: 'LOGIN_FAILED' });
    }
    const session = await result.json();
    response.setHeader('Set-Cookie', setCookie(session.refresh_token, 60 * 60 * 24 * 7));
    return send(200, { accessToken: session.access_token });
  } catch {
    return send(502, { error: 'AUTH_UNAVAILABLE' });
  }
}
