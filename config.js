/* =========================================================
   config.js — 인터넷 저장소(Supabase) 주소와 공개 키

   두 값 모두 원래 홈페이지에 공개되는 값이라 여기 적어도 괜찮아요.
   (무엇을 읽고 쓸 수 있는지는 Supabase 쪽 보안 규칙이 막아 줘요)

   ⚠ sb_secret_ 로 시작하는 비밀 키는 절대 여기에 적지 마세요.
   ========================================================= */

// ↓ 새 Supabase 프로젝트를 만든 다음, 그 프로젝트의 주소와 공개 키(sb_publishable_…)로 바꿔요.
//   지금은 아무 데도 연결되지 않는 임시 주소라서, 미리보기에서는 기본 내용만 보여요.
const SUPABASE_URL = 'https://YOUR-PROJECT-ID.supabase.co';
const SUPABASE_KEY = 'sb_publishable_YOUR-KEY';
