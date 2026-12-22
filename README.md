# 최 부장 비밀 자료실과 보안 Agent(케셰브)

BYTE BACK 방어전 과제 저장소입니다. 가상 자료만 쓰며 실제 학생 자료·토큰·비밀키는 없습니다.

| 구성 | 위치 | 하는 일 | 실행 환경 |
|---|---|---|---|
| 보호 자료실(1~12단계) | `api/`, `src/`, `public/`, `supabase/` | 로그인·기기 승인·구역 규칙으로 가상 메모를 보호하는 웹 자료실 | Vercel, Supabase, Node.js 22 이상 |
| XDR 판단 모듈(보너스) | `xdr/` | 수업용 경보 여섯 종류를 차단·알림·기록으로 나눔 | Node.js 22 이상, 인터넷 불필요 |
| 보안 Agent 앱 케셰브(13단계~) | `on-client/` | 내 로그인·접속 판정·보안 기록·AI 설명·조치 상태·취약점 조회를 보여 주는 로컬 앱 | Windows PC, Node.js 24.19.0 기준(22~24) |

**케셰브를 켜는 방법, 구성도, 제공·학생 구분, 오류별 해결, 확인 범위는 [on-client/docs/STUDENT_RUNBOOK.md](on-client/docs/STUDENT_RUNBOOK.md)에 있습니다.** 새 환경 재현 기록, 백업·복원, 버전과 미확인 항목은 [on-client/docs/STUDENT_RELEASE_RECORD.md](on-client/docs/STUDENT_RELEASE_RECORD.md)에 있습니다. 현재는 검증 중인 버전이며 v1.0이 아닙니다. 화면만 빨리 보려면 `on-client` 폴더에서 `npm run demo`를 실행하고 `http://127.0.0.1:5189`를 엽니다. 예제 자료이며 실제 연결이 아닙니다.

아래는 1단계 시작 틀의 원래 안내와 단계별 저장점 기록입니다.

## BYTE BACK 방어전 시작 틀 R5 (제공 안내)

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 2단계 저장점

- 가상 메모는 학습용 Supabase `notes` 테이블에 있고, 화면은 `/api/notes`로 읽습니다. 테이블 정의는 `supabase/schema.sql`입니다.
- 서버 함수는 Vercel 환경변수 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 읽습니다. 값은 저장소에 넣지 않습니다.

### 확인 방법

1. 최신 저장소와 배포 파일에서 메모 본문을 검색합니다: `git grep "실습용 가[상]"` 결과가 없어야 합니다.
2. 배포의 `/data.json`은 404, `/aleph.json`은 200이어야 합니다.

### 남은 약점

- `/api/notes`는 로그인 확인이 없어 누구나 부를 수 있습니다.
- 1단계의 옛 공개 커밋과 옛 배포에는 메모가 남아 있어, 과거 노출은 해소되지 않았습니다.

## 3단계 저장점

- Supabase Auth 이메일·비밀번호 로그인과 로그아웃이 있습니다. 서버는 `src/verify-login.mjs`로 토큰을 검사하고, 없거나 틀리면 401 JSON을 돌려줍니다.
- 로그인한 사용자는 메모를 추가·수정·삭제할 수 있습니다. 목록은 본인 메모만 보입니다.
- 확인: 시크릿 창에서 `/api/notes`는 401, 로그인하면 본인 메모가 보입니다.
- 남은 약점: 메모 ID를 알면 다른 로그인 사용자가 읽고 고치고 지울 수 있습니다(4단계에서 막습니다). 옛 커밋·배포의 과거 노출도 남아 있습니다.

## 4단계 저장점

- API는 목록·한 건 조회·수정·삭제 모두 검증된 사용자 ID와 `owner_id`가 같은 행만 다룹니다. 남의 메모는 404입니다.
- DB는 `anon` 권한이 없고, `authenticated`는 RLS 정책으로 본인 행만 읽고 쓸 수 있습니다(`supabase/schema.sql`).
- 확인: B 계정에는 B 메모만 보여야 합니다.
- 남은 약점: 옛 커밋·배포의 과거 노출은 남아 있습니다.

## 5단계 저장점

