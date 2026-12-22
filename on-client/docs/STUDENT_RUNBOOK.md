# 케셰브 실행 설명서 (학생 작성)

이 문서는 학생이 새로 쓴 문서입니다. 같은 폴더의 다른 문서는 시작 틀이 제공한 원본이며 고치지 않았습니다.
확인한 것과 확인하지 못한 것을 구분해 적습니다. 확인하지 못한 항목은 **기다림(UNV)** 으로 표시합니다.

## 1. 무엇을 하는 앱인가

회사 직원이 자기 PC에서 켜 두고 보는 보안 앱입니다. 내 로그인·기기·세션 상태, 업무 앱 접속 판정, 최근 접속 기록과 저장된 XDR 경보, AI 사건 설명, 조치 처리 상태, 설치 패키지의 취약점 조회 결과를 보여 줍니다. 본인 범위만 보여 주며, 악성코드 검사·치료나 회사 전체 감시 기능은 없습니다.

## 2. 지원 환경과 버전

| 항목 | 내용 | 확인 |
|---|---|---|
| Node.js | `on-client/package.json`의 `engines.node`는 `24.19.0`. 실행 도구는 22~24를 허용하고 그 밖의 버전이면 멈춥니다 | 24.19.0과 22.23.5에서 서버 실행 확인(Linux) |
| 외부 패키지 | `on-client`에는 npm 의존성이 없습니다. `on-client` 안에서 `npm install`은 필요 없고 lock 파일도 없습니다 | `package.json`에서 확인 |
| 운영체제 | 수업 기준은 Windows입니다. 실행 도구 `tools/start-alekov.ps1`은 Windows PowerShell용입니다 | **기다림(UNV)**: Windows에서 직접 실행하지 못함 |
| 브라우저 | 1280px 이상 PC 화면 | Chromium(1400px)에서 확인. 다른 브라우저는 기다림(UNV) |

저장소 최상위의 `package.json`과 `package-lock.json`은 1~12단계 자료실(Vercel 배포)용이며, 이 앱을 켜는 데는 쓰지 않습니다.

## 3. 폴더 구조

```text
choi-bujang-secret-vault/        Git 저장소 최상위(커밋·제출 기준)
├─ api/ src/ public/ ...         1~12단계 자료실(Vercel 배포)
├─ xdr/                          보너스 XDR 판단 모듈
└─ on-client/                    이 앱의 폴더(명령은 여기서 실행)
   ├─ package.json               start·demo·check 명령
   ├─ .env.example               비밀 없는 설정 견본(자동으로 읽지 않음)
   ├─ public/                    제공 화면(index.html, app.js)
   ├─ src/                       제공 앱 서버(server.mjs)와 연결 코드
   ├─ student/extension.mjs      학생이 만든 화면 함수
   ├─ student/engine-adapter.mjs 기존 서버 연결 어댑터(제공 원본 그대로)
   ├─ tools/start-alekov.ps1     Windows 실행 도구
   └─ docs/STUDENT_RUNBOOK.md    이 문서
```

## 4. 설치와 실행

### 4-1. 내려받기

```text
git clone https://github.com/DonRaegun/choi-bujang-secret-vault
cd choi-bujang-secret-vault
cd on-client
```

이미 작업하던 폴더가 있으면 덮어쓰지 말고 새 폴더에 받습니다. Windows에서는 파일 탐색기로 `on-client` 폴더를 열고 주소 표시줄에 `powershell`을 입력해 그 위치에서 창을 엽니다.

### 4-2. 켜는 방법 세 가지

모두 `on-client` 폴더에서 실행합니다.

| 목적 | 명령 | 정상 시작 신호 | 확인 |
|---|---|---|---|
| 예제 자료로 화면 보기 | `npm run demo` | `케셰브 예제: http://127.0.0.1:5189` | 실행 확인(Linux) |
| 연결 없는 기본 상태 | `npm start` | `케셰브 연결 확인: http://127.0.0.1:5189` | 실행 확인(Linux) |
| 계정·AI 연결까지 사용 | `powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\start-alekov.ps1` | `계정 연결 준비가 끝났습니다...` 다음 `케셰브가 켜졌습니다. 브라우저에서 http://127.0.0.1:5189/ 을 여세요.` | 도구 코드로 문구만 대조. 실행은 기다림(UNV) |

