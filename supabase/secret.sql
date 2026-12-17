-- =========================================================
-- Rastabannest — 방명록 비밀글
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   딱 한 번 (setup.sql · comments.sql 을 이미 돌린 다음)
--
-- 이걸 돌리기 전에는 방명록에 비밀글 체크 칸이 안 보여요.
-- 돌린 다음 새로고침하면 바로 나타나요.
-- (게시판 비밀글은 비밀번호로 잠그는 방식이라 이 설정 없이도 돼요)
-- =========================================================


-- 비밀글은 주인만 읽을 수 있어요.
-- 손님에게는 "누가 언제 남겼는지"만 보이고, 내용은 아예 오지 않아요
-- (화면에서 숨기는 게 아니라 저장소가 내용을 안 보내 줘요. 그래서 몰래 볼 수 없어요)

alter table public.guestbook add column if not exists secret boolean not null default false;

-- 예전 "누구나 읽기" 규칙을 "공개 글은 누구나, 비밀글은 주인만"으로 바꿔요
drop policy if exists "누구나 읽기" on public.guestbook;
drop policy if exists "공개 글은 누구나, 비밀글은 주인만" on public.guestbook;
create policy "공개 글은 누구나, 비밀글은 주인만" on public.guestbook
  for select to anon, authenticated using (not secret or public.is_owner());

-- 손님이 글을 남길 때 "비밀글" 표시도 고를 수 있게
grant insert (secret) on public.guestbook to anon, authenticated;

-- 방명록 목록: 비밀글은 주인이 아니면 내용(message)을 비워서 보내요
create or replace function public.list_guestbook()
returns table (id uuid, writer text, message text, secret boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.writer,
         case when g.secret and not public.is_owner() then null else g.message end,
         g.secret, g.created_at
  from public.guestbook g
  order by g.created_at desc
  limit 2000;
$$;

revoke all on function public.list_guestbook() from public;
grant execute on function public.list_guestbook() to anon, authenticated;


-- ---------- 확인 ----------
-- 결과 칸에 숫자 두 개가 나오면 잘 된 거예요 (방명록 전체 글 수, 그중 비밀글 수)

select
  (select count(*) from public.guestbook) as guestbook,
  (select count(*) from public.guestbook where secret) as secret;
