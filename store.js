/* =========================================================
   store.js — 홈페이지의 "저장" 담당

   인터넷 저장소 Supabase에 저장해요. 그래서 어느 컴퓨터·휴대폰에서 열어도 같은 내용이 보여요.
     · 글, 목록 같은 내용 → site_data 표 (이름 / 내용)
     · 사진               → photos 창고
     · 방명록             → guestbook 표
     · 댓글               → comments 표 (방명록·사진·게시판 글에 달려요)
     · 방문자 수          → count_visit 함수
     · 주인 로그인      → Supabase 로그인 기능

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

  async function addGuestbook(name, message, secret = false) {
    const row = { writer: name, message };
    if (secret) row.secret = true;
    const { error } = await db.from('guestbook').insert(row);
    return !error;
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
    return data.map(toComment);
  }

  // 성공하면 새 댓글, 실패하면 null
  async function addComment(target, name, message, byOwner = false) {
    const { data, error } = await db
      .from('comments')
      .insert({ target, writer: name, message, by_owner: byOwner })
      .select('id, target, writer, message, by_owner, created_at')
      .single();
    return error ? null : toComment(data);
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

  return {
    init, load, save,
    addPhoto, putSiteImage, photoURL, photoDownloadURL, removePhoto,
    listGuestbook, canSecret, addGuestbook, removeGuestbook,
    listComments, addComment, removeComment, removeCommentsFor,
    countVisit,
    isOwner, signIn, signOut,
  };
})();
