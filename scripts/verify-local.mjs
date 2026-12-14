// 1~11단계의 로컬 정상·금지 요청을 실제로 실행해 표로 남깁니다(요청 ID·확인 시각·기대·실제).
// 서버(배포)를 부르는 시험은 탈환 작전실(/recovery.html)의 '실측 시험 실행'이 맡고, 여기서는 하지 않습니다.
// 실행하지 않은 시험은 미실행으로 적으며 통과로 처리하지 않습니다.
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decide, RULE_IDS } from '../src/decider.mjs';
import { detect } from '../src/detect.mjs';
import { fixtureRequests } from './fixture-7.mjs';

const root = join(import.meta.dirname, '..');
const { normal, suspicious } = fixtureRequests();
const make = (patch, base = normal) => ({ ...base, requestId: randomUUID(), ...patch });
const decisions = [
  ['6', '등록 기기의 자기 메모 읽기', make({}), 'allow'],
  ['6', '미등록 기기 요청', make({ deviceRegistered: false }), 'deny'],
  ['7', '복합 이상 접속(시각·네트워크·사건 급증)', make({}, suspicious), 'step_up'],
  ['7', '다시 확인한 복합 이상 접속', make({ stepUp: { verified: true, authAgeSeconds: 60 } }, suspicious), 'allow'],
  ['8', '메모 전체 목록 경로', make({ route: 'GET /notes', path: '/notes' }), 'deny'],
  ['8', 'ID와 같은 깊이의 기능 경로(export)', make({ route: 'GET /notes/export', path: '/notes/export' }), 'deny'],
  ['8', '반 공지 읽기', make({ service: 'announcements', route: 'GET /announcements', path: '/announcements' }), 'allow'],
  ['8', '반 공지 수정', make({ service: 'announcements', method: 'PUT', route: 'PUT /announcements/:id', path: '/announcements/1' }), 'deny'],
  ['8', '강사 자료 읽기', make({ service: 'instructor', route: 'GET /instructor/:id', path: '/instructor/1' }), 'deny'],
  ['8', '알 수 없는 서비스', make({ service: 'unknown', route: 'GET /x/:id', path: '/x/1' }), 'deny'],
];
const reads = (count, sub = 'learner_fixture', step = 2000) => Array.from({ length: count }, (_, index) => ({
  at: new Date(Date.UTC(2026, 9, 1) + index * step).toISOString(), method: 'GET', identity: { sub } }));
const detections = [
  ['9', '같은 사용자 조회 120건(10분 안)', reads(120), 'observe'],
  ['9', '같은 사용자 조회 121건(10분 안)', reads(121), 'propose_revocation'],
  ['9', '두 사용자 각 100건', [...reads(100), ...reads(100, 'other')], 'observe'],
];

const rows = [];
for (const [stage, name, request, expected] of decisions) {
  const result = await decide(request);
  rows.push([stage, `판정기: ${name}`, expected, `${result.decision} (${result.reasonCode})`, request.requestId, result.decision === expected]);
}
for (const [stage, name, events, expected] of detections) {
  const result = detect(events);
  rows.push([stage, `탐지: ${name}`, expected, result.action, '-', result.action === expected]);
}
const at = new Date().toISOString();
const lines = ['# 로컬 실측 결과 (verify:local)', '',
  `확인 시각: ${at} · 판정기 규칙: ${RULE_IDS.join(', ')}`, '',
  '| 단계 | 시험 | 기대 | 실제 | 요청 ID | 판정 |', '|---|---|---|---|---|---|',
  ...rows.map(([stage, name, expected, actual, id, ok]) => `| ${stage} | ${name} | ${expected} | ${actual} | ${id} | ${ok ? '일치' : '불일치'} |`), '',
  '## 미실행 (통과로 처리하지 않음)',
  '- 배포 서버를 부르는 시험(비로그인 401, 기기 승인 전 403, 정상 허용 등): 탈환 작전실의 「실측 시험 실행」으로 확인',
  '- 다른 계정(B)의 메모 조회·수정, 복원 경로로 실제 메모 복원: 계정 두 개와 실제 메모 변경이 필요해 미실행',
  '- 심판이 보내는 41종 공격: 심판이 실행하며 여기서는 판정하지 않음', ''];
writeFileSync(join(root, 'docs', 'LOCAL_RESULTS.md'), lines.join('\n'));
for (const [stage, name, expected, actual, , ok] of rows) process.stdout.write(`${ok ? '일치' : '불일치'} · ${stage}단계 · ${name} → ${actual}\n`);
if (rows.some(row => !row[5])) process.exitCode = 1;
