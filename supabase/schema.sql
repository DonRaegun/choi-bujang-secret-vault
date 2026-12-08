-- 학습용 메모 테이블. 메모 본문은 저장소에 넣지 않고 SQL Editor에서만 입력합니다.
create table public.notes (
  id bigint generated always as identity primary key,
  owner_id uuid,
  title text not null,
  content text not null
);
alter table public.notes enable row level security;
revoke all on public.notes from anon, authenticated;
grant select on public.notes to service_role;

-- 3단계: API에서 쓰는 UUID 식별자와 쓰기 권한
alter table public.notes add column uid uuid not null default gen_random_uuid() unique;
grant insert, update, delete on public.notes to service_role;