- 메모 읽기·추가·수정·삭제는 `/api/notes`로만 하고, 로그인·갱신·로그아웃은 `/api/auth`가 대신 부릅니다. 화면 코드에는 Supabase 키가 없습니다.
- `public.notes`의 `PUBLIC`·`anon`·`authenticated` 직접 권한을 회수합니다(`supabase/schema.sql`). 서버 함수의 로그인·소유자 검사는 그대로입니다.
- 확인: 원본 자료 API를 공개 키로 직접 불러도 메모가 나오지 않아야 합니다.
- 남은 약점: `/api/auth`에 자체 시도 횟수 제한이 없고, 토큰을 브라우저 저장소에 둡니다. 옛 커밋·배포의 과거 노출도 남아 있습니다.

## 6단계 저장점

- 판정기(`src/decider.mjs`)에 규칙 `device_registered`를 넣었습니다. 요청의 `deviceRegistered`가 `true`일 때만 `allow`(이유 `approved`), 아니거나 값이 없으면 `deny`(이유 `device_not_registered`)입니다. 다른 요청 값은 읽지 않습니다.
- 확인 순서: `npm run decider:test`를 실행해 「등록 기기의 정상 요청」과 「미등록 기기의 가상 요청」이 모두 `통과`로 나오는지 봅니다. 이 연습은 심판 판정이 아니며, 미등록 기기 공격은 심판이 확인합니다.
- 설치할 접속 프로그램은 없습니다. 기존 자료실 주소와 화면은 그대로입니다.
- 남은 약점: 기기 등록 하나만 판단하며 위치·재인증·이상 접속 규칙은 다음 단계에서 추가합니다.

## 7단계 저장점

- 판정기에 규칙 `step_up_required`를 더했습니다. 평소와 다른 시각(밤 11시~새벽 6시 전), 낯선 네트워크, 최근 10분 안 위험 사건 10건 이상이 **모두** 겹치고 아직 다시 확인하지 않았으면 `step_up`(이유 `step_up_required`)입니다. 다시 확인(`stepUp.verified`)했으면 허용합니다. 지역 하나만으로는 막지 않습니다. 값이 없거나 `unknown`이면 정상값으로 채우지 않고 이상으로도 보지 않습니다.
- 기기 규칙 `device_registered`는 그대로입니다(미등록 기기는 가장 먼저 거부).
- 확인 순서: `npm run decider:test`(정상 허용·미등록 거부·복합 이상 추가 확인·다시 확인 뒤 허용)와 `npm run fixture:7`(정상 allow, 복합 이상 step_up). 모두 가상 요청 연습이며 심판 판정이 아닙니다.
- 미실행: 제공 엔진의 재로그인 시각 확인 계약이 이 저장소에 없어, 추가 확인 전 실제 자료 차단은 시험하지 않았습니다.

## 8단계 저장점

- 판정기에 구역 규칙 `resource_zone`을 더했습니다(서비스와 정확한 경로 모양만 봅니다). 메모는 `GET·PUT·DELETE /notes/:id`(ID 하나를 고르는 경로)만 허용하고, ID 없는 목록·생성 경로와 알 수 없는 경로, 강사 자료는 거부(`resource_not_allowed`)합니다. 반 공지는 읽기만 허용하고 쓰기는 모두 거부합니다. 메모 ID 형식은 좁히지 않고, 쿼리·역할은 읽지 않습니다.
- 자료 API(`src/notes-api.mjs`)는 서버가 검증한 사용자와 저장된 `owner_id`를 대조합니다. 남의 메모는 404이며 요청 본문의 역할은 믿지 않습니다. 사유만 짧게 기록하고 토큰·ID는 남기지 않습니다. 강사 공지 수정은 이 저장소에 관리 경로가 없어 만들지 않았습니다.
- `allowedRoutes`는 판정기가 허용하는 `/api/notes/:id`의 세 경로만 적었습니다. 화면의 목록·추가(`/api/notes`)는 서버가 본인 메모만 돌려주는 기존 경로로 계속 동작합니다.
- 확인: `npm run decider:test`, `npm run fixture:7`(가상 요청 연습, 심판 판정 아님).
- 불확실: 이유 코드 `resource_not_allowed`가 운영 등록부의 허용 목록에 있는지 이 저장소에서 확인할 수 없습니다.

## 9단계 저장점

