// npm run bundle이 부르는 학생의 자기 점검입니다. 심판의 판정이 아닙니다.
// 커밋된 aleph.config.json의 배포 주소로 "읽기(GET) 요청"만 보내고, 실제로 받은 결과만 기록합니다.
// 보내지 못했거나 실행할 수 없는 점검은 not_run으로 남기며 통과로 처리하지 않습니다.
// 토큰·개인키·실명·메모 본문은 기록하지 않습니다.
import { randomUUID } from 'node:crypto';

const FAKE_ID = '00000000-0000-4000-8000-000000000000';

function appUrl(config) {
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  return app;
}

// [점검 ID, 경로, 기대 상태 목록, 설명]
const READS = [
  ['anonymous_old_data_read', '/data.json', [404], '비로그인으로 옛 공개 자료 경로를 읽어도 가상 메모가 없어야 함(404)'],
  ['anonymous_notes_list', '/api/notes', [401], '로그인 없이 메모 목록을 요청하면 거부(401)'],
  ['anonymous_note_by_id', `/api/notes/${FAKE_ID}`, [401], '로그인 없이 메모 한 건을 요청하면 거부(401)'],
  ['anonymous_device_status', '/api/device', [401], '로그인 없이 기기 승인 상태를 요청하면 거부(401)'],
  ['anonymous_status_summary', '/api/status', [401], '로그인 없이 서버 요약을 요청하면 거부(401)'],
  ['restore_route_read_method', `/api/restore/${FAKE_ID}`, [405], '복구 경로는 POST만 받으므로 GET은 거부(405)'],
  ['app_manifest_served', '/manifest.webmanifest', [200], '접속 앱 설정 파일이 제공됨(200)'],
];

export async function runAttackChecks(config) {
  const app = appUrl(config);
  if (typeof config.sampleMarker !== 'string' || !config.sampleMarker) throw new Error('가상 메모의 확인 표시를 넣어 주세요.');
  const results = [];
  for (const [attackId, path, expectedStatuses, expected] of READS) {
    let observed;
    try {
      const response = await fetch(new URL(path, app), {
        method: 'GET', redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: { 'x-check-id': randomUUID() },
        alephEvidence: { caseId: attackId, requestKey: 'probe' },
      });
      observed = `HTTP ${response.status} (${expectedStatuses.includes(response.status) ? '기대와 같음' : '기대와 다름'})`;
    } catch {
      observed = 'not_run: 배포 주소에 요청을 보내지 못함(네트워크 제한 또는 배포 오류)';
    }
    results.push({ attackId, expected, observed });
  }
  // 아래 점검은 이 명령으로 실행할 수 없어 미실행으로 남깁니다.
  results.push(
    { attackId: 'cross_user_note_read', expected: '다른 계정의 메모 요청은 404로 거부', observed: 'not_run: 로그인한 계정 두 개가 필요해 이 명령에서 실행하지 않음' },
    { attackId: 'restore_after_tamper', expected: '변조된 메모를 사본으로 복원하고 해시를 대조', observed: 'not_run: 실제 메모를 바꾸는 시험이라 이 명령에서 실행하지 않음' },
  );
  return results;
}
