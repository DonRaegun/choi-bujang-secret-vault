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

-- 10단계: 서버 전용 백업 사본과 추가만 되는 감사 기록 (브라우저 역할 권한 없음)
create table public.notes_backup (uid uuid primary key, owner_id uuid not null, title text not null,
  content text not null, content_sha256 text not null, backed_up_at timestamptz not null default now());
create table public.notes_audit (id bigint generated always as identity primary key,
  at timestamptz not null default now(), action text not null, uid uuid, owner_id uuid, detail text);
alter table public.notes_backup enable row level security;
alter table public.notes_audit enable row level security;
revoke all on table public.notes_backup, public.notes_audit from public, anon, authenticated;
grant select, insert, update on public.notes_backup to service_role;
grant select, insert on public.notes_audit to service_role;
grant usage on sequence public.notes_audit_id_seq to service_role;
revoke update, delete, truncate on public.notes_audit from service_role;
-- 사본은 SQL Editor에서 현재 notes 행을 복사해 만들었습니다(해시: sha256(uid\nowner_id\ntitle\ncontent)).

-- 11단계: 기기 승인 요청·결과(서버 전용). 기기 식별값 원문은 저장하지 않고 해시만 둡니다.
create table public.device_approvals (device_hash text not null, user_id uuid not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'revoked')),
  requested_at timestamptz not null default now(), approved_at timestamptz, approved_by text,
  primary key (device_hash, user_id));
alter table public.device_approvals enable row level security;
revoke all on table public.device_approvals from public, anon, authenticated;
grant select, insert on public.device_approvals to service_role;
revoke update, delete, truncate on public.device_approvals from service_role;
-- 승인·회수는 계정 주인이 SQL Editor(관리자 권한)에서만 합니다. 예:
--   update public.device_approvals set status = 'approved', approved_at = now(), approved_by = 'owner'
--   where device_hash like '화면에 보인 기기 코드%';
