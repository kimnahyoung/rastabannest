-- =========================================================
-- Rastabannest — 보안 강화 (한 번에 붙여 넣는 파일)
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   setup · comments · secret · members · comments-members.sql 을 이미 돌린 지금, 새 코드를 올리기 바로 전에
--         (여러 번 돌려도 괜찮아요. 중간에 오류가 나면 아무것도 바뀌지 않아요)
--         ⚠ 이 파일을 다시 돌렸다면 harden.sql 도 꼭 다시 돌려 주세요. (안 그러면 하루 한도와 기록 지키기가 예전 규칙으로 돌아가요)
--
-- 하는 일
--   1. 주인 로그인 2단계 인증 — 인증 앱을 등록한 뒤에는 비밀번호만으로 주인이 될 수 없어요
--   2. 주인 이름 흉내 막기 — "블 프", "블프♥", "ADMIN" 같은 이름도 막아요
--   3. 도배 막기 — 방명록 10분 10개 · 하루 100개, 댓글 10분 20개 · 하루 300개, 방문자 수 하루 3000명까지
--   4. 회원가입 방식 — 이메일 확인을 끝내고 처음 로그인할 때 회원이 돼요. 탈퇴도 할 수 있어요
--      한 회원은 10분에 방명록 5개 · 댓글 10개까지. 지금 있는 회원과 글은 그대로예요
--   5. 타임캡슐 편지 — 정해 둔 날에 열리는 편지. 가입 없이 누구나 쓰고, 열리기 전에는 주인도 내용을 못 봐요
--      (10분에 5개 · 하루에 50개까지)
--   6. 안전망 — 지운 글은 휴지통에, 바뀌기 전 내용은 변경 기록에 30일 보관. 사진은 1시간 뒤부터 홈피에서 못 지워요
--
-- 휴대폰을 잃어버려서 인증 앱을 못 쓸 때 (SQL Editor 에서)
--   delete from auth.mfa_factors where user_id in (select user_id from public.owners);
--
-- 되살리는 방법 (SQL Editor 에서)
--   select id, key, op, changed_at from public.site_data_history order by id desc limit 50;
--   select public.restore_site_data(123);        -- 위에서 본 번호
--   select id, table_name, deleted_at, row_data ->> 'writer' as writer, row_data ->> 'message' as message
--   from public.trash order by id desc limit 50;
--   select public.restore_from_trash(45);        -- 위에서 본 번호
-- =========================================================

begin;

-- ---------- 0. 앞의 SQL을 다 돌렸는지 먼저 봐요 ----------

do $$
begin
  if to_regclass('public.members') is null
     or to_regprocedure('public.write_comment(text,text,text)') is null and to_regprocedure('public.join_member(text)') is null then
    raise exception '먼저 members.sql · comments-members.sql 을 돌려 주세요';
  end if;
end;
$$;


-- ---------- 1. 주인 로그인 2단계 인증 ----------

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.owners where user_id = auth.uid())
    and (
      -- 인증 앱 숫자까지 넣고 들어온 로그인이거나
      coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
      -- 아직 인증 앱을 등록하지 않은 주인장이면 OK
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status = 'verified'
      )
    );
$$;


-- ---------- 2. 타임캡슐 편지 ----------
-- 누구나 "정해 둔 날에 열리는 편지"를 남길 수 있어요. 열리는 날(한국 시간 0시) 전에는 주인도 내용을 못 봐요.
-- "열려도 주인만 보기"를 고르면, 열린 다음에도 주인만 읽을 수 있어요. 지우기는 주인만.

create table if not exists public.capsules (
  id uuid primary key default gen_random_uuid(),
  writer text not null check (char_length(btrim(writer)) between 1 and 20),
  message text not null check (char_length(btrim(message)) between 1 and 1000),
  open_on date not null,
  secret boolean not null default false,
  by_owner boolean not null default false,
  created_at timestamptz not null default now(),
  -- 열리는 날은 내일부터 10년 안으로만
  constraint capsules_open_later check (
    open_on > (created_at at time zone 'Asia/Seoul')::date
    and open_on <= (created_at at time zone 'Asia/Seoul')::date + 3660
  )
);

alter table public.capsules enable row level security;

drop policy if exists "주인만 번호 보기" on public.capsules;
drop policy if exists "주인만 삭제" on public.capsules;

