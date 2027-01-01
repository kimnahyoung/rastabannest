-- =========================================================
-- Rastabannest — 문지기(Cloudflare) 2단계: 손님이 바로 읽는 길 닫기
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   gate.sql 을 돌리고, Cloudflare 에 GATE_KEY 를 넣고,
--         https://rastabannest.cloud/api/check 에서 gate 의 data 와 photo 가 둘 다 true 인 걸 본 다음.
--         문지기가 하루 안에 암호로 읽은 적이 없으면, 이 파일은 스스로 멈추고 아무것도 안 바꿔요.
--
--   앞의 SQL(setup · comments · secret · security · captcha 등)을 나중에 다시 돌리면 닫은 길이 도로 열려요.
--   그때는 이 파일을 맨 마지막으로 다시 돌려 주세요.
--
--   ⚠ 닫으면 예전 사진 주소(…supabase.co/storage/v1/object/public/photos/…)는 안 열려요.
--     예전에 "배너 코드"를 가져간 친구가 있으면, 새 배너 코드로 바꿔 달라고 알려 주세요.
--
-- 하는 일
--   · 글 · 방명록 · 댓글 · 타임캡슐: Supabase 에서 바로 읽는 건 주인만. 손님과 회원은 문지기를 거쳐요.
--   · 사진 창고: 주소만 알면 누구나 받던 것을 닫고, 문지기와 주인만 읽게 해요.
--   · 쓰기 · 로그인 · 회원가입 · 방문자 수는 그대로예요.
--
-- 닫은 다음에 홈페이지가 이상하면
--   gate-undo.sql 을 돌리면 바로 예전처럼 돌아가요.
-- =========================================================


-- ---------- 0. 문지기가 정말 서 있는지 먼저 봐요 (아니면 멈추고 아무것도 안 바꿔요) ----------

do $$
declare
  k record;
begin
  if to_regprocedure('public.gate_read(text, boolean)') is null then
    raise exception '먼저 gate.sql 을 돌려 주세요';
  end if;
  select read_at, photo_at into k from gate.keys;
  if k.read_at is null or k.read_at < now() - interval '1 day' then
    raise exception '문지기가 아직 암호로 글을 읽은 적이 없어요. Cloudflare 에 GATE_KEY 를 넣고 홈페이지의 /api/check 를 한 번 열어 주세요';
  end if;
  if k.photo_at is null or k.photo_at < now() - interval '1 day' then
    raise exception '문지기가 아직 암호로 사진을 읽은 적이 없어요. 홈페이지의 /api/check 를 열어서 gate 의 photo 가 true 인지 봐 주세요';
  end if;
end;
$$;


-- ---------- 1. 표: 바로 읽기는 주인만 ----------

drop policy if exists "누구나 읽기" on public.site_data;
drop policy if exists "주인만 바로 읽기" on public.site_data;
create policy "주인만 바로 읽기" on public.site_data
  for select to authenticated using ((select public.is_owner()));
revoke select on public.site_data from anon;

drop policy if exists "누구나 읽기" on public.guestbook;
drop policy if exists "공개 글은 누구나, 비밀글은 주인만" on public.guestbook;
drop policy if exists "주인만 바로 읽기" on public.guestbook;
create policy "주인만 바로 읽기" on public.guestbook
  for select to authenticated using ((select public.is_owner()));
revoke select on public.guestbook from anon;

drop policy if exists "누구나 읽기" on public.comments;
drop policy if exists "주인만 바로 읽기" on public.comments;
create policy "주인만 바로 읽기" on public.comments
  for select to authenticated using ((select public.is_owner()));
revoke select on public.comments from anon;


-- ---------- 2. 목록 함수: 주인에게만 대답해요 ----------
-- (members.sql · security.sql 에 있던 것과 같고, 맨 아래 "주인일 때만" 한 줄이 늘었어요)

create or replace function public.list_guestbook()
returns table (id uuid, writer text, message text, secret boolean, created_at timestamptz,
               member_id uuid, banned boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.writer, g.message, g.secret, g.created_at, m.user_id, m.banned
  from public.guestbook g
  left join public.members m on m.user_id = g.user_id
  where (select public.is_owner())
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
         case when c.open_on > (now() at time zone 'Asia/Seoul')::date then null else c.message end,
         c.open_on, c.secret, c.by_owner, c.created_at,
         c.open_on <= (now() at time zone 'Asia/Seoul')::date
  from public.capsules c
  where (select public.is_owner())
  order by c.created_at desc
  limit 2000;
$$;

revoke all on function public.list_guestbook() from public, anon;
revoke all on function public.list_capsules() from public, anon;
grant execute on function public.list_guestbook() to authenticated;
grant execute on function public.list_capsules() to authenticated;


-- ---------- 3. 사진 창고 잠그기 ----------

update storage.buckets set public = false where id = 'photos';


-- ---------- 확인 ----------
-- 다섯 줄이 모두 "닫힘"이면 잘 된 거예요. 홈페이지를 새로고침해서 사진과 글이 보이는지도 꼭 봐 주세요.

select "손님이 바로 읽는 길", case when opened then '열려 있어요 (다시 확인!)' else '닫힘' end as "지금"
from (values
  (1, '홈페이지 글',   has_any_column_privilege('anon', 'public.site_data', 'select')),
  (2, '방명록',    has_any_column_privilege('anon', 'public.guestbook', 'select') or has_function_privilege('anon', 'public.list_guestbook()', 'execute')),
  (3, '댓글',      has_any_column_privilege('anon', 'public.comments', 'select')),
  (4, '타임캡슐',  has_any_column_privilege('anon', 'public.capsules', 'select') or has_function_privilege('anon', 'public.list_capsules()', 'execute')),
  (5, '사진 창고', (select b.public from storage.buckets b where b.id = 'photos'))
) as t (n, "손님이 바로 읽는 길", opened)
order by n;
