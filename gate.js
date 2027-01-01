/* =========================================================
   gate.js — 문지기 (Cloudflare Workers 에서 돌아가요. 손님 브라우저로는 가지 않아요)

   하는 일
     손님 → 문지기 → Supabase 순서로 사진과 글을 읽게 해요.
     · /api/all          홈페이지 글 · 방명록 · 댓글 · 타임캡슐을 한 번에
     · /img/사진이름      사진 (?download=파일이름 을 붙이면 저장하기)
     · /api/check        문지기가 잘 서 있는지 보는 칸 (비밀 값은 안 나와요)
     나머지 주소는 전부 dist/ 의 파일이 그대로 나가요.

   왜 필요한가
     · 사본을 Cloudflare 에 두고 나눠 줘서 Supabase 전송량을 거의 안 써요.
     · 디도스 차단 · 속도 제한 같은 Cloudflare 보호가 사진과 글에도 걸려요.
     · Supabase 가 잠깐 멈춰도 마지막 사본을 보여 줘요.

   암호 (GATE_KEY)
     Supabase 는 이 암호를 내민 문지기에게만 읽기를 허락해요. (supabase/gate.sql · gate-close.sql)
     "이미 공개된 내용 읽기"만 되는 암호라서, 새어 나가도 글을 고치거나 비밀글을 볼 수는 없어요.
     ⚠ 이 파일이나 채팅에 적지 말고, Cloudflare 화면의 Variables and Secrets 에만 넣어요.
     암호를 넣기 전에는 /api/all 이 503 을 주고, 홈페이지는 예전처럼 Supabase 에서 바로 읽어요.

   주인으로 로그인하면 글은 문지기를 거치지 않고 Supabase 에서 바로 읽어요 (비밀글이 있어서).
   ========================================================= */

const CHECK_EVERY = 30_000;   // 바뀐 게 있는지 30초에 한 번만 Supabase 에 물어봐요
const FRESH_GAP = 1_500;      // 방금 글을 쓴 사람이 "새로 보여 줘" 해도 1.5초에 한 번까지만
const RETRY_AFTER = 10_000;   // Supabase 가 대답이 없으면 10초 쉬었다가 다시 물어봐요
const STORE_TIMEOUT = 8_000;
const YEAR = 31_536_000;

// 사진 이름과 종류. 이것 말고는 내보내지 않아요 (이상한 파일이 우리 주소로 열리지 않게)
const PHOTO_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\.(?:jpg|png|gif|webp|avif|bmp)$/;
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp']);
// 늘 같은 이름으로 덮어쓰는 두 장은 5분만 기억해요
const CHANGING = new Set(['site-icon.png', 'site-preview.jpg']);

// _headers 파일은 문지기가 만든 대답에는 안 붙어서, 같은 보안 헤더를 여기서 붙여요
const SAFE_HEADERS = {
  'Strict-Transport-Security': 'max-age=15552000',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'self'; sandbox",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function answer(body, status, headers = {}) {
  return new Response(body, { status, headers: { ...SAFE_HEADERS, ...headers } });
}

const sayJSON = (value, status = 200) => answer(JSON.stringify(value), status, {
  'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
});

// 사본을 넣어 두는 자리 이름. 손님이 붙인 ?아무거나 는 버려서, 주소만 바꿔 사본을 피해 갈 수 없어요
const shelf = (origin, name) => new Request(`${origin}/__gate/${name}`);


/* ---------- Supabase 에 물어보기 ---------- */

function askStore(env, path, { headers = {}, key = true, ...rest } = {}) {
  return fetch(`${env.SUPABASE_URL}${path}`, {
    ...rest,
    headers: { apikey: env.SUPABASE_KEY, ...(key ? { 'x-gate-key': env.GATE_KEY } : {}), ...headers },
    signal: AbortSignal.timeout(STORE_TIMEOUT),
  });
}

const readStore = (env, known, photo = false) => askStore(env, '/rest/v1/rpc/gate_read', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ p_known: known, p_photo: photo }),
});


/* ---------- 글 (한 묶음) ----------
   memory 는 이 서버가 기억하는 사본이에요: { v: 내용 지문, checked: 마지막으로 확인한 때, text }
   서버가 새로 켜지면 비어 있어서, 그때는 Cloudflare 보관함(caches)에 둔 사본을 꺼내 써요. */

let memory = null;
let failedAt = 0;
let startedAt = 0;  // 누가 확인하러 떠난 때
let busyUntil = 0;  // 그 사람이 돌아올 때까지 (길어도 3초). 그동안 다른 손님은 따로 확인하러 가지 않아요

async function fromShelf(origin) {
  const hit = await caches.default.match(shelf(origin, 'all'));
  if (!hit) return;
  const checked = Number(hit.headers.get('x-checked'));
  if (memory && memory.checked >= checked) return;
  memory = { v: hit.headers.get('x-v'), checked, text: await hit.text() };
}

