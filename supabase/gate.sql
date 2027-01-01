-- =========================================================
-- Rastabannest — 문지기(Cloudflare) 1단계: 문지기에게 암호 주기
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   captcha.sql 까지 다 돌리고 (이미 돼 있어요), 문지기(gate.js)가 들어간 홈페이지를 깃헙에 올린 다음
--         이 파일만으로는 아무 길도 닫히지 않아요. 홈페이지는 예전처럼 그대로 보여요.
--
-- 하는 일
--   · 문지기만 아는 암호를 하나 만들어요. 저장소에는 암호의 지문(해시)만 남겨요.
--   · 그 암호를 내민 요청에게만 "공개된 내용 읽기"를 허락해요.
--     글을 고치거나, 비밀글 · 안 열린 타임캡슐 · 회원 정보를 볼 수는 없어요.
--
-- 순서
--   1. 이 파일을 Run → 결과 칸에 나온 암호를 복사해요. (딱 한 번만 보여요)
--      ⚠ 채팅이나 깃헙에는 적지 마세요.
--   2. Cloudflare 대시보드 → Workers & Pages → rastabannest → Settings
--      → Variables and Secrets → Add → Type: Secret, Name: GATE_KEY, Value: 복사한 암호 → Deploy
--   3. https://rastabannest.cloud/api/check 를 열어서 gate 의 data 와 photo 가 둘 다 true 인지 봐요.
--   4. 그다음에 gate-close.sql 을 돌려요.
--
-- 암호를 새로 만들고 싶을 때 (잃어버렸거나 새어 나갔을 때)
--   delete from gate.keys;   ← 먼저 돌리고, 이 파일을 다시 돌려서 나온 새 암호를 2번처럼 넣어요.
--   (길을 이미 닫았다면, 새 암호를 넣을 때까지 새로 고친 내용이 손님에게 안 보여요)
-- =========================================================


-- ---------- 0. 앞의 SQL을 다 돌렸는지 먼저 봐요 (없으면 멈추고 아무것도 안 바꿔요) ----------

do $$
begin
  if to_regprocedure('public.members_ready()') is null
     or to_regprocedure('public.list_capsules()') is null
     or to_regclass('public.site_data_history') is null then
    raise exception '먼저 setup.sql 부터 captcha.sql 까지 돌려 주세요';
  end if;
end;
$$;


-- ---------- 1. 암호 지문을 넣어 둘 곳 ----------
-- gate 라는 방은 홈페이지 주소(API)로는 아예 안 보여요.

create schema if not exists gate;
revoke all on schema gate from public;
grant usage on schema gate to anon;

create table if not exists gate.keys (
  id boolean primary key default true check (id),  -- 암호는 늘 하나만
  hash text not null,
  made_at timestamptz not null default now(),
  read_at timestamptz,   -- 문지기가 암호로 글을 읽은 때   (gate-close.sql 이 이걸 보고 닫아요)
  photo_at timestamptz   -- 문지기가 암호로 사진을 읽은 때
);
alter table gate.keys enable row level security;
revoke all on gate.keys from public, anon, authenticated;

-- 지금 요청이 암호를 내밀었는지
create or replace function gate.ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from gate.keys k
    where k.hash = encode(sha256(convert_to(
      coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-gate-key', ''), 'UTF8')), 'hex')
  );
$$;

revoke all on function gate.ok() from public, authenticated;
grant execute on function gate.ok() to anon;


-- ---------- 2. 문지기가 글을 읽는 창구 ----------
-- 손님이 볼 수 있는 내용만 한 묶음으로 줘요. 비밀글과 안 열린 편지는 내용을 비워서 보내요.
-- p_known: 문지기가 이미 가진 묶음의 지문. 바뀐 게 없으면 "그대로예요"만 보내서 전송량을 아껴요.
-- p_photo: 문지기가 사진 읽기 시험도 통과했는지

create or replace function public.gate_read(p_known text default null, p_photo boolean default false)
returns json
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  today_kst constant date := (now() at time zone 'Asia/Seoul')::date;
  body text;
  v text;
begin
  if not gate.ok() then
    raise exception 'gate only' using errcode = '42501';
  end if;

  update gate.keys k
  set read_at = now(), photo_at = case when p_photo then now() else k.photo_at end
  where k.read_at is null or k.read_at < now() - interval '10 minutes'
     or (p_photo and (k.photo_at is null or k.photo_at < now() - interval '10 minutes'));

  select json_build_object(
    'site', (
      select coalesce(json_agg(json_build_object('key', s.key, 'value', s.value) order by s.key), '[]')
      from public.site_data s
    ),
    'guestbook', (
      select coalesce(json_agg(json_build_object(
        'id', g.id, 'writer', g.writer, 'message', case when g.secret then null else g.message end,
        'secret', g.secret, 'created_at', g.created_at) order by g.created_at desc, g.id), '[]')
      from (select * from public.guestbook order by created_at desc, id limit 2000) g
    ),
    'comments', (
      select coalesce(json_agg(json_build_object(
        'id', c.id, 'target', c.target, 'writer', c.writer, 'message', c.message,
        'by_owner', c.by_owner, 'created_at', c.created_at) order by c.created_at, c.id), '[]')
      from (select * from public.comments order by created_at desc, id limit 5000) c
    ),
    'capsules', (
      select coalesce(json_agg(json_build_object(
        'id', p.id, 'writer', p.writer,
        'message', case when p.open_on > today_kst or p.secret then null else p.message end,
        'open_on', p.open_on, 'secret', p.secret, 'by_owner', p.by_owner,
        'created_at', p.created_at, 'opened', p.open_on <= today_kst) order by p.created_at desc, p.id), '[]')
      from (select * from public.capsules order by created_at desc, id limit 2000) p
    )
  )::text into body;

  v := md5(body);
  if v = p_known then
    return json_build_object('v', v, 'same', true);
  end if;
  return ('{"v":"' || v || '",' || substr(ltrim(body), 2))::json;
end;
$$;

revoke all on function public.gate_read(text, boolean) from public, anon, authenticated;
grant execute on function public.gate_read(text, boolean) to anon;


-- ---------- 3. 문지기만 사진 읽기 ----------

drop policy if exists "문지기만 사진 읽기" on storage.objects;
create policy "문지기만 사진 읽기" on storage.objects
  for select to anon using (bucket_id = 'photos' and (select gate.ok()));


-- ---------- 4. 암호 만들기 ----------
-- 결과 칸의 암호를 복사해서 Cloudflare 의 GATE_KEY 에 넣어요. (채팅이나 깃헙에는 적지 마세요)

with fresh as materialized (
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as k
), made as (
  insert into gate.keys (hash)
  select encode(sha256(convert_to(k, 'UTF8')), 'hex') from fresh
  on conflict (id) do nothing
  returning id
)
select case when exists (select 1 from made)
  then (select k from fresh)
  else '이미 만들어 둔 암호가 있어요. 새로 만들려면 파일 맨 위의 설명을 봐 주세요.'
end as "문지기 암호 (지금 한 번만 보여요)";