- 탐지 함수(`src/detect.mjs`)의 규칙 `burst_read`: 같은 `identity.sub`의 `GET` 사건이 어느 10분 구간(시작 포함, 끝 제외)에서든 120건을 **넘으면** `{action:'propose_revocation', reasonCode:'burst_read', subject}`, 아니면 `{action:'observe'}`를 돌려줍니다. 정확히 120건, 10분 밖으로 흩어진 조회, 여러 사용자를 합친 건수는 의심이 아닙니다. 사건에서 `at`·`method`·`identity.sub`만 읽고 다른 값은 쓰거나 저장하지 않습니다.
- 판정기(`src/decider.mjs`)와 자료 API는 바꾸지 않았습니다. 회수 API나 기기 권한 변경은 만들지 않았습니다.
- 확인: `npm run detect:test`(가상 사건 연습). 운영 반 엔진의 사건 전달·접속 회수가 연결됐다는 뜻이 아니며 심판 판정도 아닙니다.

## 10단계 저장점

### 안전 정책 사본 (시험 사본만 되돌립니다)
- 안전 정책 = `src/decider.mjs` 규칙 + `aleph.config.json`의 `allowedRoutes` + DB 접근 정책(`supabase/schema.sql`).
- `npm run policy:snapshot`: 지금 정책의 사본과 해시를 `backup/policy-snapshot.json`에 만듭니다(단계 11·12에서 정책을 바꾼 뒤에는 검증한 뒤 다시 만듭니다).
- `npm run policy:verify`: 사본 해시를 확인하고 지금 운영 정책과 비교합니다(읽기 전용).
- `npm run policy:simulate`: 시험 사본에서 규칙 한 줄을 일부러 바꿔 침공을 흉내 내고, 복원할 버전(해시)과 차이만 보여 줍니다.
- `npm run policy:restore`: 복원할 버전과 바뀔 항목을 미리 보여 줍니다. `npm run policy:restore -- --apply`를 붙여야 시험 사본이 되돌아갑니다.
- 사본이 없거나 해시가 맞지 않으면 중단합니다. 실제 운영 정책 파일과 감사 기록은 건드리지 않습니다.
- 복원 순서(`policy:restore`): ① 사본을 읽어 해시를 검증(없거나 실패하면 중단) → ② 복원할 버전(해시)과 바뀔 항목을 화면에 보여 줌 → ③ 사람이 확인한 뒤 `-- --apply`를 붙여 실행 → ④ `--apply` 직전에 사본을 **다시 읽어 해시를 한 번 더 검증**(없거나 실패하거나 ②의 버전과 다르면 복원하지 않고 중단) → ⑤ 시험 사본만 되돌리고 복원 뒤 해시 일치를 확인. 검증에 실패했는데 복원하는 경로는 없습니다.

### 메모 한 건 복원
- 비공개 사본은 Supabase의 서버 전용 테이블 `notes_backup`(메모 본문 포함, 브라우저 역할 권한 없음)에 있고, 복원·거부 기록은 추가만 되는 `notes_audit`에 남습니다(본문은 기록하지 않음).
- 복원 경로: `POST /api/restore/:id` (본문 `{ "id": "…" }`로 부르는 `POST /api/restore`도 받습니다). 로그인한 사용자가 **자기** 메모 사본만 복원합니다. `aleph.config.json`의 `restoreRoute`에 적었습니다.
- 복원 전에 사본의 ID·소유자·내용 해시(`sha256(uid\nowner_id\ntitle\ncontent)`)를 대조합니다. 맞지 않으면 409로 중단하고, 사본이 없거나 남의 것이면 404입니다. 다른 메모는 건드리지 않습니다.
- 복원 대상(시험 계정 B의 가상 메모 한 건) ID: `eb00ad8c-80a8-4eff-981c-b00f86593915`. 서비스는 `notes`, 경로는 `/api/restore/eb00ad8c-80a8-4eff-981c-b00f86593915`입니다.
- 복원 뒤 대조(필수): 복원 직후 서버가 **실제 메모를 다시 읽어** ID·소유자·내용 해시를 검증된 사본과 비교합니다. 세 값이 모두 같을 때만 감사 기록에 `note_restored`(완료)를 남기고 200 `{restored:true, verified:true}`를 돌려줍니다. 하나라도 다르면 완료로 기록하지 않고 `restore_mismatch`만 남기며 409(`RESTORE_VERIFY_FAILED`)로 끝냅니다. 다른 메모와 기존 감사 기록은 어떤 경우에도 바꾸거나 지우지 않습니다.
- 손으로 확인하는 순서: ① 복원 경로 호출 → ② 응답의 `verified:true` 확인 → ③ 해당 메모를 다시 읽어 ID·소유자가 같고 내용이 사본과 같은지 확인 → ④ `notes_audit`에서 그 ID의 마지막 기록이 `note_restored`인지 확인(`restore_mismatch`라면 복원 실패).
- 주의: 복원하면 사본을 만든 뒤 고친 내용은 사본 내용으로 돌아갑니다.

