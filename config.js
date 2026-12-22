/* =========================================================
   config.js — 인터넷 저장소(Supabase) 주소와 공개 키

   두 값 모두 원래 홈페이지에 공개되는 값이라 여기 적어도 괜찮아요.
   (무엇을 읽고 쓸 수 있는지는 Supabase 쪽 보안 규칙이 막아 줘요)

   ⚠ sb_secret_ 로 시작하는 비밀 키는 절대 여기에 적지 마세요.
   ========================================================= */

// Rastabannest 전용 새 Supabase 프로젝트 (원본 미니홈피와 다른 프로젝트예요)
const SUPABASE_URL = 'https://addundmsxoyqyqjhkwtr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2jvOh5yQUHxKCwnwqKKUrg_-LwAugli';

/* Cloudflare Turnstile "사이트 키" — 글을 쓰거나 로그인할 때 사람인지 확인해요.
   사이트 키는 원래 공개되는 값이라 여기 적어도 괜찮아요.
   ⚠ 같이 받은 "비밀 키"는 절대 여기에 적지 마세요 (Supabase 에만 넣어요. supabase/captcha.sql 참고)
   비워 두면('') 사람 확인 없이 저장해요. */
const TURNSTILE_SITEKEY = '0x4AAAAAAG79u9IEbQMXmTVw';