const toShelf = (origin, copy) => caches.default.put(shelf(origin, 'all'), new Response(copy.text, {
  headers: { 'Cache-Control': `public, max-age=${7 * 86_400}`, 'x-v': copy.v, 'x-checked': String(copy.checked) },
}));

// fresh: 방금 글을 쓴 사람. 부탁한 다음에 확인한 내용을 줘야 자기 글이 보여요
async function readAll(env, ctx, origin, fresh) {
  const asked = Date.now();
  const good = () => memory && (fresh ? memory.checked >= asked : asked - memory.checked < CHECK_EVERY);

  if (good()) return memory;
  await fromShelf(origin);
  if (good()) return memory;

  if (fresh && memory) {
    const wait = memory.checked + FRESH_GAP - Date.now();
    if (wait > 0) {
      await sleep(Math.min(wait, FRESH_GAP));
      await fromShelf(origin);
      if (good()) return memory;  // 기다리는 사이에 다른 사람 덕분에 새로 확인됐어요
    }
  }
  // 누가 이미 확인하러 갔으면 그 답을 같이 써요 (한꺼번에 몰려도 Supabase 에는 한 번만 가게)
  while (Date.now() < busyUntil && (!memory || (fresh && startedAt >= asked))) {
    await sleep(50);
    if (good()) return memory;
  }
  if (Date.now() - failedAt < RETRY_AFTER) return memory;  // 조금 전에 실패했으면 있는 사본으로
  if (!fresh && memory && Date.now() < busyUntil) return memory;

  const checked = Date.now();
  const before = memory;
  startedAt = checked;
  busyUntil = checked + 3_000;
  try {
    const res = await readStore(env, before?.v ?? null);
    if (!res.ok) throw new Error(`gate_read ${res.status}`);
    let text = await res.text();
    const v = /^\s*\{\s*"v"\s*:\s*"([0-9a-f]{32})"/.exec(text)?.[1];
    if (!v) throw new Error('gate_read: 모르는 모양');
    if (text.length < 200 && /"same"\s*:\s*true/.test(text)) {  // 바뀐 게 없으면 "그대로예요"만 와요
      if (before?.v !== v) throw new Error('gate_read: 지문이 안 맞아요');
      text = before.text;
    }
    const copy = { v, checked, text };
    if (!memory || memory.checked <= checked) memory = copy;
    failedAt = 0;
    ctx.waitUntil(toShelf(origin, copy));
  } catch (error) {
    failedAt = Date.now();
    console.warn('Supabase 에서 못 읽었어요:', error.message);
  }
  busyUntil = 0;
  return memory;
}

async function serveAll(request, env, ctx, url) {
  if (!env.GATE_KEY) return sayJSON({ error: 'not ready' }, 503);
  const copy = await readAll(env, ctx, url.origin, url.searchParams.has('fresh'));
  if (!copy) return sayJSON({ error: 'store' }, 503);

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',  // 브라우저가 매번 "바뀌었어요?" 물어보고, 그대로면 내용은 안 보내요
    ETag: `"${copy.v}"`,
    'X-Robots-Tag': 'noindex',
  };
  if ((request.headers.get('If-None-Match') || '').includes(copy.v)) return answer(null, 304, headers);
  return answer(copy.text, 200, headers);
}


/* ---------- 사진 ---------- */

// Supabase 앞에도 사본 보관함이 있어요. 거기 남은 사본을 남이 주소만 보고 꺼내 가지 못하게,
// 암호로 만든 표시를 주소에 붙여요 (암호 자체는 주소에 적지 않아요)
let tagFor = null;
let tag = '';
async function secretTag(key) {
  if (tagFor !== key) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`photo-address:${key}`));
    tag = [...new Uint8Array(hash)].slice(0, 16).map((n) => n.toString(16).padStart(2, '0')).join('');
    tagFor = key;
  }
  return tag;
}

const gatedPhoto = async (env, name, headers) => askStore(
  env, `/storage/v1/object/authenticated/photos/${name}?g=${await secretTag(env.GATE_KEY)}`, { headers },
);
const openPhoto = (env, name, headers, query = '') => askStore(
  env, `/storage/v1/object/public/photos/${name}${query}`, { headers, key: false },
);

async function fetchPhoto(env, name) {
  if (env.GATE_KEY) {
    const res = await gatedPhoto(env, name);
    if (res.ok) return res;
    await res.body?.cancel();
  }
  return openPhoto(env, name);  // gate-close.sql 을 돌리기 전까지만 열려 있는 길
}

