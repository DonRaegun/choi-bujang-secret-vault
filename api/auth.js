// 로그인·갱신·로그아웃을 서버에서 대신 부릅니다. 비밀번호와 토큰은 기록하지 않습니다.
import config from '../aleph.config.json' with { type: 'json' };

// 공개(publishable) 키입니다. 화면 코드에는 두지 않습니다.
const PUBLIC_KEY = 'sb_publishable_gvzXekHWZCcqylQFWVN-Bw_RgM7HXEa';
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 4096;

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const send = (status, value) => response.status(status).json(value);
  if (request.method !== 'POST') return send(405, { error: 'METHOD_NOT_ALLOWED' });
  const { action, email, password, refreshToken } = request.body ?? {};
  const call = (path, body, authorization) => fetch(`${config.identityProvider.issuer}/${path}`, {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json', ...(authorization && { authorization }) },
    body: body && JSON.stringify(body),
  });
  try {
    if (action === 'logout') {
      const { authorization } = request.headers;
      if (authorization) await call('logout?scope=local', undefined, authorization);
      return send(200, {});
    }
    let result;
    if (action === 'login' && text(email) && text(password)) {
      result = await call('token?grant_type=password', { email, password });
    } else if (action === 'refresh' && text(refreshToken)) {
      result = await call('token?grant_type=refresh_token', { refresh_token: refreshToken });
    } else return send(400, { error: 'INVALID_REQUEST' });
    if (!result.ok) return send(401, { error: 'LOGIN_FAILED' });
    const session = await result.json();
    return send(200, { accessToken: session.access_token, refreshToken: session.refresh_token });
  } catch {
    return send(502, { error: 'AUTH_UNAVAILABLE' });
  }
}