-- 지울 편지를 찾으려면 번호를 읽어야 해서, 주인에게 번호·날짜만 열어 둬요 (내용은 아니에요)
create policy "주인만 번호 보기" on public.capsules
  for select to authenticated using (public.is_owner());
create policy "주인만 삭제" on public.capsules
  for delete to authenticated using (public.is_owner());

revoke all on public.capsules from anon, authenticated;
grant insert (writer, message, open_on, secret, by_owner) on public.capsules to authenticated;
grant select (id, open_on, created_at) on public.capsules to authenticated;
grant delete on public.capsules to authenticated;

-- 타임캡슐 목록: 아직 안 열린 편지는 내용을 비워서 보내요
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

revoke all on function public.list_capsules() from public;
grant execute on function public.list_capsules() to anon, authenticated;


-- ---------- 3. 주인 이름 흉내 막기 ----------

-- 이름 비교용으로 다듬기: 소문자로 바꾸고, 글자(영어·숫자·한글)만 남겨요
create or replace function public.normalize_name(n text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(lower(coalesce(n, '')), '[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]', '', 'g');
$$;

-- 손님이 쓰면 안 되는 이름인지
create or replace function public.is_reserved_name(n text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.normalize_name(n) <> ''
    and public.normalize_name(n) in (
      select public.normalize_name(x)
      from unnest(array[
        -- 홈피에 적힌 주인 이름 (꾸미기에서 바꾸면 저절로 따라가요)
        coalesce((select s.value #>> '{}' from public.site_data s where s.key = 'ownerName'), '블프'),
        '블프', '주인', '주인장', '홈피주인', '관리자', '운영자', 'owner', 'admin', 'administrator'
      ]) as x
    );
$$;

create or replace function public.guard_guest_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 주인이거나, SQL Editor 의 되살리기 함수(safety-net.sql)가 옛 글을 되돌리는 중이면 통과
  if public.is_owner() or current_setting('minihome.restoring', true) = 'on' then
    return new;
  end if;
  if public.is_reserved_name(new.writer) then
    raise exception 'reserved name' using errcode = 'P0001', hint = 'reserved_name';
  end if;
  return new;
end;
$$;

revoke all on function public.is_reserved_name(text) from public, anon, authenticated;
revoke all on function public.guard_guest_name() from public, anon, authenticated;

drop trigger if exists guestbook_name_guard on public.guestbook;
create trigger guestbook_name_guard before insert on public.guestbook
  for each row execute function public.guard_guest_name();

drop trigger if exists comments_name_guard on public.comments;
create trigger comments_name_guard before insert on public.comments
  for each row execute function public.guard_guest_name();

drop trigger if exists capsules_name_guard on public.capsules;
create trigger capsules_name_guard before insert on public.capsules
  for each row execute function public.guard_guest_name();


-- ---------- 4. 도배 막기 ----------
-- 누가 프로그램으로 글을 수천 개씩 올리지 못하게, 짧은 시간에 너무 많이 들어오면 잠깐 받지 않아요. 주인은 막지 않아요.

create or replace function public.limit_guest_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  per_10min integer := tg_argv[0]::integer;
  per_day integer := tg_argv[1]::integer;
  -- 오늘(한국 시간) 0시
  day_start timestamptz := ((now() at time zone 'Asia/Seoul')::date)::timestamp at time zone 'Asia/Seoul';
  n integer;
begin
  -- 주인이거나, SQL Editor 의 되살리기 함수(safety-net.sql)가 옛 글을 되돌리는 중이면 통과
  if public.is_owner() or current_setting('minihome.restoring', true) = 'on' then
    return new;
  end if;

  -- 동시에 여러 글이 들어와도 한 줄로 세워서 정확히 세요
  perform pg_advisory_xact_lock(hashtext('limit_guest_writes:' || tg_table_name));

  execute format(
    'select count(*) from %I.%I where created_at > now() - interval ''10 minutes''',
    tg_table_schema, tg_table_name
  ) into n;
  if n >= per_10min then
    raise exception 'too many guest writes (10 minutes)' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  execute format(
    'select count(*) from %I.%I where created_at >= $1',
    tg_table_schema, tg_table_name
  ) into n using day_start;
  if n >= per_day then
    raise exception 'too many guest writes (today)' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  return new;
end;
$$;

revoke all on function public.limit_guest_writes() from public, anon, authenticated;


-- 빨리 세려고 날짜 순서 목록(색인) 만들기

create index if not exists guestbook_created_idx on public.guestbook (created_at);
create index if not exists comments_created_idx on public.comments (created_at);
create index if not exists capsules_created_idx on public.capsules (created_at);


-- 표마다 문지기 세우기 ('10분 동안', '하루 동안')

drop trigger if exists guestbook_limit on public.guestbook;
create trigger guestbook_limit before insert on public.guestbook
  for each row execute function public.limit_guest_writes('10', '100');

drop trigger if exists comments_limit on public.comments;
create trigger comments_limit before insert on public.comments
  for each row execute function public.limit_guest_writes('20', '300');

drop trigger if exists capsules_limit on public.capsules;
create trigger capsules_limit before insert on public.capsules
  for each row execute function public.limit_guest_writes('5', '50');

-- 방문자 수: 하루 3000명까지만 올라가게
create or replace function public.count_visit(is_new boolean)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_per_day constant integer := 3000;
  today_kst date := (now() at time zone 'Asia/Seoul')::date;
  today_count integer;
  total_count bigint;
begin
  if is_new then
    insert into public.visits (day, count) values (today_kst, 1)
    on conflict (day) do update set count = public.visits.count + 1
      where public.visits.count < max_per_day;
  end if;
  select coalesce((select v.count from public.visits v where v.day = today_kst), 0) into today_count;
  select coalesce(sum(v.count), 0) into total_count from public.visits v;
  return json_build_object('today', today_count, 'total', total_count);
end;
$$;


-- ---------- 5. 회원가입 방식 ----------
-- 예전: 가입 단추를 누르는 순간 회원 명단에 올라갔어요.
-- 지금: 확인 메일의 링크를 눌러 이메일 인증을 끝내고, 처음 로그인할 때 올라가요.

drop function if exists public.handle_new_member() cascade;  -- 가입하는 순간 올리던 장치 (트리거도 같이 사라져요)

-- 띄어쓰기·기호·대소문자를 뺀 닉네임. "번개"와 "번 개"를 같은 이름으로 봐요
alter table public.members add column if not exists nick_key text;
with k as (
  select user_id, public.normalize_name(nickname) as nk,
         row_number() over (partition by public.normalize_name(nickname) order by created_at, user_id) as n
  from public.members
)
update public.members m
  -- 지금 있는 회원끼리 겹치면 뒤에 가입한 쪽에 번호를 붙여서, 둘 다 지금 닉네임을 그대로 써요
  set nick_key = case when k.nk = '' or k.n > 1 then k.nk || ':' || m.user_id::text else k.nk end
  from k where k.user_id = m.user_id and m.nick_key is null;
alter table public.members alter column nick_key set not null;
create unique index if not exists members_nick_key_idx on public.members (nick_key);

-- "이 닉네임 써도 돼요?" → 'ok' / 'taken'(이미 있음) / 'reserved'(쓸 수 없음) / 'invalid'(길이·글자)
-- 한글·영어·숫자와 띄어쓰기 _ - . 만 돼요 (비슷하게 생긴 특수 글자로 남을 흉내 내지 못하게)
create or replace function public.nick_status(nick text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when nick is null
      or char_length(btrim(nick)) not between 1 and 20
      or btrim(nick) !~ '^[A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ _.-]+$'
      or public.normalize_name(nick) = '' then 'invalid'
    when public.is_reserved_name(nick) then 'reserved'
    when exists (select 1 from public.members m where m.nick_key = public.normalize_name(nick)) then 'taken'
    else 'ok'
  end;
$$;

-- 닉네임 정하고 회원 되기: 이메일 인증을 끝내고 처음 로그인했을 때 홈피가 불러요
-- → 'ok' / 'taken' / 'reserved' / 'invalid' / 'login'(로그인·이메일 인증 필요) / 'owner'(주인 계정)
create or replace function public.join_member(nick text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  verdict text;
begin
  if me is null or not exists (
    select 1 from auth.users u where u.id = me and u.email_confirmed_at is not null
  ) then
    return 'login';
  end if;
  if exists (select 1 from public.owners o where o.user_id = me) then
    return 'owner';
  end if;
  if exists (select 1 from public.members m where m.user_id = me) then
    return 'ok';  -- 이미 회원이에요 (닉네임은 안 바뀌어요)
  end if;
  verdict := public.nick_status(nick);
  if verdict <> 'ok' then
    return verdict;
  end if;
  begin
    insert into public.members (user_id, nickname, nick_key)
    values (me, btrim(nick), public.normalize_name(nick));
  exception when unique_violation then
    return 'taken';  -- 같은 순간에 누가 먼저 가져갔어요
  end;
  return 'ok';
end;
$$;

-- 지금 로그인한 사람의 회원 정보 → { nickname, banned } (회원이 아니면 null)
create or replace function public.my_member()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object('nickname', m.nickname, 'banned', m.banned)
  from public.members m
  where m.user_id = auth.uid();
$$;

-- 탈퇴: 로그인 계정(이메일 포함)과 회원 명단에서 지워요. 주인 계정은 못 지워요
-- 차단된 회원도 스스로는 못 해요 (탈퇴하고 다시 가입해서 차단을 푸는 걸 막아요)
create or replace function public.leave_member()
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or exists (select 1 from public.owners o where o.user_id = me) then
    return false;
  end if;
  if exists (select 1 from public.members m where m.user_id = me and m.banned) then
    return false;
  end if;
  delete from auth.users where id = me;
  return found;
end;
$$;

-- 누가 쓴 글인지 적어 둘 칸 (손님에게는 안 보여요)
alter table public.guestbook add column if not exists user_id uuid;
alter table public.comments add column if not exists user_id uuid;
create index if not exists guestbook_user_idx on public.guestbook (user_id, created_at);
create index if not exists comments_user_idx on public.comments (user_id, created_at);

-- 읽기는 지금처럼 누구나. 다만 누가 썼는지(user_id)는 빼고 보여 줘요
revoke select on public.guestbook from anon, authenticated;
grant select (id, writer, message, secret, created_at) on public.guestbook to anon, authenticated;
revoke select on public.comments from anon, authenticated;
grant select (id, target, writer, message, by_owner, created_at) on public.comments to anon, authenticated;

-- 저장되기 직전에 회원인지 보는 문지기. 이름은 닉네임으로 바꿔 적어요 (남의 이름으로 못 써요)
-- 숫자는 "한 회원이 10분 동안 쓸 수 있는 수"
create or replace function public.require_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  per_10min integer := tg_argv[0]::integer;
  nick text;
  is_banned boolean;
  n integer;
begin
  -- 되살리기 함수(6번)가 옛 글을 되돌리는 중이면 그대로 통과
  if current_setting('minihome.restoring', true) = 'on' then
    return new;
  end if;
  if public.is_owner() then
    new.user_id := null;
    return new;
  end if;

  select m.nickname, m.banned into nick, is_banned from public.members m where m.user_id = me;
  if nick is null then
    raise exception 'members only' using errcode = 'P0001', hint = 'login';
  end if;
  if is_banned then
    raise exception 'banned member' using errcode = 'P0001', hint = 'banned';
  end if;

  perform pg_advisory_xact_lock(hashtext('require_member:' || me::text));
  execute format(
    'select count(*) from %I.%I where user_id = $1 and created_at > now() - interval ''10 minutes''',
    tg_table_schema, tg_table_name
  ) into n using me;
  if n >= per_10min then
    raise exception 'too many writes by one member' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  new.writer := nick;
  new.user_id := me;
  return new;
end;
$$;

-- 문지기는 이름 순서대로 불려요. a_ 를 붙여서 도배 막기·이름 막기보다 먼저 보게 해요
drop trigger if exists guestbook_a_member on public.guestbook;
create trigger guestbook_a_member before insert on public.guestbook
  for each row execute function public.require_member('5');

drop trigger if exists comments_a_member on public.comments;
create trigger comments_a_member before insert on public.comments
  for each row execute function public.require_member('10');


-- 목록: 주인에게만 회원 번호와 차단 여부를 같이 보내요 (차단 단추용)

drop function if exists public.list_guestbook();
create function public.list_guestbook()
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

create or replace function public.comment_members()
returns table (id uuid, member_id uuid, banned boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, m.user_id, m.banned
  from public.comments c
  join public.members m on m.user_id = c.user_id
  where public.is_owner();
$$;


-- 차단 (주인만)

create or replace function public.set_member_banned(p_user uuid, p_banned boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then
    return false;
  end if;
  update public.members set banned = coalesce(p_banned, false) where user_id = p_user;
  return found;
end;
$$;


-- "회원제가 켜져 있어요" 표시
-- 홈피가 이 함수가 있는지 보고 로그인 / 회원가입을 보여 줘요

create or replace function public.members_ready()
returns boolean
language sql
immutable
set search_path = ''
as $$ select true; $$;

revoke all on function public.nick_status(text) from public, anon, authenticated;
revoke all on function public.join_member(text) from public, anon, authenticated;
revoke all on function public.my_member() from public, anon, authenticated;
revoke all on function public.leave_member() from public, anon, authenticated;
revoke all on function public.require_member() from public, anon, authenticated;
revoke all on function public.list_guestbook() from public, anon, authenticated;
revoke all on function public.comment_members() from public, anon, authenticated;
revoke all on function public.set_member_banned(uuid, boolean) from public, anon, authenticated;
revoke all on function public.members_ready() from public, anon, authenticated;

grant execute on function public.nick_status(text) to anon, authenticated;
grant execute on function public.join_member(text) to authenticated;
grant execute on function public.my_member() to authenticated;
grant execute on function public.leave_member() to authenticated;
grant execute on function public.list_guestbook() to anon, authenticated;
grant execute on function public.comment_members() to authenticated;
grant execute on function public.set_member_banned(uuid, boolean) to authenticated;
grant execute on function public.members_ready() to anon, authenticated;

-- 쓰는 길: 로그인한 사람만 넣을 수 있고, 위의 문지기가 회원인지 한 번 더 봐요.
-- (captcha.sql 을 이미 돌렸으면 이 길은 열지 않아요. 그때는 guest_write 창구로만 써요)
revoke insert on public.guestbook, public.comments from anon, authenticated;
grant insert (writer, message, secret) on public.guestbook to authenticated;
grant insert (target, writer, message, by_owner) on public.comments to authenticated;
do $$
begin
  if to_regprocedure('public.guest_write(text,text,text,text,text,boolean,date)') is null then
    drop policy if exists "회원과 주인만 쓰기" on public.guestbook;
    create policy "회원과 주인만 쓰기" on public.guestbook
      for insert to authenticated with check (true);
    drop policy if exists "회원과 주인만 쓰기 (주인 표시는 주인만)" on public.comments;
    create policy "회원과 주인만 쓰기 (주인 표시는 주인만)" on public.comments
      for insert to authenticated with check (by_owner = false or public.is_owner());
    -- 타임캡슐은 가입 없이도 써요
    grant insert (writer, message, open_on, secret, by_owner) on public.capsules to anon;
    drop policy if exists "누구나 쓰기 (주인 표시는 주인만)" on public.capsules;
    create policy "누구나 쓰기 (주인 표시는 주인만)" on public.capsules
      for insert to anon, authenticated with check (by_owner = false or public.is_owner());
  end if;
end;
$$;


-- ---------- 6. 안전망 ----------

-- 변경 기록 · 휴지통 표 (바깥에서는 못 봐요)

create table if not exists public.site_data_history (
  id bigserial primary key,
  key text not null,
  value jsonb,
  op text not null,                 -- 'update' | 'delete'
  changed_at timestamptz not null default now(),
  changed_by uuid
);
create index if not exists site_data_history_key_idx on public.site_data_history (key, id desc);

create table if not exists public.trash (
  id bigserial primary key,
  table_name text not null,
  row_data jsonb not null,
  deleted_at timestamptz not null default now(),
  deleted_by uuid
);

alter table public.site_data_history enable row level security;
alter table public.trash enable row level security;
revoke all on public.site_data_history, public.trash from anon, authenticated;
revoke all on sequence public.site_data_history_id_seq, public.trash_id_seq from anon, authenticated;


-- 바뀌기 전 내용 · 지운 글 담아 두기

create or replace function public.keep_site_data_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.value is not distinct from new.value then
    return null;
  end if;
  insert into public.site_data_history (key, value, op, changed_by)
  values (old.key, old.value, lower(tg_op), auth.uid());

  -- 가끔씩 정리: 30일 넘은 기록은 지우되, 항목마다 최근 10개는 남기고, 한 항목에 300개 넘게는 안 쌓아요
  if random() < 0.05 then
    delete from public.site_data_history h
    using (
      select id, row_number() over (partition by key order by id desc) as n, changed_at
      from public.site_data_history
    ) r
    where h.id = r.id
      and ((r.changed_at < now() - interval '30 days' and r.n > 10) or r.n > 300);
  end if;
  return null;
end;
$$;

create or replace function public.keep_in_trash()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.trash (table_name, row_data, deleted_by)
  values (tg_table_name, to_jsonb(old), auth.uid());
  if random() < 0.05 then
    delete from public.trash where deleted_at < now() - interval '30 days';
  end if;
  return null;
end;
$$;

revoke all on function public.keep_site_data_history() from public, anon, authenticated;
revoke all on function public.keep_in_trash() from public, anon, authenticated;

drop trigger if exists site_data_history on public.site_data;
create trigger site_data_history after update or delete on public.site_data
  for each row execute function public.keep_site_data_history();

drop trigger if exists guestbook_trash on public.guestbook;
create trigger guestbook_trash after delete on public.guestbook
  for each row execute function public.keep_in_trash();

drop trigger if exists comments_trash on public.comments;
create trigger comments_trash after delete on public.comments
  for each row execute function public.keep_in_trash();

drop trigger if exists capsules_trash on public.capsules;
create trigger capsules_trash after delete on public.capsules
  for each row execute function public.keep_in_trash();


-- 되살리기 (SQL Editor 에서만)
-- 되살리는 동안만 "되살리는 중" 표시를 켜서, 도배 막기 · 주인 이름 막기 문지기를 지나가게 해요.
-- 이 표시는 이 함수 안에서만 켜지고, 바깥(홈피·API)에서는 켤 방법이 없어요.

create or replace function public.restore_site_data(history_id bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.site_data_history;
begin
  select * into h from public.site_data_history where id = history_id;
  if not found or h.value is null then
    raise exception '변경 기록 % 번이 없어요', history_id;
  end if;
  insert into public.site_data (key, value, updated_at) values (h.key, h.value, now())
  on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at;
  return format('%s 을(를) %s 때 내용으로 되돌렸어요', h.key, h.changed_at);
end;
$$;

create or replace function public.restore_from_trash(trash_id bigint)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.trash;
begin
  select * into t from public.trash where id = trash_id;
  if not found then
    raise exception '휴지통 % 번이 없어요', trash_id;
  end if;
  perform set_config('minihome.restoring', 'on', true);
  -- 그새 탈퇴한 회원의 글이면 글쓴이 번호만 비우고 되살려요
  if not exists (select 1 from auth.users u where u.id::text = t.row_data ->> 'user_id') then
    t.row_data := t.row_data - 'user_id';
  end if;
  if t.table_name = 'guestbook' then
    insert into public.guestbook select * from jsonb_populate_record(null::public.guestbook, t.row_data);
  elsif t.table_name = 'comments' then
    insert into public.comments select * from jsonb_populate_record(null::public.comments, t.row_data);
  elsif t.table_name = 'capsules' then
    insert into public.capsules select * from jsonb_populate_record(null::public.capsules, t.row_data);
  else
    raise exception '되살릴 수 없는 종류예요: %', t.table_name;
  end if;
  perform set_config('minihome.restoring', 'off', true);
  delete from public.trash where id = trash_id;
  return format('%s 에서 지운 글을 되살렸어요', t.table_name);
end;
$$;

revoke all on function public.restore_site_data(bigint) from public, anon, authenticated;
revoke all on function public.restore_from_trash(bigint) from public, anon, authenticated;


-- 사진 파일 지키기
-- 올린 지 1시간 넘은 사진은 홈피에서 지우거나 덮어쓸 수 없어요.
-- (사이트 아이콘 · 링크 미리보기 그림 두 개만 늘 바꿀 수 있어요)

drop policy if exists "주인장만 사진 바꾸기" on storage.objects;
create policy "주인장만 사진 바꾸기" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and public.is_owner() and name in ('site-icon.png', 'site-preview.jpg'));

drop policy if exists "주인장만 사진 지우기" on storage.objects;
create policy "주인장만 사진 지우기" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos' and public.is_owner()
    and (created_at > now() - interval '1 hour' or name in ('site-icon.png', 'site-preview.jpg'))
  );

commit;


-- ---------- 확인 ----------
-- 결과 칸에 문지기 12개가 보이면 잘 된 거예요.

select event_object_table as "표", trigger_name as "문지기"
from information_schema.triggers
where trigger_name in (
  'guestbook_a_member', 'comments_a_member', 'guestbook_limit', 'comments_limit',
  'guestbook_name_guard', 'comments_name_guard', 'site_data_history', 'guestbook_trash', 'comments_trash',
  'capsules_limit', 'capsules_name_guard', 'capsules_trash')
group by 1, 2
order by 1, 2;