async function servePhoto(request, env, ctx, url) {
  const name = url.pathname.slice('/img/'.length);
  if (!PHOTO_NAME.test(name)) return answer('사진이 없어요', 404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=60' });

  const place = shelf(url.origin, `img/${name}`);
  let res = await caches.default.match(place);
  if (!res) {
    const from = await fetchPhoto(env, name);
    const type = (from.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    if (from.ok && PHOTO_TYPES.has(type)) {
      const headers = new Headers({ 'Content-Type': type, 'Cache-Control': CHANGING.has(name) ? 'public, max-age=300' : `public, max-age=${YEAR}, immutable` });
      for (const h of ['Content-Length', 'ETag', 'Last-Modified']) if (from.headers.has(h)) headers.set(h, from.headers.get(h));
      res = new Response(from.body, { headers });
    } else {
      await from.body?.cancel();
      // 정말 없는 사진(400 · 404)만 "없어요"를 잠깐 기억해요. 잠깐 고장 난 걸 기억하면 안 돼요
      const missing = from.ok || from.status === 400 || from.status === 404;
      if (!missing) return answer('잠시 뒤에 다시 해 주세요', 503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '10' });
      res = new Response('사진이 없어요', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=30' } });
    }
    ctx.waitUntil(caches.default.put(place, res.clone()));
  }

  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(SAFE_HEADERS)) headers.set(k, v);
  if (res.ok && url.searchParams.has('download')) {
    const file = (url.searchParams.get('download') || name).slice(0, 100);
    headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(file).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`);
  }
  return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers });
}


/* ---------- 문지기 점검 ----------
   gate   : 암호로 읽기가 되는지 (글 · 사진)
   direct : 손님이 Supabase 에서 바로 읽을 수 있는지 (gate-close.sql 을 돌린 다음에는 둘 다 false 여야 해요)
   사진 시험은 첫 글자 하나만 받아서 해요. 결과는 10초 동안 기억해요.
   길을 닫기 전에는 사진이 누구에게나 열려 있어서, 받아지는 것만으로는 암호가 통하는지 몰라요.
   그래서 "사진 목록 보기"도 시험해요. 목록은 지금도 암호가 있어야만 보여요 */

const listOne = (env, key) => askStore(env, '/storage/v1/object/list/photos', {
  method: 'POST', key, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: '', limit: 1 }),
});

async function serveCheck(env, ctx, origin) {
  const place = shelf(origin, 'check');
  const kept = await caches.default.match(place);
  if (kept) return sayJSON(await kept.json());

  const works = async (ask) => {
    try {
      const res = await ask();
      const text = res.ok ? await res.text() : (await res.body?.cancel(), '');
      return res.ok && text !== '[]';
    } catch { return false; }
  };
  const out = { key: Boolean(env.GATE_KEY), gate: { data: false, photo: false }, direct: { data: false, photo: false }, time: new Date().toISOString() };

  // 시험할 사진: 홈페이지에 올라와 있는 사진 하나
  const pick = (text) => /"thumb"\s*:\s*"([a-z0-9]+\.(?:jpg|png|gif|webp|avif|bmp))"/.exec(text || '')?.[1];
  let sample;
  if (out.key) {
    const copy = await readAll(env, ctx, origin, false);
    sample = pick(copy?.text);
    out.gate.photo = Boolean(sample) && (await Promise.all([
      works(() => gatedPhoto(env, sample, { Range: 'bytes=0-0' })),
      works(() => listOne(env, true)),
    ])).every(Boolean);
    out.gate.data = await works(() => readStore(env, copy?.v ?? null, out.gate.photo));
  }
  if (!sample) {
    sample = await askStore(env, '/rest/v1/site_data?select=value&key=eq.photos', { key: false })
      .then((res) => res.text()).then(pick).catch(() => null) || 'site-icon.png';
  }
  [out.direct.data, out.direct.photo] = await Promise.all([
    works(() => askStore(env, '/rest/v1/site_data?select=key&limit=1', { key: false })),
    works(() => openPhoto(env, sample, { Range: 'bytes=0-0' }, `?t=${Date.now()}`)),
  ]);

  ctx.waitUntil(caches.default.put(place, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'public, max-age=10' } })));
  return sayJSON(out);
}


export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isApi = url.pathname.startsWith('/api/');
    if (!isApi && !url.pathname.startsWith('/img/')) return env.ASSETS.fetch(request);

    if (request.method !== 'GET' && request.method !== 'HEAD') return answer(null, 405, { Allow: 'GET, HEAD' });
    try {
      if (!isApi) return await servePhoto(request, env, ctx, url);
      if (url.pathname === '/api/all') return await serveAll(request, env, ctx, url);
      if (url.pathname === '/api/check') return await serveCheck(env, ctx, url.origin);
      return sayJSON({ error: 'not found' }, 404);
    } catch (error) {
      console.error('문지기 오류:', error.message);
      return sayJSON({ error: 'gate' }, 503);
    }
  },
};