- 신호가 나오면 브라우저에서 `http://127.0.0.1:5189`를 엽니다. 내 PC에서만 열리는 주소입니다.
- `npm start`와 `npm run demo`로 켜면 계정 연결 기능이 꺼져 있어 「계정 연결 시작」이 `NATIVE_HOST_DISABLED`로 끝납니다. AI 연결이 필요하면 실행 도구로 켭니다.
- SQLite `ExperimentalWarning`이 보일 수 있습니다. 앱은 계속 실행됩니다.
- 문법만 확인하려면 `npm run check`를 실행합니다. 오류가 없으면 별도 결과 없이 끝납니다. 앱을 켜지는 않습니다.

### 4-3. 끄기와 다시 켜기

1. 앱을 켠 창에서 `Ctrl+C`를 누릅니다. 브라우저에서 주소가 더 열리지 않으면 꺼진 것입니다(확인함).
2. 다시 켜려면 같은 폴더에서 같은 명령을 다시 실행합니다(확인함).

### 4-4. 설정

`.env.example`은 견본이며 앱이 `.env` 파일을 자동으로 읽지는 않습니다. 값이 필요하면 실행하는 환경의 환경변수로 넘깁니다. 키·토큰·비밀번호는 어떤 파일에도 적지 않습니다.

| 이름 | 뜻 | 기본값 |
|---|---|---|
| `ON_PORT` | 앱 포트(1024~65535). 실행 도구에서는 `-Port 5190`처럼 지정 | 5189 |
| `ON_ENGINE_ADAPTER` | 기존 서버 연결 어댑터 경로 | 지정하지 않으면 연결 없음 |
| `ON_AI_MODEL` | 실행 도구 없이 켤 때 쓰는 AI 모델 이름. 실행 도구는 `ON_AI_`로 시작하는 환경변수를 앱에 넘기지 않습니다 | 견본 값은 `aleph/auto` |
| `ON_PROJECT_DIRECTORY` | 취약점 조회 대상 프로젝트 | 비어 있으면 `not_configured` |
| `ON_APPROVED_PUBLIC_PACKAGES` | 조회를 허용한 공개 패키지 목록(JSON 배열) | 비어 있으면 외부 조회 안 함 |

마지막 두 값은 운영자가 정합니다. 학생이 임의로 바꾸지 않습니다.

## 5. 구성도

```mermaid
flowchart LR
  B["브라우저<br/>public/index.html · public/app.js<br/>student/extension.mjs"]
  S["로컬 앱 서버<br/>src/server.mjs<br/>127.0.0.1:5189"]
  E["기존 접속·XDR 서버<br/>src/engine/sdp-host.mjs<br/>student/engine-adapter.mjs"]
  P["ALEPH 포털<br/>aleph-omega.vercel.app<br/>src/connection/native-login.mjs"]
  G["CLCO 수업용 AI 게이트웨이<br/>src/ai/connection.mjs · src/ai/service.mjs"]
  O["OSV 취약점 정보<br/>api.osv.dev<br/>src/vulnerabilities/osv.mjs"]
  B -->|"/api/* (같은 PC)"| S
  S -->|"본인 신원·앱·판정·기록"| E
  S -->|"계정 확인"| P
  S -->|"모델 점검·사건 설명"| G
  S -->|"허용된 공개 패키지만"| O
```

같은 내용을 글로 적으면 다음과 같습니다.

| 상자 | 실제 파일·주소 | 하는 일 | 확인 |
|---|---|---|---|
| 브라우저 | `public/app.js`, `student/extension.mjs` | 앱 서버의 `/api/*`만 부르고, 받은 값을 학생 함수에 넘겨 그립니다. AI 열쇠나 서버 비밀은 받지 않습니다 | 확인함 |
| 로컬 앱 서버 | `src/server.mjs`, `http://127.0.0.1:5189` | 화면 파일을 주고, 외부 연결을 대신합니다 | 확인함 |
| 기존 접속·XDR 서버 | `src/engine/sdp-host.mjs`, `student/engine-adapter.mjs` | 신원·업무 앱 목록·접속 판정·기록을 제공합니다 | 기다림(UNV). 기본 실행은 연결 없음 |
| ALEPH 포털 | `https://aleph-omega.vercel.app` | 계정 확인과 AI 앱 승인 | 기다림(UNV) |
| CLCO 수업용 AI | 주소는 `src/ai/connection.mjs`에 고정 | 모델 목록 점검, 사건 설명 | 기다림(UNV) |
| OSV | `https://api.osv.dev/v1/querybatch` | 알려진 취약점 조회 | 기다림(UNV) |

