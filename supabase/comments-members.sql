-- =========================================================
-- Rastabannest — 댓글도 회원가입 · 로그인한 사람만
--
-- 어디에: Supabase 대시보드 → SQL Editor → New query 에 통째로 붙여 넣고 Run
-- 언제:   딱 한 번 (comments.sql · members.sql 을 이미 돌린 다음)
--
-- 하는 일
--   1. 방명록·사진·게시판 글의 댓글은 로그인한 회원(과 주인)만 달 수 있어요
--   2. 회원 댓글 이름은 닉네임으로 자동으로 붙어요 (남의 이름으로 못 써요)
--   3. 방명록에서 차단한 회원은 댓글도 못 달아요
--   4. 주인은 댓글 쓴 회원도 차단하거나 풀 수 있어요
-- =========================================================


-- 누가 단 댓글인지 적어 둘 칸 (손님에게는 안 보여요)
alter table public.comments add column if not exists user_id uuid references auth.users (id) on delete set null;

-- 표에 바로 쓰는 길은 닫아요 (아래 write_comment 함수로만 써요)
drop policy if exists "누구나 쓰기 (주인장 표시는 주인장만)" on public.comments;
revoke insert on public.comments from anon, authenticated;

-- 읽기는 지금처럼 누구나. 다만 누가 썼는지(user_id)는 빼고 보여 줘요
revoke select on public.comments from anon, authenticated;
grant select (id, target, writer, message, by_owner, created_at) on public.comments to anon, authenticated;


-- 댓글 달기 → { status: 'ok', comment: {…} } 또는 { status: 'login' | 'banned' | 'invalid' }
create or replace function public.write_comment(p_target text, p_message text, p_writer text default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  who text;
  is_banned boolean;
  owner_mark boolean := false;
  added public.comments;
begin
  if me is null then
    return json_build_object('status', 'login');
  end if;
  if p_target is null or p_target !~ '^(guestbook|photo|post):[A-Za-z0-9._-]{1,80}$'
     or p_message is null or char_length(btrim(p_message)) not between 1 and 300 then
    return json_build_object('status', 'invalid');
  end if;

  if public.is_owner() then
    who := left(btrim(coalesce(p_writer, '')), 20);
    if who = '' then who := '주인'; end if;
    owner_mark := true;
  else
    select m.nickname, m.banned into who, is_banned from public.members m where m.user_id = me;
    if who is null then
      return json_build_object('status', 'login');
    end if;
    if is_banned then
      return json_build_object('status', 'banned');
    end if;
  end if;

  insert into public.comments (target, writer, message, by_owner, user_id)
  values (p_target, who, btrim(p_message), owner_mark, me)
  returning * into added;

  return json_build_object('status', 'ok', 'comment', json_build_object(
    'id', added.id, 'target', added.target, 'writer', added.writer, 'message', added.message,
    'by_owner', added.by_owner, 'created_at', added.created_at));
end;
$$;

revoke all on function public.write_comment(text, text, text) from public;
grant execute on function public.write_comment(text, text, text) to authenticated;


-- 주인에게만: 댓글마다 쓴 회원 번호와 차단 여부 (차단 단추용)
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

revoke all on function public.comment_members() from public;
grant execute on function public.comment_members() to anon, authenticated;  -- 손님에게는 빈 목록


-- ---------- 확인 ----------
-- 결과 칸에 지금 댓글 수가 나오면 잘 된 거예요.

select count(*) as comments from public.comments;