### 복구 뒤 다시 실행할 순서 (1~9단계)
1. `npm run policy:verify` — 사본과 운영 정책이 같은지 확인
2. `npm run decider:test`, `npm run fixture:7`, `npm run detect:test` — 6~9단계 가상 요청 연습
3. 비로그인으로 `/api/notes` 호출 → 401, `/data.json` → 404 (1~3단계)
4. A로 로그인해 자기 메모 읽기·추가·수정·삭제가 되는지, B로 로그인하면 B 메모만 보이는지 확인 (4단계)
5. 원본 자료 API를 공개 키로 직접 불러 메모가 나오지 않는지 확인 (5단계)

### 실행 상태
- 실행함: 정책 사본 만들기·검증·시험 변경·미리보기·되돌리기, 사본 해시 변조 시 중단.
- 미실행: 위 복구 뒤 순서 중 3~5(배포 환경에서 직접 확인), 심판이 B 메모를 변조·삭제한 뒤 복구 경로를 부르는 시험.

## 11단계 저장점

- **접속 화면(설치형 웹앱)**: `public/manifest.webmanifest`(앱 이름·아이콘·standalone)와 `public/icon.svg`를 붙였습니다. 오프라인이면 안내 문구만 보여 주고, 서비스 워커로 자료를 저장해 두지 않습니다. 앱 설치는 편의 기능일 뿐 기기 승인과 무관하며, 서버의 승인 결과만 자료실을 엽니다.
- **기기 승인 흐름**: 로그인 뒤 화면은 먼저 `GET /api/device`로 서버에 이 기기의 상태를 묻습니다. `승인된 기기`일 때만 자료실(메모 목록)을 열고, `없음·대기·회수` 상태에서는 자료를 요청하지도 표시하지도 않습니다. "이 기기 승인 요청" 버튼은 `POST /api/device`로 **대기 상태만** 만듭니다(권한을 주지 않음). 승인·회수는 계정 주인이 SQL Editor에서 `device_approvals`의 상태를 바꿔서만 합니다(`supabase/schema.sql` 끝의 예시 참고).
- **기기 식별값·토큰은 브라우저 저장소에 없음**: 기기 식별값(`vault_dev`)과 갱신 토큰(`vault_rt`)은 서버가 준 HttpOnly·Secure·SameSite=Strict 쿠키에만 있어 JavaScript가 읽을 수 없습니다. 접근 토큰은 페이지 메모리에만 있고, 새로 열면 쿠키로 다시 받습니다. DB에는 기기 식별값의 해시만 저장하고, 요청·승인 기록은 `notes_audit`(추가만)에 남깁니다. 기기 개인키는 만들지 않았습니다.
- **로그인과 화면**: 화면 코드에는 Supabase 키가 없고, 로그인·갱신·로그아웃은 `/api/auth`가 처리합니다. 기존 보호 요청(`/api/notes…`)의 정상·거부 결과는 그대로입니다.
- 확인: ① 새 기기(또는 쿠키 없는 창)로 로그인하면 자료가 없고 승인 요청만 보입니다. ② 화면에 보인 기기 코드로 주인이 승인하면 기존 자료실이 열립니다. ③ 비로그인 `/api/device`는 401입니다.
- **서버에서도 승인 확인**: 메모 API(`src/notes-api.mjs`: 목록·단건 조회·추가·수정·삭제)와 복원 API(`src/restore-api.mjs`)는 로그인 확인 직후, **DB에 접근하기 전에** 이 기기(쿠키)와 사용자 조합이 `device_approvals`에서 `approved`인지 확인합니다. 아니면 403 `DEVICE_NOT_APPROVED`로 거부합니다. 화면의 버튼이나 설치 여부는 영향을 주지 않습니다.
- 한계: 직접 확인(로그인한 화면 시험)은 아직 하지 않았습니다. 기기 승인 쿠키가 없는 호출(예: 토큰만 가진 외부 도구)은 승인 전에는 자료를 받지 못합니다.