화면 자료의 흐름: `app.js`가 `/api/me` 같은 주소를 부름 → 형식을 검사함 → `createStudentView()`가 돌려준 함수에 `{ status, mode, data, error }`를 넘김 → 학생 함수가 DOM 요소를 돌려줌 → 학생 칸을 새 요소로 바꿈.

## 6. 제공된 부분과 학생이 만든 부분

제공(시작 틀 0.2.22 원본 그대로): `public/`, `src/`, `tools/`, `vendor/`, `examples/`, `student/engine-adapter.mjs`, 이 문서를 뺀 `docs/`. 제공 파일 목록은 `.on-starter-manifest.json`에 있습니다. 메뉴, 버튼, 서버 호출, 응답 형식 검사, 계정·AI 연결, 조치 준비·집행 버튼은 모두 제공 기능입니다.

학생이 만든 것: `student/extension.mjs`의 아래 함수와 이 문서입니다.

| 단계 | 함수 | 보여 주는 것 |
|---|---|---|
| 13 | `renderIdentity` | 사용자·기기·세션. 충족하지 않거나 끝난 상태에는 `[주의]`를 붙이고, 오류가 나면 이전 사용자 이름을 남기지 않습니다 |
| 14 | `renderDecision` | 허용·거부·추가 확인·확인 불가와 이유·시각. 요청 실패는 거부 판정과 구분합니다 |
| 15 | `renderEvents` | 기록을 최신순으로 보여 주고 종류·앱·접속 상태로 거릅니다. 상세에는 근거·규칙·세 상태를 적습니다 |
| 16 | `renderStatus` | 기기·세션·알림과 도움정보. 「도움정보 복사」는 정해 둔 여섯 항목만 복사합니다. 미지원 조치는 기록 상세에 비활성 버튼으로 안내합니다 |
| 17 | `renderAiConnection` | AI 연결 점검 결과와 오류 원인별 할 일. 점검 성공을 사건 설명 성공으로 적지 않습니다 |
| 18 | `renderExplanation` | AI 요약과 인용 근거·규칙·확인 불가 상태·제안. 근거가 기록과 맞지 않는 설명은 보여 주지 않습니다 |
| 19 | `renderAction` | 준비·전달·접수·효과 확인·결과 불명. 원천이 효과를 관측한 경우에만 효과 확인으로 적습니다 |
| 20 | `renderVulnerabilities` | 조회 상태, lock 파일 해시, 패키지별 버전과 취약점 ID. 조회 실패를 취약점 없음으로 적지 않습니다 |

학생 함수는 조치를 실행하지 않고, 서버에 새 요청을 보내지도 않습니다.

## 7. 문제가 생겼을 때

순서: ① 앱을 켠 창이 살아 있는지 ② 화면 위쪽 상태 표시(예제·연결 없음) ③ 학생 칸의 코드와 문구 ④ 「도움정보 불러오기」 결과를 봅니다.

