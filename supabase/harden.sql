-- =========================================================
-- Rastabannest — 보안 다듬기: 변경 기록 지키기 · 한 사람이 방명록을 막지 못하게
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   captcha.sql 까지 다 돌린 다음. (이미 돼 있으니 지금 돌리면 돼요)
--         여러 번 돌려도 괜찮고, 중간에 오류가 나면 아무것도 바뀌지 않아요. 지금 있는 글은 그대로예요.
--         security.sql 을 다시 돌렸다면 이 파일도 꼭 다시 돌려 주세요. (안 그러면 예전 규칙으로 돌아가요)
--
-- 하는 일
--   1. 변경 기록 지키기
--      예전에는 한 항목에 300개까지만 남겨서, 주인 로그인을 훔친 사람이 같은 항목을 수백 번
--      저장하면 원래 내용이 기록에서 밀려났어요. 이제 10분마다 맨 처음 기록은 30일 동안
--      무슨 일이 있어도 남겨요. 항목의 이름(key)만 바꾸는 것도 기록해요.
--   2. 한 회원이 하루에 방명록 10개 · 댓글 50개까지만
--      하루 전체 수(방명록 100 · 댓글 300)를 모두가 같이 써서, 한 명이 다 써 버릴 수 있었어요.
--   3. 차단한 회원의 글은 전체 수에서 빼요
--      도배한 사람을 차단하면, 다른 손님은 바로 다시 쓸 수 있어요.
--
--   숫자를 바꾸고 싶으면 아래 create trigger 줄의 숫자 두 개(10분 동안 / 하루 동안)를 고쳐서 다시 돌려요.
--
-- ---------- 누가 홈페이지 내용을 망가뜨렸을 때 (SQL Editor 에서) ----------
--   10분마다 맨 처음 기록만 추려 보기 (마구 저장해 놓았어도 한눈에 보여요):
--     select min(id) as id, key, min(changed_at) as changed_at, count(*) as "그 10분 동안 저장한 수"
--     from public.site_data_history
--     group by key, date_bin('10 minutes', changed_at, timestamptz '2000-01-01 00:00:00+00')
--     order by 3 desc limit 100;
--   망가지기 시작한 때의 줄을 찾아서 그 id 로 되돌려요 (망가지기 바로 전 내용이 들어 있어요):
--     select public.restore_site_data(123);
-- =========================================================


begin;

-- ---------- 0. 앞의 SQL을 다 돌렸는지 먼저 봐요 (없으면 멈추고 아무것도 안 바꿔요) ----------

do $$
begin
  if to_regprocedure('public.members_ready()') is null
     or to_regprocedure('public.require_member()') is null
     or to_regprocedure('public.limit_guest_writes()') is null
     or to_regclass('public.site_data_history') is null then
    raise exception '먼저 security.sql · captcha.sql 을 돌려 주세요';
  end if;
end;
$$;


-- ---------- 1. 변경 기록 지키기 ----------

create or replace function public.keep_site_data_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and old.key is not distinct from new.key
     and old.value is not distinct from new.value then
    return null;
  end if;
  insert into public.site_data_history (key, value, op, changed_by)
  values (old.key, old.value, lower(tg_op), auth.uid());

  -- 가끔씩 정리해요
  --   · 30일 넘은 기록은 지우되, 항목마다 최근 10개는 남겨요
  --   · 30일 안의 기록은 최근 300개와, 10분마다 맨 처음 것을 남겨요
  if random() < 0.05 then
    delete from public.site_data_history h
    using (
      select id, changed_at,
             row_number() over (partition by key order by id desc) as newest,
             row_number() over (
               partition by key, date_bin('10 minutes', changed_at, timestamptz '2000-01-01 00:00:00+00')
               order by id
             ) as in_slot
      from public.site_data_history
    ) r
    where h.id = r.id
      and ((r.changed_at < now() - interval '30 days' and r.newest > 10)
        or (r.newest > 300 and r.in_slot > 1));
  end if;
  return null;
end;
$$;

revoke all on function public.keep_site_data_history() from public, anon, authenticated;


-- ---------- 2. 한 회원이 하루에 쓸 수 있는 수 ----------
-- security.sql 의 문지기와 같고, "하루 동안" 숫자(두 번째)만 더했어요

create or replace function public.require_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  per_10min integer := tg_argv[0]::integer;
  per_day integer := tg_argv[1]::integer;  -- 안 적었으면 하루 제한 없음
  -- 오늘(한국 시간) 0시
  day_start timestamptz := ((now() at time zone 'Asia/Seoul')::date)::timestamp at time zone 'Asia/Seoul';
  nick text;
  is_banned boolean;
  n integer;
begin
  -- 되살리기 함수(security.sql)가 옛 글을 되돌리는 중이면 그대로 통과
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

  if per_day is not null then
    execute format(
      'select count(*) from %I.%I where user_id = $1 and created_at >= $2',
      tg_table_schema, tg_table_name
    ) into n using me, day_start;
    if n >= per_day then
      raise exception 'too many writes by one member (today)' using errcode = 'P0001', hint = 'daily_limit';
    end if;
  end if;

  new.writer := nick;
  new.user_id := me;
  return new;
end;
$$;

revoke all on function public.require_member() from public, anon, authenticated;

drop trigger if exists guestbook_a_member on public.guestbook;
create trigger guestbook_a_member before insert on public.guestbook
  for each row execute function public.require_member('5', '10');

drop trigger if exists comments_a_member on public.comments;
create trigger comments_a_member before insert on public.comments
  for each row execute function public.require_member('10', '50');


-- ---------- 3. 전체 수를 셀 때 차단한 회원의 글은 빼기 ----------
-- security.sql 의 문지기와 같고, 차단한 회원 빼기만 더했어요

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
  -- 타임캡슐은 가입 없이 써서, 누가 썼는지(user_id) 칸이 없어요
  skip_banned text := case when tg_table_name in ('guestbook', 'comments')
    then ' and not exists (select 1 from public.members m where m.user_id = t.user_id and m.banned)'
    else '' end;
  n integer;
begin
  -- 주인이거나, SQL Editor 의 되살리기 함수(security.sql)가 옛 글을 되돌리는 중이면 통과
  if public.is_owner() or current_setting('minihome.restoring', true) = 'on' then
    return new;
  end if;

  -- 동시에 여러 글이 들어와도 한 줄로 세워서 정확히 세요
  perform pg_advisory_xact_lock(hashtext('limit_guest_writes:' || tg_table_name));

  execute format(
    'select count(*) from %I.%I t where t.created_at > now() - interval ''10 minutes''',
    tg_table_schema, tg_table_name
  ) || skip_banned into n;
  if n >= per_10min then
    raise exception 'too many guest writes (10 minutes)' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  execute format(
    'select count(*) from %I.%I t where t.created_at >= $1',
    tg_table_schema, tg_table_name
  ) || skip_banned into n using day_start;
  if n >= per_day then
    raise exception 'too many guest writes (today)' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  return new;
end;
$$;

revoke all on function public.limit_guest_writes() from public, anon, authenticated;

commit;


-- ---------- 확인 ----------
-- 결과 칸에 comments = 10, 50 / guestbook = 5, 10 이 보이면 잘 된 거예요. (10분 동안, 하루 동안)

select c.relname as "표",
       array_to_string(array_remove(string_to_array(encode(t.tgargs, 'escape'), '\000'), ''), ', ') as "한 사람이 쓸 수 있는 수"
from pg_trigger t join pg_class c on c.oid = t.tgrelid
where t.tgname in ('guestbook_a_member', 'comments_a_member')
order by 1;
