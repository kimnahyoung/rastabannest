/* =========================================================
   store.js — 홈페이지의 "저장" 담당

   인터넷 저장소 Supabase에 저장해요. 그래서 어느 컴퓨터·휴대폰에서 열어도 같은 내용이 보여요.
     · 글, 목록 같은 내용 → site_data 표 (이름 / 내용)
     · 사진               → photos 창고
     · 방명록             → guestbook 표
     · 댓글               → comments 표 (방명록·사진·게시판 글에 달려요)
     · 방문자 수          → count_visit 함수
     · 주인 로그인      → Supabase 로그인 기능
     · 회원가입·로그인  → 같은 로그인 기능 + members 표 (방명록은 회원만 써요, supabase/members.sql)

   누가 무엇을 할 수 있는지는 supabase/setup.sql 의 보안 규칙이 정해요.
   ========================================================= */

const Store = (() => {
  const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const BUCKET = 'photos';

  /* ---------- 글·목록 ---------- */

  let cache = new Map();

  // 처음 한 번, 저장된 내용을 전부 불러와요 (실패하면 오류를 던져요)
  async function init() {
    const { data, error } = await db.from('site_data').select('key, value');
    if (error) throw error;
    cache = new Map(data.map((row) => [row.key, row.value]));
  }

  async function load(key, fallback) {
    return cache.has(key) ? cache.get(key) : fallback;
  }

  // 저장에 성공하면 true, 실패하면 false를 돌려줘요
  async function save(key, value) {
    const { error } = await db
      .from('site_data')
      .upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) return false;
    cache.set(key, value);
    return true;
  }

  /* ---------- 사진 창고 ---------- */

  const EXT = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif',
    'image/webp': 'webp', 'image/avif': 'avif', 'image/bmp': 'bmp',
  };

  // 사진을 창고에 올리고, 나중에 찾을 수 있는 id(파일 이름)를 돌려줘요
  async function addPhoto(blob) {
    const type = blob.type || 'image/jpeg';
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.${EXT[type] || 'jpg'}`;
    const { error } = await db.storage
      .from(BUCKET)
      .upload(id, blob, { contentType: type, cacheControl: '31536000' });
    if (error) throw error;
    return id;
  }

  // 늘 같은 이름으로 덮어쓰는 사진 (사이트 아이콘 · 링크 미리보기용)
  // 바뀌면 금방 퍼지도록 5분만 기억하게 해요
  async function putSiteImage(name, blob) {
    const { error } = await db.storage
      .from(BUCKET)
      .upload(name, blob, { contentType: blob.type, cacheControl: '300', upsert: true });
    if (error) throw error;
  }

  // 사진 id → 누구나 볼 수 있는 사진 주소
  async function photoURL(id) {
    return db.storage.from(BUCKET).getPublicUrl(id).data.publicUrl;
  }

  // 누르면 열리지 않고 바로 "저장"되는 주소 (내 배너 이미지 저장 버튼용)
  async function photoDownloadURL(id, fileName) {
    return db.storage.from(BUCKET).getPublicUrl(id, { download: fileName || true }).data.publicUrl;
  }

  // 지우기에 실패해도 화면이 멈추지 않게, 성공 여부만 돌려줘요
  async function removePhoto(id) {
    const { error } = await db.storage.from(BUCKET).remove([id]);
    return !error;
  }

  /* ---------- 방명록 ---------- */
  // 비밀글 설정(supabase/secret.sql)을 돌렸으면 list_guestbook 함수로 불러와요.
  //   손님에게는 비밀글 내용이 비어서(null) 오고, 주인에게만 내용이 와요.
  // 아직 안 돌렸으면 예전처럼 표에서 바로 불러와요 (그때는 비밀글 칸이 안 보여요)

  let secretReady = false;

  const toEntry = (row) => ({
    id: row.id, name: row.writer, message: row.message, secret: row.secret === true, createdAt: row.created_at,
    memberId: row.member_id || null, banned: row.banned === true,  // 이 둘은 주인에게만 와요
  });

  // 오래된 글부터 차례로 돌려줘요
  async function listGuestbook() {
    const viaFn = await db.rpc('list_guestbook');
    if (!viaFn.error && Array.isArray(viaFn.data)) {
      secretReady = true;
      return viaFn.data.map(toEntry).reverse();  // 함수는 새 글부터 주니까 뒤집어요
    }
    secretReady = false;
    const { data, error } = await db
      .from('guestbook')
      .select('id, writer, message, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error) throw error;
    return data.map(toEntry).reverse();
  }

  // 비밀글을 쓸 수 있는지 (저장소에 비밀글 설정이 되어 있는지)
  function canSecret() {
    return secretReady;
  }

  // 회원(과 주인)만 쓸 수 있어요 (supabase/members.sql 의 write_guestbook 함수)
  // 돌려주는 값: 'ok' / 'login'(로그인 필요) / 'banned'(차단됨) / 'invalid' / 'error'
  //   회원 이름은 저장소가 닉네임으로 붙여요. name 은 주인이 쓸 때만 쓰여요
  async function addGuestbook(name, message, secret = false) {
    const { data, error } = await db.rpc('write_guestbook', {
      p_message: message, p_secret: !!secret, p_writer: name || null,
    });
    if (error) return 'error';
    return data || 'error';
  }

  // 주인만: 방명록 글쓴이 차단하기 / 풀기
  async function setMemberBanned(memberId, banned) {
    const { data, error } = await db.rpc('set_member_banned', { p_user: memberId, p_banned: banned });
    return !error && data === true;
  }

  async function removeGuestbook(id) {
    const { error } = await db.from('guestbook').delete().eq('id', id);
    return !error;
  }

  /* ---------- 댓글 (방명록 · 사진 · 게시판 글) ---------- */
  // target: 'guestbook:방명록id' / 'photo:사진id' / 'post:게시판글id'

  const toComment = (row) => ({
    id: row.id, target: row.target, name: row.writer, message: row.message,
    byOwner: row.by_owner, createdAt: row.created_at,
  });

  // 댓글 표가 아직 없으면(comments.sql을 안 돌렸으면) 오류를 던져요
  async function listComments() {
    const { data, error } = await db
      .from('comments')
      .select('id, target, writer, message, by_owner, created_at')
      .order('created_at', { ascending: true })
      .limit(5000);
    if (error) throw error;
    const list = data.map(toComment);
    // 주인에게만: 댓글마다 쓴 회원 번호와 차단 여부 (손님에게는 빈 목록이 와요)
    const who = await db.rpc('comment_members');
    if (!who.error && Array.isArray(who.data) && who.data.length) {
      const byId = new Map(who.data.map((r) => [r.id, r]));
      list.forEach((c) => {
        const r = byId.get(c.id);
        if (r) { c.memberId = r.member_id; c.banned = r.banned === true; }
      });
    }
    return list;
  }

  // 회원(과 주인)만 달 수 있어요 (supabase/comments-members.sql 의 write_comment 함수)
  // 돌려주는 값: { status: 'ok', comment } / { status: 'login' | 'banned' | 'invalid' | 'error' }
  //   회원 이름은 저장소가 닉네임으로 붙여요. name 은 주인이 달 때만 쓰여요
  async function addComment(target, name, message) {
    const { data, error } = await db.rpc('write_comment', {
      p_target: target, p_message: message, p_writer: name || null,
    });
    if (error || !data) return { status: 'error' };
    if (data.status !== 'ok') return { status: data.status };
    return { status: 'ok', comment: toComment(data.comment) };
  }

  async function removeComment(id) {
    const { error } = await db.from('comments').delete().eq('id', id);
    return !error;
  }

  // 방명록·사진·글을 지울 때 거기 달린 댓글도 같이 지워요
  async function removeCommentsFor(target) {
    const { error } = await db.from('comments').delete().eq('target', target);
    return !error;
  }

  /* ---------- 방문자 수 ---------- */

  // isNew = true 이면 오늘 숫자를 1 올려요. { today, total }을 돌려줘요
  async function countVisit(isNew) {
    const { data, error } = await db.rpc('count_visit', { is_new: isNew });
    if (error) throw error;
    return data;
  }

  /* ---------- 주인 로그인 ---------- */

  async function isOwner() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return false;
    const { data, error } = await db.rpc('is_owner');
    return !error && data === true;
  }

  // { ok: true } 또는 { ok: false, message: '이유' }
  async function signIn(email, password) {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) {
      const wrong = /invalid login credentials/i.test(error.message);
      return { ok: false, message: wrong ? '이메일이나 비밀번호가 맞지 않아요.' : '로그인하지 못했어요. 잠시 뒤에 다시 해 주세요.' };
    }
    if (!(await isOwner())) {
      await db.auth.signOut();
      return { ok: false, message: '주인으로 등록된 계정이 아니에요.' };
    }
    return { ok: true };
  }

  async function signOut() {
    await db.auth.signOut();
  }

  /* ---------- 회원 (방명록 쓰기용) ---------- */

  // 지금 로그인한 회원 → { nickname, banned } / 로그인 안 했거나 회원이 아니면 null
  async function currentMember() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return null;
    const { data, error } = await db.rpc('my_member');
    if (error || !data) return null;
    return { nickname: data.nickname, banned: data.banned === true };
  }

  // 회원가입. { ok: true, needConfirm } 또는 { ok: false, message }
  //   needConfirm: 가입 확인 메일을 눌러야 로그인되는 설정일 때 true
  async function signUpMember(nickname, email, password) {
    const check = await db.rpc('check_nickname', { nick: nickname });
    if (check.error) return { ok: false, message: '지금은 가입할 수 없어요. 잠시 뒤에 다시 해 주세요.' };
    if (check.data === 'taken') return { ok: false, message: '이미 누가 쓰고 있는 닉네임이에요.' };
    if (check.data === 'reserved') return { ok: false, message: '쓸 수 없는 닉네임이에요.' };
    if (check.data !== 'ok') return { ok: false, message: '닉네임은 1~20자로 적어 주세요.' };

    // 확인 메일의 링크를 누르면 ?joined=1 을 달고 홈페이지로 돌아와요 (script.js 가 방명록으로 데려가요)
    const { data, error } = await db.auth.signUp({
      email, password,
      options: { data: { nickname }, emailRedirectTo: `${location.origin}/?joined=1` },
    });
    if (error) {
      const msg = error.message || '';
      let message = '가입하지 못했어요. 잠시 뒤에 다시 해 주세요.';
      if (/already registered|already exists/i.test(msg)) message = '이미 가입된 이메일이에요. 로그인해 주세요.';
      else if (/password/i.test(msg)) message = '비밀번호는 6자 이상으로 적어 주세요.';
      else if (/invalid/i.test(msg) && /email/i.test(msg)) message = '이메일 주소를 다시 확인해 주세요.';
      else if (/not allowed|disabled/i.test(msg)) message = '지금은 가입을 받지 않고 있어요.';
      else if (/rate limit/i.test(msg)) message = '잠깐 사이에 너무 많이 시도했어요. 조금 뒤에 다시 해 주세요.';
      return { ok: false, message };
    }
    // 이미 가입된 이메일이면 오류 없이 빈 계정이 돌아올 때가 있어요
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { ok: false, message: '이미 가입된 이메일이에요. 로그인해 주세요.' };
    }
    return { ok: true, needConfirm: !data.session };
  }

  // 회원 로그인. { ok: true } 또는 { ok: false, message }
  async function signInMember(email, password) {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (!error) return { ok: true };
    const msg = error.message || '';
    if (/invalid login credentials/i.test(msg)) return { ok: false, message: '이메일이나 비밀번호가 맞지 않아요.' };
    if (/not confirmed/i.test(msg)) return { ok: false, notConfirmed: true, message: '가입 확인 메일의 링크를 먼저 눌러 주세요.' };
    return { ok: false, message: '로그인하지 못했어요. 잠시 뒤에 다시 해 주세요.' };
  }

  // 가입 확인 메일 다시 보내기. 보냈으면 true
  async function resendConfirm(email) {
    const { error } = await db.auth.resend({
      type: 'signup', email, options: { emailRedirectTo: `${location.origin}/?joined=1` },
    });
    return !error;
  }

  return {
    init, load, save,
    addPhoto, putSiteImage, photoURL, photoDownloadURL, removePhoto,
    listGuestbook, canSecret, addGuestbook, removeGuestbook, setMemberBanned,
    listComments, addComment, removeComment, removeCommentsFor,
    countVisit,
    isOwner, signIn, signOut,
    currentMember, signUpMember, signInMember, resendConfirm,
  };
})();
