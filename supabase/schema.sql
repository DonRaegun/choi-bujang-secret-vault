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

-- 4단계: 최소 권한과 본인 행만 허용하는 RLS
revoke all on table public.notes from public, anon, authenticated;
grant select, insert, update, delete on table public.notes to authenticated;
create policy notes_select_own on public.notes for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy notes_insert_own on public.notes for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy notes_update_own on public.notes for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy notes_delete_own on public.notes for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- 5단계: 자료 요청은 서버 함수만. 브라우저 역할의 직접 권한 회수
revoke all on table public.notes from public, anon, authenticated;
