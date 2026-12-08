// 2단계: 아직 로그인 확인이 없어 누구나 부를 수 있습니다(3단계에서 막습니다).
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return response.status(500).json({ error: 'NOT_CONFIGURED' });
  try {
    const upstream = await fetch(new URL('/rest/v1/notes?select=title,content&order=id', SUPABASE_URL), {
      headers: { apikey: SUPABASE_SECRET_KEY }, signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) return response.status(502).json({ error: 'DATA_UNAVAILABLE' });
    return response.status(200).json({ notes: await upstream.json() });
  } catch {
    return response.status(502).json({ error: 'DATA_UNAVAILABLE' });
  }
}