| 화면·창에 보이는 것 | 원인 | 확인하고 복구하는 방법 |
|---|---|---|
| 브라우저에서 주소가 열리지 않음 | 앱이 꺼져 있음 | 4-2의 명령으로 다시 켭니다 |
| `npm start`·`npm run demo`가 주소를 적지 않고 바로 끝남 | 5189 포트를 이미 쓰고 있음. 별도 오류 문구 없이 끝나는 것을 확인함 | 먼저 켠 앱을 `Ctrl+C`로 끄거나 `ON_PORT`로 다른 포트를 씁니다 |
| `포트 5189 를 다른 프로그램이 쓰고 있습니다` | 실행 도구가 찾은 포트 충돌 | 그 프로그램은 두고 명령 끝에 `-Port 5190`을 붙입니다 |
| `Node.js 가 없습니다`, `지금 Node.js 는 ... 입니다` | Node.js가 없거나 22~24가 아님 | 24.19.0을 설치하고 새 창에서 다시 실행합니다 |
| `연결 실패: 로컬 서버에 연결할 수 없습니다.` (`NETWORK_ERROR`) | 화면을 연 뒤 앱 서버가 꺼짐 | 앱을 다시 켜고 「다시 불러오기」를 누릅니다. 성공하면 오류가 사라집니다 |
| `연결 실패: 기존 서버·에이전트의 연결을 확인할 수 없습니다...` (`ENGINE_NOT_CONNECTED`) | 기본 실행에는 기존 서버가 연결되지 않음 | 정상 상태입니다. 화면만 보려면 `npm run demo`를 씁니다 |
| `시간 초과` (`TIMEOUT`) | 서버 응답이 늦음 | 잠시 뒤 「다시 불러오기」를 직접 누릅니다. 자동 재시도는 없습니다 |
| `확인 불가: 받은 기록의 형식이 맞지 않아...` (`CONTRACT_MISMATCH`) | 응답 형식이 계약과 다름 | 정상이나 빈 목록으로 보지 않습니다. 도움정보를 담당자에게 전합니다 |
| `표시할 기록이 없습니다` | 조회는 됐고 기록이 0건 | 오류가 아닙니다 |
| `NATIVE_HOST_DISABLED` | 실행 도구 없이 켰거나 예제 모드 | 앱을 끄고 `tools/start-alekov.ps1`로 다시 켭니다 |
| `계정 연결 필요` (`ON_AI_LOGIN_REQUIRED`) | 포털 계정을 연결하지 않음 | 「계정 연결 시작」 → 「계정 확인 페이지 열기」로 포털에서 확인 번호 입력 → 「로그인 확인 완료」 |
| `권한 준비 중` (`ON_AI_PROVISIONING_PENDING`) | AI 앱 승인을 마치지 않았거나 운영 준비 전 | 「AI 연결 시작」 → 「승인 페이지 열기」에서 승인 → 「승인했으며 연결 확인」. 계속되면 담당자에게 확인을 요청합니다 |
| `AI 설명 실패` | AI 연결·권한 문제이거나 근거가 맞지 않는 응답 | 기록과 판정은 그대로 씁니다. 표시된 코드를 확인합니다 |
| `결과 불명(unknown)` | 조치 결과를 확인하지 못함 | 다시 집행하지 말고 「원천 결과만 재조회」를 누릅니다 |
| `조회 준비 미완료(not_configured)` | 조회 대상 프로젝트가 정해지지 않음 | 취약점이 없다는 뜻이 아닙니다. 운영자 설정을 기다립니다 |
| `학생 구현 ... 실행 중 오류가 발생했습니다` | `student/extension.mjs` 오류 | `npm run check`로 문법을 보고, `git diff`로 최근 변경을 확인합니다 |

## 8. 확인한 범위

확인 환경은 Linux, Node.js 24.19.0, Chromium이며 2026-12-22에 저장소를 새 폴더에 받아 실행했습니다. 이 확인은 AI 도구가 실행한 것이고, Windows PC에서 사람이 한 확인이 아닙니다.

| 구분 | 항목 |
|---|---|
| 예제 모드(`npm run demo`)로 확인. 실제 연결이 아님 | 세 메뉴의 키보드 이동, 13~16단계 표시, 업무 앱 세 개의 허용·거부·추가 확인, 도움정보 복사, 서버를 껐을 때의 실패 표시와 복구 |
| 연결 없음(`npm start`)으로 확인 | 학생 칸의 연결 실패 문구, 취약점 조회 `not_configured`, `NATIVE_HOST_DISABLED` |
| 가짜 응답을 넣어 화면만 확인 | 18단계 설명 성공·근거 불일치, 19단계 준비·접수·효과 확인, 20단계 패키지 결과 |
| 모의 입력으로 함수만 확인 | 만료·철회 세션, 빈 목록, 시간 초과, AI 오류 코드별 안내, 미지원 조치 |

기다림(UNV) 목록:

- Windows에서 `tools/start-alekov.ps1` 실행
- 포털 계정 연결, AI 앱 승인, 실제 모델 점검과 실제 AI 사건 설명
- 기존 접속·XDR 서버(SDP) 연결과 실제 본인 기록
- 실제 보안 조치 집행과 결과 재조회
- 실제 OSV 조회 결과

공식 판정은 제출한 커밋의 코드를 읽고 내립니다. 단계 통과가 위 항목의 실제 연결 성공을 뜻하지는 않습니다.
