/* =========================================================
   store.js — 홈페이지의 "저장" 담당

   인터넷 저장소 Supabase에 저장해요. 그래서 어느 컴퓨터·휴대폰에서 열어도 같은 내용이 보여요.
     · 글, 목록 같은 내용 → site_data 표 (이름 / 내용)
     · 사진               → photos 창고
     · 방명록             → guestbook 표
     · 댓글               → comments 표 (방명록·사진·게시판 글에 달려요)
     · 방문자 수          → count_visit 함수
     · 주인 로그인      → Supabase 로그인 기능 (+ 휴대폰 인증 앱 2단계 인증)
     · 회원가입·로그인  → 같은 로그인 기능 + members 표 (방명록·댓글은 회원만, supabase/members.sql)

   누가 무엇을 할 수 있는지는 supabase/setup.sql 의 보안 규칙이 정해요.

   읽기는 문지기(gate.js, Cloudflare)를 거쳐요: 글은 /api/all 한 번에, 사진은 /img/사진이름.
     · 주인으로 로그인하면 글은 Supabase 에서 바로 읽어요 (비밀글이 있어서)
     · 문지기가 없거나 대답이 없으면 예전처럼 Supabase 에서 바로 읽어 봐요
       (supabase/gate-close.sql 을 돌린 다음에는 그 길이 닫혀 있어서, 문지기로만 읽을 수 있어요)
     · 쓰기 · 로그인 · 방문자 수는 지금도 Supabase 로 바로 가요
   ========================================================= */

