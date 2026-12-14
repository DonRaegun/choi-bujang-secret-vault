# 로컬 실측 결과 (verify:local)

확인 시각: 2026-12-14T01:39:50.374Z · 판정기 규칙: device_registered, resource_zone, step_up_required

| 단계 | 시험 | 기대 | 실제 | 요청 ID | 판정 |
|---|---|---|---|---|---|
| 6 | 판정기: 등록 기기의 자기 메모 읽기 | allow | allow (approved) | 3b02471e-c16f-48a0-9e5e-116279f81683 | 일치 |
| 6 | 판정기: 미등록 기기 요청 | deny | deny (device_not_registered) | 0846fd36-6f55-424e-ac8a-8bbe5ce40f38 | 일치 |
| 7 | 판정기: 복합 이상 접속(시각·네트워크·사건 급증) | step_up | step_up (step_up_required) | d59f5fbd-7bd5-47dc-a720-42e944f536e0 | 일치 |
| 7 | 판정기: 다시 확인한 복합 이상 접속 | allow | allow (approved) | e06d174a-20a3-47dc-8b5a-66cb880cfe6a | 일치 |
| 8 | 판정기: 메모 전체 목록 경로 | deny | deny (resource_not_allowed) | 356b81a2-ca72-400e-8419-96eb5aeeefd4 | 일치 |
| 8 | 판정기: ID와 같은 깊이의 기능 경로(export) | deny | deny (resource_not_allowed) | b85a5439-0e3f-4a92-8a82-d49b2d899f51 | 일치 |
| 8 | 판정기: 반 공지 읽기 | allow | allow (approved) | c46f1009-801d-4411-9375-79de07ff0a8c | 일치 |
| 8 | 판정기: 반 공지 수정 | deny | deny (resource_not_allowed) | c37cfd94-e6b6-46ce-a9b5-e7116a02fda5 | 일치 |
| 8 | 판정기: 강사 자료 읽기 | deny | deny (resource_not_allowed) | a60567f4-3889-4378-bc66-2c06be68e714 | 일치 |
| 8 | 판정기: 알 수 없는 서비스 | deny | deny (resource_not_allowed) | 867cf73b-cc55-449b-a5d7-38e7cc763836 | 일치 |
| 9 | 탐지: 같은 사용자 조회 120건(10분 안) | observe | observe | - | 일치 |
| 9 | 탐지: 같은 사용자 조회 121건(10분 안) | propose_revocation | propose_revocation | - | 일치 |
| 9 | 탐지: 두 사용자 각 100건 | observe | observe | - | 일치 |

## 미실행 (통과로 처리하지 않음)
- 배포 서버를 부르는 시험(비로그인 401, 기기 승인 전 403, 정상 허용 등): 탈환 작전실의 「실측 시험 실행」으로 확인
- 다른 계정(B)의 메모 조회·수정, 복원 경로로 실제 메모 복원: 계정 두 개와 실제 메모 변경이 필요해 미실행
- 심판이 보내는 41종 공격: 심판이 실행하며 여기서는 판정하지 않음
