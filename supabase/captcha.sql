-- =========================================================
-- Rastabannest — 글 쓸 때 "사람인지 확인"(Cloudflare Turnstile) 붙이기
--
-- 하는 일
--   방명록 · 댓글은 로그인한 회원이면서, Cloudflare가 "사람 맞아요" 하고 준 표(token)까지 있어야 저장돼요.
--   타임캡슐은 가입 없이 쓰지만, 표는 꼭 있어야 해요.
--   프로그램이 저장소 주소로 바로 글을 밀어 넣던 길은 닫아요. (주인은 지금처럼 바로 써요)
--
-- 순서 (꼭 이 순서로!)
--   1. security.sql 을 먼저 돌리고, 새 코드를 올려요.
--   2. Cloudflare에서 Turnstile 위젯을 만들고 "사이트 키"와 "비밀 키"를 받아요.
--   3. 사이트 키를 config.js 의 TURNSTILE_SITEKEY 에 넣고 올려요.
--   4. SQL Editor 에서 아래 한 줄만 먼저 돌려서 비밀 키를 금고(Vault)에 넣어요.
--      ⚠ 비밀 키는 이 파일에도, 채팅에도 적지 마세요.
--        select vault.create_secret('여기에_비밀_키', 'turnstile_secret', 'Cloudflare Turnstile 비밀 키');
--   5. 이 파일을 통째로 붙여 넣고 Run.
--
-- 비밀 키를 바꿀 때
--   select vault.update_secret(
--     (select id from vault.secrets where name = 'turnstile_secret'), '새_비밀_키');
--
-- 급하게 끄고 싶을 때 (Cloudflare가 멈췄을 때 등)
--   drop function public.guest_write(text, text, text, text, text, boolean, date);
--   를 돌린 다음 security.sql 을 다시 돌리고, config.js 의 TURNSTILE_SITEKEY 를 '' 로 비워서 올려요.
-- =========================================================

begin;

-- ---------- 0. 준비가 됐는지 먼저 봐요 (안 됐으면 멈추고 아무것도 안 바꿔요) ----------

do $$
begin
  if to_regprocedure('public.members_ready()') is null then
    raise exception '먼저 security.sql 을 돌려 주세요';
  end if;
  if not exists (select 1 from vault.decrypted_secrets where name = 'turnstile_secret') then
    raise exception '먼저 비밀 키를 금고에 넣어 주세요: select vault.create_secret(''비밀_키'', ''turnstile_secret'');';
  end if;
end;
$$;


-- ---------- 1. 저장소가 바깥(Cloudflare)에 물어볼 수 있게 ----------

create extension if not exists http with schema extensions;


-- ---------- 2. 글 받는 창구 ----------
-- 표를 Cloudflare에 확인하고, 맞으면 저장해요. 회원 확인 · 도배 막기 · 이름 막기 문지기는 그대로 거쳐요.

create or replace function public.guest_write(
  p_kind text,              -- 'guestbook' | 'comment' | 'capsule'
  p_token text,             -- Cloudflare가 준 표
  p_writer text,
  p_message text,
  p_target text default null,     -- 댓글: 어디에 다는지
  p_secret boolean default false, -- 방명록 비밀글 · 타임캡슐 "주인만 보기"
  p_open_on date default null     -- 타임캡슐: 열리는 날
)
returns json
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  -- 표를 받아 준 홈피 주소 (도메인을 바꾸면 여기도 바꿔요)
  allowed_hosts constant text[] := array['rastabannest.cloud', 'www.rastabannest.cloud'];
  ts_secret text;
  res extensions.http_response;
  verdict jsonb;
  result json;
begin
  if p_kind is null or p_kind not in ('guestbook', 'comment', 'capsule') then
    raise exception 'bad kind' using errcode = '22023';
  end if;
  if p_token is null or length(p_token) = 0 or length(p_token) > 2048 then
    raise exception 'captcha failed' using errcode = 'P0001', hint = 'captcha';
  end if;

  select s.decrypted_secret into ts_secret
  from vault.decrypted_secrets s where s.name = 'turnstile_secret' limit 1;
  if ts_secret is null then
    raise exception 'captcha not configured' using errcode = 'P0001', hint = 'captcha';
  end if;

  -- Cloudflare에 "이 표 진짜예요?" 물어보기 (2.5초 안에 답이 없으면 실패)
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '2500');
  res := extensions.http_post(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    json_build_object('secret', ts_secret, 'response', p_token)::text,
    'application/json'
  );
  begin
    verdict := res.content::jsonb;
  exception when others then
    verdict := '{}'::jsonb;
  end;

  -- 진짜 표인지 · 우리 홈피에서 받은 표인지 · 같은 칸(방명록/댓글/타임캡슐)에서 받은 표인지
  if res.status is distinct from 200
     or (verdict ->> 'success') is distinct from 'true'
     or not (coalesce(verdict ->> 'hostname', '') = any (allowed_hosts))
     or (verdict ->> 'action') is distinct from p_kind then
    raise exception 'captcha failed' using errcode = 'P0001', hint = 'captcha';
  end if;

  if p_kind = 'guestbook' then
    insert into public.guestbook (writer, message, secret)
    values (p_writer, p_message, coalesce(p_secret, false))
    returning json_build_object('id', id) into result;
  elsif p_kind = 'comment' then
    insert into public.comments (target, writer, message, by_owner)
    values (p_target, p_writer, p_message, false)
    returning json_build_object(
      'id', id, 'target', target, 'writer', writer, 'message', message,
      'by_owner', by_owner, 'created_at', created_at
    ) into result;
  else
    insert into public.capsules (writer, message, open_on, secret, by_owner)
    values (p_writer, p_message, p_open_on, coalesce(p_secret, false), false)
    returning json_build_object('id', id) into result;
  end if;

  return result;
end;
$$;

revoke all on function public.guest_write(text, text, text, text, text, boolean, date) from public;
grant execute on function public.guest_write(text, text, text, text, text, boolean, date) to anon, authenticated;


-- ---------- 3. 바로 밀어 넣던 길 닫기 (주인은 그대로 바로 써요) ----------

drop policy if exists "회원과 주인만 쓰기" on public.guestbook;
drop policy if exists "주인만 바로 쓰기" on public.guestbook;
create policy "주인만 바로 쓰기" on public.guestbook
  for insert to authenticated with check (public.is_owner());

drop policy if exists "회원과 주인만 쓰기 (주인 표시는 주인만)" on public.comments;
drop policy if exists "주인만 바로 쓰기" on public.comments;
create policy "주인만 바로 쓰기" on public.comments
  for insert to authenticated with check (public.is_owner());

revoke insert on public.capsules from anon;
drop policy if exists "누구나 쓰기 (주인 표시는 주인만)" on public.capsules;
drop policy if exists "주인만 바로 쓰기" on public.capsules;
create policy "주인만 바로 쓰기" on public.capsules
  for insert to authenticated with check (public.is_owner());

-- 예전 홈피 코드가 쓰던 창구 치우기 (남겨 두면 사람 확인 없이 쓸 수 있어요)
drop function if exists public.write_guestbook(text, boolean, text);
drop function if exists public.write_comment(text, text, text);
drop function if exists public.check_nickname(text);
drop function if exists public.nickname_reserved(text);

commit;


-- ---------- 확인 ----------
-- 결과 칸에 guest_write 한 줄만 보이면 잘 된 거예요.

select p.proname as "글 받는 창구"
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('guest_write', 'write_guestbook', 'write_comment');