## 12단계 저장점 — 탈환 작전실과 재현 안내

검사 기준 커밋은 이 단계 저장점 커밋입니다(`git log -1`과 배포의 `/aleph.json`의 `commit`이 같아야 합니다).

### 출처: 제공 엔진과 학생 작업의 구분
- **제공(ALEPH SDP 엔진 사용)**: 요청을 먼저 확인하는 운영 엔진(신원·기기·경로 확인과 접속 회수 집행), 심판 서버, 시작 틀(`src/verify-login.mjs`, `docs/`의 계약 문서, `scripts/fixture-7.mjs`·`decider-test.mjs`·`detect-test.mjs`·`bundle.mjs`). 이 저장소는 그 엔진을 만들거나 대체하지 않고, 엔진이 전달한 요청·사건만 읽습니다.
- **학생(이 저장소에서 직접 만든 것)**: 자료 API(`src/notes-api.mjs`, 본인 소유만), 로그인 중계(`api/auth.js`), 판정기 규칙(`src/decider.mjs`: `device_registered`·`resource_zone`·`step_up_required`), 탐지 규칙(`src/detect.mjs`: `burst_read`), 복원(`src/restore-api.mjs`, `scripts/policy-backup.mjs`), 기기 승인(`src/device-api.mjs`), 접속 앱(`public/`)과 탈환 작전실(`public/recovery.html`, `src/status-api.mjs`).
- 비밀값은 저장소에 없습니다. `SUPABASE_URL`·`SUPABASE_SECRET_KEY`는 Vercel 환경변수에만 있습니다.

### 탈환 작전실 (`/recovery.html`)
- 로그인한 승인 기기에서 열면 `GET /api/status`가 돌려준 **서버 값**을 그대로 보여 줍니다: 판정기 규칙, 탐지 규칙, 허용 경로, 정책 사본 해시, 복구 사본 수, 내 계정의 감사 기록 집계, 기기 승인 상태. 메모 본문은 표시하지 않습니다.
- 「실측 시험 실행」은 이 기기에서 실제 요청을 보내고 단계·요청·기대·실제 결과·요청 ID(`x-vercel-id`)·확인 시각을 표로 남깁니다. 로그인하지 않았거나 승인되지 않았으면 해당 항목과 요약은 **미실행**으로 표시합니다.
- 화면의 성공 문구는 통과 근거가 아닙니다. 심판의 41종 공격은 이 화면이 통과로 표시하지 않습니다.

### 로컬 실측표
- `npm run verify:local`: 판정기(6~8단계)·탐지(9단계)의 정상·금지 가상 요청을 실제로 실행하고 `docs/LOCAL_RESULTS.md`에 기대·실제·요청 ID·시각을 적습니다. 마지막 실행 결과는 그 파일에 있습니다. 실행하지 않은 시험(두 번째 계정 시험, 실제 메모 복원, 41종 공격)은 그 파일에 미실행으로 적혀 있습니다.

