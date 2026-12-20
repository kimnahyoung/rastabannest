-- =========================================================
-- Rastabannest — 회원가입 · 로그인한 사람만 방명록 쓰기
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   딱 한 번 (setup.sql · comments.sql 을 이미 돌린 다음. secret.sql 은 안 돌렸어도 괜찮아요)
--
-- 하는 일
--   1. 회원 명단 — 닉네임과 차단 여부를 적어 둬요
--   2. 가입하면 회원 명단에 자동으로 올라가요
--   3. 방명록은 로그인한 회원(과 주인)만 쓸 수 있어요. 이름은 닉네임으로 자동으로 붙어요
--   4. 주인은 방명록 글쓴이를 차단하거나 풀 수 있어요
--
-- 보안: 회원도 "로그인한 사람"이지만, 홈페이지 내용·사진·삭제는 지금처럼
--       is_owner(주인 명단)로 막혀 있어서 회원은 손댈 수 없어요.
-- =========================================================


-- ---------- 1. 회원 명단 ----------
-- 바깥에서 직접 못 읽고 못 써요. 아래 함수들로만 다뤄요.

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 20),
  banned boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists members_nickname_idx on public.members (lower(btrim(nickname)));
alter table public.members enable row level security;
revoke all on public.members from anon, authenticated;

-- 주인 흉내를 못 내게 막아 둔 닉네임
create or replace function public.nickname_reserved(nick text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(btrim(nick)) in ('주인', '주인장', '블프', '운영자', '관리자', 'admin', 'owner');
$$;

-- "이 닉네임 써도 돼요?" → 'ok' / 'taken'(이미 있음) / 'reserved'(쓸 수 없음) / 'invalid'(길이)
create or replace function public.check_nickname(nick text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when nick is null or char_length(btrim(nick)) not between 1 and 20 then 'invalid'
    when public.nickname_reserved(nick) then 'reserved'
    when exists (select 1 from public.members m where lower(btrim(m.nickname)) = lower(btrim(nick))) then 'taken'
    else 'ok'
  end;
$$;


-- ---------- 2. 가입하면 회원 명단에 자동 등록 ----------
-- 가입할 때 적은 닉네임(nickname)으로 올라가요. 닉네임이 없으면(주인 계정처럼) 안 올라가요.

create or replace function public.handle_new_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  nick text := btrim(coalesce(new.raw_user_meta_data ->> 'nickname', ''));
begin
  if nick = '' then
    return new;
  end if;
  if public.check_nickname(nick) <> 'ok' then
    raise exception 'nickname not available';
  end if;
  insert into public.members (user_id, nickname) values (new.id, nick);
  return new;
end;
$$;

drop trigger if exists on_member_signup on auth.users;
create trigger on_member_signup
  after insert on auth.users
  for each row execute function public.handle_new_member();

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


-- ---------- 3. 방명록 쓰기는 회원·주인만 ----------

alter table public.guestbook add column if not exists secret boolean not null default false;
alter table public.guestbook add column if not exists user_id uuid references auth.users (id) on delete set null;

-- 표에 바로 쓰는 길은 닫아요 (아래 write_guestbook 함수로만 써요)
drop policy if exists "누구나 쓰기" on public.guestbook;
revoke insert on public.guestbook from anon, authenticated;

-- 비밀글 읽기 규칙 (secret.sql 을 안 돌렸어도 여기서 맞춰 둬요)
drop policy if exists "누구나 읽기" on public.guestbook;
drop policy if exists "공개 글은 누구나, 비밀글은 주인만" on public.guestbook;
create policy "공개 글은 누구나, 비밀글은 주인만" on public.guestbook
  for select to anon, authenticated using (not secret or public.is_owner());

-- 방명록 남기기: 성공하면 'ok', 아니면 이유 ('login' 로그인 필요 / 'banned' 차단됨 / 'invalid' 내용 확인)
--   회원은 이름이 닉네임으로 자동으로 붙어요 (남의 이름으로 못 써요)
--   주인은 적은 이름 그대로 남아요
create or replace function public.write_guestbook(p_message text, p_secret boolean default false, p_writer text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  who text;
  is_banned boolean;
begin
  if me is null then
    return 'login';
  end if;
  if p_message is null or char_length(btrim(p_message)) not between 1 and 300 then
    return 'invalid';
  end if;

  if public.is_owner() then
    who := btrim(coalesce(p_writer, ''));
    if who = '' then who := '주인'; end if;
  else
    select m.nickname, m.banned into who, is_banned from public.members m where m.user_id = me;
    if who is null then
      return 'login';
    end if;
    if is_banned then
      return 'banned';
    end if;
  end if;

  if char_length(who) > 20 then
    return 'invalid';
  end if;

  insert into public.guestbook (writer, message, secret, user_id)
  values (who, btrim(p_message), coalesce(p_secret, false), me);
  return 'ok';
end;
$$;

revoke all on function public.write_guestbook(text, boolean, text) from public;
grant execute on function public.write_guestbook(text, boolean, text) to authenticated;

-- 방명록 목록: 비밀글은 주인이 아니면 내용을 비워서 보내요.
--   글쓴이 번호(member_id)와 차단 여부는 주인에게만 보내요.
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

revoke all on function public.list_guestbook() from public;
grant execute on function public.list_guestbook() to anon, authenticated;


-- ---------- 4. 차단 (주인만) ----------

create or replace function public.set_member_banned(p_user uuid, p_banned boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then
    return false;
  end if;
  update public.members set banned = p_banned where user_id = p_user;
  return found;
end;
$$;


-- ---------- 함수 권한 정리 ----------

revoke all on function public.nickname_reserved(text) from public;
revoke all on function public.check_nickname(text) from public;
revoke all on function public.handle_new_member() from public, anon, authenticated;
revoke all on function public.my_member() from public;
revoke all on function public.set_member_banned(uuid, boolean) from public;

grant execute on function public.nickname_reserved(text) to anon, authenticated;
grant execute on function public.check_nickname(text) to anon, authenticated;
grant execute on function public.my_member() to authenticated;
grant execute on function public.set_member_banned(uuid, boolean) to authenticated;


-- ---------- 확인 ----------
-- 결과 칸에 members = 0 (처음엔 회원이 없어요), guestbook = 지금 방명록 글 수 가 나오면 잘 된 거예요.

select
  (select count(*) from public.members) as members,
  (select count(*) from public.guestbook) as guestbook;
