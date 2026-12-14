// 안전 정책(판정기 규칙·allowedRoutes·DB 접근 정책)의 사본과 확인용 해시를 다룹니다.
// 실제 운영 정책(src, aleph.config.json, supabase)은 읽기만 합니다. 되돌리는 대상은 시험 사본뿐입니다.
//   snapshot : 지금 정책의 사본을 backup/policy-snapshot.json 에 만듭니다.
//   verify   : 사본의 해시를 확인하고 지금 정책과 비교합니다(읽기 전용).
//   simulate : 시험 사본(backup/policy-test-copy.json)에서 규칙 한 줄을 일부러 바꿔 침공을 흉내 냅니다.
//   restore  : 검증한 사본과 시험 사본의 차이를 보여 줍니다. --apply 를 붙여야 시험 사본을 되돌립니다.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SNAPSHOT = join(root, 'backup', 'policy-snapshot.json');
const TEST_COPY = join(root, 'backup', 'policy-test-copy.json');
const ITEMS = ['decider', 'allowedRoutes', 'dbPolicy'];
const hashOf = items => createHash('sha256').update(JSON.stringify(ITEMS.map(key => items[key]))).digest('hex');

function currentItems() {
  const config = JSON.parse(readFileSync(join(root, 'aleph.config.json'), 'utf8'));
  return {
    decider: readFileSync(join(root, 'src', 'decider.mjs'), 'utf8'),
    allowedRoutes: config.allowedRoutes,
    dbPolicy: readFileSync(join(root, 'supabase', 'schema.sql'), 'utf8'),
  };
}
function write(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}
function readVerified() {
  if (!existsSync(SNAPSHOT)) throw new Error('정책 사본이 없습니다. 먼저 npm run policy:snapshot 을 실행하세요.');
  const saved = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
  if (!saved?.items || ITEMS.some(key => saved.items[key] === undefined) || saved.sha256 !== hashOf(saved.items)) {
    throw new Error('정책 사본의 해시가 맞지 않습니다. 복원을 중단합니다.');
  }
  return saved;
}
const lines = value => (typeof value === 'string' ? value : JSON.stringify(value, null, 1)).split('\n');
function diff(from, to) {
  const a = lines(from), b = lines(to);
  return [...a.filter(line => !b.includes(line)).map(line => `- ${line.trim()}`),
    ...b.filter(line => !a.includes(line)).map(line => `+ ${line.trim()}`)];
}
function changes(from, to) {
  return ITEMS.map(key => ({ key, lines: diff(from[key], to[key]) })).filter(item => item.lines.length);
}
function show(title, list) {
  process.stdout.write(`${title}\n`);
  if (!list.length) process.stdout.write('  (차이 없음)\n');
  for (const item of list) {
    process.stdout.write(`  [${item.key}]\n`);
    for (const line of item.lines) process.stdout.write(`    ${line}\n`);
  }
}

const [command, flag] = process.argv.slice(2);
try {
  if (command === 'snapshot') {
    const items = currentItems();
    write(SNAPSHOT, { version: 1, sha256: hashOf(items), items });
    process.stdout.write(`정책 사본을 만들었습니다. 해시 ${hashOf(items)}\n`);
  } else if (command === 'verify') {
    const saved = readVerified();
    process.stdout.write(`사본 해시 확인: 일치 (${saved.sha256})\n`);
    show('지금 운영 정책과 사본의 차이(읽기 전용):', changes(saved.items, currentItems()));
  } else if (command === 'simulate') {
    const saved = readVerified();
    const target = "'DELETE /notes/:id']";
    if (!saved.items.decider.includes(target)) throw new Error('시험 변경 위치를 찾지 못해 중단합니다.');
    const items = { ...saved.items, decider: saved.items.decider.replace(target, "'DELETE /notes/:id', 'GET /notes']") };
    write(TEST_COPY, { version: 1, sha256: hashOf(items), items });
    process.stdout.write(`시험 사본에서 규칙 한 줄을 일부러 바꿨습니다(운영 정책은 그대로).\n복원할 버전: ${saved.sha256}\n`);
    show('검증한 사본과 시험 사본의 차이:', changes(saved.items, items));
  } else if (command === 'restore') {
    const saved = readVerified();
    if (!existsSync(TEST_COPY)) throw new Error('시험 사본이 없습니다. 먼저 npm run policy:simulate 를 실행하세요.');
    const test = JSON.parse(readFileSync(TEST_COPY, 'utf8'));
    process.stdout.write(`복원할 버전: ${saved.sha256}\n대상: 시험 사본(backup/policy-test-copy.json). 운영 정책과 감사 기록은 건드리지 않습니다.\n`);
    show('복원하면 바뀔 항목:', changes(test.items, saved.items));
    if (flag !== '--apply') {
      process.stdout.write('미리보기입니다. 되돌리려면 npm run policy:restore -- --apply 를 실행하세요.\n');
    } else {
      // 적용 직전에 사본을 다시 읽어 해시를 검증합니다. 사본이 없거나 검증에 실패하면 여기서 중단합니다.
      const recheck = readVerified();
      if (recheck.sha256 !== saved.sha256) throw new Error('미리보기 뒤 사본이 바뀌었습니다. 복원을 중단합니다.');
      write(TEST_COPY, { version: 1, sha256: recheck.sha256, items: recheck.items });
      const after = JSON.parse(readFileSync(TEST_COPY, 'utf8'));
      if (after.sha256 !== hashOf(after.items) || after.sha256 !== saved.sha256) throw new Error('복원 뒤 해시가 맞지 않습니다.');
      process.stdout.write('시험 사본을 검증한 사본으로 되돌렸고 해시가 일치합니다.\n');
    }
  } else {
    throw new Error('사용법: node scripts/policy-backup.mjs snapshot|verify|simulate|restore [--apply]');
  }
} catch (error) {
  process.stderr.write(`정책 사본 첫 오류: ${error.message}\n`);
  process.exitCode = 1;
}