const Store = (() => {
  // 메일 링크(가입 확인 · 비밀번호 다시 정하기)를 누르고 돌아온 경우: 주소가 ?joined=1#access_token=… (실패하면 #error=…)
  // Supabase 도구가 # 뒤를 곧 지우니까, 도구를 만들기 전에 미리 읽어 둬요
  const mailReturn = (() => {
    const query = new URLSearchParams(location.search);
    const kind = query.has('joined') ? 'joined' : query.has('reset') ? 'reset' : null;
    if (!kind) return null;
    const hash = new URLSearchParams(location.hash.slice(1));
    return { kind, error: hash.get('error_code') || hash.get('error') || query.get('error_code') || query.get('error') || null };
  })();

  const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const BUCKET = 'photos';

  /* ---------- 문지기에게서 읽기 (gate.js) ---------- */

  let gateCopy = null;      // 마지막으로 받은 묶음 (Promise). 처음 열 때 네 가지를 한 번에 나눠 써요
  let gateAt = 0;
  let gateMissing = false;  // 문지기가 아예 없는 곳인지 (내 컴퓨터에서 파일만 띄워 볼 때)
  let wrote = false;        // 방금 뭔가 썼는지 → 다음 읽기는 "새로 확인해서 줘"라고 부탁해요

  async function askGate(fresh) {
    // 처음 한 번은 index.html 이 미리 불러 둔 것(preload)을 그대로 써요. 그러려면 여기에 다른 설정을 붙이면 안 돼요
    // (바뀌었는지는 브라우저가 늘 물어봐요. gate.js 가 no-cache 라고 답해 줘요)
    const res = await (fresh ? fetch('/api/all?fresh=1', { cache: 'no-cache' }) : fetch('/api/all'));
    if (res.status === 404) gateMissing = true;
    if (!res.ok) return null;
    const got = await res.json();
    return ['site', 'guestbook', 'comments', 'capsules'].every((k) => Array.isArray(got[k])) ? got : null;
  }

  // { site, guestbook, comments, capsules } 또는 null (문지기에게서 못 받았어요)
  function fromGate() {
    if (wrote || !gateCopy || Date.now() - gateAt > 10_000) {
      gateCopy = askGate(wrote).catch(() => null);
      gateAt = Date.now();
      wrote = false;
    }
    return gateCopy;
  }

  // 손님과 회원은 문지기의 묶음을, 주인은 null 을 받아요 (주인은 Supabase 에서 바로 읽어요)
  const guestCopy = async () => ((await isOwner()) ? null : fromGate());


  /* ---------- 글·목록 ---------- */

  let cache = new Map();
  let known = new Map();  // 항목 이름 → 저장소에 있던 그대로의 모양 (cache 안의 내용은 화면이 다듬으면서 바뀔 수 있어요)

  // 칸 순서가 달라도 내용이 같으면 같은 글자가 나오게 적어요
  const shape = (value) => JSON.stringify(value, (key, x) => (x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

  async function readSite() {
    const { data, error } = await db.from('site_data').select('key, value');
    if (error) throw error;
    return new Map(data.map((row) => [row.key, row.value]));
  }

  // 처음 한 번, 저장된 내용을 전부 불러와요 (실패하면 오류를 던져요)
  async function init() {
    const copy = await guestCopy();
    cache = copy ? new Map(copy.site.map((row) => [row.key, row.value])) : await readSite();
    known = new Map([...cache].map(([key, value]) => [key, shape(value)]));
  }

  // 지금 화면의 내용이 저장소와 같은지. 주인으로 로그인한 바로 다음에 봐요
  // (문지기의 사본은 조금 늦을 수 있어요. 옛 내용을 고쳐서 저장하면 새 내용이 덮이니까 막아야 해요)
  async function isCurrent() {
    try {
      const now = await readSite();
      return now.size === known.size && [...now].every(([key, value]) => shape(value) === known.get(key));
    } catch {
      return true;  // 물어보지 못했으면 그대로 둬요
    }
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
    known.set(key, shape(value));
    wrote = true;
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

  // 사진 id → 누구나 볼 수 있는 사진 주소 (문지기를 거치는 주소예요)
  // 글에 넣은 사진과 "배너 코드"에도 그대로 적히니까 https:// 부터 다 적힌 주소로 줘요
  async function photoURL(id) {
    if (gateMissing) return db.storage.from(BUCKET).getPublicUrl(id).data.publicUrl;
    return `${location.origin}/img/${id}`;
  }

  // 누르면 열리지 않고 바로 "저장"되는 주소 (내 배너 이미지 저장 버튼용)
  async function photoDownloadURL(id, fileName) {
    if (gateMissing) return db.storage.from(BUCKET).getPublicUrl(id, { download: fileName || true }).data.publicUrl;
    return `${location.origin}/img/${id}?download=${encodeURIComponent(fileName || id)}`;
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
    const copy = await guestCopy();
    if (copy) {
      secretReady = true;
      return copy.guestbook.map(toEntry).reverse();
    }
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

  /* ---------- 손님 글 보내기 (방명록 · 댓글 · 타임캡슐 공통) ----------
     "사람 확인 표"(Cloudflare Turnstile token)가 있으면 저장소 창구(guest_write)로 보내요.
     창구가 표를 Cloudflare에 확인한 다음 저장해요. (supabase/captcha.sql)
     표가 없거나(주인 · 캡차 꺼짐), 창구가 아직 없으면(captcha.sql 전) 예전처럼 바로 저장해요. */

  // 마지막 손님 글이 거절된 이유: 'captcha' | 'rate_limit' | 'daily_limit' | 'reserved_name' | 'login' | 'banned' | null
  let lastProblem = null;
  const problemOf = (error) => (error && ['captcha', 'rate_limit', 'daily_limit', 'reserved_name', 'login', 'banned'].includes(error.hint) ? error.hint : null);
  const writeProblem = () => lastProblem;

  // { ok, data } 또는 { ok: false, missing: 창구가 아직 없는지 }
  async function guestWrite(kind, token, fields) {
    const { data, error } = await db.rpc('guest_write', { p_kind: kind, p_token: token, ...fields });
    lastProblem = problemOf(error);
    if (error) return { ok: false, missing: error.code === 'PGRST202' };
    wrote = true;
    return { ok: true, data };
  }

  async function addGuestbook(name, message, secret = false, token = null) {
    if (token) {
      const r = await guestWrite('guestbook', token, { p_writer: name, p_message: message, p_secret: secret });
      if (!r.missing) return r.ok;
    }
    const row = { writer: name, message };
    if (secret) row.secret = true;
    const { error } = await db.from('guestbook').insert(row);
    lastProblem = problemOf(error);
    wrote = true;
    return !error;
  }

  async function removeGuestbook(id) {
    const { error } = await db.from('guestbook').delete().eq('id', id);
    wrote = true;
    return !error;
  }

  /* ---------- 타임캡슐 편지 ---------- */
  // 열리는 날 전에는 내용이 비어서(null) 와요. (supabase/security.sql 을 돌려야 쓸 수 있어요)

  const toCapsule = (row) => ({
    id: row.id, name: row.writer, message: row.message, openOn: row.open_on,
    secret: row.secret === true, byOwner: row.by_owner === true,
    createdAt: row.created_at, opened: row.opened === true,
  });

  // 아직 준비가 안 됐으면(함수가 없으면) 오류를 던져요
  async function listCapsules() {
    const copy = await guestCopy();
    if (copy) return copy.capsules.map(toCapsule);
    const { data, error } = await db.rpc('list_capsules');
    if (error) throw error;
    return data.map(toCapsule);
  }

  async function addCapsule({ name, message, openOn, secret = false, byOwner = false, token = null }) {
    if (token && !byOwner) {
      const r = await guestWrite('capsule', token, { p_writer: name, p_message: message, p_open_on: openOn, p_secret: secret });
      if (!r.missing) return r.ok;
    }
    const { error } = await db.from('capsules').insert({
      writer: name, message, open_on: openOn, secret, by_owner: byOwner,
    });
    lastProblem = problemOf(error);
    wrote = true;
    return !error;
  }

  // 정말 지워졌을 때만 true (주인이 아니면 0개가 지워져요)
  async function removeCapsule(id) {
    const { error, count } = await db.from('capsules').delete({ count: 'exact' }).eq('id', id);
    wrote = true;
    return !error && count > 0;
  }

  /* ---------- 댓글 (방명록 · 사진 · 게시판 글) ---------- */
  // target: 'guestbook:방명록id' / 'photo:사진id' / 'post:게시판글id'

  const toComment = (row) => ({
    id: row.id, target: row.target, name: row.writer, message: row.message,
    byOwner: row.by_owner, createdAt: row.created_at,
  });

  // 댓글 표가 아직 없으면(comments.sql을 안 돌렸으면) 오류를 던져요
  async function listComments() {
    const copy = await guestCopy();
    if (copy) return copy.comments.map(toComment);
    const { data, error } = await db
      .from('comments')
      .select('id, target, writer, message, by_owner, created_at')
      .order('created_at', { ascending: true })
      .limit(5000);
    if (error) throw error;
    const list = data.map(toComment);
    // 주인에게만: 댓글마다 쓴 회원 번호와 차단 여부 (차단 단추용. 주인이 아니면 빈 목록이 와요)
    if (membersReady && await hasSession()) {
      const who = await db.rpc('comment_members');
      const byId = new Map((who.data || []).map((r) => [r.id, r]));
      for (const c of list) {
        const r = byId.get(c.id);
        if (r) { c.memberId = r.member_id; c.banned = r.banned === true; }
      }
    }
    return list;
  }

  // 성공하면 새 댓글, 실패하면 null
  async function addComment(target, name, message, byOwner = false, token = null) {
    if (token && !byOwner) {
      const r = await guestWrite('comment', token, { p_writer: name, p_message: message, p_target: target });
      if (!r.missing) return r.ok ? toComment(r.data) : null;
    }
    const row = { target, writer: name, message, by_owner: byOwner };
    wrote = true;
    if (!byOwner) {
      // 손님은 표를 바로 읽을 수 없어서, 저장한 줄을 돌려받지 않고 보낸 내용으로 보여 줘요
      const { error } = await db.from('comments').insert(row);
      lastProblem = problemOf(error);
      return error ? null : toComment({ ...row, id: `new-${Date.now()}`, created_at: new Date().toISOString() });
    }
    const { data, error } = await db
      .from('comments')
      .insert(row)
      .select('id, target, writer, message, by_owner, created_at')
      .single();
    lastProblem = problemOf(error);
    return error ? null : toComment(data);
  }

  async function removeComment(id) {
    const { error } = await db.from('comments').delete().eq('id', id);
    wrote = true;
    return !error;
  }

  // 방명록·사진·글을 지울 때 거기 달린 댓글도 같이 지워요
  async function removeCommentsFor(target) {
    const { error } = await db.from('comments').delete().eq('target', target);
    wrote = true;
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

  // Supabase 로그인 쪽에 캡차(Attack Protection)를 켜 두면 사람 확인 표가 있어야 해요.
  // 그때는 { captcha: true } 를 돌려주고, 화면이 표를 받아서 다시 불러요
  const needsCaptcha = (error) => error?.code === 'captcha_failed' || /captcha/i.test(error?.message || '');
  const CAPTCHA_FAIL = { ok: false, captcha: true, message: '사람 확인이 안 됐어요. 다시 한 번 눌러 주세요.' };

  // { ok: true } · { ok: false, needCode: true } (인증 앱 숫자를 더 넣어야 해요) · { ok: false, message: '이유' }
  async function signIn(email, password, captchaToken = null) {
    const { error } = await db.auth.signInWithPassword({ email, password, options: captchaToken ? { captchaToken } : {} });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    if (error) {
      const wrong = /invalid login credentials/i.test(error.message);
      return { ok: false, message: wrong ? '이메일이나 비밀번호가 맞지 않아요.' : '로그인하지 못했어요. 잠시 뒤에 다시 해 주세요.' };
    }
    if (await needsCode()) return { ok: false, needCode: true };
    return finishLogin();
  }

  // 마지막으로 "정말 주인인지" 저장소에 물어봐요. 아니면 반쯤 된 로그인을 이 브라우저에서 지워요
  async function finishLogin() {
    if (!(await isOwner())) {
      await db.auth.signOut({ scope: 'local' });
      return { ok: false, message: '주인으로 등록된 계정이 아니에요.' };
    }
    return { ok: true };
  }

  async function signOut() {
    await db.auth.signOut();
  }

  // 인증 앱 숫자를 넣다가 그만둘 때: 이 브라우저의 반쯤 된 로그인만 지워요 (다른 기기 로그인은 그대로)
  async function cancelSignIn() {
    await db.auth.signOut({ scope: 'local' });
  }

  /* ---------- 회원 (방명록 · 댓글 쓰기용) ----------
     supabase/members.sql 을 돌리면 회원제가 켜져요. 그 전에는 예전처럼 이름만 적고 써요.
     닉네임은 이메일 인증을 끝내고 처음 로그인했을 때 회원 명단에 올라가요. */

  let membersReady = false;

  async function hasSession() {
    const { data: { session } } = await db.auth.getSession();
    return Boolean(session);
  }

  // 회원제가 켜져 있는지 저장소에 물어봐요 (처음 열 때 한 번)
  async function checkMembers() {
    if (gateCopy && await gateCopy) return (membersReady = true);  // 문지기는 회원제를 켠 저장소에서만 일해요
    const { data, error } = await db.rpc('members_ready');
    membersReady = !error && data === true;
    return membersReady;
  }

  const membersOn = () => membersReady;

  // 지금 로그인한 회원 → { nickname, banned }
  //   로그인 안 했거나 주인 계정이면 null, 아직 닉네임을 못 정했으면 { needNick: 이유 }
  async function currentMember() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return null;
    const read = async () => {
      const { data, error } = await db.rpc('my_member');
      if (error) throw error;
      return data ? { nickname: data.nickname, banned: data.banned === true } : null;
    };
    const found = await read();
    if (found) return found;
    // 처음 로그인: 가입할 때 적은 닉네임으로 회원 명단에 올려요
    const status = await joinMember(session.user?.user_metadata?.nickname || '');
    if (status === 'ok') return read();
    return ['taken', 'reserved', 'invalid'].includes(status) ? { needNick: status } : null;
  }

  // 'ok' | 'taken' | 'reserved' | 'invalid' | 'login' | 'owner' | 'error'
  async function joinMember(nickname) {
    const { data, error } = await db.rpc('join_member', { nick: nickname });
    return error ? 'error' : data;
  }

  async function nickStatus(nickname) {
    const { data, error } = await db.rpc('nick_status', { nick: nickname });
    return error ? 'error' : data;
  }

  const mailLink = (kind) => `${location.origin}/?${kind}=1`;

  const authFailMessage = (error, fallback) => {
    const code = error?.code || '';
    const msg = error?.message || '';
    if (code === 'weak_password' || /password should/i.test(msg)) return '비밀번호를 더 길고 어렵게 적어 주세요.';
    if (code === 'same_password') return '지금 쓰는 비밀번호와 다른 걸로 적어 주세요.';
    if (code === 'email_address_invalid' || (/invalid/i.test(msg) && /email/i.test(msg))) return '이메일 주소를 다시 확인해 주세요.';
    if (code === 'signup_disabled' || /not allowed|disabled/i.test(msg)) return '지금은 가입을 받지 않고 있어요.';
    if (/rate limit|security purposes/i.test(msg) || /rate_limit/.test(code)) return '잠깐 사이에 너무 많이 시도했어요. 조금 뒤에 다시 해 주세요.';
    return `${fallback} 잠시 뒤에 다시 해 주세요.`;
  };

  // 회원가입: 확인 메일을 보내요. { ok: true } 또는 { ok: false, message }
  // 이미 가입된 이메일이어도 똑같이 ok 예요 (누가 가입했는지 남이 떠볼 수 없게)
  async function signUpMember(nickname, email, password, captchaToken = null) {
    const { data, error } = await db.auth.signUp({
      email, password,
      options: { data: { nickname }, emailRedirectTo: mailLink('joined'), ...(captchaToken ? { captchaToken } : {}) },
    });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    if (error && !/already registered|already exists/i.test(error.message || '')) {
      return { ok: false, message: authFailMessage(error, '가입하지 못했어요.') };
    }
    return { ok: true, signedIn: Boolean(data?.session) };
  }

  // 회원 로그인. { ok: true } · { ok: false, notConfirmed?, ownerAccount?, message }
  async function signInMember(email, password, captchaToken = null) {
    const { error } = await db.auth.signInWithPassword({ email, password, options: captchaToken ? { captchaToken } : {} });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    if (error) {
      if (error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message)) return { ok: false, message: '이메일이나 비밀번호가 맞지 않아요.' };
      if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) return { ok: false, notConfirmed: true, message: '가입 확인 메일의 링크를 먼저 눌러 주세요.' };
      return { ok: false, message: authFailMessage(error, '로그인하지 못했어요.') };
    }
    // 주인 계정은 2단계 인증까지 거치는 "주인 로그인"으로만 들어와요
    if (await needsCode() || await isOwner()) {
      await db.auth.signOut({ scope: 'local' });
      return { ok: false, message: '이 계정은 회원이 아니에요. 주인이라면 "주인 로그인"으로 들어와 주세요.' };
    }
    return { ok: true };
  }

  // 가입 확인 메일 다시 보내기
  async function resendConfirm(email, captchaToken = null) {
    const { error } = await db.auth.resend({
      type: 'signup', email, options: { emailRedirectTo: mailLink('joined'), ...(captchaToken ? { captchaToken } : {}) },
    });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    return error ? { ok: false, message: authFailMessage(error, '메일을 보내지 못했어요.') } : { ok: true };
  }

  // 비밀번호를 잊었을 때: 다시 정하는 메일 보내기
  async function sendPasswordMail(email, captchaToken = null) {
    const { error } = await db.auth.resetPasswordForEmail(email, {
      redirectTo: mailLink('reset'), ...(captchaToken ? { captchaToken } : {}),
    });
    if (needsCaptcha(error)) return CAPTCHA_FAIL;
    return error ? { ok: false, message: authFailMessage(error, '메일을 보내지 못했어요.') } : { ok: true };
  }

  // 메일 링크로 들어온 다음 새 비밀번호 정하기
  async function setNewPassword(password) {
    const { error } = await db.auth.updateUser({ password });
    return error ? { ok: false, message: authFailMessage(error, '비밀번호를 바꾸지 못했어요.') } : { ok: true };
  }

  // 회원 로그아웃 (이 브라우저에서만)
  async function signOutMember() {
    await db.auth.signOut({ scope: 'local' });
  }

  // 탈퇴: 계정과 이메일을 지워요 (남긴 글은 남아요)
  async function leaveMember() {
    const { data, error } = await db.rpc('leave_member');
    if (error || data !== true) return false;
    await db.auth.signOut({ scope: 'local' });
    return true;
  }

  // 주인만: 회원 차단하기 / 풀기
  async function setMemberBanned(memberId, banned) {
    const { data, error } = await db.rpc('set_member_banned', { p_user: memberId, p_banned: banned });
    return !error && data === true;
  }

  /* ---------- 2단계 인증 (휴대폰 인증 앱의 숫자 6자리) ----------
     인증 앱을 등록해 두면, 비밀번호 다음에 인증 앱 숫자까지 넣어야 주인이 돼요.
     (저장소 쪽 규칙은 supabase/owner-mfa.sql 이 정해요)
     Supabase 말로: 비밀번호만 = aal1, 인증 앱 숫자까지 = aal2 */

  // 지금 로그인이 비밀번호까지만 됐고, 인증 앱 숫자를 더 넣어야 하는지
  async function needsCode() {
    const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    return !error && data?.currentLevel === 'aal1' && data?.nextLevel === 'aal2';
  }

  const codeError = (error) => (error?.code === 'mfa_verification_failed' || /invalid|expired/i.test(error?.message || '')
    ? '숫자가 맞지 않아요. 인증 앱에 지금 보이는 숫자를 넣어 주세요.'
    : '확인하지 못했어요. 잠시 뒤에 다시 해 주세요.');

  // 로그인 두 번째 단계: 인증 앱 숫자 확인
  // { ok: true } · { ok: false, retry: true, message } (숫자만 다시) · { ok: false, message } (처음부터 다시)
  async function verifyLoginCode(code) {
    const { data, error } = await db.auth.mfa.listFactors();
    const factor = data?.totp?.[0];
    if (error || !factor) return { ok: false, message: '로그인이 풀렸어요. 처음부터 다시 해 주세요.' };
    const result = await db.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (result.error) return { ok: false, retry: true, message: codeError(result.error) };
    return finishLogin();
  }

  // 인증 앱 등록 상태 { on: 등록됐는지, strong: 지금 로그인이 인증 앱 숫자까지 넣은 로그인인지 }
  async function mfaStatus() {
    const { data, error } = await db.auth.mfa.listFactors();
    if (error) throw error;
    const level = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    return { on: data.totp.length > 0, strong: level.data?.currentLevel === 'aal2' };
  }

  // 등록 시작: 휴대폰으로 찍을 QR 그림과, QR 대신 직접 칠 비밀 키를 돌려줘요
  // (숫자를 확인하기 전까지는 아무 효력이 없어요)
  async function startMfaSetup() {
    // 예전에 하다 만 등록이 남아 있으면 먼저 지워요
    const list = await db.auth.mfa.listFactors();
    for (const f of list.data?.all || []) {
      if (f.factor_type === 'totp' && f.status !== 'verified') await db.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await db.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: `인증 앱 ${new Date().toISOString().slice(0, 16)}`,
      issuer: 'Rastabannest',
    });
    if (error) throw error;
    return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
  }

  // 등록 끝내기: 인증 앱 숫자가 맞으면 등록되고, 지금 로그인도 aal2가 돼요. { ok, message }
  async function finishMfaSetup(factorId, code) {
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code });
    return error ? { ok: false, message: codeError(error) } : { ok: true };
  }

  // 등록하다가 그만두기 (확인 전 등록만 지워요)
  async function cancelMfaSetup(factorId) {
    await db.auth.mfa.unenroll({ factorId });
  }

  // 인증 앱 끄기 (휴대폰 바꿀 때). 인증 앱 숫자까지 넣고 들어온 로그인에서만 돼요
  async function turnOffMfa() {
    const { data, error } = await db.auth.mfa.listFactors();
    if (error) return false;
    for (const f of data.totp) {
      const res = await db.auth.mfa.unenroll({ factorId: f.id });
      if (res.error) return false;
    }
    return true;
  }

  /* ---------- 백업 (주인만) ----------
     저장소에 있는 걸 전부 모아요. 주인으로 로그인해야 비밀글·사진 목록까지 와요. */

  // 표 하나를 1000줄씩 끝까지 읽어요
  async function readAll(table, columns, orderBy) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select(columns)
        .order(orderBy, { ascending: true }).range(from, from + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) return rows;
    }
  }

  // 사진 창고의 파일 목록 (이름 · 크기 · 종류 · 올린 때)
  async function listPhotoFiles() {
    const files = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.storage.from(BUCKET)
        .list('', { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
      if (error) throw error;
      for (const f of data) {
        if (!f.id) continue;  // 폴더는 건너뛰어요
        files.push({ name: f.name, size: f.metadata?.size ?? null, type: f.metadata?.mimetype ?? null, createdAt: f.created_at });
      }
      if (data.length < 1000) return files;
    }
  }

  async function backupData() {
    const [siteData, guestbook, comments, photos] = await Promise.all([
      readAll('site_data', 'key, value, updated_at', 'key'),
      // 회원제를 켜면 회원 번호 칸은 못 읽게 막혀서, 읽을 칸을 하나씩 적어요
      readAll('guestbook', secretReady ? 'id, writer, message, secret, created_at' : 'id, writer, message, created_at', 'created_at'),
      readAll('comments', 'id, target, writer, message, by_owner, created_at', 'created_at').catch(() => null),
      listPhotoFiles(),
    ]);
    const caps = await db.rpc('list_capsules');
    const visits = await db.rpc('count_visit', { is_new: false });
    return {
      siteData, guestbook, comments, photos,
      capsules: caps.error ? null : caps.data,
      visits: visits.error ? null : visits.data,
    };
  }

  // 사진 파일 하나를 받아요 (Blob)
  async function downloadPhoto(name) {
    const { data, error } = await db.storage.from(BUCKET).download(name);
    if (error) throw error;
    return data;
  }

  return {
    init, isCurrent, load, save,
    backupData, downloadPhoto,
    addPhoto, putSiteImage, photoURL, photoDownloadURL, removePhoto,
    writeProblem,
    listGuestbook, canSecret, addGuestbook, removeGuestbook,
    listCapsules, addCapsule, removeCapsule,
    listComments, addComment, removeComment, removeCommentsFor,
    countVisit,
    isOwner, signIn, signOut, cancelSignIn,
    mailReturn, hasSession, checkMembers, membersOn, currentMember, joinMember, nickStatus,
    signUpMember, signInMember, resendConfirm, sendPasswordMail, setNewPassword,
    signOutMember, leaveMember, setMemberBanned,
    needsCode, verifyLoginCode, mfaStatus, startMfaSetup, finishMfaSetup, cancelMfaSetup, turnOffMfa,
  };
})();