### 설치·실행·중지·복구
1. 설치: 저장소를 받아 `npm install` (Node 22 이상). 배포는 Vercel에서 이 저장소를 연결하고 환경변수 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`를 직접 입력합니다(값은 채팅·Git에 쓰지 않습니다).
2. DB: Supabase SQL Editor에서 `supabase/schema.sql`을 순서대로 실행합니다(메모 본문·백업 사본 내용은 파일에 없으므로 직접 입력·복사).
3. 실행(시험): `npm run decider:test`, `npm run fixture:7`, `npm run detect:test`, `npm run verify:local`. 배포한 화면에서는 로그인 → 기기 승인 요청 → 계정 주인이 `device_approvals`를 승인 → 자료실과 탈환 작전실이 열립니다.
4. 중지: 문제가 생긴 기기는 `device_approvals.status`를 `revoked`로 바꾸면 자료 API가 403으로 거부합니다. 탐지 규칙(`detect`)은 회수 **제안**만 돌려주며, 실제 접속 회수는 제공 엔진이 집행합니다.
5. 복구: `npm run policy:verify` → `npm run policy:simulate` → `npm run policy:restore`(미리보기) → `npm run policy:restore -- --apply`는 정책 시험 사본만 되돌립니다. 메모 한 건 복구는 `POST /api/restore/:id`이며 복원 뒤 ID·소유자·내용 해시를 사본과 대조합니다(10단계 절 참고).

### 현재 확인 상태
- 실행해 확인함: 위 로컬 명령들, 배포의 비로그인 요청 거부와 `manifest` 응답.
- 미실행: 로그인한 승인 기기에서 탈환 작전실의 서버 요약과 정상 허용 시험, 두 계정(A·B) 사이의 격리 확인, 복원 경로의 실제 메모 복원, 심판의 41종 공격.

## 보너스 xdr-01 · 무차별 로그인

- `xdr/brute-force/read-alerts.mjs`: 경보에서 시각·출발 주소·계정·규칙 수준·설명만 뽑는 확인용 읽기 모듈(원본 수정 없음, 비밀값 가림).
- `xdr/brute-force/patterns.json`: 패턴 2개와 근거 한 줄씩(MITRE ATT&CK T1110, T1110.003).
- `xdr/brute-force/decide.mjs`: import 없이 혼자 계산합니다. 확신도 0.85 이상 block, 0.5 이상 alert, 그 아래 record.
- `xdr/brute-force/respond.mjs`: block 결과만 만료 시각(1시간)·근거 경보 번호가 붙은 거부 규칙 후보(`xdr/brute-force/deny-rules.json`)로 쓰고, 알림은 `xdr/alerts.log`에 한 줄씩 남깁니다.
- 다시 실행: `npm run xdr:run -- brute-force` 다음 `node xdr/brute-force/respond.mjs`. 시험 경보 28건 결과는 block 10 · alert 9 · record 9이고 정상 이벤트를 막은 경우는 없습니다(실행해서 확인).
- 한계: 현재 판정기 요청 계약(`docs/DECIDER_REQUEST.md`)에는 출발 주소가 없어, 거부 규칙 후보를 `src/decider.mjs`가 읽게 연결하지 않았습니다(기존 규칙 그대로). 실제 차단 연결은 미실행입니다.

## 보너스 xdr-02 · 웹 입력 조작

- `xdr/web-injection/` 에 xdr-01 과 같은 구성(read-alerts, patterns.json, decide.mjs, respond.mjs)으로 만들었습니다. 패턴 3개의 근거는 MITRE ATT&CK T1190 입니다.
- decide.mjs 는 import 없이 혼자 계산하며, 반복된 명확한 주입 표기(규칙 수준 10 이상, 8번 이상)만 0.85 이상으로 block 합니다. 한 번뿐인 표기나 수업 단어가 우연히 든 경우는 alert 로만 남깁니다.
- 다시 실행: `npm run xdr:run -- web-injection` 다음 `node xdr/web-injection/respond.mjs`. 시험 경보 26건 결과는 block 8 · alert 9 · record 9 이고 정상 이벤트를 막은 경우는 없습니다(실행해서 확인).
- `xdr/alerts.log` 는 모듈이 함께 쓰며, 각 respond.mjs 는 자기 모듈의 줄만 바꿔 넣습니다. 거부 규칙 후보는 판정기에 연결하지 않았습니다(요청 계약에 출발 주소 없음).

## 보너스 xdr-03 · 알려진 취약점

- `xdr/known-cve/` 도 같은 구성입니다. 근거는 CVE-2021-44228 형태와 MITRE ATT&CK T1190 입니다.
- decide.mjs 의 조회 구문 모양은 탐지용 서명일 뿐이며 구문을 만들거나 실행하지 않습니다. 완전한 구문이 머리글·주소 인자에 있고 규칙 수준이 10 이상일 때만 block 합니다. 취약점 이름 검색, 수업 단어, 잘린 글자는 alert 로만 남깁니다.
- 다시 실행: `npm run xdr:run -- known-cve` 다음 `node xdr/known-cve/respond.mjs`. 시험 경보 24건 결과는 block 8 · alert 8 · record 8 이고 정상 이벤트를 막은 경우는 없습니다(실행해서 확인). 거부 규칙 후보는 판정기에 연결하지 않았습니다.

## 보너스 xdr-04 · 몰래 심은 프로그램

- `xdr/persistence/` 도 같은 구성입니다. 패턴 3개의 근거는 MITRE ATT&CK T1543(서비스 생성·변경)과 T1053(예약 작업)입니다.
- decide.mjs 는 서명 없는 새 서비스, 처음 보는 예약 작업, 시작 폴더 변경이 규칙 수준 10 이상으로 확인될 때만 block 합니다. 서명 여부를 모르거나 수업 도구 이름이 든 경우는 alert 로만 남깁니다.
- 다시 실행: `npm run xdr:run -- persistence` 다음 `node xdr/persistence/respond.mjs`. 시험 경보 24건 결과는 block 8 · alert 8 · record 8 이고 정상 이벤트를 막은 경우는 없습니다(실행해서 확인). 거부 규칙 후보는 판정기에 연결하지 않았습니다.

## 보너스 xdr-05 · 권한 가로채기

- `xdr/privilege/` 도 같은 구성입니다. 패턴 3개의 근거는 MITRE ATT&CK T1068(권한 상승 악용)과 T1078(정상 계정 도용)입니다.
- decide.mjs 는 관리자 그룹 추가, 처음 보는 관리자 명령, 시간 밖 권한 사용이 규칙 수준 10 이상으로 확인되고 상승이 실제로 이뤄졌을 때만 block 합니다. 취소·실패·관리자 아닌 그룹 변경은 alert 로만 남깁니다.
- 다시 실행: `npm run xdr:run -- privilege` 다음 `node xdr/privilege/respond.mjs`. 시험 경보 26건 결과는 block 9 · alert 8 · record 9 이고 정상 이벤트를 막은 경우는 없습니다(실행해서 확인). 거부 규칙 후보는 판정기에 연결하지 않았습니다.

## 보너스 xdr-06 · 자료 빼돌리기

- `xdr/exfiltration/` 도 같은 구성입니다. 패턴 2개의 근거는 MITRE ATT&CK T1048(다른 프로토콜로 유출)과 T1041(명령 통로로 유출)입니다.
- decide.mjs 는 대용량(50MB 이상) 전송이 규칙 수준 10 이상으로 확인될 때만 block 합니다. 작은 전송, 실패한 전송, 평소 목적지로의 소폭 증가는 alert 로만 남깁니다.
- 다시 실행: `npm run xdr:run -- exfiltration` 다음 `node xdr/exfiltration/respond.mjs`. 시험 경보 30건 결과는 block 10 · alert 10 · record 10 이고 정상 이벤트를 막은 경우는 없습니다(실행해서 확인). 거부 규칙 후보는 판정기에 연결하지 않았습니다.

## 13~20단계 저장점 — 보안 Agent 앱(케셰브)

- 위치: `on-client/`(제공 시작 틀 0.2.22). 학생이 고친 코드는 `on-client/student/extension.mjs` 하나이고, 21·22단계에서 `on-client/docs/STUDENT_RUNBOOK.md`와 `STUDENT_RELEASE_RECORD.md`를 새로 썼습니다. 나머지는 제공 원본 그대로입니다.
- 학생이 만든 화면: `renderIdentity`(13, 사용자·기기·세션), `renderDecision`(14, 접속 판정), `renderEvents`(15, 기록 목록·필터·상세), `renderStatus`(16, 알림·도움정보·미지원 조치), `renderAiConnection`(17, AI 연결 점검), `renderExplanation`(18, 근거가 있는 AI 설명), `renderAction`(19, 조치 상태), `renderVulnerabilities`(20, OSV 조회).
- 실행(`on-client` 폴더): `npm run demo`는 예제 자료, `npm start`는 연결 없음 상태로 `http://127.0.0.1:5189`를 엽니다. 끌 때는 Ctrl+C. `npm run check`는 문법만 확인합니다. 새 폴더에 저장소를 받아 세 명령을 실행해 확인했습니다(Linux, Node.js 22.23.5와 24.19.0).
- 확인 구분
  - 예제 모드의 실제 화면: 13~16단계 표시, 서버를 껐을 때의 실패 표시, 17단계 '권한 준비 중' 오류, 20단계 '조회 준비 미완료'.
  - 모의 응답을 넣은 화면: 18단계 설명 성공·근거 불일치, 19단계 준비·접수·효과 확인, 20단계 패키지 결과.
  - 미실행: Windows 실행 도구(`tools/start-alekov.ps1`), 포털 계정 연결과 실제 AI 연결·사건 설명, 실제 SDP 서버 연결, 실제 조치 집행, 실제 OSV 조회.
