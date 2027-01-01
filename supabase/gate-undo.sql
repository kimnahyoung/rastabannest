-- =========================================================
-- Rastabannest — 문지기(Cloudflare) 되돌리기: 손님이 바로 읽는 길 다시 열기
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   gate-close.sql 을 돌린 다음 홈페이지에 사진이나 글이 안 보일 때만.
--         평소에는 돌리지 않아요. (여러 번 돌려도 괜찮아요)
--
-- 돌리면 gate-close.sql 을 돌리기 전과 똑같아져요. 글과 사진은 하나도 지워지지 않아요.
-- 문지기 암호는 그대로 남아서, 고친 다음에 gate-close.sql 만 다시 돌리면 돼요.
-- =========================================================


-- ---------- 1. 표 ----------

drop policy if exists "주인만 바로 읽기" on public.site_data;
drop policy if exists "누구나 읽기" on public.site_data;
create policy "누구나 읽기" on public.site_data
  for select to anon, authenticated using (true);
grant select on public.site_data to anon, authenticated;

drop policy if exists "주인만 바로 읽기" on public.guestbook;
drop policy if exists "공개 글은 누구나, 비밀글은 주인만" on public.guestbook;
create policy "공개 글은 누구나, 비밀글은 주인만" on public.guestbook
  for select to anon, authenticated using (not secret or public.is_owner());
grant select (id, writer, message, secret, created_at) on public.guestbook to anon, authenticated;

drop policy if exists "주인만 바로 읽기" on public.comments;
drop policy if exists "누구나 읽기" on public.comments;
create policy "누구나 읽기" on public.comments
  for select to anon, authenticated using (true);
grant select (id, target, writer, message, by_owner, created_at) on public.comments to anon, authenticated;


-- ---------- 2. 목록 함수 (members.sql · security.sql 에 있는 것과 같아요) ----------

create or replace function public.list_guestbook()
returns table (id uuid, writer text, message text, secret boolean, created_at timestamptz,
               member_id uuid, banned boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.writer,
         case when g.secret and not public.is_owner() then null else g.message end,
         g.secret, g.created_at,
         case when public.is_owner() then m.user_id else null end,
         case when public.is_owner() then m.banned else null end
  from public.guestbook g
  left join public.members m on m.user_id = g.user_id
  order by g.created_at desc
  limit 2000;
$$;

create or replace function public.list_capsules()
returns table (
  id uuid, writer text, message text, open_on date,
  secret boolean, by_owner boolean, created_at timestamptz, opened boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.writer,
         case
           when c.open_on > (now() at time zone 'Asia/Seoul')::date then null
           when c.secret and not public.is_owner() then null
           else c.message
         end,
         c.open_on, c.secret, c.by_owner, c.created_at,
         c.open_on <= (now() at time zone 'Asia/Seoul')::date
  from public.capsules c
  order by c.created_at desc
  limit 2000;
$$;

grant execute on function public.list_guestbook() to anon, authenticated;
grant execute on function public.list_capsules() to anon, authenticated;


-- ---------- 3. 사진 창고 ----------

update storage.buckets set public = true where id = 'photos';


-- ---------- 확인 ----------
-- true 가 보이면 예전처럼 열린 거예요.

select public as "사진 창고가 다시 열렸는지" from storage.buckets where id = 'photos';
