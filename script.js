/* =========================================================
   script.js — 홈페이지의 "화면과 움직임" 담당
   · 데이터를 저장하고 꺼내는 일은 store.js가 맡아요 (인터넷 저장소 Supabase).
   · 맨 아래 "✎ 주인 편집"을 누르면 주인 로그인 창이 뜨고,
     로그인하면 편집 모드가 켜져요.
   ========================================================= */


/* ---------- 0. 처음 내용 ----------
   아직 아무것도 저장하지 않았을 때 보여 줄 기본 내용이에요. */

const DEFAULTS = {
  ownerName: '블프',
  side: '테스트 중입니다',
  welcome: '테스트 중입니다',
  now: [
    { id: 'now-1', label: '듣는 노래', value: '테스트' },
    { id: 'now-2', label: '보는 것', value: '테스트' },
    { id: 'now-3', label: '먹고 싶은 것', value: '테스트' },
  ],
  profileRows: [
    { id: 'pr-1', label: '별명', value: '블프' },
    { id: 'pr-2', label: '생일', value: '테스트' },
    { id: 'pr-3', label: '좋아하는 것', value: '테스트' },
    { id: 'pr-4', label: '싫어하는 것', value: '테스트' },
    { id: 'pr-5', label: '요즘 목표', value: '테스트' },
  ],
  profileIntro: '테스트 중입니다',
  profilePhoto: null,
  siteIcon: null,  // 사이트 아이콘·링크 미리보기를 어느 프로필 사진으로 만들었는지
  // 낙뢰천공: 캐릭터 두 명, 서사 타임라인, 소중한 물건, 대화
  // (주인이 직접 채울 때까지 모양을 볼 수 있게 "테스트" 문구로 채워 뒀어요)
  nsChars: [
    { id: 'ch-1', photo: null, name: '알베라 라스타반', title: '테스트', info: '테스트', quote: '테스트 중입니다', desc: '테스트 중입니다', keywords: ['테스트', '테스트'], lines: [] },
    { id: 'ch-2', photo: null, name: '인드라', title: '테스트', info: '테스트', quote: '테스트 중입니다', desc: '테스트 중입니다', keywords: ['테스트', '테스트'], lines: [] },
  ],
  // { id, label, title, body }
  nsTimeline: [
    { id: 'tl-1', label: '테스트', title: '테스트', body: '테스트 중입니다' },
    { id: 'tl-2', label: '테스트', title: '테스트', body: '테스트 중입니다' },
  ],
  // { id, photo, name, owner(0·1·null), desc }
  nsItems: [
    { id: 'it-1', photo: null, name: '테스트', owner: 0, desc: '테스트 중입니다' },
    { id: 'it-2', photo: null, name: '테스트', owner: 1, desc: '테스트 중입니다' },
  ],
  // { id, who(0·1·'note'), text }
  nsTalk: [
    { id: 'tk-1', who: 0, text: '테스트 중입니다' },
    { id: 'tk-2', who: 1, text: '테스트 중입니다' },
    { id: 'tk-3', who: 'note', text: '테스트' },
  ],
  diary: [
    {
      id: 'diary-1',
      date: '2026-12-14',
      meta: '테스트',
      title: '테스트',
      body: '테스트 중입니다',
      createdAt: '2026-12-14T09:00:00.000Z',
    },
  ],
  photos: [],
  board: {
    cats: [{ id: 'cat-1', name: '테스트' }],
    posts: [
      {
        id: 'post-1',
        catId: 'cat-1',
        title: '테스트',
        body: '테스트 중입니다',
        createdAt: '2026-12-14T09:00:00.000Z',
      },
    ],
  },
  intro: { image: null, bg: null, text: 'CLICK TO ENTER' },  // 처음 들어올 때 뜨는 인트로 화면 (가운데 그림 · 배경 그림 · 문구)
  pageBg: null,                            // 홈페이지 전체 배경 그림 (사진 id, USE_PAGE_BG 가 켜져 있을 때만)
  myBanner: null,                          // 친구들이 가져가는 내 배너 (사진 id)
  myBannerText: '테스트 중입니다',  // 내 배너 밑 소개 문구
  banners: [],                             // 홈 아래 링크 배너 [{ id, image(사진 id), link, name }]
  bgm: { tracks: [] },                     // 유튜브 플레이리스트 [{ id, videoId, title, artist }]
  dday: { left: '', right: '', date: '2025-08-12' }, // 하트 왼쪽·오른쪽 이름, date: 'YYYY-MM-DD' (사귄 날)
  calendar: [],                            // 달력 일정 [{ id, date, end, time, title, memo, color, yearly }]
  clicker: { image: null, sound: 'slime' },
  // 홈 환영 칸의 큰 글자: 글자 · 크기(px) · 굵게 · 기울임 · 윤곽선 · 색(blue · white · violet · neon)
  welcomeTitle: { text: 'ALR-IN', size: 92, bold: true, italic: false, outline: true, color: 'paper' },
  // 메뉴 스토리 동그라미 사진 (페이지 이름: 사진 id, 없으면 번개 표시)
  stories: {
    home: null, profile: null, nostalgia: null, diary: null,
    photos: null, board: null, guestbook: null, calendar: null,
  },
};
// (방명록은 따로 된 표에 저장돼서 여기 없어요)

const state = {};          // 지금 화면에 보이는 모든 내용
let editing = false;       // 편집 모드인지
let owner = false;         // 주인으로 로그인했는지 (로그인만 하면 글쓰기·수정·삭제 버튼이 보여요)
let diaryEditId = null;    // 다이어리: null = 닫힘, 'new' = 새 글, 그 밖 = 고치는 글 id
let diaryForm = null;      // 쓰던 일기 칸 (화면을 다시 그려도 쓰던 내용이 지워지지 않게 그대로 둬요)
let postForm = null;       // 쓰던 게시판 글 칸 (위와 같아요)
let boardFilter = 'all';   // 게시판: 지금 고른 카테고리
let boardView = { mode: 'list' };  // 게시판: list(목록) / read(글 보기) / write(글쓰기)
let catManagerOpen = false;


/* ---------- 1. 작은 도우미 함수들 ---------- */

const $ = (id) => document.getElementById(id);

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "2026.12.14"
function formatDay(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.replaceAll('-', '.');
  const d = new Date(value);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

// "2026.12.14 15:30"
function formatDateTime(value) {
  const d = new Date(value);
  return `${formatDay(value)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "12.14"
function formatShort(value) {
  return formatDay(value).slice(5);
}

/* ---------- HTML 넣는 통로 (Trusted Types) ----------
   화면에 HTML을 넣거나 스크립트 주소를 정하는 곳은 모두 이 통로(minihome)를 지나가요.
   보안 정책(CSP)의 require-trusted-types-for 때문에, 이 통로를 거치지 않은 글자는
   브라우저가 HTML로 넣어 주지 않아요. 그래서 혹시 어디선가 나쁜 글자가 새어 들어와도
   화면 코드로 바뀌지 못해요. (이 기능이 없는 브라우저에서는 그냥 예전처럼 돌아가요)
   · html: 거르개(RichText)를 거쳤거나, 우리가 직접 만든 HTML만 넣어요
   · scriptURL: 아래 목록에 있는 주소만 스크립트로 불러올 수 있어요 */
const TT = (() => {
  const SCRIPTS = ['https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'];
  const tt = window.trustedTypes;
  if (!tt || !tt.createPolicy) return { html: (s) => String(s), scriptURL: (u) => String(u) };
  const policy = tt.createPolicy('minihome', {
    createHTML: (s) => s,
    createScriptURL: (u) => {
      if (SCRIPTS.includes(u)) return u;
      throw new TypeError(`허락하지 않은 스크립트 주소예요: ${u}`);
    },
  });
  return { html: (s) => policy.createHTML(String(s)), scriptURL: (u) => policy.createScriptURL(String(u)) };
})();

// 글자는 항상 textContent로 넣어요 (누가 이상한 코드를 써도 실행되지 않게)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, className, onClick) {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

// 지우기처럼 되돌릴 수 없는 버튼은 한 번 더 눌러야 실행돼요 (실수 방지)
// 첫 번째로 누르면 글자가 "정말 삭제?"로 바뀌고, 3초 안에 다시 누르면 실행돼요.
function armButton(b, confirmLabel, onConfirm) {
  const label = b.textContent;
  let timer = null;
  b.addEventListener('click', () => {
    if (b.classList.contains('is-armed')) {
      clearTimeout(timer);
      b.classList.remove('is-armed');
      b.textContent = label;
      onConfirm();
      return;
    }
    b.classList.add('is-armed');
    b.textContent = confirmLabel;
    timer = setTimeout(() => {
      b.classList.remove('is-armed');
      b.textContent = label;
    }, 3000);
  });
  return b;
}

function confirmButton(label, className, confirmLabel, onConfirm) {
  const b = el('button', className, label);
  b.type = 'button';
  return armButton(b, confirmLabel, onConfirm);
}

function textInput(value, placeholder, onInput) {
  const input = el('input', 'edit-input');
  input.type = 'text';
  input.value = value;
  input.placeholder = placeholder;
  input.addEventListener('input', () => onInput(input.value));
  return input;
}

function textArea(value, placeholder, onInput, rows = 4) {
  const area = el('textarea', 'edit-area');
  area.value = value;
  area.placeholder = placeholder;
  area.rows = rows;
  area.addEventListener('input', () => onInput(area.value));
  return area;
}

function field(labelText, control) {
  const label = el('label', 'field');
  label.append(el('span', 'field-label', labelText), control);
  return label;
}

function moveItem(list, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return false;
  [list[index], list[target]] = [list[target], list[index]];
  return true;
}

/* 목록 나누기 (쪽 번호)
   글이 많아지면 한 쪽에 몇 개씩만 보여 주고, 아래에 « ‹ 1 2 3 › » 단추를 달아요.
   목록마다 지금 보는 쪽을 기억해 둬요 (글을 열었다가 목록으로 돌아와도 그 쪽 그대로). */
const PER_PAGE = { guestbook: 10, diary: 7, photos: 18, board: 15, capLocked: 12, capOpened: 6 };
const pageNo = {};  // 목록 이름 → 지금 보는 쪽 (1부터)

// 지금 쪽에 보일 범위 { page, pages, start, end }
function pageRange(key, total, per) {
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(Math.max(1, pageNo[key] || 1), pages);
  pageNo[key] = page;
  return { page, pages, start: (page - 1) * per, end: page * per };
}

// 쪽 넘기는 단추 줄 (한 쪽뿐이면 null). 누르면 onGo()로 다시 그리고 목록 맨 위(anchor)로 올라가요
function pager(key, { page, pages }, onGo, anchor) {
  if (pages <= 1) return null;
  const nav = el('nav', 'pager');
  nav.setAttribute('aria-label', '쪽 넘기기');
  const go = (n) => {
    pageNo[key] = n;
    onGo();
    anchor?.scrollIntoView({ block: 'start' });
  };
  const add = (label, n, off, name) => {
    const b = button(label, 'mini-btn pager-btn', () => go(n));
    b.disabled = off;
    if (name) b.setAttribute('aria-label', name);
    nav.append(b);
    return b;
  };
  add('«', 1, page === 1, '맨 앞 쪽');
  add('‹', page - 1, page === 1, '앞 쪽');
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const last = Math.min(pages, first + 4);
  for (let n = first; n <= last; n += 1) {
    const b = add(String(n), n, false, `${n}쪽`);
    if (n === page) {
      b.setAttribute('aria-current', 'page');
      b.disabled = true;
    }
  }
  add('›', page + 1, page === pages, '다음 쪽');
  add('»', pages, page === pages, '맨 뒤 쪽');
  return nav;
}


/* ---------- 다이어리·게시판 본문 (HTML 쓰기) ----------
   본문에 HTML이 있으면 꾸밈으로 보여 줘요.
   안전 필터: 허락한 태그·꾸밈만 새로 만들어 옮겨 담고,
   스크립트·클릭하면 실행되는 코드·화면을 덮는 꾸밈 같은 위험한 건 버려요.
   (방명록은 여기를 쓰지 않아서 계속 글자만 보여요) */
const RichText = (() => {
  // 그대로 살려 주는 태그
  const KEEP = new Set([
    'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'ins', 'mark', 'small', 'big', 'sub', 'sup',
    'br', 'wbr', 'p', 'div', 'span', 'font', 'center', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'blockquote', 'pre', 'code', 'kbd', 'q', 'cite', 'abbr', 'hr', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
    'a', 'img', 'figure', 'figcaption', 'details', 'summary', 'marquee', 'ruby', 'rt', 'rp',
    'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'iframe',
  ]);
  // 안에 든 것까지 통째로 버리는 태그 (나머지 모르는 태그는 껍데기만 벗기고 글자는 남겨요)
  const DROP = new Set([
    'script', 'style', 'noscript', 'template', 'object', 'embed', 'applet', 'frame', 'frameset',
    'form', 'input', 'button', 'select', 'textarea', 'svg', 'math', 'link', 'meta', 'base', 'title', 'head',
  ]);
  // 줄 단위로 놓이는 태그 (이 앞뒤의 엔터는 줄바꿈으로 치지 않아요)
  const BLOCK = new Set([
    'p', 'div', 'center', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'hr', 'ul', 'ol', 'li',
    'dl', 'dt', 'dd', 'figure', 'figcaption', 'details', 'summary', 'marquee', 'iframe',
    'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  ]);
  // 안에 글자가 오면 안 되는 태그 (줄맞춤용 빈칸·엔터는 버려요)
  const NO_TEXT = new Set(['ul', 'ol', 'dl', 'table', 'thead', 'tbody', 'tfoot', 'tr']);

  // 태그별로 남겨 주는 속성
  const ATTRS = {
    '*': ['title', 'style', 'align', 'dir', 'lang'],
    a: ['href'],
    img: ['src', 'alt', 'width', 'height'],
    font: ['color', 'size', 'face'],
    table: ['width', 'border', 'cellpadding', 'cellspacing', 'bgcolor'],
    tr: ['bgcolor', 'valign'],
    td: ['colspan', 'rowspan', 'width', 'bgcolor', 'valign'],
    th: ['colspan', 'rowspan', 'width', 'bgcolor', 'valign'],
    ol: ['start', 'type', 'reversed'],
    li: ['value'],
    details: ['open'],
    marquee: ['direction', 'behavior', 'scrollamount', 'scrolldelay', 'loop', 'width', 'height', 'bgcolor'],
    iframe: ['src', 'width', 'height', 'title'],
  };
  const VALUE_OK = {
    width: /^\d+(\.\d+)?%?$/,
    height: /^\d+(\.\d+)?%?$/,
    border: /^\d+$/, cellpadding: /^\d+$/, cellspacing: /^\d+$/,
    colspan: /^\d+$/, rowspan: /^\d+$/, start: /^-?\d+$/, value: /^-?\d+$/,
    scrollamount: /^\d+$/, scrolldelay: /^\d+$/, loop: /^-?\d+$/,
    size: /^[+-]?[1-7]$/,
    color: /^[#\w\s(),.%-]+$/, bgcolor: /^[#\w\s(),.%-]+$/,
    face: /^[^<>(){};:]+$/,
    align: /^(left|right|center|justify|top|middle|bottom)$/i,
    valign: /^(top|middle|bottom|baseline)$/i,
    direction: /^(left|right|up|down)$/i,
    behavior: /^(scroll|slide|alternate)$/i,
    type: /^[1aAiI]$/,
    dir: /^(ltr|rtl|auto)$/i,
  };

  // style="..." 안에서 허락하는 꾸밈 (position처럼 화면을 덮을 수 있는 건 빠져 있어요)
  const CSS_PREFIX = [
    'color', 'background', 'font', 'text-', 'line-height', 'letter-spacing', 'word-spacing', 'white-space',
    'margin', 'padding', 'border', 'outline', 'width', 'height', 'min-', 'max-', 'display', 'vertical-align',
    'float', 'clear', 'opacity', 'box-shadow', 'list-style', 'overflow', 'image-rendering', 'object-fit',
    'aspect-ratio', 'gap', 'row-gap', 'column-gap', 'justify-content', 'align-items', 'flex', 'writing-mode',
    'box-sizing', 'filter', 'word-break', 'overflow-wrap',
  ];
  // 바깥 사진·파일을 몰래 불러오거나 코드를 끼워 넣을 수 있는 값은 버려요
  const CSS_BAD = /url\s*\(|image-set|image\s*\(|expression|javascript:|@import|\\|<|>/i;

  // 영상은 유튜브·스포티파이 '퍼가기' 주소만 받아요
  const EMBEDS = [
    { re: /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\/[\w-]+([?#][^\s"'<>]*)?$/i, cls: 'rich-video' },
    { re: /^https:\/\/open\.spotify\.com\/embed\/[\w/-]+([?#][^\s"'<>]*)?$/i, cls: 'rich-music' },
  ];

  const looksLikeHTML = (text) => /<[a-z!/][^>]*>|&(#\d+|#x[\da-f]+|[a-z]+\d*);/i.test(text);

  const tagOf = (node) => (node && node.nodeType === 1 ? node.localName : '');
  const isBlock = (node) => BLOCK.has(tagOf(node)) || DROP.has(tagOf(node));

  // 주석(<!-- -->)은 건너뛰고 옆 노드를 찾아요
  function sibling(node, dir) {
    let n = node[dir];
    while (n && n.nodeType === 8) n = n[dir];
    return n;
  }

  function copyStyle(from, to) {
    const st = from.style;
    if (!st) return;
    for (let i = 0; i < st.length; i += 1) {
      const prop = st[i];
      const value = st.getPropertyValue(prop);
      if (!CSS_PREFIX.some((p) => prop.startsWith(p))) continue;
      if (CSS_BAD.test(value)) continue;
      to.style.setProperty(prop, value, st.getPropertyPriority(prop));
    }
  }

  function safeLink(href) {
    const url = href.trim();
    if (url.startsWith('#')) return { url, outside: false };
    if (/^(https?:|mailto:)/i.test(url)) return { url, outside: true };
    return null;
  }

  function copyElement(src) {
    const tag = src.localName;
    let dst;

    if (tag === 'iframe') {
      const url = (src.getAttribute('src') || '').trim();
      const embed = EMBEDS.find((e) => e.re.test(url));
      if (!embed) return null;
      dst = document.createElement('iframe');
      dst.src = url;
      dst.className = embed.cls;
      dst.title = src.getAttribute('title') || '퍼온 영상';
      dst.loading = 'lazy';
      dst.referrerPolicy = 'strict-origin-when-cross-origin';
      dst.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
      dst.setAttribute('allowfullscreen', '');
      dst.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
      if (embed.cls === 'rich-music') {
        const h = src.getAttribute('height');
        dst.height = h && /^\d+$/.test(h) ? h : '152';
      }
      return dst;
    }

    dst = document.createElement(tag);
    const allowed = [...ATTRS['*'], ...(ATTRS[tag] || [])];

    for (const name of allowed) {
      if (!src.hasAttribute(name)) continue;
      const value = src.getAttribute(name);

      if (name === 'style') { copyStyle(src, dst); continue; }

      if (name === 'href') {
        const link = safeLink(value);
        if (!link) continue;
        dst.setAttribute('href', link.url);
        if (link.outside) {
          dst.target = '_blank';
          dst.rel = 'noopener noreferrer nofollow';
        }
        continue;
      }

      if (name === 'src') {
        if (!/^https?:\/\//i.test(value.trim())) continue;
        dst.setAttribute('src', value.trim());
        dst.loading = 'lazy';
        dst.decoding = 'async';
        dst.referrerPolicy = 'no-referrer';
        continue;
      }

      if (VALUE_OK[name] && !VALUE_OK[name].test(value.trim())) continue;
      dst.setAttribute(name, value);
    }

    if (tag === 'img' && !dst.hasAttribute('src')) return null;
    return dst;
  }

  // 글자 속 엔터를 줄바꿈(<br>)으로 바꿔요. 태그로 줄이 이미 나뉘는 자리의 엔터는 빼요.
  function copyText(src, parentTag, out) {
    let text = src.data;
    if (NO_TEXT.has(parentTag)) {
      if (text.trim()) out.append(text.trim());
      return;
    }
    const prev = sibling(src, 'previousSibling');
    const next = sibling(src, 'nextSibling');
    const atStart = prev ? (isBlock(prev) || tagOf(prev) === 'br') : true;
    const atEnd = next ? isBlock(next) : true;
    if (enterIsSpace) {
      // 붙여 넣은 웹페이지·HTML 블록 코드: 엔터는 그냥 빈칸이에요 (줄 사이 빈칸만 있는 조각은 버려요)
      text = text.replace(/[ \t]*\r?\n[ \t]*/g, ' ');
      if (!text.trim() && (atStart || atEnd)) return;
      out.append(text);
      return;
    }
    if (atStart) text = text.replace(/^[ \t]*\r?\n/, '');
    if (atEnd) text = text.replace(/\r?\n[ \t]*$/, '');

    text.split(/\r?\n/).forEach((line, i) => {
      if (i > 0) out.append(document.createElement('br'));
      if (line) out.append(line);
    });
  }

  function copyChildren(from, to, inPre) {
    for (const node of from.childNodes) {
      if (node.nodeType === 3) {
        if (inPre) to.append(node.data);
        else copyText(node, tagOf(from), to);
        continue;
      }
      if (node.nodeType !== 1) continue;

      const tag = node.localName;
      if (DROP.has(tag)) continue;
      if (!KEEP.has(tag)) {
        copyChildren(node, to, inPre);  // 모르는 태그는 껍데기만 벗겨요
        continue;
      }
      const copy = copyElement(node);
      if (!copy) continue;
      if (tag !== 'iframe') copyChildren(node, copy, inPre || tag === 'pre');
      to.append(copy);
    }
  }

  // 본문 글을 화면에 붙일 상자로 만들어요
  //   mode 'auto'  예전 글: HTML이 없으면 글자 그대로, 엔터는 줄바꿈
  //        'html'  늘 HTML로 읽어요 (보이는 대로 꾸민 글), 엔터는 줄바꿈
  //        'paste' 늘 HTML로 읽고, 엔터는 빈칸 (붙여 넣은 웹페이지·HTML 블록 코드)
  let enterIsSpace = false;
  function render(text, className = 'post-text', mode = 'auto') {
    const box = el('div', className);
    const body = String(text ?? '');
    if (mode === 'auto' && !looksLikeHTML(body)) {
      box.textContent = body;  // HTML이 없으면 예전처럼 글자 그대로
      return box;
    }
    box.classList.add('rich');
    const doc = new DOMParser().parseFromString(TT.html(body), 'text/html');  // 화면 밖에서만 읽어서, 이 단계에선 아무것도 실행되지 않아요
    enterIsSpace = mode === 'paste';
    try {
      copyChildren(doc.body, box, false);
    } finally {
      enterIsSpace = false;
    }
    return box;
  }

  return { render, looksLikeHTML };
})();

/* ---------- 게시판 HTML 블록 ----------
   쓴 HTML 코드를 고친 그대로 보여 줘요 (<style>, 배경 그림, 글꼴, 스크립트까지).
   대신 홈피와 분리된 칸(iframe) 안에서 보여 줘서,
   블록 안의 꾸밈이 홈피 모양을 망가뜨리거나 주인 로그인 정보에 손대지 못해요.
   칸 높이는 안의 내용에 맞춰 저절로 늘었다 줄었다 해요. */
const HtmlBlock = (() => {
  const frames = new Set();
  const codes = new WeakMap();  // 칸 → 그 칸에 그릴 코드

  // 칸이 보내는 말
  //   htmlBlockReady  "준비됐어요" → 그릴 코드를 보내 줘요
  //   htmlBlockHeight "내 높이는 몇 px이에요" → 칸 높이를 맞춰요
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    const height = data.htmlBlockHeight;
    const ready = data.htmlBlockReady === true;
    if (!ready && (typeof height !== 'number' || !Number.isFinite(height))) return;
    for (const frame of frames) {
      if (!frame.isConnected) { frames.delete(frame); continue; }
      if (frame.contentWindow !== event.source) continue;
      if (ready) frame.contentWindow.postMessage({ htmlBlockCode: codes.get(frame) || '' }, '*');
      else frame.style.height = `${Math.min(Math.max(Math.ceil(height), 20), 40000)}px`;
    }
  });

  // 블록 앞뒤에 붙는 기본 틀: 홈피 글꼴·글자색, 링크는 새 탭, 사진 퍼오기가 잘 되게
  const HEAD = '<!DOCTYPE html><html><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<meta name="referrer" content="no-referrer">'
    + '<base target="_blank">'
    // 본문 글꼴: 홈페이지와 같은 파일 (vendor/fonts)
    + `<link rel="stylesheet" href="${new URL('vendor/fonts/pretendard.css', location.href).href}">`
    + `<link rel="stylesheet" href="${new URL('vendor/fonts/noto-jp.css', location.href).href}">`
    + '<style>html,body{margin:0;background:transparent}'
    + 'body{display:flow-root;font-family:"Noto Sans JP",Pretendard,"Malgun Gothic",sans-serif;font-size:13px;line-height:1.85;color:#121116;word-break:break-word}'
    + 'img{max-width:100%}</style></head><body>';
  const TAIL = '<script>(function(){var last=0;function send(){var b=document.body;if(!b)return;'
    + 'var h=Math.max(b.scrollHeight,b.getBoundingClientRect().bottom+(parseFloat(getComputedStyle(b).marginBottom)||0));'
    + 'h=Math.ceil(h);if(h!==last){last=h;parent.postMessage({htmlBlockHeight:h},"*");}}'
    + 'if(window.ResizeObserver)new ResizeObserver(send).observe(document.body);'
    + 'addEventListener("load",send);setTimeout(send,300);send();})();<\/script></body></html>';

  // 칸은 따로 있는 문서(html-block.html)를 열고, 준비됐다고 하면 코드를 보내 줘서 그리게 해요.
  // (srcdoc으로 바로 넣으면 홈피의 보안 정책(CSP)을 물려받아서 블록 안의 스크립트·꾸밈이 막혀요)
  function render(code) {
    const frame = document.createElement('iframe');
    frame.className = 'html-block';
    frame.title = 'HTML 블록';
    // 스크립트는 돌지만 홈피와는 다른 곳으로 취급돼요 (allow-same-origin 없음)
    frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
    frame.referrerPolicy = 'no-referrer';
    codes.set(frame, HEAD + String(code ?? '') + TAIL);
    frame.src = 'html-block.html';
    frames.add(frame);
    return frame;
  }

  return { render };
})();

// 글(게시판·다이어리) 본문 형식
//   rich  보이는 대로 꾸민 글. 꾸민 HTML을 저장하고, 보여 줄 땐 안전 거르개를 거쳐요
//   html  HTML 블록. 코드를 고친 그대로, 홈피와 분리된 칸 안에서 보여 줘요
//   text  글자 그대로 (잠깐 쓰던 형식이에요. 고치면 rich로 바뀌어요)
//   없음  예전 글. 예전 방식 그대로 보여 줘요
function renderPostBody(post) {
  const body = String(post.body ?? '');
  if (post.format === 'html') {
    const box = el('div', 'post-html');
    box.append(HtmlBlock.render(body));
    return box;
  }
  if (post.format === 'rich') {
    const box = RichText.render(body, 'post-text', 'html');
    box.classList.add('keep-spaces');
    return box;
  }
  if (post.format === 'text') return el('div', 'post-text', body);
  return RichText.render(body);
}

const escHTML = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// 링크·사진 주소: https:// 를 안 붙였으면 붙여 줘요
function fixURL(text) {
  const url = String(text || '').trim();
  if (!url) return '';
  if (/^(https?:|mailto:|#)/i.test(url)) return url;
  if (url.startsWith('//')) return `https:${url}`;
  return `https://${url}`;
}

// 유튜브 주소(또는 퍼가기 코드)에서 영상 번호를 꺼내 퍼가기 주소로 만들어요
function youtubeEmbed(input) {
  const text = String(input || '').trim();
  const src = (text.match(/src=["']([^"']+)["']/i) || [])[1] || text;
  const m = src.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{6,})/i);
  return m ? `https://www.youtube.com/embed/${m[1]}` : '';
}

/* ---------- 도트 아이콘 ----------
   '#'이 칠한 칸이에요. 한 칸을 화면에서 2px로 그려서 홈피처럼 도트 느낌이 나요. */
const PIXEL_ICONS = {
  quote: [
    '.###..###.',
    '.###..###.',
    '.###..###.',
    '...#....#.',
    '..#....#..',
    '.#....#...',
  ],
  code: [
    '..##....##..',
    '.##......##.',
    '##........##',
    '.##......##.',
    '..##....##..',
  ],
  hr: [
    '#.........#',
    '###########',
    '#.........#',
  ],
  ul: [
    '#..########',
    '...........',
    '...........',
    '...........',
    '#..########',
    '...........',
    '...........',
    '...........',
    '#..########',
  ],
  ol: [
    '.#.........',
    '##.........',
    '.#..#######',
    '.#.........',
    '###........',
    '...........',
    '##.........',
    '..#........',
    '.#..#######',
    '#..........',
    '###........',
  ],
  left: [
    '###########',
    '...........',
    '#######....',
    '...........',
    '###########',
    '...........',
    '#######....',
  ],
  center: [
    '###########',
    '...........',
    '..#######..',
    '...........',
    '###########',
    '...........',
    '..#######..',
  ],
  right: [
    '###########',
    '...........',
    '....#######',
    '...........',
    '###########',
    '...........',
    '....#######',
  ],
  undo: [
    '...#.....',
    '..##.....',
    '.######..',
    '..##...#.',
    '...#....#',
    '........#',
    '.......#.',
    '..#####..',
  ],
  table: [
    '##########',
    '#..#..#..#',
    '#..#..#..#',
    '##########',
    '#..#..#..#',
    '#..#..#..#',
    '##########',
  ],
  image: [
    '###########',
    '#.........#',
    '#......##.#',
    '#......##.#',
    '#...#.....#',
    '#..###..#.#',
    '#.#########',
    '###########',
  ],
  video: [
    '.#########.',
    '#.........#',
    '#...#.....#',
    '#...##....#',
    '#...###...#',
    '#...##....#',
    '#...#.....#',
    '#.........#',
    '.#########.',
  ],
  link: [
    '.###...###.',
    '#.........#',
    '#..#####..#',
    '#.........#',
    '.###...###.',
  ],
  size: [
    '#####....',
    '..#......',
    '..#..###.',
    '..#...#..',
    '..#...#..',
  ],
  fold: [
    '#..........',
    '##..#######',
    '#..........',
    '...........',
    '....#######',
    '...........',
    '....#######',
  ],
  marquee: [
    '..#........',
    '.##........',
    '#######.###',
    '.##........',
    '..#........',
  ],
  br: [
    '........#',
    '........#',
    '..#.....#',
    '.##.....#',
    '#########',
    '.##......',
    '..#......',
  ],
  eye: [
    '...#####...',
    '.##.....##.',
    '#...###...#',
    '#...###...#',
    '.##.....##.',
    '...#####...',
  ],
};
PIXEL_ICONS.redo = PIXEL_ICONS.undo.map((row) => [...row].reverse().join(''));

function pixelIcon(name) {
  const rows = PIXEL_ICONS[name];
  const ns = 'http://www.w3.org/2000/svg';
  let d = '';
  rows.forEach((row, y) => {
    row.replace(/#+/g, (run, x) => {
      d += `M${x} ${y}h${run.length}v1h-${run.length}z`;
      return run;
    });
  });
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${rows[0].length} ${rows.length}`);
  svg.setAttribute('width', rows[0].length * 2);
  svg.setAttribute('height', rows.length * 2);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}

function textIcon(text, className = '') {
  const span = el('span', `tool-text ${className}`.trim(), text);
  span.setAttribute('aria-hidden', 'true');
  return span;
}

// 바탕이 흰색이라 진하고 또렷한 색만 골랐어요
const TEXT_COLORS = [
  ['보라', '#7a35e8'], ['진한 보라', '#4c1d95'], ['형광 파랑', '#0086b3'], ['파랑', '#2333ff'],
  ['분홍', '#d02c78'], ['빨강', '#d6342a'], ['주황', '#b8560a'], ['초록', '#1c7f46'],
  ['회색', '#6b6a78'], ['기본 글자색', '#121116'],
];

// 글자 크기: 브라우저의 font size 1~6 자리를 빌려 쓰고, 바로 px 크기로 바꿔 둬요
const TEXT_SIZES = [['아주 작게', 9], ['작게', 11], ['보통', 12], ['크게', 16], ['아주 크게', 22], ['왕 크게', 30]];
const SIZE_WORDS = ['x-small', 'small', 'medium', 'large', 'x-large', 'xx-large', 'xxx-large'];

/* ---------- 글쓰기 칸 (게시판·다이어리) ----------
   위에 기능별로 묶은 아이콘 단추줄이 있어요. 아이콘에 마우스를 올리면 이름이 나와요.
   평소엔 보이는 대로 꾸미는 칸이고, [HTML]을 누르면 코드를 직접 쓰는 HTML 블록이 돼요.
   HTML 블록일 때는 같은 단추가 코드를 끼워 넣고, [미리보기]로 손님에게 보일 모습을 봐요. */
function bodyEditor(existing, placeholder = '내용을 적어요') {
  let format = existing?.format === 'html' ? 'html' : 'rich';
  let previewing = false;
  let lastRange = null;  // 보이는 대로 칸에서 마지막으로 고른 자리 (팝업에 글자를 치면 잃어버리니까 기억해 둬요)
  let pendingSize = 12;
  let lastColor = TEXT_COLORS[0][1];

  const wrap = el('div', 'body-editor');
  const shell = el('div', 'editor-shell');
  const bar = el('div', 'editor-toolbar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', '글 꾸미기');
  const pop = el('div', 'tool-pop');
  pop.hidden = true;

  const rich = el('div', 'post-text rich keep-spaces wysiwyg');
  rich.contentEditable = 'true';
  rich.spellcheck = false;
  rich.setAttribute('role', 'textbox');
  rich.setAttribute('aria-multiline', 'true');
  rich.setAttribute('aria-label', '내용');
  rich.dataset.placeholder = placeholder;

  const area = textArea('', '<div style="color:#7a35e8">HTML 코드를 적거나 붙여 넣어요</div>', () => {}, 14);
  area.classList.add('code-area');
  area.spellcheck = false;
  area.setAttribute('aria-label', 'HTML 코드');

  const preview = el('div', 'html-preview');
  preview.hidden = true;
  const hint = el('p', 'rich-hint');
  const status = el('p', 'editor-status');
  status.setAttribute('role', 'status');

  /* --- 보이는 대로 칸 --- */

  // 저장된 글 → 보이는 대로 칸에 넣을 HTML
  function editorHTMLFrom(post) {
    if (!post || post.format === 'html') return '';
    const body = String(post.body ?? '');
    if (post.format === 'text') return escHTML(body);
    return RichText.render(body, '', post.format === 'rich' ? 'html' : 'auto').innerHTML;
  }

  // 칸 안에서 고치기 쉽게: 접은 글은 펼치고, 흐르는 글씨는 멈춘 상자로 보여 줘요
  function prepareRich() {
    rich.querySelectorAll('details').forEach((d) => { d.open = true; });
    rich.querySelectorAll('marquee').forEach((m) => {
      const box = el('div', 'ed-marquee');
      for (const a of [...m.attributes]) {
        box.setAttribute(a.name === 'style' ? 'style' : `data-m-${a.name}`, a.value);
      }
      box.append(...m.childNodes);
      m.replaceWith(box);
    });
    fixSizes();
    markEmpty();
  }

  // 글자 크기 자리표(font size 1~7)를 진짜 px 크기로 바꿔요
  function fixSizes() {
    rich.querySelectorAll('font[size]').forEach((f) => {
      const n = Number(f.getAttribute('size'));
      const px = (TEXT_SIZES[n - 1] || [])[1] || pendingSize;
      const span = el('span');
      span.style.fontSize = `${px}px`;
      if (f.getAttribute('color')) span.style.color = f.getAttribute('color');
      span.append(...f.childNodes);
      f.replaceWith(span);
    });
    rich.querySelectorAll('[style*="font-size"]').forEach((n) => {
      const i = SIZE_WORDS.indexOf(n.style.fontSize);
      if (i >= 0) n.style.fontSize = `${(TEXT_SIZES[i] || [])[1] || pendingSize}px`;
    });
  }

  function markEmpty() {
    const empty = !rich.textContent.trim() && !rich.querySelector('img, iframe, hr, table, li');
    rich.classList.toggle('is-empty', empty);
    return empty;
  }

  function richValue() {
    fixSizes();
    if (markEmpty()) return '';
    const copy = rich.cloneNode(true);
    copy.querySelectorAll('details').forEach((d) => d.removeAttribute('open'));
    copy.querySelectorAll('div.ed-marquee').forEach((box) => {
      const m = document.createElement('marquee');
      for (const a of [...box.attributes]) {
        if (a.name === 'style') m.setAttribute('style', a.value);
        else if (a.name.startsWith('data-m-')) m.setAttribute(a.name.slice(7), a.value);
      }
      m.append(...box.childNodes);
      box.replaceWith(m);
    });
    return copy.innerHTML;
  }

  function selectionInRich() {
    const sel = getSelection();
    if (!sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    return rich.contains(range.commonAncestorContainer) ? range : null;
  }

  // 단추를 누르면: 칸으로 돌아가서 기억해 둔 자리를 다시 고르고, 명령을 실행해요
  function exec(command, value = null, css = false) {
    // 팝업 칸에 글자를 치다 왔으면, 칸으로 돌아올 때 커서가 맨 앞으로 가 버려요. 그래서 기억해 둔 자리로 돌려놔요
    const stayed = document.activeElement === rich && selectionInRich();
    rich.focus();
    if (lastRange && !stayed) {
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(lastRange);
    }
    document.execCommand('styleWithCSS', false, css);
    document.execCommand(command, false, command === 'insertHTML' ? TT.html(value) : value);
    fixSizes();
    markEmpty();
    updateStates();
  }

  // 표·영상·접은 글·흐르는 글씨처럼 한 줄을 통째로 차지하는 것은 지금 줄 아래에 끼워 넣어요
  // (브라우저 기본 기능으로 넣으면 줄 중간에서 모양이 깨져서 직접 넣어요)
  const BLOCK_TAG = /^(div|p|h[1-6]|blockquote|pre|ul|ol|table|details|hr|iframe|figure|center|marquee)$/i;
  const isBlockNode = (node) => node.nodeType === 1 && BLOCK_TAG.test(node.localName);

  function insertBlock(html, keepSelection = false) {
    const stayed = document.activeElement === rich && selectionInRich();
    rich.focus();
    const range = stayed || lastRange;
    const tpl = document.createElement('template');
    tpl.innerHTML = TT.html(html);
    const nodes = [...tpl.content.childNodes];
    if (range && !range.collapsed && !keepSelection) range.deleteContents();

    let top = range && rich.contains(range.endContainer) ? range.endContainer : null;
    while (top && top !== rich && top.parentNode !== rich) top = top.parentNode;
    if (!top || top === rich) {
      rich.append(...nodes);
    } else if (isBlockNode(top)) {
      const emptyLine = top.localName === 'div' && !top.textContent.trim() && !top.querySelector('img, iframe, table, hr');
      if (emptyLine) top.replaceWith(...nodes);
      else top.after(...nodes);
    } else {
      // 글자가 칸에 바로 놓인 줄: 줄 끝(다음 줄바꿈)까지 가서 그 뒤에 넣어요
      while (top.nextSibling && !isBlockNode(top.nextSibling) && top.nextSibling.nodeName !== 'BR') top = top.nextSibling;
      if (top.nextSibling && top.nextSibling.nodeName === 'BR') top = top.nextSibling;
      top.after(...nodes);
    }

    // 아래에 빈 줄을 하나 두고 커서를 거기로 옮겨요
    const next = el('div');
    next.append(el('br'));
    nodes[nodes.length - 1].after(next);
    const caret = document.createRange();
    caret.setStart(next, 0);
    caret.collapse(true);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(caret);
    lastRange = caret.cloneRange();
    markEmpty();
    updateStates();
  }

  function selectedHTML() {
    const range = selectionInRich() || lastRange;
    if (!range || range.collapsed) return '';
    const box = el('div');
    box.append(range.cloneContents());
    return box.innerHTML;
  }

  const isOn = (command) => {
    try { return document.queryCommandState(command); } catch { return false; }
  };
  const blockIs = (tag) => {
    try { return String(document.queryCommandValue('formatBlock')).toLowerCase() === tag; } catch { return false; }
  };
  const insideTag = (tag) => {
    const range = selectionInRich();
    let node = range && range.startContainer;
    while (node && node !== rich) {
      if (node.nodeType === 1 && node.localName === tag) return true;
      node = node.parentNode;
    }
    return false;
  };
  const toggleBlock = (tag) => exec('formatBlock', blockIs(tag) || insideTag(tag) ? 'div' : tag);

  /* --- HTML 코드 칸 --- */

  // 고른 글자가 있으면 그 글자를 감싸고, 없으면 보기 글자를 넣어서 골라 둬요 (Ctrl+Z로 되돌릴 수 있어요)
  function insertCode(before, after = '', sample = '') {
    area.focus();
    const { selectionStart: s, selectionEnd: e, value } = area;
    const inner = value.slice(s, e) || sample;
    const text = before + inner + after;
    if (!document.execCommand('insertText', false, text)) {
      area.setRangeText(text, s, e, 'end');
      area.dispatchEvent(new Event('input'));
    }
    area.setSelectionRange(s + before.length, s + before.length + inner.length);
  }

  // 보이는 대로 → 코드로 바꿀 때 줄을 나눠서 읽기 쉽게
  const prettyHTML = (html) => html.replace(
    /(<\/(?:div|p|h[1-6]|blockquote|pre|ul|ol|li|table|tr|details|summary|marquee)>|<br\s*\/?>|<hr\s*\/?>)(?!\n)/gi,
    '$1\n',
  );

  /* --- 사진 올리기 (사진 단추 · 붙여 넣기 · 끌어다 놓기) --- */

  async function uploadImage(file) {
    status.textContent = '사진을 올리는 중이에요…';
    try {
      const id = await uploadSmall(file, 1200, true);
      const src = await Store.photoURL(id);
      status.textContent = '';
      return src;
    } catch (err) {
      status.textContent = err.message || UPLOAD_HELP;
      return '';
    }
  }

  function insertImage(src) {
    if (!src) return;
    if (format === 'html') insertCode(`<img src="${escHTML(src)}">`);
    else exec('insertHTML', `<img src="${escHTML(src)}" alt="">`);
  }

  rich.addEventListener('paste', async (event) => {
    const data = event.clipboardData;
    if (!data) return;
    const html = data.getData('text/html');
    const file = [...data.files].find((f) => f.type.startsWith('image/'));
    event.preventDefault();
    if (file && !html) {
      const range = selectionInRich()?.cloneRange();
      insertImageAt(range, await uploadImage(file));
      return;
    }
    // 웹페이지에서 복사한 글은 홈피에서 보일 모습 그대로 걸러서 넣어요
    const clean = html
      ? RichText.render(html, '', 'paste').innerHTML
      : escHTML(data.getData('text/plain')).replace(/\r?\n/g, '<br>');
    if (clean) exec('insertHTML', clean);
  });

  rich.addEventListener('drop', async (event) => {
    const file = [...(event.dataTransfer?.files || [])].find((f) => f.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault();  // 사진 파일을 놓으면 그 자리에 올려서 넣어요 (페이지가 사진으로 넘어가지 않게)
    const at = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    insertImageAt(at && rich.contains(at.startContainer) ? at : null, await uploadImage(file));
  });

  // 사진을 올리는 동안 커서가 움직였어도, 붙여 넣은(놓은) 자리에 넣어요
  function insertImageAt(range, src) {
    if (!src) return;
    rich.focus();
    if (range) {
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      lastRange = range;
    }
    insertImage(src);
  }

  rich.addEventListener('input', () => { fixSizes(); markEmpty(); });

  /* --- 팝업 (링크·사진·영상·글자색·글자 크기) --- */

  // 팝업 안에서 엔터를 쳐도 글 전체가 올라가지 않게 해요
  function popInput(placeholder, onEnter) {
    const input = el('input', 'edit-input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); onEnter(); }
    });
    return input;
  }

  function openPop(name, build) {
    if (!pop.hidden && pop.dataset.name === name) { closePop(); return; }
    // 칸에서 고른 자리를 팝업 열기 전에 기억해 둬요
    const range = selectionInRich();
    if (range) lastRange = range.cloneRange();
    pop.dataset.name = name;
    pop.replaceChildren(...build());
    pop.hidden = false;
    buttons.forEach((b, t) => b.classList.toggle('is-open', t.id === name));
    const first = pop.querySelector('input:not([type=file])');
    if (first) first.focus();
  }

  function closePop() {
    pop.hidden = true;
    pop.dataset.name = '';
    pop.replaceChildren();
    buttons.forEach((b) => b.classList.remove('is-open'));
  }

  pop.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closePop();
    (format === 'html' ? area : rich).focus();
  });

  const popTitle = (text) => el('p', 'tool-pop-title', text);
  const popRow = (...nodes) => {
    const row = el('div', 'tool-pop-row');
    row.append(...nodes);
    return row;
  };

  function linkPop() {
    const hasText = format === 'html' ? area.selectionStart !== area.selectionEnd : !!selectedHTML();
    const url = popInput('https://', () => ok());
    const label = popInput('보일 글자 (안 쓰면 주소가 그대로 보여요)', () => ok());
    const ok = () => {
      const href = fixURL(url.value);
      if (!href) { url.focus(); return; }
      const text = label.value.trim() || href;
      closePop();
      if (format === 'html') insertCode(`<a href="${escHTML(href)}">`, '</a>', text);
      else if (hasText) exec('createLink', href);
      else exec('insertHTML', `<a href="${escHTML(href)}">${escHTML(text)}</a>`);
    };
    const nodes = [popTitle(hasText ? '고른 글자에 링크를 걸어요' : '링크 넣기'), popRow(url, button('넣기', 'mini-btn', ok))];
    if (!hasText) nodes.splice(2, 0, popRow(label));
    return nodes;
  }

  function imagePop() {
    const url = popInput('https://… 사진 주소', () => ok());
    const ok = () => {
      const src = fixURL(url.value);
      if (!src) { url.focus(); return; }
      closePop();
      insertImage(src);
    };
    const file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.hidden = true;
    const pick = button('내 컴퓨터에서 사진 고르기', 'mini-btn', () => file.click());
    file.addEventListener('change', async () => {
      const chosen = file.files[0];
      if (!chosen) return;
      pick.disabled = true;
      const src = await uploadImage(chosen);
      closePop();
      insertImage(src);
    });
    return [
      popTitle('사진 넣기'),
      popRow(pick, file),
      popRow(url, button('넣기', 'mini-btn', ok)),
      el('p', 'tool-pop-hint', '인터넷 사진은 사진 위에서 오른쪽 클릭 → [이미지 주소 복사]로 주소를 얻을 수 있어요. 사진을 칸에 바로 붙여 넣거나 끌어다 놓아도 돼요.'),
    ];
  }

  function videoPop() {
    const url = popInput('유튜브 영상 주소 (https://youtu.be/…)', () => ok());
    const note = el('p', 'tool-pop-hint', '영상 주소창의 주소나 [공유]에 나오는 주소를 그대로 붙여 넣어요.');
    const ok = () => {
      const src = youtubeEmbed(url.value);
      if (!src) { note.textContent = '유튜브 영상 주소가 아닌 것 같아요. 다시 확인해 주세요.'; url.focus(); return; }
      closePop();
      if (format === 'html') {
        insertCode(`<iframe width="560" height="315" src="${src}" title="유튜브 영상" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`);
      } else {
        insertBlock(`<iframe class="rich-video" src="${src}" title="유튜브 영상" allowfullscreen></iframe>`);
      }
    };
    return [popTitle('유튜브 영상 넣기'), popRow(url, button('넣기', 'mini-btn', ok)), note];
  }

  function colorPop() {
    const grid = el('div', 'swatches');
    TEXT_COLORS.forEach(([name, hex]) => {
      const swatch = button('', 'swatch', () => {
        lastColor = hex;
        colorBar.style.background = hex;
        closePop();
        if (format === 'html') insertCode(`<span style="color:${hex}">`, '</span>', '글자');
        else exec('foreColor', hex, true);
      });
      swatch.style.background = hex;
      swatch.title = name;
      swatch.setAttribute('aria-label', name);
      grid.append(swatch);
    });
    return [popTitle('글자색 (글자를 고르고 눌러요)'), grid];
  }

  function sizePop() {
    const list = el('div', 'size-list');
    TEXT_SIZES.forEach(([name, px], i) => {
      const b = button('', 'mini-btn size-btn', () => {
        closePop();
        if (format === 'html') {
          insertCode(`<span style="font-size:${px}px">`, '</span>', '글자');
          return;
        }
        pendingSize = px;
        exec('fontSize', String(i + 1));
      });
      const sample = el('span', 'size-sample', '가');
      sample.style.fontSize = `${px}px`;
      b.append(sample, el('span', '', name));
      list.append(b);
    });
    return [popTitle('글자 크기 (글자를 고르고 눌러요)'), list];
  }

  /* --- 단추 목록 --- */

  const colorIcon = () => {
    const box = el('span', 'tool-color');
    box.setAttribute('aria-hidden', 'true');
    box.append(textIcon('A', 'is-bold'), colorBar);
    return box;
  };
  const colorBar = el('span', 'tool-color-bar');
  colorBar.style.background = lastColor;

  const wrapCode = (before, after, sample = '글자') => () => insertCode(before, after, sample);

  const TOOLS = [
    // 첫째 줄: 글자 · 제목 · 문단 · 목록 · 정렬 · 되돌리기
    [
      [
        { id: 'bold', tip: '굵게', icon: () => textIcon('B', 'is-bold'), rich: () => exec('bold'), on: () => isOn('bold'), code: wrapCode('<b>', '</b>') },
        { id: 'italic', tip: '기울임', icon: () => textIcon('I', 'is-italic'), rich: () => exec('italic'), on: () => isOn('italic'), code: wrapCode('<i>', '</i>') },
        { id: 'underline', tip: '밑줄', icon: () => textIcon('U', 'is-underline'), rich: () => exec('underline'), on: () => isOn('underline'), code: wrapCode('<u>', '</u>') },
        { id: 'strike', tip: '취소선', icon: () => textIcon('S', 'is-strike'), rich: () => exec('strikeThrough'), on: () => isOn('strikeThrough'), code: wrapCode('<s>', '</s>') },
      ],
      [
        { id: 'h1', tip: '큰 제목', icon: () => textIcon('H1'), rich: () => toggleBlock('h1'), on: () => blockIs('h1'), code: wrapCode('<h1>', '</h1>', '제목') },
        { id: 'h2', tip: '중간 제목', icon: () => textIcon('H2'), rich: () => toggleBlock('h2'), on: () => blockIs('h2'), code: wrapCode('<h2>', '</h2>', '제목') },
        { id: 'h3', tip: '작은 제목', icon: () => textIcon('H3'), rich: () => toggleBlock('h3'), on: () => blockIs('h3'), code: wrapCode('<h3>', '</h3>', '제목') },
      ],
      [
        { id: 'quote', tip: '인용 상자', icon: () => pixelIcon('quote'), rich: () => toggleBlock('blockquote'), on: () => insideTag('blockquote'), code: wrapCode('<blockquote>', '</blockquote>') },
        { id: 'code', tip: '코드 상자 (쓴 그대로)', icon: () => pixelIcon('code'), rich: () => toggleBlock('pre'), on: () => blockIs('pre'), code: wrapCode('<pre>', '</pre>') },
        { id: 'hr', tip: '가로줄', icon: () => pixelIcon('hr'), rich: () => exec('insertHorizontalRule'), code: wrapCode('<hr>\n', '', '') },
      ],
      [
        { id: 'ul', tip: '점 목록', icon: () => pixelIcon('ul'), rich: () => exec('insertUnorderedList'), on: () => isOn('insertUnorderedList'), code: wrapCode('<ul>\n  <li>', '</li>\n  <li>항목</li>\n</ul>\n', '항목') },
        { id: 'ol', tip: '번호 목록', icon: () => pixelIcon('ol'), rich: () => exec('insertOrderedList'), on: () => isOn('insertOrderedList'), code: wrapCode('<ol>\n  <li>', '</li>\n  <li>항목</li>\n</ol>\n', '항목') },
      ],
      [
        { id: 'left', tip: '왼쪽 맞춤', icon: () => pixelIcon('left'), rich: () => exec('justifyLeft', null, true), on: () => isOn('justifyLeft'), code: wrapCode('<div style="text-align:left">', '</div>') },
        { id: 'center', tip: '가운데 맞춤', icon: () => pixelIcon('center'), rich: () => exec('justifyCenter', null, true), on: () => isOn('justifyCenter'), code: wrapCode('<div style="text-align:center">', '</div>') },
        { id: 'right', tip: '오른쪽 맞춤', icon: () => pixelIcon('right'), rich: () => exec('justifyRight', null, true), on: () => isOn('justifyRight'), code: wrapCode('<div style="text-align:right">', '</div>') },
      ],
      [
        { id: 'undo', tip: '되돌리기 (Ctrl+Z)', icon: () => pixelIcon('undo'), any: () => { (format === 'html' ? area : rich).focus(); document.execCommand('undo'); markEmpty(); } },
        { id: 'redo', tip: '다시 하기 (Ctrl+Y)', icon: () => pixelIcon('redo'), any: () => { (format === 'html' ? area : rich).focus(); document.execCommand('redo'); markEmpty(); } },
      ],
    ],
    // 둘째 줄: 표 · 넣기 · 글자색/크기 · 접기/흐르기 · HTML
    [
      [
        {
          id: 'table', tip: '표 넣기', icon: () => pixelIcon('table'),
          rich: () => insertBlock(`<table><tbody><tr>${'<th>제목</th>'.repeat(3)}</tr>${`<tr>${'<td><br></td>'.repeat(3)}</tr>`.repeat(2)}</tbody></table>`, true),
          code: wrapCode('<table>\n  <tr><th>제목</th><th>제목</th><th>제목</th></tr>\n  <tr><td>', '</td><td>내용</td><td>내용</td></tr>\n</table>\n', '내용'),
        },
      ],
      [
        { id: 'image', tip: '사진 넣기', icon: () => pixelIcon('image'), pop: imagePop },
        { id: 'video', tip: '유튜브 영상 넣기', icon: () => pixelIcon('video'), pop: videoPop },
        { id: 'link', tip: '링크 걸기', icon: () => pixelIcon('link'), pop: linkPop },
      ],
      [
        { id: 'color', tip: '글자색', icon: colorIcon, pop: colorPop },
        { id: 'size', tip: '글자 크기', icon: () => pixelIcon('size'), pop: sizePop },
      ],
      [
        {
          id: 'fold', tip: '접은 글 (눌러서 펼치기)', icon: () => pixelIcon('fold'),
          rich: () => insertBlock(`<details open><summary>더 보기</summary><div>${selectedHTML() || '여기에 숨길 내용을 적어요'}</div></details>`),
          code: wrapCode('<details>\n<summary>더 보기</summary>\n', '\n</details>\n', '숨길 내용'),
        },
        {
          id: 'marquee', tip: '흐르는 글씨', icon: () => pixelIcon('marquee'),
          rich: () => insertBlock(`<div class="ed-marquee">${selectedHTML() || '흐르는 글자'}</div>`),
          code: wrapCode('<marquee>', '</marquee>', '흐르는 글자'),
        },
      ],
      [
        { id: 'br', tip: '줄바꿈 넣기 (<br>)', icon: () => pixelIcon('br'), htmlOnly: true, code: wrapCode('<br>\n', '', '') },
        { id: 'html', tip: 'HTML 블록 (코드로 직접 쓰기)', icon: () => textIcon('HTML', 'is-bold'), any: () => setFormat(format === 'html' ? 'rich' : 'html'), on: () => format === 'html' },
        { id: 'preview', tip: '미리보기 (손님에게 보일 모습)', icon: () => pixelIcon('eye'), htmlOnly: true, any: () => setPreview(!previewing), on: () => previewing },
      ],
    ],
  ];

  const buttons = new Map();  // 단추 정보 → 단추

  function runTool(t) {
    if (t.pop) { openPop(t.id, t.pop); return; }
    closePop();
    if (t.any) t.any();
    else if (format === 'html') t.code?.();
    else t.rich?.();
  }

  TOOLS.forEach((rowTools) => {
    const row = el('div', 'tool-row');
    rowTools.forEach((groupTools) => {
      const group = el('div', 'tool-group');
      groupTools.forEach((t) => {
        const b = el('button', 'tool-btn');
        b.type = 'button';
        b.dataset.tip = t.tip;
        b.setAttribute('aria-label', t.tip);
        if (t.on) b.setAttribute('aria-pressed', 'false');
        b.append(t.icon());
        b.addEventListener('mousedown', (event) => event.preventDefault());  // 칸에서 고른 글자가 풀리지 않게
        b.addEventListener('click', () => runTool(t));
        buttons.set(t, b);
        group.append(b);
      });
      row.append(group);
    });
    bar.append(row);
  });

  // 지금 고른 글자가 굵은지, 제목인지… 단추에 눌린 표시를 해 줘요
  function updateStates() {
    buttons.forEach((b, t) => {
      if (!t.on) return;
      const html = format === 'html';
      const pressed = (t.id === 'html' || t.id === 'preview') ? t.on() : (!html && !!selectionInRich() && t.on());
      b.setAttribute('aria-pressed', String(!!pressed));
    });
  }

  let attached = false;
  function onSelectionChange() {
    if (!wrap.isConnected) {
      if (attached) document.removeEventListener('selectionchange', onSelectionChange);
      return;
    }
    attached = true;
    const range = selectionInRich();
    if (range) lastRange = range.cloneRange();
    if (format === 'rich') updateStates();
  }
  document.addEventListener('selectionchange', onSelectionChange);

  /* --- 형식 바꾸기 · 미리보기 --- */

  function setPreview(on) {
    previewing = on && format === 'html';
    area.hidden = format !== 'html' || previewing;
    preview.hidden = !previewing;
    buttons.forEach((b, t) => { b.disabled = previewing && t.id !== 'preview' && t.id !== 'html'; });
    if (previewing) {
      preview.replaceChildren(
        el('span', 'rich-preview-label', '미리보기 · 손님에게 이렇게 보여요'),
        area.value.trim() ? HtmlBlock.render(area.value) : el('p', 'empty', '(아직 비어 있어요)'),
      );
    } else {
      preview.replaceChildren();
    }
    updateStates();
  }

  function setFormat(next, first = false) {
    if (!first && next === format) return;
    if (!first && next === 'html') {
      area.value = prettyHTML(richValue());
    }
    if (!first && next === 'rich') {
      const code = area.value;
      const lost = /<style|<script|<link|<svg|url\s*\(|\sclass\s*=/i.test(code);
      if (lost && !window.confirm('보이는 대로 꾸미기로 바꾸면 <style>, 배경 그림, 스크립트 같은 코드는 빠져요.\n그래도 바꿀까요?')) return;
      rich.innerHTML = TT.html(RichText.render(code, '', 'paste').innerHTML);
      prepareRich();
    }
    format = next;
    const html = format === 'html';
    closePop();
    if (previewing) setPreview(false);
    rich.hidden = html;
    area.hidden = !html;
    wrap.classList.toggle('is-html', html);
    buttons.forEach((b, t) => { if (t.htmlOnly) b.hidden = !html; });
    hint.textContent = html
      ? 'HTML 블록: 코드가 고친 그대로 들어가요. <style>, 배경 그림, 글꼴도 다 돼요. '
        + '줄을 바꾸려면 <br>을 넣어요. 눈 모양 [미리보기]를 누르면 손님에게 보일 모습을 볼 수 있어요. '
        + '[HTML]을 다시 누르면 보이는 대로 꾸미기로 돌아가요.'
      : '보이는 그대로 꾸며져요. 아이콘에 마우스를 올리면 이름이 나와요. '
        + '글자를 고르고 단추를 누르면 그 글자만 꾸며져요. [HTML]을 누르면 코드로 직접 쓸 수 있어요.';
    updateStates();
    if (!first) (html ? area : rich).focus();
  }

  if (format === 'html') area.value = String(existing?.body ?? '');
  else {
    rich.innerHTML = TT.html(editorHTMLFrom(existing));
    prepareRich();
  }
  setFormat(format, true);

  shell.append(bar, pop, rich, area, preview);
  wrap.append(el('span', 'field-label', '내용'), shell, status, hint);
  return {
    element: wrap,
    value: () => (format === 'html' ? area.value : richValue()),
    format: () => format,
    focus: () => (format === 'html' ? area : rich).focus(),
  };
}


/* ---------- 2. 저장하기 ---------- */

const saveTimers = {};
let savesInFlight = 0;  // 지금 인터넷으로 보내는 중인 저장 개수

// 주인에게 보여 주는 짧은 알림: 꾸미기 중이면 위쪽 띠에, 아니면 화면 아래 작은 쪽지로
let toastTimer = null;

function ownerMessage(text, { stay = false } = {}) {
  if (editing) {
    $('save-status').textContent = text;
    return;
  }
  const toast = $('toast');
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.hidden = !text;
  if (text && !stay) toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
}

function showSaveStatus(ok) {
  if (!owner) return;
  ownerMessage(
    ok === null ? '저장 중…'
      : ok ? '저장했어요 ✓'
        : '저장하지 못했어요 ✕ 인터넷 연결을 확인하고 다시 해 주세요.',
    { stay: ok !== true },
  );
}

async function saveNow(key) {
  clearTimeout(saveTimers[key]);
  delete saveTimers[key];
  savesInFlight += 1;
  showSaveStatus(null);
  const ok = await Store.save(key, state[key]);
  savesInFlight -= 1;
  showSaveStatus(ok);
  return ok;
}

// 글자를 칠 때마다 저장하지 않고, 손을 멈추면 잠시 뒤에 저장해요
function saveLater(key) {
  clearTimeout(saveTimers[key]);
  showSaveStatus(null);
  saveTimers[key] = setTimeout(() => saveNow(key), 500);
}

function flushSaves() {
  return Promise.all(Object.keys(saveTimers).map((key) => saveNow(key)));
}

window.addEventListener('pagehide', flushSaves);

// 아직 저장이 안 끝났는데 창을 닫으려 하면 한 번 붙잡아요
window.addEventListener('beforeunload', (event) => {
  if (Object.keys(saveTimers).length === 0 && savesInFlight === 0) return;
  flushSaves();
  event.preventDefault();
  event.returnValue = '';
});


/* ---------- 3. 메뉴 탭 ---------- */

const tabs = document.querySelectorAll('.tab');
const pages = document.querySelectorAll('.page');

// 창 위 주소창에 보이는 이름
const ADDRESS = {
  home: 'home', profile: 'profile', nostalgia: 'ALR-IN', diary: 'diary',
  photos: 'album', board: 'board', guestbook: 'guestbook', calendar: 'calendar',
  capsule: 'timecapsule',
};

// 메뉴 동그라미가 따로 없는 페이지는 어느 메뉴에 불을 켤지 (타임캡슐은 방명록 안에 있어요)
const TAB_OF = { capsule: 'guestbook' };

// 주소는 대문자·소문자를 가리지 않아요 (#alr-in 으로 와도 낙뢰천공 페이지가 열리고, 주소는 #ALR-IN 으로 고쳐져요)
const PAGE_OF = Object.fromEntries(Object.entries(ADDRESS).map(([page, name]) => [name.toLowerCase(), page]));
PAGE_OF['arl-in'] = 'nostalgia';  // 잠깐 쓰였던 주소 #ARL-IN 으로 와도 낙뢰천공이 열리고 #ALR-IN 으로 고쳐져요

/* 글·사진·일기마다 고유 주소가 있어요 (공유하거나 새 탭으로 열 수 있게)
     …/#board/글번호   게시판 글 하나
     …/#album/사진번호  사진 하나 (사진 페이지)
     …/#diary/일기번호  일기 하나 (펼쳐서 보여 줘요) */
let currentPage = 'home';
let photoView = null;   // 사진첩: 지금 크게 보는 사진 id (null = 목록)
let diaryFocus = null;  // 다이어리: 주소로 연 일기 id

// 사진 주소에는 파일 확장자(.jpg 같은 것)를 빼요
const photoKey = (id) => String(id).replace(/\.[a-z0-9]+$/i, '');
const findPhoto = (key) => state.photos.find((p) => p.id === key || photoKey(p.id) === key);

// 지금 보이는 화면의 주소 (예: board/abc123, album/xyz)
function routeOf(page) {
  const base = ADDRESS[page] || page;
  if (page === 'board' && boardView.mode === 'read') return `${base}/${boardView.id}`;
  if (page === 'photos' && photoView && !editing) return `${base}/${photoKey(photoView)}`;
  if (page === 'diary' && diaryFocus) return `${base}/${diaryFocus}`;
  return base;
}

// 주소창(진짜·꾸밈 둘 다)을 지금 화면에 맞춰요. 방문 기록은 늘리지 않아요
function syncAddress() {
  const route = routeOf(currentPage);
  if (location.hash === `#${route}`) return;
  try {
    history.replaceState(history.state, '', `#${route}`);
  } catch {
    // 주소를 못 바꿔도 페이지는 잘 바뀌어요
  }
}

function showPage(name) {
  const from = currentPage;
  currentPage = name;
  syncAddress();
  noteSeen();
  movePage(from, name, () => {
    paintPage(name);
    window.scrollTo(0, 0);
    centerStory(name);
    scrollToDiaryFocus();
  });
}

// 화면에 보이는 페이지와 불 들어온 메뉴만 바꿔요
function paintPage(name) {
  document.body.dataset.page = name;  // 홈과 안쪽 페이지는 배치가 달라요 (design.css)
  tabs.forEach((tab) => {
    tab.setAttribute('aria-current', tab.dataset.page === (TAB_OF[name] || name) ? 'true' : 'false');
  });
  pages.forEach((page) => {
    page.classList.toggle('is-active', page.id === `page-${name}`);
  });
  if (name === 'photos') layoutGallery();  // 숨어 있을 때는 너비를 몰라서, 열릴 때 칸을 맞춰요
}

// 휴대폰처럼 스토리 줄이 옆으로 넘칠 때: 불 들어온 동그라미가 가운데 오게 옆으로만 밀어요
function centerStory(name) {
  const nav = document.querySelector('.tabs');
  const story = document.querySelector(`.story[data-story="${TAB_OF[name] || name}"]`);
  if (nav && story && nav.scrollWidth > nav.clientWidth) {
    const navBox = nav.getBoundingClientRect();
    const box = story.getBoundingClientRect();
    nav.scrollTo({ left: nav.scrollLeft + box.left - navBox.left - (nav.clientWidth - box.width) / 2, behavior: 'smooth' });
  }
}

// 주소(#board/abc)를 읽어서 어느 페이지의 무엇을 볼지 정해요. 페이지 이름을 돌려줘요 (모르는 주소면 null)
function readRoute() {
  let name = '';
  let key = '';
  try {
    [name = '', key = ''] = decodeURIComponent(location.hash.slice(1)).split('/');
  } catch {
    return null;
  }
  const page = PAGE_OF[name.toLowerCase()] || name;
  if (!page || !document.getElementById(`page-${page}`)) return null;
  if (page === 'board') {
    if (key) boardView = { mode: 'read', id: key };
    else if (boardView.mode === 'read') boardView = { mode: 'list' };
  }
  if (page === 'photos') photoView = key ? (findPhoto(key)?.id ?? null) : null;
  if (page === 'diary') diaryFocus = key && state.diary.some((d) => d.id === key) ? key : null;
  return page;
}

// 주소로 연 일기를 화면에 보이게
function scrollToDiaryFocus() {
  if (!diaryFocus) return;
  const entry = document.querySelector(`.diary-entry[data-id="${CSS.escape(diaryFocus)}"]`);
  entry?.scrollIntoView({ block: 'nearest' });
}

// 글 제목·사진을 누르거나, 뒤로 가기를 누르거나, 주소를 직접 바꾸면 여기로 와요
window.addEventListener('hashchange', (event) => {
  const page = readRoute();
  if (!page) return;
  if (introOpen) closeIntro();
  // 목록에서 글·사진을 열었으면 표시해 둬요 → "← 목록"이 뒤로 가기처럼 돌아가요
  const from = new URL(event.oldURL).hash.slice(1);
  if (location.hash.includes('/') && from === (ADDRESS[page] || page)) {
    try { history.replaceState({ fromList: true }, ''); } catch { /* 괜찮아요 */ }
  }
  if (page === 'board') renderBoard();
  if (page === 'photos') renderGallery();
  if (page === 'diary') renderDiary();
  showPage(page);
  scrollToDiaryFocus();
});

// "← 목록": 목록에서 열었으면 뒤로 가기, 공유 주소로 바로 왔으면 목록을 새로 보여 줘요
function backToList(reset) {
  if (history.state && history.state.fromList) {
    history.back();
    return;
  }
  reset();
}

// 다른 페이지로 가는 진짜 링크 (새 탭으로 열기·주소 복사도 돼요)
function routeLink(route, className, text) {
  const a = el('a', className, text);
  a.href = `#${route}`;
  return a;
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    // 탭을 누르면 글·사진 하나 보기에서 목록으로 돌아가요
    const page = tab.dataset.page;
    if (page === 'board' && boardView.mode === 'read') {
      boardView = { mode: 'list' };
      renderBoard();
    }
    if (page === 'photos' && photoView) {
      photoView = null;
      renderGallery();
    }
    if (page === 'diary' && diaryFocus) {
      diaryFocus = null;
      renderDiary();
    }
    showPage(page);
  });
});

/* 메뉴 스토리 동그라미: 사진이 있으면 사진, 없으면 번개 표시.
   꾸미기 모드에서는 + (사진 올리기 · 바꾸기) 와 × (사진 지우기) 단추가 붙어요. */
async function storyUpload(page, file) {
  ownerMessage('사진 올리는 중…', { stay: true });
  let id;
  try {
    id = await uploadSmall(file, 240, true);  // 동그라미는 작아서 240px 이면 충분해요 (투명한 배경도 그대로)
  } catch (error) {
    ownerMessage(error.message, { stay: true });
    return;
  }
  const old = state.stories[page];
  state.stories[page] = id;
  if (await saveNow('stories')) {
    if (old) Store.removePhoto(old);
  } else {
    state.stories[page] = old;
    Store.removePhoto(id);
  }
  renderStories();
}

async function storyRemove(page) {
  const old = state.stories[page];
  if (!old) return;
  state.stories[page] = null;
  if (await saveNow('stories')) Store.removePhoto(old);
  else state.stories[page] = old;
  renderStories();
}

function renderStories() {
  if (!state.stories || typeof state.stories !== 'object') state.stories = structuredClone(DEFAULTS.stories);
  document.querySelectorAll('.story').forEach((story) => {
    const page = story.dataset.story;
    const id = typeof state.stories[page] === 'string' && state.stories[page] ? state.stories[page] : null;
    const pic = story.querySelector('.story-pic');
    if (id) {
      if (pic.dataset.id !== id) {
        const img = el('img');
        img.alt = '';
        img.draggable = false;
        Store.photoURL(id).then((url) => { img.src = url; });
        pic.replaceChildren(img);
      }
    } else {
      pic.replaceChildren(el('span', 'story-bolt'));
    }
    pic.dataset.id = id || '';

    story.querySelectorAll('.story-add, .story-del, .story-file').forEach((b) => b.remove());
    if (!editing || !canWrite()) return;

    const label = story.querySelector('.story-label').textContent;
    const fileInput = el('input', 'story-file');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.hidden = true;
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      fileInput.value = '';
      if (file) storyUpload(page, file);
    });
    const add = button('+', 'story-add', () => fileInput.click());
    add.setAttribute('aria-label', `${label} 동그라미 사진 ${id ? '바꾸기' : '올리기'}`);
    add.title = id ? '사진 바꾸기' : '사진 올리기';
    story.append(fileInput, add);
    if (id) {
      const del = confirmButton('×', 'story-del', '정말?', () => storyRemove(page));
      del.setAttribute('aria-label', `${label} 동그라미 사진 지우기`);
      del.title = '사진 지우기';
      story.append(del);
    }
  });
}


/* ---------- 4. 주인 로그인 · 꾸미기 모드 ----------
   로그인만 하면: 새 일기·글쓰기·사진 올리기 버튼, 글마다 수정·삭제 버튼이 보여요 (네이버 블로그처럼).
   "✎ 꾸미기"를 누르면: 이름·소개글·프로필 항목·BGM·디데이 같은 홈페이지 꾸밈을 고칠 수 있어요.
   로그인 안 한 손님에게는 이런 버튼이 하나도 안 보여요. */

let loadFailed = false;  // 처음에 저장소에서 못 불러왔으면 쓰기를 막아요 (빈 내용으로 덮어쓰지 않게)

// 글을 쓰고 고칠 수 있는지 (주인으로 로그인했고, 내용도 잘 불러왔을 때)
function canWrite() {
  return owner && !loadFailed;
}

function updateOwnerUI() {
  document.body.classList.toggle('owner', owner);
  $('edit-toggle').textContent = !owner ? '✎ 주인 로그인' : editing ? '✎ 꾸미기 끝내기' : '✎ 꾸미기';
  $('owner-links').hidden = !owner;
}

function setOwner(on) {
  const changed = owner !== on;
  owner = on;
  updateOwnerUI();
  renderAll();
  // 로그인·로그아웃하면 방명록 비밀글처럼 주인만 보는 내용이 달라지니 다시 불러와요
  if (changed) reloadPrivateLists();
  if (changed) refreshMember();  // 방명록 쓰기 칸 (주인 / 회원 / 손님)도 다시 맞춰요
  updateTabBadges();
  noteSeen();
}

function setEditing(on) {
  if (!on) flushSaves();
  editing = on;
  document.body.classList.toggle('editing', on);
  $('edit-bar').hidden = !on;
  $('save-status').textContent = '';
  if (on) ownerMessage('');
  updateOwnerUI();
  renderAll();
}

// 다른 사이트가 우리 홈피를 자기 페이지 안(iframe)에 넣어 놓고, 투명하게 덮어서 주인이
// 모르는 사이에 삭제 버튼 같은 걸 누르게 하는 수법(클릭재킹)이 있어요.
// 그래서 다른 페이지 안에 들어 있을 때는 주인 모드를 아예 켜지 않아요.
const FRAMED = (() => {
  try { return window.top !== window.self; } catch { return true; }
})();

$('edit-toggle').addEventListener('click', async () => {
  if (FRAMED) {
    showNotice('다른 사이트 안에서는 주인 로그인을 할 수 없어요. 주소창에 rastabannest.cloud 를 직접 열어 주세요.');
    return;
  }
  if (loadFailed) {
    showNotice('인터넷 저장소에 연결되지 않아서 지금은 고칠 수 없어요. 새로고침해 주세요.');
    return;
  }
  if (!owner) {
    if (await Store.isOwner()) becomeOwner();  // 이미 로그인돼 있던 경우
    else openLogin();
    return;
  }
  setEditing(!editing);
});

$('edit-done').addEventListener('click', () => setEditing(false));

// 로그아웃: 쓰던 글이 있으면 한 번은 멈추고 알려 줘요. 한 번 더 누르면 그냥 나가요.
let logoutArmed = false;

async function logout() {
  const hasDraft = diaryEditId !== null || boardView.mode === 'write';
  if (hasDraft && !logoutArmed) {
    logoutArmed = true;
    ownerMessage('쓰던 글이 아직 올라가지 않았어요. 한 번 더 누르면 올리지 않고 로그아웃해요.', { stay: true });
    setTimeout(() => { logoutArmed = false; }, 4000);
    return;
  }
  logoutArmed = false;

  await flushSaves();
  // 이미 보내는 중인 저장이 끝날 때까지 잠깐 기다려요 (최대 5초)
  for (let i = 0; i < 50 && savesInFlight > 0; i += 1) await new Promise((r) => setTimeout(r, 100));

  diaryEditId = null;
  if (boardView.mode === 'write') boardView = { mode: 'list' };
  catManagerOpen = false;
  editing = false;
  document.body.classList.remove('editing');
  $('edit-bar').hidden = true;
  await Store.signOut();
  setOwner(false);
  ownerMessage('');
}

$('logout').addEventListener('click', logout);
$('foot-logout').addEventListener('click', logout);

// 주인 로그인 창
//   1단계 이메일·비밀번호 → (인증 앱을 등록해 뒀으면) 2단계 인증 앱 숫자 6자리
const loginDialog = $('login');
let loginStep = 'password';  // 'password' | 'code'
let loginDone = false;       // 로그인까지 다 끝났는지 (창을 닫을 때 반쯤 된 로그인을 지울지 정해요)

function showLoginStep(step) {
  loginStep = step;
  const pw = step === 'password';
  $('login-pw-step').hidden = !pw;
  $('login-email').disabled = !pw;
  $('login-password').disabled = !pw;
  $('login-code-step').hidden = pw;
  $('login-code').disabled = pw;
  $('login-code').required = !pw;
  $('login-code').value = '';
  $('login-submit').textContent = pw ? '로그인' : '확인';
  (pw ? $('login-email') : $('login-code')).focus();
}

async function openLogin() {
  loginDone = false;
  $('login-msg').textContent = '';
  loginDialog.showModal();
  // 비밀번호까지는 해 둔 로그인이 남아 있으면 바로 숫자 칸으로 가요
  if (await Store.needsCode()) {
    showLoginStep('code');
    $('login-msg').textContent = '휴대폰 인증 앱에 보이는 숫자 6자리를 넣어 주세요.';
  } else {
    showLoginStep('password');
  }
}

$('login-cancel').addEventListener('click', () => loginDialog.close());

// 숫자를 넣다가 창을 닫으면, 비밀번호까지만 된 로그인은 이 브라우저에서 지워요
loginDialog.addEventListener('close', () => {
  if (!loginDone && loginStep === 'code') Store.cancelSignIn().then(refreshMember);
  $('login-form').reset();
});

// 주인 모드로 바꾸기. 그 전에, 화면에 있는 내용이 저장소와 같은지 봐요.
// (손님일 때 받은 내용은 조금 늦은 사본일 수 있어요. 그걸 고쳐서 저장하면 새 내용이 덮여요)
async function becomeOwner(message = '') {
  if (!(await Store.isCurrent())) {
    ownerMessage('새로 바뀐 내용이 있어서 다시 불러오고 있어요…');
    location.reload();  // 로그인은 남아 있어서, 다시 열리면 바로 주인 모드예요
    return;
  }
  setOwner(true);
  if (message) ownerMessage(message);
}

function loginSucceeded() {
  loginDone = true;
  loginDialog.close();
  becomeOwner('주인으로 로그인했어요 ♥ 이제 글쓰기 버튼이 보여요');
}

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = $('login-submit');
  if (submit.disabled) return;
  submit.disabled = true;
  $('login-msg').textContent = '확인하는 중…';

  if (loginStep === 'code') {
    const result = await Store.verifyLoginCode($('login-code').value.trim());
    submit.disabled = false;
    if (result.ok) { loginSucceeded(); return; }
    if (result.retry) {
      $('login-msg').textContent = result.message;
      $('login-code').select();
      return;
    }
    showLoginStep('password');
    $('login-msg').textContent = result.message;
    return;
  }

  const result = await withCaptcha(
    (token) => Store.signIn(form.elements.email.value.trim(), form.elements.password.value, token),
    $('login-captcha'), $('login-msg'),
  );
  submit.disabled = false;
  if (result.needCode) {
    form.elements.password.value = '';
    showLoginStep('code');
    $('login-msg').textContent = '비밀번호가 맞아요. 이제 휴대폰 인증 앱에 보이는 숫자 6자리를 넣어 주세요.';
    return;
  }
  if (!result.ok) {
    $('login-msg').textContent = result.message;
    refreshMember();  // 회원으로 로그인돼 있었다면 로그인이 풀렸을 수 있어요
    return;
  }
  loginSucceeded();
});


/* ---------- 2단계 인증 등록 창 (꾸미기 띠의 "2단계 인증") ----------
   휴대폰 인증 앱(Google Authenticator 같은 것)으로 QR을 찍어 등록해 두면,
   다음 로그인부터는 비밀번호 다음에 인증 앱 숫자 6자리까지 넣어야 주인이 돼요.
   한 번 로그인한 브라우저는 로그아웃하기 전까지 다시 묻지 않아요. */
const mfaDialog = $('mfa');
let mfaPending = null;  // 등록하다 만 인증 앱 id (창을 닫으면 지워요)

function mfaNote(text) {
  return el('p', 'mfa-note', text);
}

function mfaActions(...buttons) {
  const row = el('div', 'form-actions');
  row.append(...buttons);
  return row;
}

const closeMfaButton = () => button('닫기', 'mini-btn', () => mfaDialog.close());

async function renderMfa() {
  const body = $('mfa-body');
  body.replaceChildren(mfaNote('확인하는 중…'));
  let status;
  try {
    status = await Store.mfaStatus();
  } catch {
    body.replaceChildren(mfaNote('불러오지 못했어요. 잠시 뒤에 다시 해 주세요.'), mfaActions(closeMfaButton()));
    return;
  }

  if (status.on) {
    const msg = el('p', 'login-msg');
    const off = confirmButton('인증 앱 끄기', 'mini-btn danger', '정말 끄기?', async () => {
      if (await Store.turnOffMfa()) {
        ownerMessage('2단계 인증을 껐어요. 다음 로그인부터는 비밀번호만 넣어요.');
        renderMfa();
      } else {
        msg.textContent = '끄지 못했어요. 로그아웃한 뒤 인증 앱 숫자까지 넣고 다시 로그인해서 해 주세요.';
      }
    });
    body.replaceChildren(
      el('p', 'mfa-state is-on', '✓ 켜져 있어요'),
      mfaNote('로그인할 때 비밀번호 다음에 휴대폰 인증 앱의 숫자 6자리를 넣어요. 한 번 로그인한 브라우저는 로그아웃하기 전까지 다시 묻지 않아요.'),
      mfaNote('휴대폰을 바꿀 때는 여기서 끈 다음, 새 휴대폰으로 다시 켜요.'),
      msg,
      mfaActions(off, closeMfaButton()),
    );
    return;
  }

  const start = button('인증 앱 등록하기', 'btn', async () => {
    start.disabled = true;
    try {
      renderMfaSetup(await Store.startMfaSetup());
    } catch {
      start.disabled = false;
      msg.textContent = '등록을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.';
    }
  });
  const msg = el('p', 'login-msg');
  body.replaceChildren(
    el('p', 'mfa-state', '꺼져 있어요'),
    mfaNote('켜 두면 비밀번호가 새어 나가도, 휴대폰이 없는 사람은 주인으로 들어올 수 없어요.'),
    mfaNote('먼저 휴대폰에 인증 앱(Google Authenticator, Microsoft Authenticator 같은 것)을 깔아 두세요.'),
    msg,
    mfaActions(closeMfaButton(), start),
  );
}

function renderMfaSetup({ factorId, qr, secret }) {
  mfaPending = factorId;
  const body = $('mfa-body');

  // Supabase가 만든 QR 그림 (data: 주소라 바깥에 아무것도 보내지 않아요)
  // 그림 글자 속 #, % 같은 게 주소를 끊지 않게 한 번 더 감싸요
  const qrImg = el('img', 'mfa-qr');
  const SVG_HEAD = 'data:image/svg+xml;utf-8,';
  qrImg.src = String(qr).startsWith(SVG_HEAD)
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(String(qr).slice(SVG_HEAD.length))}`
    : String(qr);
  qrImg.alt = '인증 앱으로 찍을 QR 코드';

  const key = el('code', 'mfa-secret', secret.replace(/(.{4})/g, '$1 ').trim());
  const copy = button('복사', 'mini-btn', async () => {
    try {
      await navigator.clipboard.writeText(secret);
      copy.textContent = '복사했어요';
    } catch {
      copy.textContent = '복사 못 했어요';
    }
  });
  const keyRow = el('div', 'mfa-key');
  keyRow.append(key, copy);

  const form = el('form', 'mfa-form');
  const code = el('input', 'edit-input code-input');
  code.type = 'text';
  code.inputMode = 'numeric';
  code.autocomplete = 'one-time-code';
  code.pattern = '[0-9]{6}';
  code.maxLength = 6;
  code.required = true;
  code.placeholder = '000000';
  code.setAttribute('aria-label', '인증 앱 숫자 6자리');
  const msg = el('p', 'login-msg');
  msg.setAttribute('aria-live', 'polite');
  const done = el('button', 'btn', '등록 끝내기');
  done.type = 'submit';
  form.append(code, msg, mfaActions(button('그만두기', 'mini-btn', () => mfaDialog.close()), done));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (done.disabled) return;
    done.disabled = true;
    msg.textContent = '확인하는 중…';
    const result = await Store.finishMfaSetup(factorId, code.value.trim());
    done.disabled = false;
    if (!result.ok) {
      msg.textContent = result.message;
      code.select();
      return;
    }
    mfaPending = null;
    ownerMessage('2단계 인증을 켰어요 ♥ 다음 로그인부터는 인증 앱 숫자도 넣어요');
    renderMfa();
  });

  body.replaceChildren(
    mfaNote('1. 휴대폰 인증 앱에서 [+] → QR 코드 스캔으로 아래 그림을 찍어요.'),
    qrImg,
    mfaNote('QR을 못 찍으면 [설정 키 입력]에 이 키를 넣어요. 이 키는 비밀번호처럼 남에게 보여 주지 마세요.'),
    keyRow,
    mfaNote('2. 인증 앱에 생긴 Rastabannest 숫자 6자리를 넣어요.'),
    form,
  );
  code.focus();
}

mfaDialog.addEventListener('close', () => {
  // 숫자를 확인하기 전에 닫으면, 하다 만 등록은 지워요
  if (mfaPending) Store.cancelMfaSetup(mfaPending);
  mfaPending = null;
  $('mfa-body').replaceChildren();
});

$('mfa-open').addEventListener('click', () => {
  mfaDialog.showModal();
  renderMfa();
});


/* ---------- 백업 받기 (꾸미기 띠의 "백업 받기") ----------
   글·방명록(비밀글 포함)·댓글·열린 타임캡슐·사진을 ZIP 파일 하나로 내 컴퓨터에 저장해요.
   누가 홈피를 망가뜨려도, 이 파일이 있으면 되살릴 수 있어요.
   (바깥 도구 없이 직접 ZIP을 만들어요. 사진은 이미 압축돼 있어서 그대로 담아요) */
const Zip = (() => {
  const enc = new TextEncoder();
  let table = null;
  function crc32(bytes) {
    if (!table) {
      table = new Uint32Array(256);
      for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
      }
    }
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  function dosTime(d) {
    return {
      time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
      date: ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    };
  }

  // files: [{ name, bytes: Uint8Array, date? }] → ZIP Blob
  function build(files) {
    const parts = [];
    const central = [];
    let offset = 0;
    for (const file of files) {
      const name = enc.encode(file.name);
      const { time, date } = dosTime(file.date || new Date());
      const crc = crc32(file.bytes);
      const size = file.bytes.length;
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);         // 풀 때 필요한 버전
      local.setUint16(6, 0x0800, true);     // 파일 이름은 UTF-8 (한글 이름 OK)
      local.setUint16(8, 0, true);          // 압축 안 함
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, name.length, true);
      parts.push(local, name, file.bytes);

      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(12, time, true);
      cd.setUint16(14, date, true);
      cd.setUint32(16, crc, true);
      cd.setUint32(20, size, true);
      cd.setUint32(24, size, true);
      cd.setUint16(28, name.length, true);
      cd.setUint32(42, offset, true);
      central.push(cd, name);
      offset += 30 + name.length + size;
      if (offset > 0xfffffff0) throw new Error('너무 커요');
    }
    const cdSize = central.reduce((sum, p) => sum + p.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }

  return { build, text: (s) => enc.encode(s) };
})();

const BACKUP_README = [
  'Rastabannest 백업 파일',
  '',
  'data.json  홈피 내용(site_data), 방명록(비밀글 포함), 댓글, 열린 타임캡슐, 방문자 수, 사진 목록',
  'photos/    사진 창고에 있던 사진 파일 그대로',
  '',
  '· 비밀글 내용과 비밀번호로 잠근 게시판 글(암호문)이 들어 있어요. 남에게 보내거나 인터넷에 올리지 마세요.',
  '· 타임캡슐은 열리기 전에는 주인에게도 내용이 오지 않게 만들어서, 아직 안 열린 편지 내용은 들어 있지 않아요.',
  '· 되살릴 때는 이 파일을 가지고 Claude에게 "백업으로 되살려 줘"라고 하면 돼요.',
  '',
].join('\r\n');

let backupRunning = false;

async function downloadBackup() {
  if (backupRunning || !canWrite()) return;
  backupRunning = true;
  const btn = $('backup-download');
  btn.disabled = true;
  try {
    ownerMessage('백업할 내용을 모으는 중…', { stay: true });
    const data = await Store.backupData();
    const files = [];
    const failed = [];
    let bytes = 0;
    for (let i = 0; i < data.photos.length; i += 1) {
      const photo = data.photos[i];
      ownerMessage(`사진 담는 중… ${i + 1} / ${data.photos.length}`, { stay: true });
      try {
        const blob = await Store.downloadPhoto(photo.name);
        const buf = new Uint8Array(await blob.arrayBuffer());
        bytes += buf.length;
        files.push({ name: `photos/${photo.name}`, bytes: buf, date: photo.createdAt ? new Date(photo.createdAt) : undefined });
      } catch {
        failed.push(photo.name);
      }
    }
    const now = new Date();
    const json = {
      site: 'rastabannest',
      backupVersion: 1,
      createdAt: now.toISOString(),
      ...data,
      capsulesNote: '열리기 전 타임캡슐 내용은 주인에게도 오지 않아서 비어 있어요(null).',
      photoFailures: failed,
    };
    files.unshift(
      { name: 'README.txt', bytes: Zip.text(BACKUP_README), date: now },
      { name: 'data.json', bytes: Zip.text(JSON.stringify(json, null, 2)), date: now },
    );
    const zip = Zip.build(files);
    const stamp = `${todayISO()}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const a = el('a');
    a.href = URL.createObjectURL(zip);
    a.download = `rastabannest-backup-${stamp}.zip`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    const mb = (zip.size / 1048576).toFixed(1);
    ownerMessage(
      failed.length
        ? `백업 파일을 저장했어요 (${mb}MB). 사진 ${failed.length}장은 못 담았어요 — 잠시 뒤에 다시 받아 주세요.`
        : `백업 파일을 저장했어요 ✓ (글 · 방명록 · 댓글 · 사진 ${data.photos.length}장, ${mb}MB)`,
      { stay: true },
    );
  } catch {
    ownerMessage('백업을 만들지 못했어요 ✕ 인터넷 연결을 확인하고 다시 해 주세요.', { stay: true });
  } finally {
    backupRunning = false;
    btn.disabled = false;
  }
}

$('backup-download').addEventListener('click', downloadBackup);

// 화면 맨 위 알림 띠 (연결 문제 같은 것)
function showNotice(message) {
  $('notice').textContent = message;
  $('notice').hidden = !message;
}


/* ---------- 5. 자유롭게 쓰는 글 상자 (왼쪽 소개, 환영 인사, 자기소개 한마디) ---------- */

/* 홈 환영 칸의 큰 글자 (WELCOME)
   꾸미기 모드에서 글자 · 크기 · 굵게 · 기울임 · 윤곽선 · 색을 바꿔요. 바꾸는 대로 바로 보여요. */
const WT_SIZE = { min: 28, max: 140 };
// 보라 조각 위 글자색 (예전 어두운 디자인에서 고른 색은 흰색으로 보여요). 색은 design.css 의 c-이름 과 같아야 해요
const WT_COLORS = [['paper', '흰색', '#ffffff'], ['aqua', '네온', '#6fe4ff'], ['lilac', '연보라', '#dccbff'], ['navy', '군청', '#1a1470']];

function welcomeTitleState() {
  const d = DEFAULTS.welcomeTitle;
  const w = state.welcomeTitle && typeof state.welcomeTitle === 'object' ? state.welcomeTitle : {};
  const size = Number(w.size);
  state.welcomeTitle = {
    text: typeof w.text === 'string' ? w.text : d.text,
    size: Number.isFinite(size) ? Math.min(WT_SIZE.max, Math.max(WT_SIZE.min, Math.round(size))) : d.size,
    bold: typeof w.bold === 'boolean' ? w.bold : d.bold,
    italic: typeof w.italic === 'boolean' ? w.italic : d.italic,
    outline: typeof w.outline === 'boolean' ? w.outline : d.outline,
    color: WT_COLORS.some(([id]) => id === w.color) ? w.color : d.color,
  };
  return state.welcomeTitle;
}

// 큰 글자 모양만 다시 칠해요 (꾸미기 칸은 그대로 두어서 입력 중에 글자가 안 끊겨요)
function paintWelcomeTitle() {
  const w = welcomeTitleState();
  const title = $('welcome-title');
  title.textContent = w.text;
  title.dataset.text = w.text;  // 윤곽선 글자 안을 채우는 움직임이 같은 글자를 써요 (design.css 6번)
  title.style.setProperty('--wt-size', `${w.size}px`);
  title.style.setProperty('--wt-stroke', `${Math.max(1, Math.round((w.size / 46) * 10) / 10)}px`);
  title.classList.toggle('is-light', !w.bold);
  title.classList.toggle('is-italic', w.italic);
  title.classList.toggle('is-fill', !w.outline);
  WT_COLORS.forEach(([id]) => title.classList.toggle(`c-${id}`, w.color === id));
}

function renderWelcomeTitle() {
  paintWelcomeTitle();
  const tools = $('welcome-tools');
  tools.replaceChildren();
  tools.hidden = !(editing && canWrite());
  if (tools.hidden) return;

  const w = state.welcomeTitle;
  const row = (label, ...items) => {
    const r = el('div', 'wt-row');
    r.append(el('span', 'wt-label', label), ...items);
    return r;
  };

  // 글자
  const text = textInput(w.text, '큰 글자', (value) => {
    state.welcomeTitle.text = value;
    paintWelcomeTitle();
    saveLater('welcomeTitle');
  });
  text.maxLength = 40;

  // 크기
  const size = el('input', 'wt-size');
  size.type = 'range';
  size.min = WT_SIZE.min;
  size.max = WT_SIZE.max;
  size.step = 2;
  size.value = w.size;
  size.setAttribute('aria-label', '글자 크기');
  const sizeNum = el('span', 'wt-size-num', `${w.size}px`);
  size.addEventListener('input', () => {
    state.welcomeTitle.size = Number(size.value);
    sizeNum.textContent = `${size.value}px`;
    paintWelcomeTitle();
    saveLater('welcomeTitle');
  });

  // 굵게 · 기울임 · 윤곽선 (누를 때마다 켜고 꺼요)
  const toggle = (label, prop) => {
    const b = button(label, 'mini-btn', () => {
      state.welcomeTitle[prop] = !state.welcomeTitle[prop];
      b.setAttribute('aria-pressed', String(state.welcomeTitle[prop]));
      paintWelcomeTitle();
      saveNow('welcomeTitle');
    });
    b.setAttribute('aria-pressed', String(w[prop]));
    return b;
  };

  // 색
  const swatches = WT_COLORS.map(([id, name, hex]) => {
    const b = button('', 'wt-swatch', () => {
      state.welcomeTitle.color = id;
      swatches.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paintWelcomeTitle();
      saveNow('welcomeTitle');
    });
    b.style.background = hex;
    b.title = name;
    b.setAttribute('aria-label', `${name}`);
    b.setAttribute('aria-pressed', String(w.color === id));
    return b;
  });

  tools.append(
    row('글자', text),
    row('크기', size, sizeNum),
    row('모양', toggle('굵게', 'bold'), toggle('기울임', 'italic'), toggle('윤곽선', 'outline')),
    row('색', ...swatches),
  );
}

function renderFreeText(boxId, key, placeholder) {
  const box = $(boxId);
  box.replaceChildren();
  if (editing) {
    const rows = Math.max(3, state[key].split('\n').length + 1);
    box.append(textArea(state[key], placeholder, (value) => {
      state[key] = value;
      saveLater(key);
    }, rows));
  } else {
    box.textContent = state[key];
  }
}

// 한 줄짜리 글 (이름, 이름 아래 한 줄, 오늘의 기분)
function renderInlineText(boxId, key, placeholder, maxLength = 30) {
  const box = $(boxId);
  box.replaceChildren();
  if (editing) {
    const input = textInput(state[key], placeholder, (value) => {
      state[key] = value;
      saveLater(key);
    });
    input.classList.add('inline-input');
    input.maxLength = maxLength;
    box.append(input);
  } else {
    box.textContent = state[key];
  }
}

// 제목 아래 바로가기 (+ 방명록 남기기, + 사진첩 구경)
document.querySelectorAll('[data-go]').forEach((link) => {
  link.addEventListener('click', () => {
    showPage(link.dataset.go);
    if (link.dataset.go === 'guestbook' && !$('gb-form').hidden) (member ? $('gb-message') : $('gb-writer')).focus();
  });
});


/* ---------- 6. 항목 목록 (프로필 항목, 요즘 나는) ----------
   편집 모드에서 항목 이름과 내용을 고치고, 순서를 바꾸고, 지우고, 추가할 수 있어요. */

function renderRows(boxId, key, style) {
  const box = $(boxId);
  const rows = state[key];
  box.replaceChildren();

  if (!editing) {
    if (rows.length === 0) {
      box.append(el('p', 'empty', '아직 적은 내용이 없어요'));
      return;
    }
    if (style === 'table') {
      const table = el('table', 'qa');
      rows.forEach((row) => {
        const tr = el('tr');
        tr.append(el('th', '', row.label), el('td', '', row.value || '-'));
        table.append(tr);
      });
      box.append(table);
    } else {
      const ul = el('ul', 'now');
      rows.forEach((row) => {
        const li = el('li');
        li.append(el('span', 'label', row.label), document.createTextNode(row.value || '-'));
        ul.append(li);
      });
      box.append(ul);
    }
    return;
  }

  const rerender = () => renderRows(boxId, key, style);
  const list = el('div', 'row-editor');

  rows.forEach((row, index) => {
    const line = el('div', 'row-edit');

    const label = textInput(row.label, '항목 이름', (value) => {
      row.label = value;
      saveLater(key);
    });
    label.classList.add('row-label');

    const value = textInput(row.value, '내용', (text) => {
      row.value = text;
      saveLater(key);
    });
    value.classList.add('row-value');

    const up = button('▲', 'mini-btn', () => {
      if (moveItem(rows, index, -1)) { saveNow(key); rerender(); }
    });
    up.disabled = index === 0;
    up.setAttribute('aria-label', '위로 올리기');

    const down = button('▼', 'mini-btn', () => {
      if (moveItem(rows, index, 1)) { saveNow(key); rerender(); }
    });
    down.disabled = index === rows.length - 1;
    down.setAttribute('aria-label', '아래로 내리기');

    const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
      rows.splice(rows.indexOf(row), 1);
      saveNow(key);
      rerender();
    });

    line.append(label, value, up, down, del);
    list.append(line);
  });

  const add = button('+ 항목 추가', 'mini-btn add', () => {
    rows.push({ id: uid(), label: '', value: '' });
    saveNow(key);
    rerender();
    box.querySelector('.row-edit:last-child .row-label')?.focus();
  });

  box.append(list, add);
}


/* ---------- 7. 사진 줄이기 ----------
   사진첩: 가로세로 크기는 그대로 두고 WebP로 바꿔서 저장하고, 목록에 띄울 작은 미리보기를 따로 만들어요.
           (목록은 미리보기로 빠르게, 누르면 원래 크기로 크게)
   프로필 사진·앨범 표지: 작게 보이는 자리라 알맞은 크기로 줄여서 저장해요. */

const MAX_PHOTO_MB = 50;  // 사진 한 장 최대 크기

// 어느 브라우저에서나 보이는 사진 형식. 이 밖의 형식(HEIC 등)은 크기는 그대로 두고 바꿔서 올려요.
const WEB_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'image/bmp'];

// keepAlpha: 투명한 배경을 살려요 (클리커 그림처럼 배경 없는 PNG용)
async function shrinkImage(file, maxSize = 1600, quality = 0.85, keepAlpha = false) {
  if (!file.type.startsWith('image/')) throw new Error('사진 파일이 아니에요');

  // 움직이는 GIF는 줄이면 멈춰 버려서 그대로 올려요
  if (file.type === 'image/gif') {
    if (file.size > 10 * 1024 * 1024) throw new Error('GIF가 너무 커요');
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const ctx = canvas.getContext('2d');
  if (!keepAlpha) {
    ctx.fillStyle = '#fff';  // 투명한 부분은 흰색으로
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  // 같은 화질이면 JPG·PNG보다 가벼운 WebP로 만들어요
  // (WebP를 못 만드는 브라우저(사파리)는 저절로 PNG가 돼요. 투명을 안 살려도 되면 더 가벼운 JPG로 다시 만들어요)
  const make = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await make('image/webp');
  if (blob?.type !== 'image/webp' && !keepAlpha) blob = await make('image/jpeg');
  if (!blob) throw new Error('사진을 바꾸지 못했어요');
  return blob;
}

/* 사진첩 사진을 WebP로 바꿔요. 가로세로 크기와 투명한 배경은 그대로예요.
   · 화질: 0.92는 눈으로 구별이 안 되면서 용량이 5분의 1쯤 돼요. 1로 바꾸면 화질이 똑같지만 용량은 조금만 줄어요
   · GIF · WebP · AVIF 와 움직이는 PNG는 그대로 둬요 (바꾸면 멈추거나 다시 나빠져요)
   · 바꿔도 10% 넘게 줄지 않거나 바꿀 수 없으면 원래 사진을 그대로 써요 */
const PHOTO_QUALITY = 0.92;

async function toWebp(file) {
  if (!WEB_TYPES.includes(file.type)) return shrinkImage(file, Infinity, PHOTO_QUALITY);  // HEIC 등
  if (!['image/jpeg', 'image/png', 'image/bmp'].includes(file.type)) return file;
  if (file.type === 'image/png' && await isMovingPng(file)) return file;
  const made = await shrinkImage(file, Infinity, PHOTO_QUALITY, true).catch(() => null);
  return made?.type === 'image/webp' && made.size < file.size * 0.9 ? made : file;
}

// 움직이는 PNG는 그림이 시작되기(IDAT) 전에 acTL 이라는 표시가 있어요
async function isMovingPng(file) {
  const head = new TextDecoder('latin1').decode(await file.slice(0, 1024 * 1024).arrayBuffer());
  const moving = head.indexOf('acTL');
  const picture = head.indexOf('IDAT');
  return moving > 0 && (picture < 0 || moving < picture);
}

const PHOTO_HELP = '사진을 열지 못했어요. 아이폰의 HEIC 사진이라면 JPG로 바꿔서 올려 주세요.';
const UPLOAD_HELP = '사진을 올리지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';

// 프로필 사진·앨범 표지처럼 "줄여서 한 장" 올리는 경우
async function uploadSmall(file, maxSize, keepAlpha = false) {
  let blob;
  try {
    blob = await shrinkImage(file, maxSize, keepAlpha ? 0.9 : 0.85, keepAlpha);
  } catch {
    throw new Error(PHOTO_HELP);
  }
  try {
    return await Store.addPhoto(blob);
  } catch {
    throw new Error(UPLOAD_HELP);
  }
}


/* ---------- 8. 프로필 사진 ---------- */

async function renderProfilePhoto() {
  const box = $('profile-photo');
  const id = state.profilePhoto;
  const url = id ? await Store.photoURL(id) : '';

  box.replaceChildren();
  if (url) {
    const img = el('img');
    img.src = url;
    img.alt = '프로필 사진';
    box.append(img);
  } else {
    box.textContent = editing ? '사진을 올려 주세요' : '';
  }
  $('profile-photo-remove').hidden = !id;
  showSiteIcon();
  syncSiteIcon();
}

/* ---------- 8-1. 사이트 아이콘 · 링크 미리보기 사진 ----------
   프로필 사진을 정사각형으로 잘라서, 늘 같은 이름의 파일 2개로 저장소에 덮어써요.
     site-icon.png    (192×192)  브라우저 탭 아이콘 · 휴대폰 홈 화면 아이콘
     site-preview.jpg (600×600)  카톡 등에 주소를 붙였을 때 뜨는 미리보기 사진
   index.html 머리말이 이 두 주소를 가리켜요. (카톡은 홈피 코드를 실행하지 않아서 주소가 늘 같아야 해요)
   주인이 로그인해 있을 때 프로필 사진이 바뀌었으면 알아서 새로 만들어요. */
const SITE_ICON = 'site-icon.png';
const SITE_PREVIEW = 'site-preview.jpg';

// 사진 가운데를 정사각형으로 잘라 size×size 이미지 파일로
function squareImage(img, size, type, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';  // 투명한 부분은 하얗게
    ctx.fillRect(0, 0, size, size);
  }
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('이미지를 만들지 못했어요'))), type, quality);
  });
}

let siteIconBusy = false;

async function syncSiteIcon() {
  const id = state.profilePhoto || null;
  if (!canWrite() || siteIconBusy || state.siteIcon === id) return;
  siteIconBusy = true;
  try {
    if (id) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = await Store.photoURL(id);
      await img.decode();
      await Store.putSiteImage(SITE_ICON, await squareImage(img, 192, 'image/png'));
      await Store.putSiteImage(SITE_PREVIEW, await squareImage(img, 600, 'image/jpeg', 0.88));
    } else {
      await Store.removePhoto(SITE_ICON);
      await Store.removePhoto(SITE_PREVIEW);
    }
    state.siteIcon = id;
    await Store.save('siteIcon', id);  // 조용히 저장 (저장 알림 없이)
    showSiteIcon();
  } catch (error) {
    console.warn('사이트 아이콘을 만들지 못했어요:', error);
  } finally {
    siteIconBusy = false;
  }
}

// 탭 아이콘을 지금 프로필 사진에 맞게 (예전 아이콘이 브라우저에 남아 있어도 새것으로 바꿔요)
async function showSiteIcon() {
  let href = '';
  if (state.siteIcon) href = `${await Store.photoURL(SITE_ICON)}?v=${encodeURIComponent(state.siteIcon)}`;
  else if (state.profilePhoto) href = await Store.photoURL(state.profilePhoto);  // 아직 아이콘을 못 만들었으면 프로필 사진 그대로
  if (href && $('site-icon').getAttribute('href') !== href) $('site-icon').href = href;
}

$('profile-photo-btn').addEventListener('click', () => $('profile-photo-input').click());

$('profile-photo-input').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    $('save-status').textContent = '사진 올리는 중…';
    const id = await uploadSmall(file, 800);
    const old = state.profilePhoto;
    state.profilePhoto = id;
    if (await saveNow('profilePhoto') && old) Store.removePhoto(old);
    renderProfilePhoto();
  } catch (error) {
    $('save-status').textContent = error.message;
  }
});

armButton($('profile-photo-remove'), '정말 지울까요?', async () => {
  if (!state.profilePhoto) return;
  const old = state.profilePhoto;
  state.profilePhoto = null;
  if (await saveNow('profilePhoto')) Store.removePhoto(old);
  renderProfilePhoto();
});


/* ---------- 9. 사진첩 ---------- */

/* 썸네일 자리 — 사진첩과 홈에서 사진의 어디를 보여 줄지
   아래 순서로 찾아서 먼저 있는 걸 써요. 원본 사진은 그대로예요.
     1. photo.spot   사진을 올릴 때 찾은 얼굴 (faces.js), 또는 꾸미기 모드의 "자리"에서 직접 고친 자리
     2. PHOTO_SPOTS  얼굴 맞춤을 넣기 전에 올린 사진들의 얼굴
     3. 다 없으면 사진 한가운데
   모양: { r: 가로÷세로, face: 가장 큰 얼굴, all: 여러 명이면 모두 감싸는 네모, at: 직접 고친 자리 }
     · face · all 은 [왼쪽, 위, 너비, 높이], at 은 [가운데 x, 가운데 y, 확대] (모두 사진에 대한 0~1 비율) */
const PHOTO_SPOTS = {
  my4pe2wdzcdy5: { r: 0.878, face: [0.399, 0.3, 0.135, 0.118], all: [0.399, 0.15, 0.28, 0.268] },
  my19pxrnhie0i: { r: 0.737, face: [0.307, 0.057, 0.112, 0.089], all: [0.307, 0.057, 0.416, 0.179] },
  my19pukog5end: { r: 1.729, face: [0.578, 0.176, 0.216, 0.373], all: [0.123, 0.113, 0.671, 0.437] },
  mxrhwigemlwvv: { r: 2, face: [0.539, 0.23, 0.053, 0.141], all: [0.331, 0.23, 0.378, 0.324] },
  mxrhwdqap6lu3: { r: 1.6 },  // 네 명이 멀리 있는 그림이라 얼굴 대신 가운데로
  mxrhwb4b3pirx: { r: 0.9, face: [0.318, 0.208, 0.165, 0.126], all: [0.318, 0.203, 0.365, 0.13] },
  mxrhw76d35b5q: { r: 1.563, face: [0.627, 0.347, 0.089, 0.13], all: [0.627, 0.164, 0.15, 0.314] },
  mxrhw3y8122ol: { r: 1.583, face: [0.668, 0.282, 0.287, 0.65] },
  mxrhvzsbht7vj: { r: 1.546, face: [0.61, 0.329, 0.074, 0.129], all: [0.58, 0.18, 0.104, 0.278] },
  mxrhvubprx0d2: { r: 1.467, face: [0.337, 0.149, 0.091, 0.151], all: [0.337, 0.122, 0.267, 0.179] },
  mxrhveta6aars: { r: 0.84, face: [0.264, 0.693, 0.647, 0.28] },
  mxrhvc1aafcs2: { r: 0.843, face: [0.357, 0.164, 0.259, 0.243], all: [0.357, 0.153, 0.42, 0.253] },
  mxrhv5eq5jegj: { r: 0.812, face: [0.338, 0.178, 0.081, 0.074], all: [0.338, 0.081, 0.352, 0.172] },
  mxrhuxrok7qlw: { r: 0.667, face: [0.487, 0.361, 0.078, 0.057] },
  mxrhipjwtawr7: { r: 0.783, face: [0.416, 0.097, 0.091, 0.067], all: [0.197, 0.097, 0.31, 0.163] },
  mxrhijz1e0l7t: { r: 0.797, face: [0.131, 0.222, 0.279, 0.256], all: [0.131, 0.222, 0.691, 0.436] },
  mxrhig018p8oh: { r: 0.96, face: [0.394, 0.444, 0.071, 0.083] },
  mxrhi6i1fp4fq: { r: 0.647, face: [0.277, 0.204, 0.185, 0.11] },
  mxrhhuz23bovy: { r: 0.84, face: [0.373, 0.19, 0.297, 0.227], all: [0.373, 0.19, 0.494, 0.319] },
  mxrhhr32q17m9: { r: 0.667, face: [0.189, 0.223, 0.212, 0.154], all: [0.189, 0.113, 0.561, 0.264] },
  mxrhhlutynd1a: { r: 1.124, face: [0.457, 0.24, 0.142, 0.142], all: [0.133, 0.121, 0.724, 0.26] },
  mxrhhflhly8pa: { r: 1.429 },
  mxrhh3ewlc6mg: { r: 0.808, face: [0.606, 0.785, 0.081, 0.062] },
  mxrhgvyf6tmje: { r: 0.833, face: [0.522, 0.105, 0.131, 0.111], all: [0.312, 0.105, 0.341, 0.224] },
  mxrhgl1h39hlz: { r: 1.01, face: [0.208, 0.106, 0.209, 0.219], all: [0.13, 0.106, 0.286, 0.396] },
  mxrhg3jh14kn9: { r: 0.642, face: [0.593, 0.1, 0.121, 0.08], all: [0.464, 0.1, 0.39, 0.128] },
  mxrhfvoou53ah: { r: 1.563, face: [0.436, 0.106, 0.082, 0.148], all: [0.113, 0.106, 0.686, 0.256] },
  mxrhflnb207pz: { r: 1.519, face: [0.613, 0.303, 0.183, 0.262], all: [0.238, 0.086, 0.557, 0.479] },
  mxrhf0uqa6vj6: { r: 1.342, face: [0.458, 0.295, 0.038, 0.06] },
  mxq7yvvkwcsop: { r: 1.066, face: [0.498, 0.273, 0.254, 0.315] },
  mxq7xzik6x3u0: { r: 1.351, face: [0.447, 0.203, 0.192, 0.252], all: [0.211, 0.203, 0.686, 0.489] },
  mxq7xqmbr4bqg: { r: 1.685, face: [0.48, 0.091, 0.171, 0.307], all: [0.48, 0.091, 0.473, 0.466] },
  mxq7xb5eu4q5w: { r: 0.8, face: [0.439, 0.191, 0.224, 0.14], all: [0.198, 0.191, 0.61, 0.3] },
  mxq7x41kcgl92: { r: 1.558, face: [0.554, 0.232, 0.215, 0.345], all: [0.241, 0.139, 0.528, 0.437] },
  mxq7v01q29l9l: { r: 2, face: [0.589, 0.183, 0.26, 0.541], all: [0.166, 0.183, 0.683, 0.547] },
  mxq7mk7hdwu6x: { r: 0.937, face: [0.134, 0.562, 0.323, 0.201], all: [0.134, 0.145, 0.738, 0.689] },
};

// 칸의 가로÷세로 (design.css 의 .photo-media · .thumb-frame 과 같아야 해요)
const ALBUM_ASPECT = 4 / 5;  // 사진첩 한 칸. 빈칸을 채우려고 두 칸 너비로 넓힌 사진은 layoutGallery 가 따로 계산해요
const HOME_ASPECT = 3 / 4;   // 홈 RECENT PHOTO
const MAX_ZOOM = 1.8;        // 여러 명을 가운데로 맞출 때 이것보다 더 확대하지는 않아요

const clampTo = (value, min, max) => Math.min(Math.max(value, min), max);
const numbers = (list, n) => Array.isArray(list) && list.length === n && list.every(Number.isFinite);

// 저장된 자리의 모양이 맞는지 (망가진 데이터 대비)
const isSpot = (s) => Boolean(s) && s.r > 0
  && (s.at === undefined || (numbers(s.at, 3) && s.at[2] >= 1))
  && [s.face, s.all].every((box) => box === undefined || numbers(box, 4));

const photoSpot = (photo) => (isSpot(photo.spot) ? photo.spot : PHOTO_SPOTS[photoKey(photo.id)]) || null;

/* 칸 모양에 맞춰 사진의 어디를 보여 줄지 → [가운데 x, 가운데 y, 확대]. 얼굴을 모르면 null
   · 한 명: 확대하지 않아요. 턱이 안 잘리는 만큼 얼굴 위(머리카락)를 넉넉히 보여 줘요.
   · 여러 명: 얼굴들의 한가운데를 맞추고, 가운데로 오게 하려고 조금 확대해요.
   · 한 칸에 다 안 들어가면 가장 큰 얼굴만 맞춰요. */
function aimSpot(spot, aspect) {
  if (spot.at) return spot.at;
  if (!spot.face) return null;
  const W = spot.r;  // 사진 높이를 1로 놓고 계산해요
  const fullW = Math.min(W, aspect);
  const fullH = fullW / aspect;
  const toBox = ([x, y, w, h]) => ({ x: x * W, y, w: w * W, h });
  let box = toBox(spot.all || spot.face);
  if (box.w > fullW || box.h > fullH) box = toBox(spot.face);

  const cx = box.x + box.w / 2;
  let cy = box.y + box.h / 2;
  let zoom = 1;
  if (spot.all) {
    const need = Math.min(1, (2 * Math.min(cx, W - cx)) / fullW, (2 * Math.min(cy, 1 - cy)) / fullH);
    const least = Math.max(1 / MAX_ZOOM, (box.w * 1.5) / fullW, (box.h * 1.5) / fullH);
    zoom = 1 / Math.min(1, Math.max(need, least));
  } else {
    const room = fullH - box.h;
    const above = Math.max(room / 2, Math.min(box.h * 0.7, room - box.h * 0.08));
    cy = box.y - above + fullH / 2;
  }
  return [cx / W, cy, zoom];
}

// 사진에서 실제로 보이는 네모 (사진에 대한 0~1 비율)
function spotWindow(r, [x, y, zoom], aspect) {
  const w = Math.min(1, aspect / r) / zoom;
  const h = Math.min(1, r / aspect) / zoom;
  return { w, h, left: clampTo(x - w / 2, 0, 1 - w), top: clampTo(y - h / 2, 0, 1 - h) };
}

function placeThumb(img, photo, aspect) {
  const spot = photoSpot(photo);
  const aim = spot && aimSpot(spot, aspect);
  img.classList.toggle('is-placed', Boolean(aim));
  img.removeAttribute('style');
  if (!aim) return;  // 얼굴을 모르면 가운데 (style.css)
  const { w, h, left, top } = spotWindow(spot.r, aim, aspect);
  img.style.width = `${100 / w}%`;
  img.style.height = `${100 / h}%`;
  img.style.left = `${(-100 * left) / w}%`;
  img.style.top = `${(-100 * top) / h}%`;
}

// 썸네일 칸: 칸 밖으로 넘친 부분은 안 보여요
function thumbFrame(photo, src, alt, aspect, className = '') {
  const frame = el('span', `thumb-frame ${className}`.trim());
  const img = el('img');
  img.loading = 'lazy';  // 화면에 보일 때쯤 불러와요
  img.src = src;
  img.alt = alt;
  placeThumb(img, photo, aspect);
  frame.append(img);
  return frame;
}

/* 얼굴 찾기: 도구(faces.js)는 주인이 쓸 때만 불러와요. 손님은 안 받아요.
   → { r, face, all } (얼굴이 없으면 { r } 만) / undefined: 도구를 못 불러왔거나 너무 오래 걸려요 */
const FACE_WAIT = 60 * 1000;

async function findFaceSpot(blob) {
  let timer = null;
  try {
    return await Promise.race([
      import('./faces.js').then((faces) => faces.findSpot(blob)),
      new Promise((resolve) => { timer = setTimeout(resolve, FACE_WAIT); }),
    ]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/* 꾸미기 모드: 썸네일 자리 고치기 (사진 카드의 "자리" 단추)
   움직이면 바로 보이고, 잠시 뒤에 저장돼요. 홈의 칸도 같은 자리로 맞춰요. */
function photoSpotEditor(photo, img) {
  const box = el('div', 'spot-editor');
  const status = el('p', 'field-label', '');
  status.setAttribute('role', 'status');
  const ratio = () => photoSpot(photo)?.r || img.naturalWidth / img.naturalHeight || 1;

  const slider = (name, min, max, step) => {
    const input = el('input');
    Object.assign(input, { type: 'range', min, max, step });
    input.addEventListener('input', change);
    input.addEventListener('change', renderRecentPhotos);
    box.append(field(name, input));
    return input;
  };
  const across = slider('좌우', 0, 100, 1);
  const down = slider('위아래', 0, 100, 1);
  const zoom = slider('확대', 1, 3, 0.05);

  // 더 움직일 데가 없는 쪽 막대는 꺼요
  function lockSliders(view) {
    across.disabled = view.w > 0.999;
    down.disabled = view.h > 0.999;
  }
  // 지금 자리를 막대에 옮겨요
  function show() {
    const spot = photoSpot(photo);
    const aim = (spot && aimSpot(spot, ALBUM_ASPECT)) || [0.5, 0.5, 1];
    const view = spotWindow(ratio(), aim, ALBUM_ASPECT);
    lockSliders(view);
    zoom.value = aim[2];
    across.value = view.w < 0.999 ? (view.left / (1 - view.w)) * 100 : 50;
    down.value = view.h < 0.999 ? (view.top / (1 - view.h)) * 100 : 50;
  }
  function change() {
    const r = Math.round(ratio() * 1000) / 1000;
    const size = spotWindow(r, [0.5, 0.5, Number(zoom.value)], ALBUM_ASPECT);
    lockSliders(size);
    const round = (value) => Math.round(value * 1000) / 1000;
    photo.spot = {
      r,
      at: [
        round((1 - size.w) * (across.value / 100) + size.w / 2),
        round((1 - size.h) * (down.value / 100) + size.h / 2),
        Number(zoom.value),
      ],
    };
    placeThumb(img, photo, ALBUM_ASPECT);
    status.textContent = '';
    saveLater('photos');
  }

  const apply = async (text) => {
    placeThumb(img, photo, ALBUM_ASPECT);
    show();
    status.textContent = text;
    await saveNow('photos');
    renderRecentPhotos();
  };
  const find = button('얼굴 찾기', 'mini-btn', async () => {
    find.disabled = true;
    status.textContent = '얼굴을 찾는 중… (처음 한 번은 조금 걸려요)';
    let spot;
    try {
      const { small } = await photoURLs(photo);
      spot = await findFaceSpot(await (await fetch(small)).blob());
    } catch { /* 사진을 못 받아 왔어요 */ }
    find.disabled = false;
    if (spot?.face) {
      photo.spot = spot;
      await apply('얼굴에 맞췄어요.');
    } else {
      status.textContent = spot
        ? '얼굴을 못 찾았어요. 막대를 움직여서 맞춰 주세요.'
        : '얼굴 찾는 도구를 못 불러왔어요. 잠시 뒤에 다시 하거나 막대로 맞춰 주세요.';
    }
  });
  const reset = button('원래대로', 'mini-btn', () => {
    delete photo.spot;
    apply('처음 자리로 돌렸어요.');
  });
  const tools = el('div', 'item-tools');
  tools.append(find, reset);
  box.append(tools, status);

  if (img.complete && img.naturalWidth) show();
  else img.addEventListener('load', show, { once: true });
  return box;
}

/* 사진첩 빈칸 채우기 (2027-01-01 사용자 요청)
   마지막 줄에 빈칸이 남지 않게, 모자란 칸 수만큼 사진을 두 칸 너비로 넓혀요.
     · 가로로 긴 사진부터 골라요 (잘리는 부분이 가장 적게). 사진 순서와 줄 수는 그대로예요
     · 한 줄도 안 되게 적으면 그 장수만큼만 칸을 나눠서 크게 보여 줘요
   꾸미기 모드는 사진을 끌어 옮겨야 해서 모두 같은 크기로 둬요 */
const PHOTO_MIN = 150;         // 사진 한 칸의 가장 좁은 너비 (px)
const PHOTO_MAX_HEIGHT = 520;  // 사진이 한두 장뿐일 때 너무 커지지 않게
let galleryWidth = 0;          // 마지막으로 맞춘 너비

// 사진마다 몇 칸을 쓸지 (1 또는 2). 모든 줄이 딱 차면서 가장 덜 잘리는 방법을 찾아요
function photoSpans(ratios, cols, aspectOf) {
  const cells = Math.ceil(ratios.length / cols) * cols;
  // best: 지금까지 쓴 칸 수 → { 잘린 정도, 고른 칸 수들 }
  let best = new Map([[0, { cost: 0, spans: [] }]]);
  ratios.forEach((r) => {
    const next = new Map();
    best.forEach(({ cost, spans }, used) => {
      [1, 2].forEach((span) => {
        if ((used % cols) + span > cols || used + span > cells) return;  // 줄을 넘어가면 안 돼요
        const aspect = aspectOf(span);
        const lost = 1 - Math.min(aspect / r, r / aspect);
        const total = cost + lost * lost;
        const at = used + span;
        if (!next.has(at) || total < next.get(at).cost) next.set(at, { cost: total, spans: [...spans, span] });
      });
    });
    best = next;
  });
  return best.get(cells)?.spans || ratios.map(() => 1);
}

function layoutGallery() {
  const box = $('gallery');
  const cards = [...box.querySelectorAll(':scope > .photo-card')];
  const width = box.clientWidth;
  if (!width || !cards.length) return;  // 다른 페이지를 보는 중이면 사진첩을 열 때 맞춰요
  galleryWidth = width;
  box.classList.toggle('is-filled', !editing);
  if (editing) {
    box.removeAttribute('style');
    return;
  }

  const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
  const cols = Math.min(cards.length, Math.max(1, Math.floor((width + gap) / (PHOTO_MIN + gap))));
  const cell = (width - gap * (cols - 1)) / cols;
  const height = Math.min(cell / ALBUM_ASPECT, PHOTO_MAX_HEIGHT);
  const aspectOf = (span) => (cell * span + gap * (span - 1)) / height;
  const photos = cards.map((card) => findPhoto(card.dataset.photo));
  const spans = photoSpans(photos.map((photo) => photoSpot(photo)?.r || ALBUM_ASPECT), cols, aspectOf);

  box.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  box.style.setProperty('--photo-h', `${height}px`);
  cards.forEach((card, i) => {
    card.style.gridColumn = spans[i] > 1 ? `span ${spans[i]}` : '';
    placeThumb(card.querySelector('.thumb-frame img'), photos[i], aspectOf(spans[i]));
  });
}

// 창 크기가 바뀌면 칸 수도 달라지니까 다시 맞춰요
new ResizeObserver(() => {
  const width = $('gallery').clientWidth;
  if (width && width !== galleryWidth) layoutGallery();
}).observe($('gallery'));

let galleryRender = 0;  // 사진첩을 여러 번 연달아 그릴 때, 마지막 것만 화면에 남겨요

async function renderGallery() {
  const box = $('gallery');
  const viewBox = $('photo-view');
  const photos = state.photos;
  const token = ++galleryRender;

  // 사진 하나 보기 (…/#album/사진번호) — 꾸미기 모드에서는 목록을 보여 줘요
  if (photoView && !findPhoto(photoView)) photoView = null;
  const viewing = Boolean(photoView) && !editing;
  if (viewing) {
    const view = await makePhotoView(findPhoto(photoView));
    if (token !== galleryRender) return;
    $('page-photos').classList.add('is-viewing');
    viewBox.replaceChildren(view);
    box.replaceChildren();
    if (currentPage === 'photos') syncAddress();
    renderRecentPhotos();
    return;
  }

  // 손님 화면은 한 쪽에 18장씩 (넓은 화면에서 6칸 × 3줄. 꾸미기 모드는 순서를 바꿔야 해서 전부 보여요)
  const range = pageRange('photos', photos.length, editing ? Math.max(1, photos.length) : PER_PAGE.photos);
  const shown = editing ? photos : photos.slice(range.start, range.end);

  const cards = await Promise.all(shown.map(async (photo, index) => {
    const { small } = await photoURLs(photo);
    const caption = photo.caption || formatDay(photo.createdAt);

    const frame = thumbFrame(photo, small, caption, ALBUM_ASPECT, 'photo-media');
    const img = frame.firstChild;

    if (!editing) {
      // 누르면 사진 하나 보기 페이지로 (진짜 링크라 새 탭으로도 열려요)
      const card = routeLink(`${ADDRESS.photos}/${photoKey(photo.id)}`, 'photo-card');
      card.dataset.photo = photo.id;
      const cap = el('span', 'photo-cap', caption);
      const n = commentCount(`photo:${photo.id}`);
      if (n) cap.append(el('span', newCommentsOn(`photo:${photo.id}`) ? 'comment-cnt is-new' : 'comment-cnt', ` [${n}]`));
      if (isFresh(photo.createdAt)) cap.append(freshBadge());
      card.append(frame, cap);
      return card;
    }

    const card = el('div', 'photo-card is-editing');
    card.dataset.index = String(index);
    card.dataset.photo = photo.id;
    img.draggable = false;  // 브라우저 기본 그림 끌기 대신 순서 바꾸기로 끌어요
    const grip = el('span', 'photo-drag');
    grip.title = '끌어서 순서 바꾸기';
    grip.setAttribute('aria-hidden', 'true');
    grip.append(gripIcon());
    const captionInput = textInput(photo.caption, '사진 제목', (value) => {
      photo.caption = value;
      saveLater('photos');
    });

    const tools = el('div', 'item-tools');
    const left = button('◀', 'mini-btn', () => {
      if (moveItem(photos, index, -1)) { saveNow('photos'); renderGallery(); }
    });
    left.disabled = index === 0;
    left.setAttribute('aria-label', '앞으로');

    const right = button('▶', 'mini-btn', () => {
      if (moveItem(photos, index, 1)) { saveNow('photos'); renderGallery(); }
    });
    right.disabled = index === photos.length - 1;
    right.setAttribute('aria-label', '뒤로');

    const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', async () => {
      state.photos = state.photos.filter((p) => p.id !== photo.id);
      if (await saveNow('photos')) {
        new Set([photo.id, photo.web, photo.thumb, photo.mini]).forEach((id) => { if (id) Store.removePhoto(id); });
        forgetComments(`photo:${photo.id}`);
      }
      renderGallery();
      renderNews();
    });

    // 썸네일에 보일 자리 고치기 (누르면 카드 안에 막대가 열려요)
    let spotEditor = null;
    const spot = button('자리', 'mini-btn', () => {
      if (spotEditor) {
        spotEditor.remove();
        spotEditor = null;
      } else {
        spotEditor = photoSpotEditor(photo, img);
        tools.after(spotEditor);
      }
      spot.setAttribute('aria-expanded', String(Boolean(spotEditor)));
    });
    spot.title = '썸네일에 보일 자리 고치기';
    spot.setAttribute('aria-expanded', 'false');

    tools.append(left, right, spot, del);
    card.append(grip, frame, captionInput, tools);
    return card;
  }));

  if (token !== galleryRender) return;
  $('page-photos').classList.remove('is-viewing');
  viewBox.replaceChildren();
  box.replaceChildren(...cards);
  const nav = editing ? null : pager('photos', range, renderGallery, $('page-photos'));
  if (nav) box.append(nav);
  if (photos.length === 0) {
    box.append(el('p', 'empty', canWrite() ? '"+ 사진 올리기"를 눌러 첫 사진을 올려 보세요.' : '아직 사진이 없어요.'));
  }
  layoutGallery();
  renderLightenButton();
  if (currentPage === 'photos') syncAddress();
  renderRecentPhotos();
}

// 끌기 손잡이 그림 (점 여섯 개)
function gripIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 10 16');
  svg.setAttribute('width', '9');
  svg.setAttribute('height', '14');
  for (const x of [2.5, 7.5]) {
    for (const y of [3, 8, 13]) {
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      dot.setAttribute('r', 1.6);
      dot.setAttribute('fill', 'currentColor');
      svg.append(dot);
    }
  }
  return svg;
}

/* 꾸미기 모드 사진첩: 사진을 끌어다 다른 사진 자리에 놓으면 순서가 바뀌어요
   · 마우스는 사진을 그대로 끌고, 휴대폰은 사진 왼쪽 위 손잡이(⠿)를 끌어요 (사진을 문지르면 화면이 넘어가야 하니까)
   · 끄는 동안 사진이 손가락·마우스를 따라오고, 놓일 자리는 파란 테두리로 보여요
   · 목록 위·아래 끝에 가까이 가면 저절로 넘어가요 */
const photoDrag = { on: false };

// 사진첩이 들어 있는 스크롤 칸 (없으면 화면 전체)
function scrollParent(node) {
  for (let p = node.parentElement; p; p = p.parentElement) {
    const y = getComputedStyle(p).overflowY;
    if ((y === 'auto' || y === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement;
}

function photoDragTarget(x, y) {
  const under = document.elementFromPoint(x, y)?.closest('#gallery .photo-card.is-editing');
  if (under && under !== photoDrag.card) return under;
  return null;
}

// 끄는 사진 위치와 놓일 자리를 새로 그려요
function photoDragUpdate() {
  const d = photoDrag;
  // 끄는 사진이 마우스·손가락을 따라와요 (스크롤된 만큼도 더해요)
  // 옆으로는 사진첩 칸 밖으로 안 나가요 (휴대폰 화면이 옆으로 넓어지며 흔들리지 않게)
  const dx = Math.min(Math.max(d.x - d.startX, d.minDx), d.maxDx);
  const dy = d.y - d.startY + (d.scroller.scrollTop - d.startScroll);
  d.card.style.translate = `${dx}px ${dy}px`;
  // 놓일 자리 표시 (사진 위가 아니면 표시가 사라지고, 거기서 놓으면 순서가 그대로예요)
  const target = photoDragTarget(d.x, d.y);
  if (target !== d.target) {
    d.target?.classList.remove('is-drop-target');
    target?.classList.add('is-drop-target');
    d.target = target;
  }
}

// 끄는 동안 계속: 위·아래 끝에 가까우면 저절로 넘겨요
function photoDragFrame() {
  if (!photoDrag.on || !photoDrag.active) return;
  const d = photoDrag;
  const box = d.scroller === document.scrollingElement
    ? { top: 0, bottom: document.documentElement.clientHeight }
    : d.scroller.getBoundingClientRect();
  const edge = 56;
  const before = d.scroller.scrollTop;
  if (d.y < box.top + edge) d.scroller.scrollTop -= Math.ceil((box.top + edge - d.y) / 4);
  else if (d.y > box.bottom - edge) d.scroller.scrollTop += Math.ceil((d.y - (box.bottom - edge)) / 4);
  if (d.scroller.scrollTop !== before) photoDragUpdate();
  requestAnimationFrame(photoDragFrame);
}

function endPhotoDrag(drop) {
  const d = photoDrag;
  if (!d.on) return;
  d.on = false;
  document.body.classList.remove('photo-dragging');
  d.card.classList.remove('is-dragging');
  d.card.style.translate = '';
  d.target?.classList.remove('is-drop-target');
  if (!drop || !d.active || !d.target) return;
  const from = Number(d.card.dataset.index);
  const to = Number(d.target.dataset.index);
  if (from === to || !state.photos[from]) return;
  const [moved] = state.photos.splice(from, 1);
  state.photos.splice(to, 0, moved);
  saveNow('photos');
  renderGallery();
}

$('gallery').addEventListener('pointerdown', (event) => {
  if (!editing || event.button !== 0 || photoDrag.on) return;
  const handle = event.target.closest('.photo-drag, .photo-card.is-editing .photo-media');
  const card = handle?.closest('.photo-card.is-editing');
  if (!card) return;
  event.preventDefault();
  const scroller = scrollParent($('gallery'));
  const cardBox = card.getBoundingClientRect();
  const galleryBox = $('gallery').getBoundingClientRect();
  Object.assign(photoDrag, {
    on: true, active: false, card, target: null, id: event.pointerId,
    minDx: Math.min(0, galleryBox.left - cardBox.left), maxDx: Math.max(0, galleryBox.right - cardBox.right),
    startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY,
    scroller, startScroll: scroller.scrollTop,
  });
});

// 끄는 동안은 사진첩 밖으로 나가도 따라가요
window.addEventListener('pointermove', (event) => {
  const d = photoDrag;
  if (!d.on || event.pointerId !== d.id) return;
  d.x = event.clientX;
  d.y = event.clientY;
  if (!d.active) {
    if (Math.hypot(d.x - d.startX, d.y - d.startY) < 6) return;  // 살짝 누른 건 끌기가 아니에요
    d.active = true;
    d.card.classList.add('is-dragging');
    document.body.classList.add('photo-dragging');
    requestAnimationFrame(photoDragFrame);
  }
  photoDragUpdate();
});

window.addEventListener('pointerup', (event) => {
  if (photoDrag.on && event.pointerId === photoDrag.id) endPhotoDrag(true);
});
window.addEventListener('pointercancel', (event) => {
  if (photoDrag.on && event.pointerId === photoDrag.id) endPhotoDrag(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') endPhotoDrag(false);  // Esc: 끌던 걸 그만둬요
});

// 사진 하나 보기 페이지: 제목·날짜, 큰 사진(누르면 원본), ← 목록 · ◀ 이전 · 다음 ▶ · 공유, 댓글
async function makePhotoView(photo) {
  const index = state.photos.indexOf(photo);
  const { full, small } = await photoURLs(photo);
  const caption = photo.caption || formatDay(photo.createdAt);

  const article = el('article', 'post-view photo-view');
  const head = el('div', 'post-head');
  head.append(el('h3', 'post-view-title', caption), el('span', 'post-date', formatDateTime(photo.createdAt)));

  // 작은 미리보기를 먼저 보여 주고, 원본이 다 불러와지면 바꿔요
  const pic = button('', 'photo-view-pic', () => openLightbox(full, caption, small));
  pic.setAttribute('aria-label', `${caption} 원본 크기로 보기`);
  const img = el('img', 'photo-view-img');
  img.src = small;
  img.alt = caption;
  if (small !== full) {
    const original = new Image();
    original.onload = () => { img.src = full; };
    original.src = full;
  }
  pic.append(img);

  const go = (i) => {
    photoView = state.photos[i].id;
    renderGallery();
    window.scrollTo(0, 0);
  };
  const prev = button('◀ 이전', 'mini-btn', () => go(index - 1));
  prev.disabled = index <= 0;
  const next = button('다음 ▶', 'mini-btn', () => go(index + 1));
  next.disabled = index >= state.photos.length - 1;

  const actions = el('div', 'form-actions');
  actions.append(
    button('← 목록', 'mini-btn', () => backToList(() => {
      photoView = null;
      renderGallery();
    })),
    prev,
    next,
    shareButton(() => ({ title: photo.caption || '사진', route: `${ADDRESS.photos}/${photoKey(photo.id)}` })),
  );

  article.append(head, pic, actions, commentSection(`photo:${photo.id}`, { title: 'COMMENT' }));
  return article;
}

// 원본 주소와 미리보기 주소 (미리보기가 없는 옛 사진은 원본을 같이 써요)
async function photoURLs(photo) {
  const full = await Store.photoURL(photo.web || photo.id);
  const small = photo.thumb ? await Store.photoURL(photo.mini || photo.thumb) : full;
  return { full, small };
}

// 홈: 사진첩 맨 앞의 사진 4장
async function renderRecentPhotos() {
  const box = $('recent-photos');
  const recent = state.photos.slice(0, 4);
  if (recent.length === 0) {
    box.replaceChildren(el('p', 'empty', '아직 사진이 없어요.'));
    return;
  }
  const thumbs = await Promise.all(recent.map(async (photo) => {
    const { small } = await photoURLs(photo);
    const caption = photo.caption || formatDay(photo.createdAt);
    const thumb = routeLink(`${ADDRESS.photos}/${photoKey(photo.id)}`, 'thumb');
    thumb.setAttribute('aria-label', caption);
    thumb.append(thumbFrame(photo, small, caption, HOME_ASPECT));
    return thumb;
  }));
  box.replaceChildren(...thumbs);
}

$('photo-add').addEventListener('click', () => $('photo-input').click());

$('photo-input').addEventListener('change', async (event) => {
  const files = [...event.target.files];
  event.target.value = '';
  if (files.length === 0) return;

  const status = $('photo-status');
  let tooBig = 0;
  let unreadable = 0;
  let failed = 0;
  let faceless = 0;      // 얼굴을 못 찾은 사진
  let faceTool = true;   // 얼굴 찾는 도구를 못 불러오면 이번엔 더 기다리지 않아요
  setPhotoBusy(true);

  for (const [i, file] of files.entries()) {
    status.textContent = `사진 올리는 중… (${i + 1}/${files.length})`;
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      tooBig += 1;
      continue;
    }

    // 1) 미리보기 만들기 — 이때 브라우저가 열 수 있는 사진인지도 확인돼요
    //    (움직이는 GIF는 미리보기도 원본 그대로 써요)
    let original;
    let small;
    try {
      original = await toWebp(file);
      small = file.type === 'image/gif' ? file : await shrinkImage(file, 600);
    } catch {
      unreadable += 1;
      continue;
    }

    // 2) 썸네일에 얼굴이 잘 보이게 얼굴 자리 찾기 (못 찾아도 사진은 그대로 올라가요)
    if (faceTool) status.textContent = `얼굴 찾는 중… (${i + 1}/${files.length}) 처음 한 번은 조금 걸려요`;
    const spot = faceTool ? await findFaceSpot(small) : undefined;
    if (spot === undefined) faceTool = false;
    status.textContent = `사진 올리는 중… (${i + 1}/${files.length})`;

    // 3) 인터넷 저장소에 큰 사진과 미리보기 올리기
    try {
      const id = await Store.addPhoto(original);  // 가로세로는 원래 크기 그대로
      const thumb = small === original ? null : await Store.addPhoto(small);
      const photo = { id, thumb, caption: '', createdAt: new Date().toISOString() };
      if (spot) photo.spot = spot;
      state.photos.unshift(photo);
      if (spot && !spot.face) faceless += 1;
      if (!(await saveNow('photos'))) throw new Error('목록 저장 실패');
    } catch {
      failed += 1;
    }
  }

  const done = files.length - tooBig - unreadable - failed;
  const notes = [`${done}장 올렸어요.`];
  if (tooBig) notes.push(`${tooBig}장은 ${MAX_PHOTO_MB}MB보다 커서 못 올렸어요.`);
  if (unreadable) notes.push(`${unreadable}장은 ${PHOTO_HELP}`);
  if (failed) notes.push(`${failed}장은 ${UPLOAD_HELP}`);
  if (faceless) notes.push(`${faceless}장은 얼굴을 못 찾았어요. 꾸미기 모드에서 사진의 "자리"를 눌러 맞출 수 있어요.`);
  if (!faceTool && done) notes.push('얼굴 찾는 도구를 못 불러와서, 못 맞춘 사진은 가운데 기준으로 보여요. 꾸미기 모드의 "자리"에서 맞출 수 있어요.');
  status.textContent = notes.join(' ');
  setPhotoBusy(false);
  renderGallery();
  renderNews();
});

// 사진을 올리거나 바꾸는 중에는 두 단추를 같이 잠가요 (동시에 하면 목록이 서로 덮여요)
function setPhotoBusy(on) {
  $('photo-add').disabled = on;
  $('photo-lighten').disabled = on;
}

/* 옛 사진 가볍게 하기 (꾸미기 모드에서만 보여요)
   WebP로 저장하기 전에 올린 PNG·JPG를 한 장씩 WebP로 만들어요. 큰 사진은 photo.web, 미리보기는 photo.mini 에 적어 둬요.
   · 원래 파일은 저장소에 그대로 남겨요 (손님은 안 받아요). photo.web · photo.mini 를 지우면 예전으로 돌아가요
   · photo.id 는 댓글과 주소에 쓰여서 바꾸지 않아요
   · 중간에 창을 닫아도 괜찮아요. 다시 누르면 남은 사진만 이어서 해요 */
const OLD_KIND = /\.(png|jpe?g|bmp)$/i;
const needsWeb = (p) => !p.web && OLD_KIND.test(p.id);
const needsMini = (p) => Boolean(p.thumb) && !p.mini && OLD_KIND.test(p.thumb);
const heavyPhotos = () => state.photos.filter((p) => needsWeb(p) || needsMini(p));

function renderLightenButton() {
  const old = heavyPhotos().length;
  $('photo-lighten').hidden = old === 0;
  $('photo-lighten').textContent = `옛 사진 ${old}장 가볍게 하기`;
}

$('photo-lighten').addEventListener('click', async () => {
  const status = $('photo-status');
  const finish = (text) => {
    status.textContent = text;
    setPhotoBusy(false);
    renderGallery();
  };
  if (!document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp')) {
    finish('이 브라우저는 WebP를 만들지 못해요. 크롬이나 엣지에서 눌러 주세요.');
    return;
  }

  setPhotoBusy(true);
  const list = heavyPhotos();
  let waiting = [];  // 바꿨지만 아직 목록에 저장하지 않은 사진
  let done = 0;
  let failed = 0;
  let before = 0;
  let after = 0;
  // 열 장마다 한 번씩 저장해요 (한 장마다 저장하면 변경 기록이 이걸로 가득 차요)
  const keep = async () => {
    if (waiting.length === 0 || await saveNow('photos')) {
      done += waiting.length;
      waiting = [];
      return true;
    }
    waiting.forEach(({ photo, made }) => Object.keys(made).forEach((key) => { delete photo[key]; }));
    return false;
  };
  const receive = async (id) => {
    const res = await fetch(await Store.photoURL(id));
    if (!res.ok) throw new Error('사진을 받지 못했어요');
    return res.blob();
  };

  for (const [i, photo] of list.entries()) {
    status.textContent = `옛 사진 가볍게 하는 중… (${i + 1}/${list.length})`;
    try {
      const made = {};
      let was = 0;
      let now = 0;
      const big = await receive(photo.web || photo.id);
      if (needsWeb(photo)) {
        const light = await toWebp(big);
        made.web = light === big ? photo.id : await Store.addPhoto(light);  // 줄지 않는 사진은 원래 것을 그대로 써요
        was += big.size;
        now += light.size;
      }
      if (needsMini(photo)) {
        const old = await receive(photo.thumb);
        const mini = await shrinkImage(big, 600);
        const lighter = mini.size < old.size * 0.9;
        made.mini = lighter ? await Store.addPhoto(mini) : photo.thumb;
        was += old.size;
        now += lighter ? mini.size : old.size;
      }
      if (!state.photos.includes(photo)) {  // 바꾸는 사이에 지운 사진
        Object.values(made).forEach((id) => { if (id !== photo.id && id !== photo.thumb) Store.removePhoto(id); });
        continue;
      }
      Object.assign(photo, made);
      waiting.push({ photo, made });
      before += was;
      after += now;
    } catch {
      failed += 1;
    }
    if (waiting.length >= 10 && !(await keep())) break;
  }

  if (!(await keep())) {
    finish(`${done}장까지 했는데 저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.`);
    return;
  }
  const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1);
  finish(`옛 사진 ${done}장을 가볍게 했어요. (${mb(before)}MB → ${mb(after)}MB)${failed ? ` ${failed}장은 못 했어요. 다시 눌러 주세요.` : ''}`);
});


/* ---------- 9-1. 링크 배너 (홈 맨 아래) ----------
   옛날 개인 홈피의 배너 교환처럼, 친구 홈피 배너를 걸어 두는 곳이에요.
   · 손님: 배너를 누르면 그 홈피가 새 창으로 열려요. 배너가 하나도 없으면 칸 자체가 안 보여요.
   · 꾸미기 모드: 배너 등록 · 이름/주소 고치기 · 순서 바꾸기 · 삭제
   움직이는 GIF 배너도 그대로 움직이도록 원본 그대로 올려요. */

const MAX_BANNER_MB = 10;
// 내 배너를 가져간 친구들이 걸 주소 · 공유 링크 주소
// (GitHub Pages 주소예요. 나중에 도메인을 사면 여기만 새 주소로 바꾸면 돼요)
// (새 사이트용 GitHub 아이디 kimnahyoung 의 rastabannest 저장소)
const SITE_URL = 'https://rastabannest.cloud/';
const SITE_HOST = SITE_URL.replace(/^https?:\/\/|\/$/g, '');  // rastabannest.cloud

// 배너 그림 올리기: 브라우저가 바로 보여 줄 수 있는 그림은 원본 그대로 (GIF도 계속 움직여요)
async function uploadBannerImage(file) {
  if (file.size > MAX_BANNER_MB * 1024 * 1024) throw new Error(`배너 이미지가 너무 커요 (${MAX_BANNER_MB}MB까지).`);
  let blob;
  try {
    blob = WEB_TYPES.includes(file.type) ? file : await shrinkImage(file, 600, 0.92, true);
  } catch {
    throw new Error(PHOTO_HELP);
  }
  try {
    return await Store.addPhoto(blob);
  } catch {
    throw new Error(UPLOAD_HELP);
  }
}

// 글자를 클립보드에 복사 (안 되는 브라우저는 옛날 방식으로)
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = el('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    Object.assign(area.style, { position: 'fixed', top: '0', left: '0', opacity: '0' });
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

// 누르면 복사하고, 잠깐 "복사했어요 ✓"로 바뀌는 버튼
function copyButton(label, getText) {
  let timer = null;
  const b = button(label, 'mini-btn', async () => {
    const ok = await copyText(await getText());
    b.textContent = ok ? '복사했어요 ✓' : '복사하지 못했어요 ✕';
    clearTimeout(timer);
    timer = setTimeout(() => { b.textContent = label; }, 1600);
  });
  return b;
}

// 공유 버튼: 휴대폰은 공유 창(카톡·메시지 등)을 열고, 컴퓨터는 주소를 복사해요
//   getInfo() → { title, route }  (route 예: 'board/abc123')
function shareButton(getInfo) {
  const label = '공유';
  let timer = null;
  const b = button(label, 'mini-btn share-btn', async () => {
    const { title, route } = getInfo();
    const url = `${SITE_URL}#${route}`;
    const phone = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
    if (phone) {
      try {
        await navigator.share({ title: `${title} · Rastabannest`, url });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;  // 공유 창을 그냥 닫은 경우
      }
    }
    const ok = await copyText(url);
    b.textContent = ok ? '링크 복사했어요 ✓' : '복사하지 못했어요 ✕';
    clearTimeout(timer);
    timer = setTimeout(() => { b.textContent = label; }, 1800);
  });
  b.title = '주소를 공유해요 (휴대폰은 공유 창, 컴퓨터는 링크 복사)';
  return b;
}

/* 내 배너: 친구들이 가져가서 자기 홈피에 거는 배너
   · 손님: 배너 그림 + 홈피 주소, [주소 복사] [배너 코드 복사] [이미지 저장]
   · 꾸미기 모드: 올리기 · 바꾸기 · 지우기 */
async function renderMyBanner() {
  const sec = $('my-banner-sec');
  const box = $('my-banner');
  const id = state.myBanner;
  sec.hidden = !editing && !id;

  const preview = el('div', 'banner-preview my-banner-img');
  const info = el('div', 'my-banner-info');
  box.replaceChildren(preview, info);

  if (id) {
    const url = await Store.photoURL(id);
    if (state.myBanner !== id) return;  // 그 사이에 바뀌었으면 그만
    const img = el('img', 'banner-img');
    img.src = url;
    img.alt = 'Rastabannest 배너';
    preview.append(img);

    // 옛날 홈피 방식 그대로: <a href="홈피 주소"><img src="배너 주소"></a>
    const code = () => {
      const size = img.naturalWidth ? ` width="${img.naturalWidth}" height="${img.naturalHeight}"` : '';
      return `<a href="${SITE_URL}" target="_blank"><img src="${url}" alt="Rastabannest"${size}></a>`;
    };
    const ext = (id.split('.').pop() || 'png').toLowerCase();
    const save = el('a', 'mini-btn', '이미지 저장');
    save.href = await Store.photoDownloadURL(id, `rastabannest-banner.${ext}`);
    save.setAttribute('download', '');

    const tools = el('div', 'my-banner-tools');
    tools.append(copyButton('주소 복사', () => SITE_URL), copyButton('배너 코드 복사', code), save);
    info.append(el('p', 'my-banner-url', SITE_URL), tools);
    const intro = state.myBannerText.trim();
    if (!editing && intro) info.append(el('p', 'banner-tip my-banner-text', intro));
  } else {
    preview.classList.add('is-empty');
    preview.textContent = '내 배너';
    info.append(el('p', 'banner-tip', '아직 내 배너가 없어요. 친구들이 가져갈 배너를 올려 보세요.'));
  }

  if (!editing) return;

  // 꾸미기 모드: 올리기 · 바꾸기 · 지우기
  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;
  const status = el('p', 'banner-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    status.textContent = '배너 올리는 중…';
    let image;
    try {
      image = await uploadBannerImage(file);
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const old = state.myBanner;
    state.myBanner = image;
    if (await saveNow('myBanner')) {
      if (old) Store.removePhoto(old);
    } else {
      state.myBanner = old;
      Store.removePhoto(image);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
      return;
    }
    renderMyBanner();
  });

  // 배너 밑 소개 문구 (비워 두면 손님 화면에 안 나와요)
  const introInput = textInput(state.myBannerText, '배너 소개 문구', (value) => {
    state.myBannerText = value;
    saveLater('myBannerText');
  });
  introInput.maxLength = 60;
  introInput.setAttribute('aria-label', '배너 소개 문구');
  info.append(introInput);

  const edit = el('div', 'item-tools my-banner-edit');
  edit.append(button(id ? '배너 바꾸기' : '내 배너 올리기', 'mini-btn', () => fileInput.click()));
  if (id) {
    edit.append(confirmButton('지우기', 'mini-btn danger', '정말 지울까요?', async () => {
      const old = state.myBanner;
      state.myBanner = null;
      if (await saveNow('myBanner')) Store.removePhoto(old);
      else state.myBanner = old;
      renderMyBanner();
    }));
  }
  info.append(edit, status, fileInput);
  if (!id) info.append(el('p', 'banner-tip', '보통 200×40 이나 88×31 크기예요. 움직이는 GIF도 그대로 움직여요.'));
}

// 주소를 안전하게: http(s)만 허용하고, https:// 를 안 붙였으면 붙여 줘요
function safeLink(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

async function renderBanners() {
  const sec = $('banner-sec');
  const box = $('banner-list');
  const banners = state.banners;
  sec.hidden = !editing && banners.length === 0;

  const items = await Promise.all(banners.map(async (banner, index) => {
    const img = el('img', 'banner-img');
    img.src = await Store.photoURL(banner.image);
    img.alt = banner.name || '배너';

    if (!editing) {
      const href = safeLink(banner.link);
      const item = href ? el('a', 'banner') : el('span', 'banner');
      if (href) {
        item.href = href;
        item.target = '_blank';
        item.rel = 'noopener noreferrer';
      }
      if (banner.name) item.title = banner.name;
      item.append(img);
      return item;
    }

    const card = el('div', 'banner-edit');
    const nameInput = textInput(banner.name || '', '사이트 이름 (선택)', (value) => {
      banner.name = value;
      saveLater('banners');
    });
    const linkInput = textInput(banner.link || '', '홈피 주소', (value) => {
      banner.link = value;
      saveLater('banners');
    });
    linkInput.inputMode = 'url';

    const tools = el('div', 'item-tools');
    const left = button('◀', 'mini-btn', () => {
      if (moveItem(banners, index, -1)) { saveNow('banners'); renderBanners(); }
    });
    left.disabled = index === 0;
    left.setAttribute('aria-label', '앞으로');
    const right = button('▶', 'mini-btn', () => {
      if (moveItem(banners, index, 1)) { saveNow('banners'); renderBanners(); }
    });
    right.disabled = index === banners.length - 1;
    right.setAttribute('aria-label', '뒤로');
    const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', async () => {
      state.banners = state.banners.filter((b) => b.id !== banner.id);
      if (await saveNow('banners')) Store.removePhoto(banner.image);
      renderBanners();
    });
    tools.append(left, right, del);

    const fields = el('div', 'banner-fields');
    fields.append(nameInput, linkInput, tools);
    card.append(el('div', 'banner-preview'), fields);
    card.firstChild.append(img);
    return card;
  }));

  box.replaceChildren(...items);
  if (editing) {
    if (banners.length === 0) box.append(el('p', 'empty', '아직 배너가 없어요. 아래에서 첫 배너를 등록해 보세요.'));
    box.append(makeBannerForm());
  }
}

// 꾸미기 모드: 새 배너 등록 칸
function makeBannerForm() {
  const form = el('form', 'banner-add');
  let picked = null;

  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;

  const preview = el('div', 'banner-preview is-empty', '이미지');
  const pick = button('이미지 고르기', 'mini-btn', () => fileInput.click());
  const linkInput = textInput('', '홈피 주소', () => {});
  linkInput.inputMode = 'url';
  const nameInput = textInput('', '사이트 이름 (선택)', () => {});
  const submit = el('button', 'btn', '+ 배너 등록');
  submit.type = 'submit';
  const status = el('p', 'banner-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    picked = file;
    const img = el('img', 'banner-img');
    img.src = URL.createObjectURL(file);
    img.alt = '고른 배너';
    preview.classList.remove('is-empty');
    preview.replaceChildren(img);
    status.textContent = '';
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!picked) { status.textContent = '먼저 배너 이미지를 골라 주세요.'; return; }
    if (linkInput.value.trim() && !safeLink(linkInput.value)) {
      status.textContent = '주소가 이상해요. https:// 로 시작하는 홈피 주소를 넣어 주세요.';
      linkInput.focus();
      return;
    }
    submit.disabled = true;
    status.textContent = '배너 올리는 중…';
    let image;
    try {
      image = await uploadBannerImage(picked);
    } catch (error) {
      submit.disabled = false;
      status.textContent = error.message;
      return;
    }

    state.banners.push({ id: uid(), image, link: linkInput.value.trim(), name: nameInput.value.trim() });
    const ok = await saveNow('banners');
    submit.disabled = false;
    if (!ok) {
      state.banners.pop();
      Store.removePhoto(image);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
      return;
    }
    renderBanners();
  });

  const row = el('div', 'banner-add-row');
  row.append(preview, pick);
  const fields = el('div', 'banner-fields');
  fields.append(linkInput, nameInput, submit);
  form.append(el('p', 'banner-add-title', '새 배너 걸기'), row, fields, status, fileInput,
    el('p', 'banner-tip', '옛날 홈피 배너는 보통 200×40 이나 88×31 크기예요. 움직이는 GIF도 그대로 움직여요.'));
  return form;
}

/* ---------- 9-2. 인트로 화면 ----------
   주소 뒤에 # 없이(사이트 주소만) 들어오면 주인이 정한 이미지가 먼저 떠요.
   아무 데나 누르면(또는 Enter) 홈으로 들어가면서 BGM도 시작돼요. #guestbook 처럼 주소를 붙여서 오면 인트로 없이 바로 그 페이지로.
   가운데 그림(액자)과 배경 그림(화면을 꽉 채움)은 따로 정해요. 둘 다 없으면 인트로 없이 바로 홈이에요. */

const intro = $('intro');
let introOpen = !intro.hidden;  // index.html 이 주소를 보고 미리 펼쳐 둔 경우

// 인트로 그림이 다 뜨거나 손님이 인트로를 누르면 풀려요 (인트로가 없으면 처음부터 풀려 있어요)
// init 은 이게 풀린 다음에 뒤에 가려진 홈의 사진과 유튜브를 받아요
let introPicReady = Promise.resolve();
let introPicDone = () => {};

async function openIntro() {
  const { image, bg, text } = state.intro;
  if (!image && !bg) {
    closeIntro();
    return;
  }
  introPicReady = new Promise((resolve) => {
    introPicDone = resolve;
    setTimeout(resolve, 8000);  // 너무 늦으면 더 기다리지 않아요
  });
  const waiting = [];  // 다 받기를 기다릴 인트로 그림들
  const wait = (img) => {
    img.fetchPriority = 'high';  // 제일 먼저 보이는 그림이라 다른 그림보다 먼저 받아요
    waiting.push(new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; }));
  };
  const [picURL, bgURL] = await Promise.all([
    image ? Store.photoURL(image) : null,
    bg ? Store.photoURL(bg) : null,
  ]);

  // 배경 그림: 화면을 꽉 채워요 (없으면 기본 밤하늘 + 번개 줄기)
  const bgBox = $('intro-bg');
  bgBox.replaceChildren();
  if (bgURL) {
    const back = el('img', 'intro-bg-img');
    wait(back);
    back.src = bgURL;
    back.alt = '';
    back.draggable = false;
    bgBox.append(back);
  }
  intro.classList.toggle('has-bg', !!bgURL);

  // 가운데 그림: 액자 없이 그림 그대로 (투명한 부분은 뒤가 비쳐요. 없으면 배경 그림과 문구만)
  const pic = $('intro-pic');
  let img = null;
  if (picURL) {
    img = el('img', 'intro-img');
    wait(img);
    img.src = picURL;
    img.alt = '';
    img.draggable = false;
    pic.replaceChildren(img);
  } else {
    pic.replaceChildren();
  }
  pic.hidden = !picURL;
  $('intro-text').textContent = text.trim();
  $('intro-text').hidden = !text.trim();
  introOpen = true;
  intro.hidden = false;
  intro.focus({ preventScroll: true });

  // 그림 크기를 알게 되면 그림과 문구를 한꺼번에 보여 줘요 (문구가 먼저 나오면 그림이 뜰 때 아래로 밀려요)
  const show = () => { if (introOpen) intro.classList.add('is-ready'); };
  if (img) {
    const sizeCheck = setInterval(() => {
      if (img.naturalWidth) show();
      if (img.naturalWidth || !introOpen || !img.isConnected) clearInterval(sizeCheck);
    }, 30);
  } else show();
  introPicReady.then(show);  // 그림을 못 받았거나 너무 늦어도 문구는 보여 줘요

  // 그림이 화면에 나타난 다음에 풀어요 (바로 풀면 홈을 그리느라 그림이 늦게 보여요). 안 보이는 탭에서는 0.3초 뒤에 풀려요
  await Promise.all(waiting);
  show();
  requestAnimationFrame(() => setTimeout(introPicDone));
  setTimeout(introPicDone, 300);
}

// 인트로를 닫으면 막이 위로 걷히고, 그 뒤에서 홈의 색 조각이 맞춰져요
function closeIntro() {
  introOpen = false;
  introPicDone();
  const done = () => {
    intro.hidden = true;
    intro.classList.remove('is-ready', 'is-leaving');
  };
  if (moStill() || !intro.classList.contains('is-ready')) {
    done();
    startOpening();
    return;
  }
  intro.classList.add('is-leaving');
  setTimeout(() => { if (!introOpen) done(); }, 620);
  startOpening(220);
}

function enterHome() {
  if (!introOpen) return;
  closeIntro();
  showPage('home');  // 주소가 …/#home 이 돼요
  // 옛날 홈피처럼 들어가는 순간 BGM 시작! (손님이 직접 누른 순간이라 브라우저가 소리를 허락해 줘요)
  // (내용을 다 불러오기 전에 눌러도 오류가 나지 않게 ?. 로 살펴봐요)
  if (state.bgm?.tracks?.length && !bgmPlaying) $('bgm-play').click();
}

intro.addEventListener('click', enterHome);
intro.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    enterHome();
  }
});

// 그림 한 줄: 작은 미리보기 + 올리기 · 바꾸기 · 지우기 (인트로 그림 · 홈페이지 배경 그림이 같이 써요)
//   holder[key] 에 사진 id 를 넣고 saveKey 로 저장한 뒤 done() 으로 다시 그려요
async function imageSettingRow({ holder, key, saveKey, label, size, done }) {
  const id = holder[key];
  const row = el('div', 'my-banner');
  const preview = el('div', 'banner-preview my-banner-img intro-preview');
  const info = el('div', 'my-banner-info');
  row.append(preview, info);

  if (id) {
    const img = el('img', 'banner-img');
    img.src = await Store.photoURL(id);
    img.alt = label;
    preview.append(img);
  } else {
    preview.classList.add('is-empty');
    preview.textContent = `${label} 없음`;
  }

  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;
  const status = el('p', 'banner-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    status.textContent = `${label} 올리는 중…`;
    let image;
    try {
      image = await uploadSmall(file, size, true);  // 큰 사진은 줄여요 (GIF는 그대로 움직여요)
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const old = holder[key];
    holder[key] = image;
    if (await saveNow(saveKey)) {
      if (old) Store.removePhoto(old);
      done();
    } else {
      holder[key] = old;
      Store.removePhoto(image);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
    }
  });

  // 지우기 단추는 늘 보여요 (그림이 없을 땐 흐리게 · 눌러도 아무 일 없어요)
  const tools = el('div', 'item-tools my-banner-edit');
  tools.append(button(id ? `${label} 바꾸기` : `${label} 올리기`, 'mini-btn', () => fileInput.click()));
  if (id) {
    tools.append(confirmButton('지우기', 'mini-btn danger', '정말 지울까요?', async () => {
      const old = holder[key];
      holder[key] = null;
      if (await saveNow(saveKey)) Store.removePhoto(old);
      else holder[key] = old;
      done();
    }));
  } else {
    const none = button('지우기', 'mini-btn danger', () => {});
    none.disabled = true;
    none.title = '지울 그림이 없어요';
    tools.append(none);
  }

  info.append(el('p', 'intro-row-title', label), tools, status, fileInput);
  return row;
}

// 꾸미기 모드: 홈 맨 아래 "INTRO" 칸에서 가운데 그림 · 인트로 배경 그림 · 문구 정하기
const INTRO_IMAGES = [
  { key: 'image', label: '가운데 그림', size: 1600 },     // 액자 없이 가운데에 떠요 (투명 배경 그대로)
  { key: 'bg', label: '인트로 배경 그림', size: 2400 },  // 인트로 화면을 꽉 채워요 (큰 화면에서도 또렷하게 조금 크게)
];
let introSettingTurn = 0;  // 그리는 도중에 다시 그리기 시작하면 앞의 것은 그만둬요

async function renderIntroSetting() {
  const sec = $('intro-setting');
  const box = $('intro-edit');
  const turn = ++introSettingTurn;
  sec.hidden = !editing;
  if (!editing) {
    box.replaceChildren();
    return;
  }

  const rows = await Promise.all(INTRO_IMAGES.map((item) => imageSettingRow({
    ...item, holder: state.intro, saveKey: 'intro', done: renderIntroSetting,
  })));
  if (turn !== introSettingTurn || !editing) return;  // 그 사이에 바뀌었으면 그만

  const has = !!(state.intro.image || state.intro.bg);
  const textField = textInput(state.intro.text, '인트로 문구', (value) => {
    state.intro.text = value;
    saveLater('intro');
  });
  textField.maxLength = 40;
  textField.setAttribute('aria-label', '인트로 문구');

  const foot = el('div', 'my-banner-info');
  const tools = el('div', 'item-tools my-banner-edit');
  if (has) tools.append(button('인트로 미리보기', 'mini-btn', () => openIntro()));
  foot.append(
    el('p', 'intro-row-title', '문구'),
    textField,
    tools,
    el('p', 'banner-tip', has
      ? `주소창에 ${SITE_HOST} 만 치고 들어오면 이 화면이 먼저 떠요. 누르면 홈으로 들어가면서 BGM 이 켜져요.`
      : '가운데 그림이나 인트로 배경 그림을 올리면, 처음 들어올 때 이 화면이 먼저 뜨고 누르면 홈으로 들어가면서 BGM 이 켜져요. 움직이는 GIF도 돼요.'),
  );
  box.replaceChildren(...rows, foot);
}

// 홈페이지 전체 배경 그림: 화면 뒤에 꽉 차게 깔려서 창 사이 틈과 바깥으로 보여요 (스크롤해도 그대로)
// 지금 디자인은 단색 흰 바탕이라 꺼 뒀어요 (올려 둔 그림은 저장소에 그대로 있어요). true 로 바꾸면 다시 보여요
const USE_PAGE_BG = false;
let pageBgTurn = 0;

async function applyPageBg() {
  const turn = ++pageBgTurn;
  const id = USE_PAGE_BG ? state.pageBg : null;
  const url = id ? await Store.photoURL(id) : '';
  if (turn !== pageBgTurn) return;  // 그 사이에 또 바뀌었으면 그만
  const box = $('page-bg');
  box.replaceChildren();
  if (url) {
    const img = el('img', 'page-bg-img');
    img.src = url;
    img.alt = '';
    img.draggable = false;
    box.append(img);
  }
  document.body.classList.toggle('has-page-bg', !!url);
}

// 꾸미기 모드: 홈 맨 아래 "BACKGROUND" 칸
let pageBgSettingTurn = 0;

async function renderPageBgSetting() {
  const sec = $('page-bg-setting');
  const box = $('page-bg-edit');
  const turn = ++pageBgSettingTurn;
  sec.hidden = !editing || !USE_PAGE_BG;
  if (sec.hidden) {
    box.replaceChildren();
    return;
  }
  const row = await imageSettingRow({
    holder: state, key: 'pageBg', saveKey: 'pageBg', label: '배경 그림', size: 2400,
    done: () => {
      renderPageBgSetting();
      applyPageBg();
    },
  });
  if (turn !== pageBgSettingTurn || !editing) return;
  box.replaceChildren(row, el('p', 'banner-tip', state.pageBg
    ? '올린 그림이 홈페이지 전체 뒤에 꽉 차게 깔려요. 지우면 흰 바탕으로 돌아가요.'
    : '그림을 올리면 홈페이지 전체 뒤에 꽉 차게 깔려요 (창 사이 틈과 바깥으로 보여요). 움직이는 GIF도 돼요.'));
}

// 사진 크게 보기
const lightbox = $('lightbox');

// 작은 미리보기를 먼저 보여 주고, 원본이 다 불러와지면 바꿔요
function openLightbox(url, caption, preview, photoId) {
  const img = el('img', 'photo-media');
  img.src = preview || url;
  img.alt = caption;
  if (preview && preview !== url) {
    const original = new Image();
    original.onload = () => { if (img.isConnected) img.src = url; };
    original.src = url;
  }
  $('lightbox-body').replaceChildren(img, el('p', 'lightbox-cap', caption));
  // 사진 밑에 댓글 (댓글 숫자가 바뀌면 사진첩 카드의 [숫자]도 고쳐요)
  if (photoId) {
    $('lightbox-body').append(commentSection(`photo:${photoId}`, { title: 'COMMENT', onChange: () => renderGallery() }));
  }
  lightbox.showModal();
}

$('lightbox-close').addEventListener('click', () => lightbox.close());

// 사진 바깥(어두운 부분)을 눌러도 닫혀요
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});


/* ---------- 10. 다이어리 ---------- */

function renderDiary() {
  if (diaryFocus && !state.diary.some((d) => d.id === diaryFocus)) diaryFocus = null;  // 지워진 일기
  const editorBox = $('diary-editor');
  editorBox.replaceChildren();
  if (canWrite() && diaryEditId) {
    // 같은 글을 쓰는 중이면 쓰던 칸을 그대로 다시 붙여요 (꾸미기를 켜고 꺼도 내용이 안 날아가요)
    if (!diaryForm || diaryForm.dataset.for !== String(diaryEditId)) diaryForm = makeDiaryForm();
    editorBox.append(diaryForm);
  } else {
    diaryForm = null;
  }

  const entries = [...state.diary].sort((a, b) =>
    b.date.localeCompare(a.date) || String(b.createdAt).localeCompare(String(a.createdAt)));

  // 주소로 연 일기가 있으면 그 일기가 있는 쪽으로
  if (diaryFocus) {
    const at = entries.findIndex((d) => d.id === diaryFocus);
    if (at >= 0) pageNo.diary = Math.floor(at / PER_PAGE.diary) + 1;
  }
  const range = pageRange('diary', entries.length, PER_PAGE.diary);

  const list = $('diary-list');
  list.replaceChildren(...entries.slice(range.start, range.end).map((entry, index) => {
    const details = el('details', 'diary-entry');
    details.dataset.id = entry.id;
    // 주소(…/#diary/일기번호)로 왔으면 그 일기를, 아니면 맨 위 일기를 펼쳐요
    details.open = diaryFocus ? entry.id === diaryFocus : index === 0;

    const summary = el('summary');
    summary.append(
      el('span', 'diary-date', formatDay(entry.date)),
      el('span', 'diary-title', entry.title || '(제목 없음)'),
    );
    if (isFresh(entry.createdAt)) summary.append(freshBadge());

    const body = el('div', 'diary-body');
    if (entry.meta) body.append(el('p', 'diary-meta', entry.meta));
    body.append(renderPostBody(entry));

    // 공유는 누구나, 수정·삭제는 주인만
    const tools = el('div', 'item-tools');
    tools.append(shareButton(() => ({ title: entry.title || '일기', route: `${ADDRESS.diary}/${entry.id}` })));
    body.append(tools);

    if (canWrite()) {
      tools.append(
        button('수정', 'mini-btn', () => {
          diaryEditId = entry.id;
          renderDiary();
          $('diary-editor').scrollIntoView({ block: 'nearest' });
        }),
        confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
          state.diary = state.diary.filter((d) => d.id !== entry.id);
          saveNow('diary');
          renderDiary();
          renderNews();
        }),
      );
    }

    details.append(summary, body);
    return details;
  }));

  if (entries.length === 0) list.append(el('p', 'empty', '아직 일기가 없어요.'));
  const nav = pager('diary', range, () => { diaryFocus = null; renderDiary(); }, list);
  if (nav) list.append(nav);
  if (currentPage === 'diary') syncAddress();
}

function makeDiaryForm() {
  const existing = state.diary.find((d) => d.id === diaryEditId);
  const form = el('form', 'post-form');
  form.dataset.for = String(diaryEditId);

  const date = el('input', 'edit-input');
  date.type = 'date';
  date.value = existing?.date || todayISO();
  date.required = true;

  const meta = textInput(existing?.meta || '', '날씨 · 기분', () => {});
  const title = textInput(existing?.title || '', '제목', () => {});
  title.required = true;
  title.maxLength = 100;
  const editor = bodyEditor(existing, '오늘 있었던 일을 적어요');

  const actions = el('div', 'form-actions');
  const submit = el('button', 'btn', existing ? '수정하기' : '올리기');
  submit.type = 'submit';
  actions.append(
    button('취소', 'mini-btn', () => { diaryEditId = null; renderDiary(); }),
    submit,
  );

  form.append(field('날짜', date), field('날씨·기분 (안 써도 돼요)', meta), field('제목', title), editor.element, actions);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = { date: date.value, meta: meta.value.trim(), title: title.value.trim(), body: editor.value(), format: editor.format() };
    if (existing) {
      Object.assign(existing, data, { updatedAt: new Date().toISOString() });
    } else {
      state.diary.push({ id: uid(), createdAt: new Date().toISOString(), ...data });
    }
    saveNow('diary');
    diaryEditId = null;
    renderDiary();
    renderNews();
  });

  setTimeout(() => title.focus(), 0);
  return form;
}

$('diary-new').addEventListener('click', () => {
  diaryEditId = 'new';
  renderDiary();
});


/* ---------- 10-1. 낙뢰천공 (…/#ALR-IN) ----------
   캐릭터 두 명의 카드, 서사 타임라인, 소중한 물건, 둘이 나누는 대화(말풍선).
   손님에게는 예쁘게 보여 주고, 꾸미기 모드에서는 전부 고치고 · 더하고 · 지울 수 있어요.
   캐릭터 1(왼쪽)은 보라, 캐릭터 2(오른쪽)는 형광 파랑이에요. (디데이 하트처럼) */

// 저장된 내용이 이상한 모양이어도 화면이 깨지지 않게 다듬어요
function normalizeNostalgia() {
  const str = (v) => (typeof v === 'string' ? v : '');
  const pic = (v) => (typeof v === 'string' && v ? v : null);
  const objects = (list) => (Array.isArray(list) ? list.filter((x) => x && typeof x === 'object') : []);

  const chars = Array.isArray(state.nsChars) ? state.nsChars : [];
  state.nsChars = [0, 1].map((i) => {
    const c = chars[i] && typeof chars[i] === 'object' ? chars[i] : {};
    return {
      id: str(c.id) || `ch-${i + 1}`, photo: pic(c.photo),
      name: str(c.name), title: str(c.title), info: str(c.info), quote: str(c.quote), desc: str(c.desc),
      keywords: Array.isArray(c.keywords) ? c.keywords.filter((k) => typeof k === 'string' && k.trim()) : [],
      // 한마디: 캐릭터 사진(사진이 없으면 [말 걸기])을 누를 때마다 이 중 하나가 무작위로 말풍선에 나와요
      lines: Array.isArray(c.lines) ? c.lines.filter((l) => typeof l === 'string' && l.trim()).map((l) => l.trim()) : [],
    };
  });
  state.nsTimeline = objects(state.nsTimeline).map((t) => ({
    id: str(t.id) || uid(), label: str(t.label), title: str(t.title), body: str(t.body),
  }));
  state.nsItems = objects(state.nsItems).map((t) => ({
    id: str(t.id) || uid(), photo: pic(t.photo), name: str(t.name),
    owner: t.owner === 0 || t.owner === 1 ? t.owner : null, desc: str(t.desc),
  }));
  state.nsTalk = objects(state.nsTalk).map((t) => ({
    id: str(t.id) || uid(), who: t.who === 1 || t.who === 'note' ? t.who : 0, text: str(t.text),
  }));
}

// 이름을 아직 안 적었으면 "캐릭터 1"
const nsName = (i) => state.nsChars[i].name.trim() || `캐릭터 ${i + 1}`;
const nsHasChar = (c) => Boolean(c.photo || c.name.trim() || c.title.trim() || c.info.trim()
  || c.quote.trim() || c.desc.trim() || c.keywords.length || c.lines.length);

// 저장소 사진을 넣은 <img> (주소는 바로 나와요)
function nsImage(id, alt, className) {
  const img = el('img', className);
  img.alt = alt;
  img.loading = 'lazy';
  Store.photoURL(id).then((url) => { img.src = url; });
  return img;
}

// 누르면 크게 보는 사진
function nsZoomPic(id, caption, className) {
  const pic = button('', className, async () => openLightbox(await Store.photoURL(id), caption));
  pic.setAttribute('aria-label', `${caption} 크게 보기`);
  pic.append(nsImage(id, caption));
  return pic;
}

function renderNostalgia() {
  renderNsChars();
  renderNsTimeline();
  renderNsItems();
  renderNsTalk();
  const anything = state.nsChars.some(nsHasChar) || state.nsTimeline.length || state.nsItems.length || state.nsTalk.length;
  $('ns-empty').hidden = editing || Boolean(anything);
}

/* 꾸미기 모드 도우미 */

// 사진 올리기 · 바꾸기 · 지우기 버튼 (올리면 저장하고, 예전 사진은 창고에서 지워요)
function nsPhotoTools(target, key, maxSize) {
  const tools = el('div', 'ns-photo-tools');
  const fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.hidden = true;
  const status = el('span', 'ns-status');
  status.setAttribute('aria-live', 'polite');

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    status.textContent = '사진 올리는 중…';
    let id;
    try {
      id = await uploadSmall(file, maxSize, true);  // 배경이 투명한 그림도 그대로 (GIF는 움직이는 채로)
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const old = target.photo;
    target.photo = id;
    if (await saveNow(key)) {
      if (old) Store.removePhoto(old);
      renderNostalgia();
    } else {
      target.photo = old;
      Store.removePhoto(id);
      status.textContent = '저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
    }
  });

  tools.append(button(target.photo ? '사진 바꾸기' : '사진 올리기', 'mini-btn', () => fileInput.click()));
  if (target.photo) {
    tools.append(confirmButton('사진 지우기', 'mini-btn danger', '정말 지울까요?', async () => {
      const old = target.photo;
      target.photo = null;
      if (await saveNow(key)) Store.removePhoto(old);
      else target.photo = old;
      renderNostalgia();
    }));
  }
  tools.append(fileInput, status);
  return tools;
}

// 사진 미리보기 칸 (꾸미기 모드)
function nsPhotoPreview(id, className) {
  const box = el('div', `ns-photo ${className || ''}`);
  if (id) box.append(nsImage(id, ''));
  else box.append(el('span', 'ns-photo-empty', '사진 없음'));
  return box;
}

// ▲ ▼ 삭제 (목록 안 순서 바꾸기·지우기)
function nsItemTools(list, item, key) {
  const tools = el('div', 'ns-tools');
  const index = list.indexOf(item);
  const move = (direction) => () => {
    if (moveItem(list, list.indexOf(item), direction)) {
      saveNow(key);
      renderNostalgia();
    }
  };
  const up = button('▲', 'mini-btn', move(-1));
  up.disabled = index === 0;
  up.setAttribute('aria-label', '위로');
  const down = button('▼', 'mini-btn', move(1));
  down.disabled = index === list.length - 1;
  down.setAttribute('aria-label', '아래로');
  const del = confirmButton('삭제', 'mini-btn danger', '정말 삭제?', async () => {
    list.splice(list.indexOf(item), 1);
    if (await saveNow(key) && item.photo) Store.removePhoto(item.photo);
    renderNostalgia();
  });
  tools.append(up, down, del);
  return tools;
}

// 한 줄 칸 · 여러 줄 칸 (적으면 잠시 뒤 저장)
function nsInput(target, prop, key, label, placeholder, maxLength) {
  const input = textInput(target[prop], placeholder, (value) => {
    target[prop] = value;
    saveLater(key);
  });
  if (maxLength) input.maxLength = maxLength;
  return field(label, input);
}

function nsArea(target, prop, key, label, placeholder, rows) {
  const area = textArea(target[prop], placeholder, (value) => {
    target[prop] = value;
    saveLater(key);
  }, Math.max(rows, target[prop].split('\n').length + 1));
  return field(label, area);
}

// "+ 추가" 버튼: 새 칸을 만들고 첫 칸에 바로 글을 쓸 수 있게
function nsAddButton(label, boxId, onAdd) {
  return button(label, 'mini-btn add', () => {
    onAdd();
    renderNostalgia();
    $(boxId).querySelector('.ns-edit:last-of-type input, .ns-edit:last-of-type textarea')?.focus();
  });
}

/* 1) 캐릭터 카드 두 장 */

function renderNsChars() {
  const box = $('ns-chars');
  if (editing) {
    box.replaceChildren(...state.nsChars.map(nsCharEditor));
    return;
  }
  box.replaceChildren(...state.nsChars.map((c, i) => (nsHasChar(c) ? nsCharCard(c, i) : null)).filter(Boolean));
}

const HANGUL = /[ㄱ-ㆎ가-힣]/;  // 한글 글자(자모 포함)가 하나라도 있는지

function nsCharCard(c, i) {
  const card = el('article', `ns-char ns-c${i}`);
  // 사진: 한마디가 있으면 누를 때마다 사진 위에 말풍선이 떠요 (한마디가 없으면 예전처럼 누르면 크게 보기)
  if (c.photo) card.append(c.lines.length ? nsQuipPic(c, i) : nsZoomPic(c.photo, nsName(i), 'ns-photo'));
  if (c.name.trim()) card.append(el('h3', 'ns-name', c.name));
  if (c.title.trim()) card.append(el('p', 'ns-title', c.title));
  if (c.info.trim()) card.append(el('p', 'ns-info', c.info));
  // 대사: 영어만 있으면 만년필 필기체, 한글이 들어 있으면 자기소개와 같은 본문 글꼴로 (is-hangul)
  if (c.quote.trim()) card.append(el('p', HANGUL.test(c.quote) ? 'ns-quote is-hangul' : 'ns-quote', c.quote.trim()));
  if (c.desc.trim()) card.append(el('p', 'ns-desc', c.desc.trim()));
  if (c.keywords.length) {
    const list = el('ul', 'ns-keywords');
    c.keywords.forEach((k) => list.append(el('li', '', k.trim())));
    card.append(list);
  }
  // 사진이 없을 때만 [말 걸기] 단추로 말풍선을 띄워요
  if (c.lines.length && !c.photo) card.append(nsLineTalk(c));
  return card;
}

// 한마디 말풍선 + 누를 때마다 한마디를 무작위로 골라 띄우는 함수 (방금 나온 말은 바로 다시 안 나와요)
// 말풍선은 10초 뒤에 스르르 사라져요 (다시 누르면 그때부터 10초)
const QUIP_SHOW_MS = 10000;
const QUIP_FADE_MS = 400;

function nsQuipBubble(c) {
  const bubble = el('p', 'ns-quip-bubble');
  bubble.hidden = true;
  bubble.setAttribute('aria-live', 'polite');
  let last = -1;
  let hideTimer = null;
  let fadeTimer = null;
  const say = () => {
    clearTimeout(hideTimer);
    clearTimeout(fadeTimer);
    bubble.classList.remove('is-leaving');
    const count = c.lines.length;
    let n = Math.floor(Math.random() * (count - (last >= 0 && count > 1 ? 1 : 0)));
    if (last >= 0 && count > 1 && n >= last) n += 1;
    last = n;
    bubble.textContent = c.lines[n];
    bubble.hidden = false;
    bubble.classList.remove('is-pop');
    void bubble.offsetWidth;  // 다시 누를 때도 톡 튀어나오게
    bubble.classList.add('is-pop');
    hideTimer = setTimeout(() => {
      bubble.classList.add('is-leaving');  // 흐려지면서
      fadeTimer = setTimeout(() => {
        bubble.hidden = true;               // 사라져요
        bubble.classList.remove('is-leaving', 'is-pop');
      }, QUIP_FADE_MS);
    }, QUIP_SHOW_MS);
  };
  return { bubble, say };
}

// 말풍선 모양 작은 그림 (사진 귀퉁이 표시 · [말 걸기] 단추)
function quipIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M1 2h14v9H7l-4 3.5V11H1z');
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}

// 캐릭터 사진을 누르면 사진 위에 한마디 말풍선이 떠요 (사진 오른쪽 아래 작은 말풍선 표시 = 눌러 보라는 뜻)
function nsQuipPic(c, i) {
  const wrap = el('div', 'ns-quip-pic');
  const { bubble, say } = nsQuipBubble(c);
  const pic = button('', 'ns-photo is-talk', say);
  pic.setAttribute('aria-label', `${nsName(i)}에게 말 걸기`);
  pic.title = '눌러서 말 걸기';
  pic.append(nsImage(c.photo, nsName(i)));
  const badge = el('span', 'ns-quip-badge');
  badge.setAttribute('aria-hidden', 'true');
  badge.append(quipIcon());
  wrap.append(pic, badge, bubble);
  return wrap;
}

// 사진이 없는 캐릭터: [말 걸기]를 누르면 단추 아래에 말풍선이 떠요
function nsLineTalk(c) {
  const box = el('div', 'ns-quip');  // 대화 줄(.ns-line)과 이름이 겹치지 않게
  const { bubble, say } = nsQuipBubble(c);
  const talk = button('', 'mini-btn ns-quip-btn', say);
  talk.append(quipIcon(), el('span', '', '말 걸기'));
  box.append(talk, bubble);
  return box;
}

function nsCharEditor(c, i) {
  const key = 'nsChars';
  const box = el('div', `ns-edit ns-c${i}`);
  const head = el('div', 'ns-edit-head');
  head.append(el('span', 'ns-edit-title', `캐릭터 ${i + 1} (${i === 0 ? '보라' : '형광 파랑'})`));

  const top = el('div', 'ns-edit-photo');
  top.append(nsPhotoPreview(c.photo, 'is-small'), nsPhotoTools(c, key, 800));

  const keywords = textInput(c.keywords.join(', '), '테스트', (value) => {
    c.keywords = value.split(',').map((k) => k.trim()).filter(Boolean);
    saveLater(key);
  });

  box.append(
    head,
    top,
    nsInput(c, 'name', key, '이름', '테스트', 30),
    nsInput(c, 'title', key, '한 줄 소개', '테스트', 40),
    nsInput(c, 'info', key, '기본 정보', '테스트', 40),
    nsArea(c, 'quote', key, '대사', '테스트 중입니다', 2),
    nsArea(c, 'desc', key, '설정', '테스트 중입니다', 4),
    field('키워드 (쉼표 , 로 나눠 적어요)', keywords),
    field('한마디 (한 줄에 하나씩 · 손님이 캐릭터 사진을 누르면 사진 위 말풍선에 무작위로 하나씩 나와요)', textArea(
      c.lines.join('\n'), '테스트', (value) => {
        c.lines = value.split('\n').map((l) => l.trim()).filter(Boolean);
        saveLater(key);
      }, 3)),
  );
  return box;
}

/* 2) 서사 타임라인 */

function renderNsTimeline() {
  const box = $('ns-timeline');
  const list = state.nsTimeline;
  $('ns-timeline-sec').hidden = !editing && list.length === 0;

  if (editing) {
    const key = 'nsTimeline';
    const editors = list.map((t, index) => {
      const card = el('div', 'ns-edit');
      const head = el('div', 'ns-edit-head');
      head.append(el('span', 'ns-edit-title', `#${index + 1}`), nsItemTools(list, t, key));
      card.append(
        head,
        nsInput(t, 'label', key, '띠 문구 (작은 이름표)', '테스트', 60),
        nsInput(t, 'title', key, '제목', '테스트', 60),
        nsArea(t, 'body', key, '내용', '테스트 중입니다', 5),
      );
      return card;
    });
    const wrap = el('div', 'ns-edit-list');
    wrap.append(...editors);
    box.replaceChildren(wrap, nsAddButton('+ 타임라인 추가', 'ns-timeline', () => {
      list.push({ id: uid(), label: '', title: '', body: '' });
      saveNow(key);
    }));
    return;
  }

  const ol = el('ol', 'box ns-timeline');
  list.forEach((t) => {
    if (!t.label.trim() && !t.title.trim() && !t.body.trim()) return;
    const li = el('li', 'ns-tl');
    if (t.label.trim()) li.append(el('span', 'ns-tl-label', t.label));
    if (t.title.trim()) li.append(el('h4', 'ns-tl-title', t.title));
    if (t.body.trim()) li.append(el('p', 'ns-tl-body', t.body.trim()));
    ol.append(li);
  });
  box.replaceChildren(ol);
}

/* 3) 소중한 물건 */

function renderNsItems() {
  const box = $('ns-items');
  const list = state.nsItems;
  $('ns-items-sec').hidden = !editing && list.length === 0;

  if (editing) {
    const key = 'nsItems';
    const editors = list.map((item, index) => {
      const card = el('div', 'ns-edit');
      const head = el('div', 'ns-edit-head');
      head.append(el('span', 'ns-edit-title', `물건 ${index + 1}`), nsItemTools(list, item, key));

      const top = el('div', 'ns-edit-photo');
      top.append(nsPhotoPreview(item.photo, 'is-small is-item'), nsPhotoTools(item, key, 1200));

      const owner = el('select', 'edit-input');
      [['', '정하지 않음'], ['0', nsName(0)], ['1', nsName(1)]].forEach(([value, text]) => {
        const option = el('option', '', text);
        option.value = value;
        owner.append(option);
      });
      owner.value = item.owner === null ? '' : String(item.owner);
      owner.addEventListener('change', () => {
        item.owner = owner.value === '' ? null : Number(owner.value);
        saveNow(key);
      });

      card.append(
        head,
        top,
        nsInput(item, 'name', key, '이름', '테스트', 40),
        field('누구의 물건?', owner),
        nsArea(item, 'desc', key, '설명', '테스트 중입니다', 3),
      );
      return card;
    });
    const wrap = el('div', 'ns-edit-list');
    wrap.append(...editors);
    box.replaceChildren(wrap, nsAddButton('+ 물건 추가', 'ns-items', () => {
      list.push({ id: uid(), photo: null, name: '', owner: null, desc: '' });
      saveNow(key);
    }));
    return;
  }

  const grid = el('div', 'ns-items');
  list.forEach((item) => {
    // 주인을 정하지 않은 물건은 홈페이지 기본 색(전기 파랑)으로 칠해요 (ns-cx)
    const card = el('article', `ns-item ${item.owner === null ? 'ns-cx' : `ns-c${item.owner}`}`);
    const name = item.name.trim() || '테스트';
    if (item.photo) card.append(nsZoomPic(item.photo, name, 'ns-item-pic'));
    const head = el('div', 'ns-item-head');
    if (item.owner !== null) head.append(el('span', 'ns-owner', nsName(item.owner)));
    head.append(el('h4', 'ns-item-name', name));
    card.append(head);
    if (item.desc.trim()) card.append(el('p', 'ns-item-desc', item.desc.trim()));
    grid.append(card);
  });
  box.replaceChildren(grid);
}

/* 4) 대화 (프로필 사진 + 말풍선) */

function renderNsTalk() {
  const box = $('ns-talk');
  const list = state.nsTalk;
  $('ns-talk-sec').hidden = !editing && list.length === 0;

  if (editing) {
    const key = 'nsTalk';
    const editors = list.map((line) => {
      const card = el('div', `ns-edit ns-talk-edit${line.who === 'note' ? '' : ` ns-c${line.who}`}`);
      const who = el('select', 'edit-input ns-who');
      who.setAttribute('aria-label', '누가 말해요?');
      [['0', nsName(0)], ['1', nsName(1)], ['note', '지문 (가운데 작은 글)']].forEach(([value, text]) => {
        const option = el('option', '', text);
        option.value = value;
        who.append(option);
      });
      who.value = String(line.who);
      who.addEventListener('change', () => {
        line.who = who.value === 'note' ? 'note' : Number(who.value);
        saveNow(key);
        renderNostalgia();
      });

      const head = el('div', 'ns-edit-head');
      head.append(who, nsItemTools(list, line, key));
      const text = textArea(line.text, line.who === 'note' ? '테스트' : '테스트 중입니다', (value) => {
        line.text = value;
        saveLater(key);
      }, Math.max(2, line.text.split('\n').length + 1));
      text.setAttribute('aria-label', '대사');
      card.append(head, text);
      return card;
    });
    const wrap = el('div', 'ns-edit-list');
    wrap.append(...editors);
    box.replaceChildren(wrap, nsAddButton('+ 대사 추가', 'ns-talk', () => {
      // 마지막에 말한 사람과 번갈아 가며
      const last = [...list].reverse().find((l) => l.who !== 'note');
      list.push({ id: uid(), who: last && last.who === 0 ? 1 : 0, text: '' });
      saveNow(key);
    }));
    return;
  }

  const talk = el('div', 'box ns-talk');
  list.forEach((line) => {
    const text = line.text.trim();
    if (!text) return;
    if (line.who === 'note') {
      talk.append(el('p', 'ns-note', text));
      return;
    }
    const i = line.who;
    const row = el('div', `ns-line ns-c${i}${i === 1 ? ' is-right' : ''}`);
    const avatar = el('div', 'ns-avatar');
    const c = state.nsChars[i];
    if (c.photo) avatar.append(nsImage(c.photo, ''));
    else avatar.append(el('span', 'ns-avatar-letter', nsName(i).slice(0, 1)));
    const body = el('div', 'ns-line-body');
    body.append(el('span', 'ns-speaker', nsName(i)), el('p', 'ns-say', text));
    row.append(avatar, body);
    talk.append(row);
  });
  box.replaceChildren(talk);
}


/* ---------- 11. 게시판 (카테고리별 글) ---------- */

/* --- 게시판 비밀글 (비밀번호로 잠그기) ---
   · 비밀글은 본문을 비밀번호로 암호화해서 저장해요 (비밀번호 → PBKDF2로 열쇠를 만들고, AES-GCM으로 잠가요).
     저장소에는 알아볼 수 없는 글자만 남아서, 비밀번호를 모르면 손님도 · 저장소를 직접 들여다봐도 못 읽어요.
   · 비밀번호는 어디에도 저장하지 않아요. 그래서 잊어버리면 주인도 본문을 되살릴 수 없어요.
   · 제목 · 카테고리 · 날짜는 목록에 그대로 보여요.
   · 비밀글에는 댓글을 달지 않아요 (댓글은 누구나 읽을 수 있어서 비밀이 새어 나가요).
   · 잠긴 본문은 누구나 내려받을 수 있어서, 누군가 자기 컴퓨터에서 비밀번호를 끝없이 넣어 볼 수 있어요.
     그래서 비밀번호는 8자 이상만 받고, 열쇠 만들기를 60만 번 되풀이해서 한 번 넣어 보는 데 오래 걸리게 해요.
     (예전에 25만 번으로 잠근 글도 상자에 적힌 횟수대로 그대로 열려요) */
const PostLock = (() => {
  const ITERATIONS = 600000;
  const MIN_LENGTH = 8;
  const enc = new TextEncoder();
  const toB64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function keyFrom(password, salt, iterations) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base,
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
    );
  }

  // { body, format } → 잠긴 상자 { v, iter, salt, iv, data }
  async function lock(content, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await keyFrom(password, salt, ITERATIONS);
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(content)));
    return { v: 1, iter: ITERATIONS, salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
  }

  // 잠긴 상자 → { body, format } (비밀번호가 틀리면 null)
  async function unlock(box, password) {
    try {
      const key = await keyFrom(password, fromB64(box.salt), Number(box.iter) || ITERATIONS);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.data));
      const content = JSON.parse(new TextDecoder().decode(plain));
      return { body: String(content.body ?? ''), format: content.format };
    } catch {
      return null;
    }
  }

  // 암호화 기능이 있는 브라우저인지 (https 주소에서만 돼요)
  const supported = () => Boolean(window.crypto?.subtle);

  // 잠글 때 쓸 수 있는 비밀번호인지: 괜찮으면 '', 아니면 이유를 돌려줘요
  // (숫자만 8자리는 생일·전화번호 같은 걸로 금방 풀려서 받지 않아요)
  function problem(password) {
    if (password.length < MIN_LENGTH) return `비밀번호를 ${MIN_LENGTH}자 이상 적어 주세요.`;
    if (/^\d+$/.test(password)) return '숫자만으로는 금방 풀려요. 글자를 섞어 주세요.';
    return '';
  }

  return { lock, unlock, supported, problem, MIN_LENGTH };
})();

// 이번에 비밀번호로 연 비밀글 (글 id → { body, format, password }). 새로고침하면 다시 잠겨요
const openedPosts = new Map();

// 비밀글인지 (잠긴 상자가 있는지)
const isLockedPost = (post) => Boolean(post?.lock && typeof post.lock.data === 'string');

// 자물쇠 모양 작은 그림 (방명록 · 게시판 비밀글)
function lockIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '11');
  svg.setAttribute('height', '11');
  svg.setAttribute('aria-hidden', 'true');
  const shackle = document.createElementNS(ns, 'path');
  shackle.setAttribute('d', 'M5 7.5V5a3 3 0 0 1 6 0v2.5');
  shackle.setAttribute('fill', 'none');
  shackle.setAttribute('stroke', 'currentColor');
  shackle.setAttribute('stroke-width', '1.8');
  const body = document.createElementNS(ns, 'path');
  body.setAttribute('d', 'M2.5 7h11v8.5h-11zM7.2 9.6v3.3h1.6V9.6z');
  body.setAttribute('fill', 'currentColor');
  body.setAttribute('fill-rule', 'evenodd');
  svg.append(shackle, body);
  return svg;
}

// 비밀글 표시 (자물쇠 + 글자)
function lockBadge(text = '비밀글') {
  const badge = el('span', 'lock-badge');
  badge.append(lockIcon(), el('span', '', text));
  return badge;
}

// 자물쇠 아이콘 (게시판 목록에서 제목 앞에)
function postLockIcon() {
  const icon = el('span', 'post-lock');
  icon.append(lockIcon());
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', '비밀글');
  return icon;
}

// 비밀글 보기: 비밀번호를 넣는 칸
function makeUnlockBox(post) {
  const form = el('form', 'post-unlock');
  const msg = el('p', 'post-unlock-msg');
  msg.append(lockIcon(), el('span', '', '비밀번호를 아는 사람만 볼 수 있는 비밀글이에요.'));
  const status = el('p', 'post-unlock-status');
  status.setAttribute('role', 'status');
  if (!PostLock.supported()) {
    status.textContent = '이 브라우저에서는 비밀글을 열 수 없어요.';
    form.append(msg, status);
    return form;
  }
  const pw = el('input', 'edit-input');
  pw.type = 'password';
  pw.placeholder = '비밀번호';
  pw.autocomplete = 'off';
  pw.required = true;
  pw.setAttribute('aria-label', '비밀글 비밀번호');
  const open = el('button', 'btn', '열기');
  open.type = 'submit';
  const row = el('div', 'post-unlock-row');
  row.append(pw, open);
  form.append(msg, row, status);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!pw.value || open.disabled) return;
    open.disabled = true;
    status.textContent = '여는 중…';
    const content = await PostLock.unlock(post.lock, pw.value);
    open.disabled = false;
    if (!content) {
      status.textContent = '비밀번호가 맞지 않아요.';
      pw.select();
      return;
    }
    openedPosts.set(post.id, { ...content, password: pw.value });
    renderBoard();
  });
  return form;
}

function catExists(id) {
  return state.board.cats.some((c) => c.id === id);
}

function catName(id) {
  return state.board.cats.find((c) => c.id === id)?.name || '분류 없음';
}

function renderBoard() {
  if (boardFilter !== 'all' && boardFilter !== 'none' && !catExists(boardFilter)) boardFilter = 'all';
  renderCatChips();

  const manager = $('board-cat-manager');
  manager.replaceChildren();
  if (canWrite() && catManagerOpen) manager.append(makeCatManager());

  const view = $('board-view');
  // 잠긴 비밀글은 비밀번호로 먼저 열어야 고칠 수 있어요
  const editingPost = boardView.mode === 'write' && boardView.id ? state.board.posts.find((p) => p.id === boardView.id) : null;
  if (editingPost && isLockedPost(editingPost) && !openedPosts.has(editingPost.id)) boardView = { mode: 'read', id: editingPost.id };
  if (boardView.mode === 'write' && canWrite()) {
    // 같은 글을 쓰는 중이면 쓰던 칸을 그대로 다시 붙여요
    const key = String(boardView.id ?? 'new');
    if (!postForm || postForm.dataset.for !== key) {
      postForm = makePostForm(boardView.id);
      postForm.dataset.for = key;
    }
    view.replaceChildren(postForm);
    if (currentPage === 'board') syncAddress();
    return;
  }
  postForm = null;
  if (boardView.mode === 'read') view.replaceChildren(makePostView(boardView.id));
  else view.replaceChildren(makePostList());
  if (currentPage === 'board') syncAddress();  // 글을 열면 …/#board/글번호, 목록이면 …/#board
}

// 카테고리 버튼 줄
function renderCatChips() {
  const bar = $('board-cats');
  const posts = state.board.posts;
  bar.replaceChildren();

  const chip = (id, name, count) => {
    const b = button(`${name} (${count})`, 'cat-chip', () => {
      boardFilter = id;
      boardView = { mode: 'list' };
      renderBoard();
    });
    b.setAttribute('aria-pressed', String(boardFilter === id));
    return b;
  };

  bar.append(chip('all', '전체', posts.length));
  state.board.cats.forEach((cat) => {
    bar.append(chip(cat.id, cat.name || '(이름 없음)', posts.filter((p) => p.catId === cat.id).length));
  });

  const uncategorized = posts.filter((p) => !catExists(p.catId)).length;
  if (uncategorized) bar.append(chip('none', '분류 없음', uncategorized));

  if (canWrite()) {
    bar.append(button(catManagerOpen ? '카테고리 관리 닫기' : '⚙ 카테고리 관리', 'mini-btn', () => {
      catManagerOpen = !catManagerOpen;
      renderBoard();
    }));
  }
}

// 카테고리 추가·이름 바꾸기·순서·삭제
function makeCatManager() {
  const box = el('div', 'cat-manager');
  const cats = state.board.cats;
  box.append(el('p', 'field-label', '카테고리 이름을 고치거나, 순서를 바꾸거나, 지울 수 있어요.'));

  cats.forEach((cat, index) => {
    const line = el('div', 'row-edit');

    const name = textInput(cat.name, '카테고리 이름', (value) => {
      cat.name = value;
      saveLater('board');
      renderCatChips();
    });
    name.classList.add('row-value');
    name.maxLength = 20;

    const up = button('▲', 'mini-btn', () => {
      if (moveItem(cats, index, -1)) { saveNow('board'); renderBoard(); }
    });
    up.disabled = index === 0;
    up.setAttribute('aria-label', '위로 올리기');

    const down = button('▼', 'mini-btn', () => {
      if (moveItem(cats, index, 1)) { saveNow('board'); renderBoard(); }
    });
    down.disabled = index === cats.length - 1;
    down.setAttribute('aria-label', '아래로 내리기');

    const count = state.board.posts.filter((p) => p.catId === cat.id).length;
    const confirmLabel = count ? `정말 삭제? (글 ${count}개는 "분류 없음"으로)` : '정말 삭제?';
    const del = confirmButton('삭제', 'mini-btn danger', confirmLabel, () => {
      cats.splice(cats.indexOf(cat), 1);
      state.board.posts.forEach((p) => { if (p.catId === cat.id) p.catId = null; });
      saveNow('board');
      renderBoard();
    });

    line.append(name, up, down, del);
    box.append(line);
  });

  box.append(button('+ 카테고리 추가', 'mini-btn add', () => {
    cats.push({ id: uid(), name: '새 카테고리' });
    saveNow('board');
    renderBoard();
    const inputs = $('board-cat-manager').querySelectorAll('.row-value');
    inputs[inputs.length - 1]?.select();
  }));

  return box;
}

function filteredPosts() {
  const posts = [...state.board.posts].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (boardFilter === 'all') return posts;
  if (boardFilter === 'none') return posts.filter((p) => !catExists(p.catId));
  return posts.filter((p) => p.catId === boardFilter);
}

// 글 목록
function makePostList() {
  const wrap = el('div');

  if (canWrite()) {
    const top = el('div', 'board-top');
    top.append(button('+ 글쓰기', 'btn', () => {
      boardView = { mode: 'write', id: null };
      renderBoard();
    }));
    wrap.append(top);
  }

  const posts = filteredPosts();
  if (posts.length === 0) {
    wrap.append(el('p', 'empty', '아직 글이 없어요.'));
    return wrap;
  }

  const list = el('ul', 'post-list');
  const pageKey = `board:${boardFilter}`;  // 카테고리마다 따로 기억해요
  const range = pageRange(pageKey, posts.length, PER_PAGE.board);
  posts.slice(range.start, range.end).forEach((post, i) => {
    const index = range.start + i;
    const li = el('li');
    li.append(el('span', 'post-no', String(posts.length - index)), el('span', 'tag', catName(post.catId)));
    if (isLockedPost(post)) li.append(postLockIcon());
    li.append(routeLink(`board/${post.id}`, 'post-title', post.title || '(제목 없음)'));
    const n = commentCount(`post:${post.id}`);
    if (n) li.append(el('span', newCommentsOn(`post:${post.id}`) ? 'comment-cnt is-new' : 'comment-cnt', `[${n}]`));
    if (isFresh(post.createdAt)) li.append(freshBadge());
    li.append(el('span', 'post-date', formatShort(post.createdAt)));
    list.append(li);
  });
  wrap.append(list);
  const nav = pager(pageKey, range, renderBoard, $('page-board'));
  if (nav) wrap.append(nav);
  return wrap;
}

// 글 하나 보기
function makePostView(id) {
  const post = state.board.posts.find((p) => p.id === id);
  if (!post) {
    boardView = { mode: 'list' };
    return makePostList();
  }

  const locked = isLockedPost(post);
  const opened = locked ? openedPosts.get(post.id) : null;

  const article = el('article', locked ? 'post-view is-secret' : 'post-view');
  const head = el('div', 'post-head');
  head.append(el('span', 'tag', catName(post.catId)), el('h3', 'post-view-title', post.title || '(제목 없음)'));
  if (locked) head.append(lockBadge());
  head.append(el('span', 'post-date', formatDateTime(post.createdAt)));

  const actions = el('div', 'form-actions');
  actions.append(
    button('← 목록', 'mini-btn', () => backToList(() => {
      boardView = { mode: 'list' };
      renderBoard();
    })),
    shareButton(() => ({ title: post.title || '게시판 글', route: `board/${post.id}` })),
  );

  // 연 비밀글은 다시 잠글 수 있어요 (이 화면에서만 닫혀요)
  if (opened) {
    actions.append(button('다시 잠그기', 'mini-btn', () => {
      openedPosts.delete(post.id);
      renderBoard();
    }));
  }

  if (canWrite()) {
    // 잠긴 비밀글은 비밀번호로 연 다음에 고칠 수 있어요. 지우기는 비밀번호를 잊었을 때도 돼요
    if (!locked || opened) {
      actions.append(button('수정', 'mini-btn', () => {
        boardView = { mode: 'write', id: post.id };
        renderBoard();
      }));
    }
    actions.append(confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
      state.board.posts = state.board.posts.filter((p) => p.id !== post.id);
      openedPosts.delete(post.id);
      saveNow('board').then((ok) => { if (ok) forgetComments(`post:${post.id}`); });
      boardView = { mode: 'list' };
      renderBoard();
      renderNews();
    }));
  }

  if (locked && !opened) {
    article.append(head, makeUnlockBox(post), actions);
    return article;
  }
  const shown = opened ? { ...post, body: opened.body, format: opened.format } : post;
  article.append(head, renderPostBody(shown), actions);
  // 비밀글에는 댓글을 달지 않아요 (댓글은 누구나 읽을 수 있어서)
  if (!locked) article.append(commentSection(`post:${post.id}`, { title: 'COMMENT' }));
  return article;
}

// 글쓰기·글 고치기
function makePostForm(id) {
  const existing = id ? state.board.posts.find((p) => p.id === id) : null;
  const form = el('form', 'post-form');

  const cat = el('select', 'edit-input');
  [{ id: '', name: '분류 없음' }, ...state.board.cats].forEach((c) => {
    const option = el('option', '', c.name || '(이름 없음)');
    option.value = c.id;
    cat.append(option);
  });
  if (existing) cat.value = catExists(existing.catId) ? existing.catId : '';
  else if (catExists(boardFilter)) cat.value = boardFilter;
  else cat.value = state.board.cats[0]?.id ?? '';

  const title = textInput(existing?.title || '', '제목', () => {});
  title.required = true;
  title.maxLength = 100;
  // 비밀글을 고칠 때는 비밀번호로 연 본문을 칸에 넣어요
  const opened = existing && isLockedPost(existing) ? openedPosts.get(existing.id) : null;
  const editor = bodyEditor(opened ? { ...existing, body: opened.body, format: opened.format } : existing);

  // 비밀글 칸: 체크하면 비밀번호 칸이 나와요
  const secretBox = el('div', 'post-secret');
  const secretLabel = el('label', 'gb-secret');
  const secret = el('input');
  secret.type = 'checkbox';
  secret.checked = Boolean(opened);
  secretLabel.append(secret, lockIcon(), el('span', '', '비밀글로 쓰기 (비밀번호를 아는 사람만 볼 수 있어요)'));
  const pw = el('input', 'edit-input');
  pw.type = 'password';
  pw.placeholder = `비밀번호 (${PostLock.MIN_LENGTH}자 이상, 글자 섞어서)`;
  pw.autocomplete = 'new-password';
  pw.value = opened?.password || '';
  pw.setAttribute('aria-label', '비밀글 비밀번호');
  const pwRow = el('div', 'post-secret-pw');
  pwRow.append(pw, el('p', 'post-secret-note',
    '본문을 이 비밀번호로 잠가서 저장해요. 비밀번호는 어디에도 남지 않아서, 잊어버리면 주인도 열 수 없어요. '
    + '제목은 목록에 그대로 보이고, 본문에 넣은 사진은 잠기지 않아서 사진 주소를 아는 사람은 볼 수 있어요. '
    + '길고 남이 짐작하기 어려운 비밀번호일수록 안전해요.'));
  pwRow.hidden = !secret.checked;
  secret.addEventListener('change', () => {
    pwRow.hidden = !secret.checked;
    if (secret.checked) pw.focus();
  });
  secretBox.append(secretLabel, pwRow);
  secretBox.hidden = !PostLock.supported();
  const status = el('p', 'post-secret-status');
  status.setAttribute('role', 'status');

  const actions = el('div', 'form-actions');
  const submit = el('button', 'btn', existing ? '수정하기' : '올리기');
  submit.type = 'submit';
  actions.append(
    button('취소', 'mini-btn', () => {
      boardView = existing ? { mode: 'read', id: existing.id } : { mode: 'list' };
      renderBoard();
    }),
    submit,
  );

  form.append(field('카테고리', cat), field('제목', title), editor.element, secretBox, status, actions);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const content = { body: editor.value(), format: editor.format() };
    const data = { catId: cat.value || null, title: title.value.trim() };
    const wantLock = secret.checked && PostLock.supported();
    const pwProblem = wantLock ? PostLock.problem(pw.value) : '';
    if (pwProblem) {
      status.textContent = pwProblem;
      pw.focus();
      return;
    }
    if (wantLock) {
      // 본문은 잠긴 상자에만 넣고, 바깥 본문 칸은 비워요
      submit.disabled = true;
      status.textContent = '비밀번호로 잠그는 중…';
      data.lock = await PostLock.lock(content, pw.value);
      data.body = '';
      data.format = 'rich';
      submit.disabled = false;
    } else {
      Object.assign(data, content);
    }
    let postId;
    if (existing) {
      if (!wantLock) delete existing.lock;
      Object.assign(existing, data, { updatedAt: new Date().toISOString() });
      postId = existing.id;
    } else {
      postId = uid();
      state.board.posts.push({ id: postId, createdAt: new Date().toISOString(), ...data });
    }
    // 방금 쓴 사람은 비밀번호를 다시 안 넣어도 바로 볼 수 있게 열어 둬요
    if (wantLock) openedPosts.set(postId, { ...content, password: pw.value });
    else openedPosts.delete(postId);
    saveNow('board');
    boardView = { mode: 'read', id: postId };
    renderBoard();
    renderNews();
  });

  setTimeout(() => title.focus(), 0);
  return form;
}


/* ---------- 12. 홈: 최근 소식 (다이어리·게시판·사진첩에서 자동으로 모아요) ---------- */

function renderNews() {
  const items = [
    ...state.diary.map((d) => ({
      type: '다이어리', title: d.title, at: d.createdAt || d.date, route: `${ADDRESS.diary}/${d.id}`,
    })),
    ...state.board.posts.map((p) => ({
      type: '게시판', title: p.title, at: p.createdAt, route: `${ADDRESS.board}/${p.id}`,
    })),
    ...state.photos.map((ph) => ({
      type: '사진첩', title: ph.caption || '새 사진', at: ph.createdAt, route: `${ADDRESS.photos}/${photoKey(ph.id)}`,
    })),
  ]
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, 5);

  const list = $('news-list');
  list.replaceChildren();
  if (items.length === 0) {
    list.append(el('li', 'empty', '아직 소식이 없어요.'));
    return;
  }
  items.forEach((item) => {
    const li = el('li');
    li.append(
      el('span', 'tag', item.type),
      routeLink(item.route, 'news-link', item.title || '(제목 없음)'),
    );
    if (isFresh(item.at)) li.append(freshBadge());
    li.append(el('span', 'date', formatShort(item.at)));
    list.append(li);
  });
}


/* ---------- 12-1. 새 글 표시 ----------
   · 누구에게나: 3일 안에 올라온 다이어리 · 사진 · 게시판 글 · 방명록 · 최근 소식에 작은 "N" 표시
   · 주인에게만: 마지막으로 본 뒤에 새로 생긴 방명록 · 댓글 · 타임캡슐에 "NEW" 표시,
     메뉴 동그라미(방명록 · 사진첩 · 게시판)에는 새로 온 개수가 빨간 점으로 떠요.
     그 메뉴를 열면 "다 봤어요"로 기억해요 (이 브라우저에만 기억해요). */

const FRESH_MS = 3 * 24 * 60 * 60 * 1000;
const SEEN_KEY = 'rastabannest:ownerSeen';
const SEEN_AREA = { guestbook: 'guestbook', capsule: 'guestbook', photos: 'photos', board: 'board' };
let ownerSeen = null;  // 마지막으로 본 때 { guestbook, photos, board } (메뉴 숫자는 이걸로)
let seenBefore = {};   // 이번에 들어왔을 때의 기준 (NEW 표시는 이걸로, 그래서 메뉴를 열어도 이번엔 계속 보여요)

// 3일 안에 올라왔는지
function isFresh(at) {
  const t = Date.parse(at);
  return Number.isFinite(t) && Date.now() - t < FRESH_MS && Date.now() - t > -60000;
}

// 작은 N 표시
function freshBadge() {
  const badge = el('span', 'new-badge', 'N');
  badge.setAttribute('role', 'img');
  badge.setAttribute('aria-label', '새 글');
  badge.title = '3일 안에 올라온 새 글';
  return badge;
}

// 주인용 NEW 표시
function unseenChip() {
  const chip = el('span', 'unseen-chip', 'NEW');
  chip.title = '마지막으로 본 뒤에 새로 왔어요';
  return chip;
}

function loadOwnerSeen() {
  try {
    ownerSeen = JSON.parse(localGet(SEEN_KEY) || 'null');
  } catch {
    ownerSeen = null;
  }
  if (!ownerSeen || typeof ownerSeen !== 'object') {
    // 처음엔 3일 전부터 본 걸로 쳐요 (그동안 온 건 NEW로 보여요)
    const start = new Date(Date.now() - FRESH_MS).toISOString();
    ownerSeen = { guestbook: start, photos: start, board: start };
  }
  ['guestbook', 'photos', 'board'].forEach((area) => {
    if (!Number.isFinite(Date.parse(ownerSeen[area]))) ownerSeen[area] = new Date().toISOString();
  });
  seenBefore = { ...ownerSeen };
}
loadOwnerSeen();

// 주인이 아직 못 본 것인지 (area: guestbook · photos · board)
function isUnseen(area, at) {
  return owner && Date.parse(at) > Date.parse(seenBefore[area]);
}

// 댓글 이름표(guestbook:… / photo:… / post:…) → 어느 메뉴 것인지
function commentArea(target) {
  if (target.startsWith('guestbook:')) return 'guestbook';
  if (target.startsWith('photo:')) return 'photos';
  return 'board';
}

// 손님이 남긴 것만 세요 (주인이 쓴 건 빼고)
function unseenCount(area, since) {
  const after = (at) => Date.parse(at) > Date.parse(since);
  let n = 0;
  if (commentsReady) {
    comments.forEach((list, target) => {
      if (commentArea(target) === area) n += list.filter((c) => !c.byOwner && after(c.createdAt)).length;
    });
  }
  if (area === 'guestbook') {
    n += (state.guestbook || []).filter((e) => after(e.createdAt)).length;
    n += capsules.filter((c) => !c.byOwner && after(c.createdAt)).length;
  }
  return n;
}

// 이 페이지를 열었으니 "다 봤어요" (메뉴 숫자가 사라져요)
function noteSeen() {
  const area = SEEN_AREA[currentPage];
  if (!owner || !area) return;
  ownerSeen[area] = new Date().toISOString();
  localSet(SEEN_KEY, JSON.stringify(ownerSeen));
  updateTabBadges();
}

// 메뉴 동그라미의 빨간 숫자 점 (주인에게만)
function updateTabBadges() {
  tabs.forEach((tab) => {
    tab.querySelector('.tab-new')?.remove();
    tab.removeAttribute('title');
    const area = SEEN_AREA[tab.dataset.page];
    if (!owner || !area || !ownerSeen) return;
    const n = unseenCount(area, ownerSeen[area]);
    if (!n) return;
    const dot = el('span', 'tab-new', n > 99 ? '99+' : String(n));
    dot.setAttribute('aria-hidden', 'true');
    (tab.querySelector('.story-ring') || tab).append(dot);
    tab.title = `새로 온 글·댓글 ${n}개`;
  });
}


/* ---------- 13. 방명록 ----------
   누구나 읽고, 쓰기는 회원만 (supabase/members.sql 을 돌리기 전에는 누구나 쓸 수 있어요).
   지우기·차단은 주인만 할 수 있어요. */

let member = null;  // 로그인한 회원 { nickname, banned } / 아니면 null

/* ---------- 13-1. 댓글 (방명록 · 사진 · 게시판 글) ----------
   누구나 읽고, 달기는 회원만 (이름은 닉네임으로 저절로 붙어요). 지우기·차단은 주인만.
   회원제를 켜기 전에는 손님 누구나 이름을 적고 달 수 있어요.
   주인으로 로그인해서 달면 이름 칸 없이 "주인" 표시가 붙어요.
   (Supabase에 comments 표를 만들기 전에는 댓글 칸이 아예 안 보여요) */

const comments = new Map();  // 'post:글id' 같은 이름표 → [댓글, …]
let commentsReady = false;

async function reloadComments() {
  try {
    const list = await Store.listComments();
    comments.clear();
    list.forEach((c) => {
      if (!comments.has(c.target)) comments.set(c.target, []);
      comments.get(c.target).push(c);
    });
    commentsReady = true;
  } catch {
    commentsReady = false;
  }
  renderCommentPlaces();
  updateTabBadges();
}

// 댓글이 들어가는 곳(방명록 · 게시판 · 사진첩)을 다시 그려요
function renderCommentPlaces() {
  renderGuestbook();
  renderBoard();
  renderGallery();
}

// 주인이 아직 못 본 댓글이 있는지 (댓글 수가 빨갛게)
function newCommentsOn(target) {
  return owner && (comments.get(target) || []).some((c) => !c.byOwner && isUnseen(commentArea(target), c.createdAt));
}

function commentCount(target) {
  return commentsReady ? comments.get(target)?.length || 0 : 0;
}

// 방명록·사진·글을 지울 때 거기 달린 댓글도 같이 지워요
function forgetComments(target) {
  if (!commentCount(target)) return;
  comments.delete(target);
  Store.removeCommentsFor(target);
}

/* ---------- 손님 글 지키기: 사람 확인(캡차) · 주인 이름 흉내 막기 ----------
   방명록·댓글·타임캡슐을 보낼 때, Cloudflare Turnstile이 "사람 맞아요" 표를 줘요.
   보통은 아무것도 안 보이고 지나가고, 수상할 때만 체크 칸이 잠깐 떠요.
   Cloudflare 코드는 손님이 처음 글을 보낼 때만 불러와요 (주인 화면에는 안 들어와요).
   config.js 의 TURNSTILE_SITEKEY 가 비어 있으면 확인 없이 예전처럼 보내요. */
const Captcha = (() => {
  const SITEKEY = (typeof TURNSTILE_SITEKEY === 'string' ? TURNSTILE_SITEKEY : '').trim();
  const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  let loading = null;

  function load() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = TT.scriptURL(SCRIPT);
        s.async = true;
        s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('no turnstile')));
        s.onerror = () => reject(new Error('load failed'));
        document.head.append(s);
      }).catch((e) => { loading = null; throw e; });
    }
    return loading;
  }

  // action: 'guestbook' | 'comment' | 'capsule' (저장소가 같은 칸의 표인지 확인해요)
  // slot: 확인 칸이 떠야 할 때 들어갈 자리. 설정이 없으면 null, 실패하면 오류를 던져요
  async function token(action, slot) {
    if (!SITEKEY) return null;
    const ts = await load();
    return new Promise((resolve, reject) => {
      const box = el('div', 'captcha-box');
      slot.append(box);
      let id = null;
      let timer = null;
      let done = false;
      const finish = (fn, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { if (id !== null) ts.remove(id); } catch { /* 이미 사라졌어요 */ }
        box.remove();
        fn(value);
      };
      timer = setTimeout(() => finish(reject, new Error('timeout')), 120000);
      try {
        id = ts.render(box, {
          sitekey: SITEKEY,
          action,
          appearance: 'interaction-only',
          theme: 'dark',
          language: 'ko',
          callback: (t) => finish(resolve, t),
          'error-callback': () => { finish(reject, new Error('captcha error')); return true; },
          'expired-callback': () => finish(reject, new Error('expired')),
          'timeout-callback': () => finish(reject, new Error('timeout')),
        });
      } catch (e) {
        finish(reject, e);
      }
    });
  }

  return { token, enabled: () => Boolean(SITEKEY) };
})();

// 손님 글 보내기 직전: 사람 확인 표 받기. 주인이거나 캡차가 꺼져 있으면 null
// 실패하면 status에 안내를 적고 false를 돌려줘요
async function guestToken(action, slot, status) {
  if (canWrite() || !Captcha.enabled()) return null;
  status.textContent = '사람인지 확인하는 중… (체크 칸이 뜨면 눌러 주세요)';
  try {
    return await Captcha.token(action, slot);
  } catch {
    status.textContent = '사람 확인을 하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
    return false;
  }
}

// 로그인·가입처럼 Supabase 로그인 쪽에 보낼 때: 그쪽에 캡차가 켜져 있으면 표를 받아서 한 번 더 보내요
// (꺼져 있으면 Cloudflare 코드를 아예 안 불러와요)
async function withCaptcha(send, slot, status) {
  const first = await send(null);
  if (!first.captcha || !Captcha.enabled()) return first;
  const before = status.textContent;
  status.textContent = '사람인지 확인하는 중… (체크 칸이 뜨면 눌러 주세요)';
  let token;
  try {
    token = await Captcha.token('auth', slot);
  } catch {
    return { ok: false, message: '사람 확인을 하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  }
  status.textContent = before;
  return send(token);
}

// 손님 글이 거절됐을 때 보여 줄 말
function guestFailMessage(what) {
  switch (Store.writeProblem()) {
    case 'login': return '로그인이 풀렸어요. 다시 로그인해 주세요.';
    case 'banned': return '차단된 계정이라 글을 남길 수 없어요.';
    case 'reserved_name': return '주인 이름이나 "주인 · 관리자" 같은 이름은 쓸 수 없어요. 다른 이름을 적어 주세요.';
    case 'daily_limit': return '오늘 남길 수 있는 만큼 다 남겼어요. 내일 다시 와 주세요.';
    case 'rate_limit': return '지금 글이 너무 많이 들어와서 잠깐 쉬는 중이에요. 조금 뒤에 다시 해 주세요.';
    case 'captcha': return '사람 확인이 안 됐어요. 다시 한 번 눌러 주세요.';
    default: return `${what} 잠시 뒤에 다시 해 주세요.`;
  }
}

// 손님이 쓰면 안 되는 이름인지 (저장소 supabase/name-guard.sql 과 같은 규칙. 최종 판단은 저장소가 해요)
const RESERVED_NAMES = ['블프', '주인', '주인장', '홈피주인', '관리자', '운영자', 'owner', 'admin', 'administrator'];
const normalizeName = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]/g, '');
function isReservedName(name) {
  const n = normalizeName(name);
  if (!n) return false;
  return [state.ownerName || DEFAULTS.ownerName, ...RESERVED_NAMES].some((x) => normalizeName(x) === n);
}
const COMMENT_NAME_KEY = 'rastabannest:commentName';  // 회원제를 켜기 전, 손님이 적은 이름을 기억해 두는 자리
const RESERVED_NAME_MSG = '주인 이름이나 "주인 · 관리자" 같은 이름은 쓸 수 없어요. 다른 이름을 적어 주세요.';

// 주인만: 회원 차단 / 차단 풀기 단추 (방명록 글·댓글 옆). 차단되면 방명록·댓글을 더 못 남겨요
function banButton(memberId, name, banned) {
  return confirmButton(banned ? '차단 풀기' : '차단', 'gb-del', banned ? '정말 풀기?' : '정말 차단?', async () => {
    if (!(await Store.setMemberBanned(memberId, !banned))) {
      ownerMessage('차단 설정을 바꾸지 못했어요 ✕', { stay: true });
      return;
    }
    // 그 회원이 쓴 방명록·댓글 모두에 표시를 맞춰요
    state.guestbook.forEach((e) => { if (e.memberId === memberId) e.banned = !banned; });
    comments.forEach((items) => items.forEach((c) => { if (c.memberId === memberId) c.banned = !banned; }));
    renderCommentPlaces();
    ownerMessage(banned ? `${name} 님 차단을 풀었어요` : `${name} 님을 차단했어요. 이제 방명록·댓글을 남길 수 없어요`);
  });
}

// 댓글 목록 + 쓰는 칸
//   folded: true 이면 "댓글 달기"를 눌러야 쓰는 칸이 열려요 (방명록처럼 글이 많은 곳)
//   title:  위에 붙일 제목 (예: COMMENT)
//   onChange: 댓글이 달리거나 지워진 뒤에 할 일 (숫자 고치기 같은 것)
function commentSection(target, { folded = false, title = '', onChange = () => {} } = {}) {
  const wrap = el('div', 'comments');
  if (!commentsReady) return wrap;

  const heading = title ? el('p', 'comment-title') : null;
  const list = el('ul', 'comment-list');
  const form = el('form', 'comment-form');
  const mine = canWrite();
  const gated = Store.membersOn() && !mine && !member;       // 회원제인데 로그인 안 한 손님
  const banned = !mine && Boolean(member?.banned);

  const nameInput = el('input', 'comment-input comment-name-input');
  nameInput.type = 'text';
  nameInput.placeholder = '이름';
  nameInput.maxLength = 20;
  nameInput.value = localGet(COMMENT_NAME_KEY) || '';
  nameInput.setAttribute('aria-label', '댓글 쓴 사람 이름');
  nameInput.hidden = mine || Boolean(member);  // 주인은 "주인" 표시, 회원은 닉네임이 붙어요

  const msgInput = el('input', 'comment-input comment-msg-input');
  msgInput.type = 'text';
  msgInput.placeholder = mine ? '주인 댓글 달기' : banned ? '차단된 계정이라 댓글을 달 수 없어요' : member ? `${member.nickname} 님으로 댓글 달기` : '댓글을 남겨 주세요';
  msgInput.maxLength = 300;
  msgInput.setAttribute('aria-label', '댓글 내용');
  msgInput.disabled = banned;

  const submit = el('button', 'mini-btn', '달기');
  submit.type = 'submit';
  submit.disabled = banned;
  const status = el('p', 'comment-status');
  status.setAttribute('aria-live', 'polite');
  const captchaSlot = el('div', 'captcha-slot');  // 사람 확인 칸이 필요할 때만 여기 떠요
  if (gated) {
    // 로그인 안 한 손님: 쓰는 칸 대신 로그인 / 회원가입
    form.classList.add('is-gate');
    form.append(
      el('span', 'comment-gate-text', '댓글은 회원만 달 수 있어요.'),
      button('로그인', 'link-btn', () => openMember('login')),
      button('회원가입', 'link-btn', () => openMember('signup')),
    );
  } else {
    form.append(nameInput, msgInput, submit, captchaSlot, status);
  }

  const toggle = folded ? button('', 'comment-toggle', () => {
    form.hidden = !form.hidden;
    if (!form.hidden && !gated) (nameInput.hidden || nameInput.value ? msgInput : nameInput).focus();
    drawCount();
  }) : null;
  if (folded) form.hidden = true;

  function drawCount() {
    const n = commentCount(target);
    if (heading) heading.textContent = n ? `${title} (${n})` : title;
    if (toggle) toggle.textContent = form.hidden ? '↳ 댓글 달기' : '닫기';
  }

  function drawList() {
    const items = comments.get(target) || [];
    list.replaceChildren(...items.map((c) => {
      const li = el('li', c.byOwner ? 'comment is-owner' : 'comment');
      const head = el('div', 'comment-head');
      head.append(el('strong', 'comment-name', c.name));
      if (canWrite() && c.banned) head.append(el('span', 'gb-banned', '차단됨'));
      if (c.byOwner) {
        // 주인 표시: 디데이처럼 보라·형광 파랑 반반 하트
        const heart = ddayHeart('comment-heart');
        heart.removeAttribute('aria-hidden');
        heart.setAttribute('role', 'img');
        heart.setAttribute('aria-label', '주인');
        heart.title = '주인';
        head.append(heart);
      }
      if (!c.byOwner && isUnseen(commentArea(target), c.createdAt)) head.append(unseenChip());
      head.append(el('span', 'comment-date', formatDateTime(c.createdAt)));
      if (canWrite()) {
        head.append(confirmButton('삭제', 'gb-del', '정말 삭제?', async () => {
          if (await Store.removeComment(c.id)) {
            comments.set(target, (comments.get(target) || []).filter((x) => x.id !== c.id));
            drawList();
            onChange();
          } else {
            ownerMessage('댓글을 지우지 못했어요 ✕', { stay: true });
          }
        }));
        if (c.memberId) head.append(banButton(c.memberId, c.name, Boolean(c.banned)));
      }
      li.append(head, el('p', 'comment-text', c.message));
      return li;
    }));
    list.hidden = items.length === 0;
    drawCount();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (gated) return;
    const byOwner = canWrite();
    const name = byOwner ? (state.ownerName || '주인').trim().slice(0, 20) || '주인' : member ? member.nickname : nameInput.value.trim();
    const message = msgInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    if (!message) { msgInput.focus(); return; }
    if (!byOwner && !member && isReservedName(name)) {
      status.textContent = RESERVED_NAME_MSG;
      nameInput.focus();
      return;
    }
    if (submit.disabled) return;

    submit.disabled = true;
    const token = await guestToken('comment', captchaSlot, status);
    if (token === false) { submit.disabled = false; return; }
    status.textContent = '다는 중…';
    const added = await Store.addComment(target, name, message, byOwner, token);
    submit.disabled = false;
    if (!added) {
      status.textContent = guestFailMessage('댓글을 달지 못했어요.');
      memberTrouble();
      return;
    }
    status.textContent = '';
    if (!byOwner && !member) localSet(COMMENT_NAME_KEY, name);
    if (!comments.has(target)) comments.set(target, []);
    comments.get(target).push(added);
    msgInput.value = '';
    drawList();
    onChange();
  });

  drawList();
  if (heading) wrap.append(heading);
  wrap.append(list);
  if (toggle) wrap.append(toggle);
  wrap.append(form);
  return wrap;
}

async function reloadGuestbook() {
  try {
    state.guestbook = await Store.listGuestbook();
  } catch {
    $('gb-status').textContent = '방명록을 불러오지 못했어요. 새로고침해 주세요.';
  }
  // 비밀글 체크 칸은 저장소에 비밀글 설정이 되어 있을 때만 보여요
  $('gb-secret-wrap').hidden = !Store.canSecret();
  renderGuestbook();
  updateTabBadges();
}

$('gb-secret-icon').append(lockIcon());

// 주인으로 로그인·로그아웃했을 때 다시 불러올 목록들 (비밀글 내용이 주인에게만 오니까)
function reloadPrivateLists() {
  reloadGuestbook();
  reloadCapsules();
}

function renderGuestbook() {
  const entries = [...state.guestbook].reverse();  // 새 글이 위로
  const range = pageRange('guestbook', entries.length, PER_PAGE.guestbook);
  $('gb-list').replaceChildren(...entries.slice(range.start, range.end).map((entry) => {
    const article = el('article', entry.secret ? 'gb-entry is-secret' : 'gb-entry');
    const head = el('div', 'gb-head');
    const info = el('span', '', entry.createdAt ? formatDateTime(entry.createdAt) : entry.date || '');

    if (canWrite()) {
      info.append(confirmButton('삭제', 'gb-del', '정말 삭제?', async () => {
        if (await Store.removeGuestbook(entry.id)) {
          state.guestbook = state.guestbook.filter((e) => e.id !== entry.id);
          forgetComments(`guestbook:${entry.id}`);
          renderGuestbook();
        } else {
          ownerMessage('방명록 글을 지우지 못했어요 ✕', { stay: true });
        }
      }));
      // 회원이 쓴 글이면 그 사람을 차단하거나 풀 수 있어요 (차단되면 방명록·댓글을 더 못 남겨요)
      if (entry.memberId) info.append(banButton(entry.memberId, entry.name, entry.banned));
    }

    const who = el('span', 'gb-who');
    who.append(el('strong', '', entry.name));
    if (canWrite() && entry.banned) who.append(el('span', 'gb-banned', '차단됨'));
    if (entry.secret) who.append(lockBadge());
    if (isUnseen('guestbook', entry.createdAt)) who.append(unseenChip());
    else if (isFresh(entry.createdAt)) who.append(freshBadge());
    head.append(who, info);

    // 비밀글: 주인에게는 내용이 보이고, 손님에게는 내용이 아예 안 와요 (message가 비어 있어요)
    // 비밀글에는 댓글을 달지 않아요 (댓글은 누구나 읽을 수 있어서 비밀이 새어 나가요)
    if (entry.secret && entry.message == null) {
      article.append(head, el('p', 'gb-body gb-locked', '주인만 볼 수 있는 비밀글이에요.'));
    } else if (entry.secret) {
      article.append(head, el('p', 'gb-body', entry.message));
    } else {
      article.append(head, el('p', 'gb-body', entry.message), commentSection(`guestbook:${entry.id}`, { folded: true }));
    }
    return article;
  }));
  if (entries.length === 0) $('gb-list').append(el('p', 'empty', '아직 방명록이 없어요. 첫 한 줄을 남겨 주세요 ^_^'));
  const nav = pager('guestbook', range, renderGuestbook, $('gb-list'));
  if (nav) $('gb-list').append(nav);
}

/* ---------- 회원 (방명록 · 댓글 쓰기용) ----------
   supabase/members.sql 을 돌리면 켜져요. 이메일로 가입하고, 확인 메일의 링크를 눌러야 회원이 돼요.
   회원 이름은 가입할 때 정한 닉네임으로 저절로 붙어요 (남의 이름으로 못 써요).
   최종 판단은 저장소가 해요. 여기서는 지금 상태에 맞는 칸을 보여 주기만 해요. */

const NICK_MSG = {
  taken: '이미 누가 쓰고 있는 닉네임이에요. 다른 걸로 정해 주세요.',
  reserved: '주인 이름이나 "주인 · 관리자" 같은 이름은 쓸 수 없어요.',
  invalid: '닉네임은 한글 · 영어 · 숫자로 1~20자까지 적어 주세요.',
  login: '로그인이 풀렸어요. 다시 로그인해 주세요.',
  owner: '주인 계정은 회원으로 가입하지 않아도 돼요.',
  error: '확인하지 못했어요. 잠시 뒤에 다시 해 주세요.',
};

// 지금 누가 로그인돼 있는지 다시 보고, 쓰는 칸을 맞춰요
async function refreshMember() {
  let needNick = null;
  member = null;
  if (Store.membersOn() && !loadFailed && !owner) {
    try {
      const found = await Store.currentMember();
      if (found?.needNick) needNick = found.needNick;
      else member = found;
    } catch { /* 못 물어봤으면 로그인 안 한 걸로 봐요 */ }
  }
  renderGbForm();
  renderCommentPlaces();
  // 닉네임을 그새 누가 가져갔으면 새로 정해요
  if (needNick && !memberDialog.open) {
    openMember('nick');
    if (needNick !== 'invalid') $('member-msg').textContent = NICK_MSG[needNick];
  }
}

// 글이 거절됐을 때: 로그인이 풀렸거나 차단된 거면 화면도 거기에 맞춰요
function memberTrouble() {
  const why = Store.writeProblem();
  if (Store.membersOn() && (why === 'login' || why === 'banned')) refreshMember();
}

function renderGbForm() {
  const gated = Store.membersOn() && !canWrite() && !member;
  const banned = !canWrite() && Boolean(member?.banned);
  $('gb-gate').hidden = !gated;
  $('gb-form').hidden = gated;
  $('gb-writer').hidden = Boolean(member);
  $('gb-writer').required = !member;
  $('gb-message').disabled = banned;
  $('gb-form').querySelector('[type="submit"]').disabled = banned;

  const me = $('gb-me');
  me.replaceChildren();
  if (!member) return;
  const who = el('span');
  who.append(el('strong', '', member.nickname), ' 님으로 남겨요');
  me.append(
    who,
    button('로그아웃', 'link-btn', async () => {
      await Store.signOutMember();
      $('gb-status').textContent = '';
      refreshMember();
    }),
    // 차단된 회원은 스스로 탈퇴할 수 없어요 (다시 가입해서 차단을 푸는 걸 막아요)
    ...(banned ? [] : [confirmButton('탈퇴', 'gb-del', '정말 탈퇴? (남긴 글은 남아요)', async () => {
      const done = await Store.leaveMember();
      $('gb-status').textContent = done ? '탈퇴했어요. 이메일과 계정을 지웠어요.' : '탈퇴하지 못했어요. 잠시 뒤에 다시 해 주세요.';
      refreshMember();
    })]),
  );
  if (banned) me.append(el('span', 'gb-banned', '차단된 계정이라 방명록·댓글을 남길 수 없어요'));
}

// 회원 창: 모드마다 보이는 칸과 글자
const memberDialog = $('member');
let memberMode = 'login';
const MEMBER_MODES = {
  login: { title: '로그인', submit: '로그인', fields: ['email', 'password'], next: 'signup', nextText: '처음이에요 → 회원가입', forgot: true, note: '' },
  signup: {
    title: '회원가입', submit: '가입하기', fields: ['nick', 'email', 'password', 'password2'], next: 'login', nextText: '이미 가입했어요 → 로그인',
    note: '이메일은 가입 확인 · 로그인 · 비밀번호 찾기에만 쓰고, 다른 사람에게 보이지 않아요. 탈퇴하면 바로 지워져요. 만 14세부터 가입할 수 있어요.',
  },
  forgot: { title: '비밀번호 찾기', submit: '메일 보내기', fields: ['email'], next: 'login', nextText: '← 로그인', note: '가입한 이메일로 비밀번호를 다시 정하는 링크를 보내요.' },
  newpw: { title: '새 비밀번호', submit: '바꾸기', fields: ['password', 'password2'], note: '앞으로 쓸 비밀번호를 정해 주세요.' },
  nick: { title: '닉네임 정하기', submit: '정하기', fields: ['nick'], note: '글을 남길 때 쓸 닉네임을 정하면 가입이 끝나요.' },
};

function setMemberMode(mode) {
  memberMode = mode;
  const m = MEMBER_MODES[mode];
  $('member-title').textContent = m.title;
  $('member-submit').textContent = m.submit;
  $('member-note').textContent = m.note;
  $('member-note').hidden = !m.note;
  $('member-switch').textContent = m.nextText || '';
  $('member-switch').hidden = !m.next;
  $('member-forgot').hidden = !m.forgot;
  $('member-msg').textContent = '';
  $('member-form').querySelectorAll('[data-field]').forEach((label) => {
    const on = m.fields.includes(label.dataset.field);
    const input = label.querySelector('input');
    label.hidden = !on;
    input.disabled = !on;
    input.required = on;
  });
  const fresh = m.fields.includes('password2');  // 새로 정하는 비밀번호
  $('member-password').autocomplete = fresh ? 'new-password' : 'current-password';
  $('member-password').placeholder = fresh ? '8자 이상' : '';
}

function openMember(mode) {
  if (loadFailed) {
    $('gb-status').textContent = '인터넷 저장소에 연결되지 않았어요. 새로고침해 주세요.';
    return;
  }
  setMemberMode(mode);
  if (!memberDialog.open) memberDialog.showModal();
  $('member-form').querySelector('[data-field]:not([hidden]) input')?.focus();
}

$('gb-login').addEventListener('click', () => openMember('login'));
$('gb-signup').addEventListener('click', () => openMember('signup'));
$('member-switch').addEventListener('click', () => openMember(MEMBER_MODES[memberMode].next));
$('member-forgot').addEventListener('click', () => openMember('forgot'));
$('member-cancel').addEventListener('click', () => memberDialog.close());
memberDialog.addEventListener('close', () => $('member-form').reset());

const memberCaptcha = (send) => withCaptcha(send, $('member-captcha'), $('member-msg'));

// 아직 메일 확인을 안 했으면: 확인 메일 다시 보내기
function resendButton(email) {
  const again = button('확인 메일 다시 보내기', 'link-btn', async () => {
    again.disabled = true;
    const sent = await memberCaptcha((token) => Store.resendConfirm(email, token));
    $('member-msg').textContent = sent.ok ? '확인 메일을 다시 보냈어요. (안 보이면 스팸함도 봐 주세요)' : sent.message;
  });
  return again;
}

$('member-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = $('member-submit');
  if (submit.disabled) return;
  const msg = $('member-msg');
  const mode = memberMode;
  const { fields } = MEMBER_MODES[mode];
  const nickname = $('member-nick').value.trim();
  const email = $('member-email').value.trim();
  const password = $('member-password').value;

  if (fields.includes('password2')) {
    if (password.length < 8) { msg.textContent = '비밀번호는 8자 이상으로 적어 주세요.'; return; }
    if (password !== $('member-password2').value) { msg.textContent = '비밀번호 두 칸이 서로 달라요.'; return; }
  }

  submit.disabled = true;
  msg.textContent = '확인하는 중…';
  try {
    if (mode === 'signup') {
      const nick = await Store.nickStatus(nickname);
      if (nick !== 'ok') { msg.textContent = NICK_MSG[nick] || NICK_MSG.error; return; }
      const result = await memberCaptcha((token) => Store.signUpMember(nickname, email, password, token));
      if (!result.ok) { msg.textContent = result.message; return; }
      if (!result.signedIn) {
        $('member-form').reset();
        setMemberMode('login');
        msg.textContent = `${email} 로 확인 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요. 안 보이면 스팸함도 봐 주세요. (이미 가입한 이메일이면 메일이 안 가요. 바로 로그인해 주세요)`;
        return;
      }
    } else if (mode === 'login') {
      const result = await memberCaptcha((token) => Store.signInMember(email, password, token));
      if (!result.ok) {
        msg.textContent = result.message;
        if (result.notConfirmed) msg.append(' ', resendButton(email));
        return;
      }
    } else if (mode === 'forgot') {
      const result = await memberCaptcha((token) => Store.sendPasswordMail(email, token));
      msg.textContent = result.ok ? '가입한 이메일이 맞으면 메일이 가요. 메일의 링크를 눌러 새 비밀번호를 정해 주세요. (안 보이면 스팸함도 봐 주세요)' : result.message;
      return;
    } else if (mode === 'newpw') {
      const result = await Store.setNewPassword(password);
      if (!result.ok) { msg.textContent = result.message; return; }
    } else if (mode === 'nick') {
      const status = await Store.joinMember(nickname);
      if (status !== 'ok') { msg.textContent = NICK_MSG[status] || NICK_MSG.error; return; }
    }
  } finally {
    submit.disabled = false;
  }

  memberDialog.close();
  await refreshMember();
  if (member) $('gb-status').textContent = mode === 'newpw' ? '비밀번호를 바꿨어요 ^_^' : `${member.nickname} 님, 반가워요 ^_^`;
});

// 메일 링크(가입 확인 · 비밀번호 찾기)를 누르고 돌아왔으면 방명록으로 데려가서 이어서 해요
async function finishMailReturn() {
  const { kind, error } = Store.mailReturn;
  await refreshMember();  // 링크로 로그인되기까지 기다려요
  history.replaceState(null, '', `${location.pathname}#guestbook`);  // 주소를 깔끔하게
  if (introOpen) closeIntro();
  showPage('guestbook');
  if (error) {
    openMember(kind === 'reset' ? 'forgot' : 'login');
    $('member-msg').textContent = kind === 'reset'
      ? '링크가 만료됐거나 이미 쓴 링크예요. 메일을 다시 받아 주세요.'
      : '링크가 만료됐거나 이미 쓴 링크예요. 로그인해 보고, 안 되면 확인 메일을 다시 받아 주세요.';
    return;
  }
  if (kind === 'reset' && await Store.hasSession()) { openMember('newpw'); return; }
  if (member) $('gb-status').textContent = `가입이 끝났어요! ${member.nickname} 님, 반가워요 ^_^`;
  else if (!memberDialog.open) $('gb-status').textContent = '가입 확인이 끝났어요. 로그인해 주세요 ^_^';
}

$('gb-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = member ? member.nickname : form.elements.writer.value.trim();
  const message = form.elements.message.value.trim();
  const secret = Store.canSecret() && form.elements.secret.checked;
  if (!name || !message) return;
  if (!canWrite() && !member && isReservedName(name)) {
    $('gb-status').textContent = RESERVED_NAME_MSG;
    form.elements.writer.focus();
    return;
  }

  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  const token = await guestToken('guestbook', $('gb-captcha'), $('gb-status'));
  if (token === false) { submit.disabled = false; return; }
  $('gb-status').textContent = '남기는 중…';
  const ok = await Store.addGuestbook(name, message, secret, token);
  submit.disabled = false;

  if (!ok) {
    $('gb-status').textContent = guestFailMessage('방명록을 남기지 못했어요.');
    memberTrouble();
    return;
  }
  $('gb-status').textContent = secret ? '비밀글로 남겼어요. 주인만 볼 수 있어요 ^_^' : '남겼어요. 고마워요 ^_^';
  form.reset();
  pageNo.guestbook = 1;  // 방금 남긴 글이 보이게 첫 쪽으로
  reloadGuestbook();
});


/* ---------- 13-2. 타임캡슐 편지 (…/#timecapsule) ----------
   누구나 "정해 둔 날에 열리는 편지"를 남겨요. 열리는 날(한국 시간 0시) 전에는 주인도 내용을 못 봐요.
   · 잠긴 편지: 봉투 그림 + 보낸 사람 + 열리는 날까지 D-몇
   · 열린 편지: 편지지에 내용 ("열려도 주인만 보기"를 고른 편지는 주인에게만)
   · 지우기는 주인만
   (Supabase에서 security.sql 을 돌리기 전에는 "준비 중"이라고만 보여요) */

let capsules = [];
let capsuleReady = null;  // null: 불러오는 중 · true: 쓸 수 있어요 · false: 아직 준비 안 됨
let capsuleForm = null;   // 쓰던 편지 칸 (다시 그려도 쓰던 내용이 남게 그대로 둬요)

// 한국 날짜 'YYYY-MM-DD' (offsetDays 만큼 뒤). 열리는 날은 한국 시간 기준이라 이걸로 맞춰요
function kstISO(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * DAY_MS).toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' });
}

// 한국 날짜로 오늘부터 iso 날까지 며칠 남았는지
function daysUntil(iso) {
  return Math.round((dayNumber(iso) - dayNumber(kstISO())) / DAY_MS);
}

// 같은 날짜로 n년 뒤 (2월 29일은 2월 28일로)
function yearsLater(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
  return `${y + n}-${pad(m)}-${pad(Math.min(d, last))}`;
}

// 봉투 그림 (번개 봉인: 주인 편지는 네온, 손님 편지는 보라)
function envelopeArt(byOwner) {
  const seal = byOwner ? '#2ad5ff' : '#8f4dff';
  const span = el('span', 'capsule-env-art');
  span.innerHTML = TT.html(`<svg viewBox="0 0 60 42" width="60" height="42" fill="none" stroke="#2333ff" stroke-width="1.5" stroke-linejoin="round">
    <path d="M1 1h58v40H1z" fill="#e5e2f6"/><path d="M1 1l29 22L59 1M1 41l21-24M59 41L38 17"/>
    <path d="M33 13L22 26h7l-3 10 12-14h-7z" fill="${seal}" stroke="#fff" stroke-width="1"/></svg>`);  // 우리가 만든 그림이라 안전해요
  span.setAttribute('aria-hidden', 'true');
  return span;
}

async function reloadCapsules() {
  try {
    capsules = await Store.listCapsules();
    capsuleReady = true;
  } catch {
    capsules = [];
    capsuleReady = false;
  }
  renderCapsules();
  updateTabBadges();
}

// 보낸 사람 이름 (주인이 쓴 편지에는 주인 하트)
function capsuleFrom(c) {
  const from = el('p', 'capsule-from');
  from.append(el('span', '', `From. ${c.name}`));
  if (c.byOwner) {
    const heart = ddayHeart('comment-heart');
    heart.removeAttribute('aria-hidden');
    heart.setAttribute('role', 'img');
    heart.setAttribute('aria-label', '주인');
    heart.title = '주인';
    from.append(heart);
  }
  return from;
}

function capsuleDelete(c) {
  return confirmButton('삭제', 'gb-del', '정말 삭제?', async () => {
    if (await Store.removeCapsule(c.id)) {
      capsules = capsules.filter((x) => x.id !== c.id);
      renderCapsules();
    } else {
      ownerMessage('편지를 지우지 못했어요 ✕', { stay: true });
    }
  });
}

// 아직 잠긴 편지: 봉투
function capsuleEnvelope(c) {
  const card = el('article', 'capsule-env');
  const days = daysUntil(c.openOn);
  card.append(
    envelopeArt(c.byOwner),
    capsuleFrom(c),
    el('p', 'capsule-open', `${formatDay(c.openOn)}에 열려요`),
    el('p', 'capsule-dday', days > 0 ? `D-${days}` : '곧 열려요'),
  );
  if (c.secret) card.append(lockBadge('주인만'));
  if (!c.byOwner && isUnseen('guestbook', c.createdAt)) card.append(unseenChip());
  if (canWrite()) card.append(capsuleDelete(c));
  return card;
}

// 열린 편지: 편지지
function capsuleLetter(c) {
  const card = el('article', c.secret ? 'capsule-letter is-secret' : 'capsule-letter');
  const head = el('div', 'capsule-letter-head');
  const who = capsuleFrom(c);
  if (c.secret) who.append(lockBadge('주인만'));
  if (daysUntil(c.openOn) > -3) who.append(freshBadge());  // 3일 안에 새로 열린 편지
  const info = el('span', 'capsule-letter-date', `${formatDay(c.createdAt)}에 묻고 ${formatDay(c.openOn)}에 열렸어요`);
  if (canWrite()) info.append(capsuleDelete(c));
  head.append(who, info);
  const body = c.message == null
    ? el('p', 'capsule-letter-body gb-locked', '주인만 볼 수 있는 편지예요.')
    : el('p', 'capsule-letter-body', c.message);
  card.append(head, body);
  return card;
}

function makeCapsuleForm() {
  const form = el('form', 'gb-form capsule-form');

  const nameInput = el('input');
  nameInput.type = 'text';
  nameInput.placeholder = '이름';
  nameInput.maxLength = 20;
  nameInput.value = localGet(COMMENT_NAME_KEY) || '';
  nameInput.setAttribute('aria-label', '보내는 사람 이름');

  const message = el('textarea');
  message.placeholder = '미래에 읽을 편지를 적어요 (1000자까지)';
  message.maxLength = 1000;
  message.rows = 5;
  message.setAttribute('aria-label', '편지 내용');

  // 열리는 날: 내일부터 10년 뒤까지
  const date = el('input', 'capsule-date');
  date.type = 'date';
  date.min = kstISO(1);
  date.max = kstISO(3650);
  date.setAttribute('aria-label', '편지가 열리는 날');

  const quick = el('div', 'capsule-quick');
  const pick = (label, iso) => {
    const b = button(label, 'mini-btn clicker-chip', () => { date.value = iso; });
    b.title = formatDay(iso);
    return b;
  };
  quick.append(pick('100일 뒤', kstISO(100)), pick('1년 뒤', yearsLater(kstISO(), 1)), pick('3년 뒤', yearsLater(kstISO(), 3)));
  // 디데이가 있으면 다음 기념일도 (예: ♥ 1000일)
  if (ISO_DAY.test(state.dday.date)) {
    const start = dayNumber(state.dday.date);
    const from = dayNumber(kstISO(1));
    const next = ddayAnniversaries(start, from, from + 3650 * DAY_MS)[0];
    if (next) {
      const iso = new Date(next.at).toISOString().slice(0, 10);
      quick.append(pick(`♥ ${next.label}`, iso));
    }
  }

  const dateRow = el('div', 'capsule-date-row');
  dateRow.append(el('span', 'field-label', '열리는 날'), date, quick);

  const secretLabel = el('label', 'gb-secret');
  const secret = el('input');
  secret.type = 'checkbox';
  secretLabel.append(secret, lockIcon(), el('span', '', '열려도 주인만 볼 수 있게'));

  const submit = el('button', 'btn', '타임캡슐에 묻기');
  submit.type = 'submit';
  const actions = el('div', 'gb-actions');
  actions.append(secretLabel, submit);

  const status = el('p', 'gb-status');
  status.setAttribute('aria-live', 'polite');
  const captchaSlot = el('div', 'captcha-slot');  // 사람 확인 칸이 필요할 때만 여기 떠요

  form.append(nameInput, message, dateRow, actions, captchaSlot, status);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const byOwner = canWrite();
    const name = byOwner ? (state.ownerName || '주인').trim().slice(0, 20) || '주인' : nameInput.value.trim();
    const text = message.value.trim();
    const openOn = date.value;
    if (!name) { nameInput.focus(); return; }
    if (!text) { message.focus(); return; }
    if (!ISO_DAY.test(openOn) || openOn < date.min || openOn > date.max) {
      status.textContent = '열리는 날을 골라 주세요. (내일부터 10년 뒤까지 돼요)';
      date.focus();
      return;
    }

    if (!byOwner && isReservedName(name)) {
      status.textContent = RESERVED_NAME_MSG;
      nameInput.focus();
      return;
    }
    if (submit.disabled) return;

    submit.disabled = true;
    const token = await guestToken('capsule', captchaSlot, status);
    if (token === false) { submit.disabled = false; return; }
    status.textContent = '묻는 중…';
    const ok = await Store.addCapsule({ name, message: text, openOn, secret: secret.checked, byOwner, token });
    submit.disabled = false;
    if (!ok) {
      status.textContent = guestFailMessage('편지를 묻지 못했어요.');
      return;
    }
    if (!byOwner) localSet(COMMENT_NAME_KEY, name);
    status.textContent = `타임캡슐에 묻었어요! ${formatDay(openOn)}에 열려요 ^_^`;
    message.value = '';
    date.value = '';
    secret.checked = false;
    reloadCapsules();
  });

  form.nameInput = nameInput;
  return form;
}

function renderCapsules() {
  const formBox = $('capsule-form');
  const list = $('capsule-list');

  if (capsuleReady !== true) {
    formBox.replaceChildren();
    list.replaceChildren(el('p', 'empty', capsuleReady === null
      ? '타임캡슐을 불러오는 중이에요…'
      : canWrite()
        ? '타임캡슐은 아직 준비 중이에요. Supabase SQL Editor에서 supabase/security.sql 을 한 번 돌리면 열려요.'
        : '타임캡슐은 아직 준비 중이에요.'));
    return;
  }

  if (!capsuleForm) capsuleForm = makeCapsuleForm();
  capsuleForm.nameInput.hidden = canWrite();  // 주인은 이름 대신 주인 하트가 붙어요
  if (!capsuleForm.isConnected) formBox.replaceChildren(capsuleForm);

  const locked = capsules.filter((c) => !c.opened).sort((a, b) => a.openOn.localeCompare(b.openOn));
  const opened = capsules.filter((c) => c.opened)
    .sort((a, b) => b.openOn.localeCompare(a.openOn) || String(b.createdAt).localeCompare(String(a.createdAt)));

  const parts = [];
  if (locked.length) {
    const range = pageRange('capLocked', locked.length, PER_PAGE.capLocked);
    const head = el('h3', 'capsule-head', `잠긴 편지 ${locked.length}통`);
    const grid = el('div', 'capsule-envs');
    grid.append(...locked.slice(range.start, range.end).map(capsuleEnvelope));
    parts.push(head, grid, pager('capLocked', range, renderCapsules, head));
  }
  if (opened.length) {
    const range = pageRange('capOpened', opened.length, PER_PAGE.capOpened);
    const head = el('h3', 'capsule-head', `열린 편지 ${opened.length}통`);
    const letters = el('div', 'capsule-letters');
    letters.append(...opened.slice(range.start, range.end).map(capsuleLetter));
    parts.push(head, letters, pager('capOpened', range, renderCapsules, head));
  }
  if (!parts.length) parts.push(el('p', 'empty', '아직 묻힌 편지가 없어요. 첫 타임캡슐을 묻어 주세요 ^_^'));
  list.replaceChildren(...parts.filter(Boolean));
}


/* ---------- 14. 방문자 수 (TODAY / TOTAL) ----------
   한 브라우저에서 하루에 한 번만 세요. 숫자는 인터넷 저장소에 쌓여요. */

// 오늘 이미 센 사람이 10분 안에 또 열면, 적어 둔 숫자를 보여 주고 인터넷에 묻지 않아요
const VISITS_KEY = 'rastabannest:visits';
const VISITS_KEEP = 10 * 60 * 1000;

function rememberedVisits() {
  try {
    const kept = JSON.parse(localStorage.getItem(VISITS_KEY));
    const age = Date.now() - kept.at;
    return age >= 0 && age < VISITS_KEEP && Number.isFinite(kept.today) && Number.isFinite(kept.total) ? kept : null;
  } catch {
    return null;
  }
}

async function countVisit() {
  const today = todayISO();
  // 내 컴퓨터 미리보기(localhost)에서 연 건 세지 않고 숫자만 읽어요 (시험 방문이 진짜 방문자 수에 더해지지 않게)
  const preview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const isNew = !preview && localStorage.getItem('rastabannest:lastVisit') !== today;
  try {
    const kept = isNew ? null : rememberedVisits();
    const visits = kept || await Store.countVisit(isNew);
    if (isNew) localStorage.setItem('rastabannest:lastVisit', today);
    if (!kept) localStorage.setItem(VISITS_KEY, JSON.stringify({ today: visits.today, total: visits.total, at: Date.now() }));
    $('today-count').textContent = visits.today;
    $('total-count').textContent = visits.total;
    rollNumber($('today-count'));
    rollNumber($('total-count'), 120);
  } catch {
    // 숫자를 못 불러와도 홈페이지는 그대로 보여요
  }
}


/* ---------- 15. 미니 BGM (유튜브 플레이리스트) ----------
   편집 모드에서 유튜브 링크를 붙여 넣으면 플레이리스트에 곡이 들어가요.
   곡 제목·가수는 유튜브에서 자동으로 가져오고, 편집 모드에서 고칠 수 있어요.
   유튜브 규칙상 플레이어를 숨기면 안 돼서, 위쪽 작은 화면에 영상이 같이 보여요.
   플레이리스트는 끝까지 가면 처음부터 다시 돌아요. */

let bgmNoteTimer = null;
let ytPlayer = null;       // 유튜브 플레이어
let ytReady = false;
let ytFirstVideo = null;   // 플레이어를 만들 때 넣은 영상
let bgmCurrent = null;     // 지금 곡 (플레이리스트 안의 id)
let bgmPlaying = false;
let bgmWantPlay = false;   // 준비되는 대로 틀어 달라고 눌렀는지
let bgmShuffle = false;
let bgmRepeatOne = false;
let bgmMuted = false;
let bgmErrors = 0;         // 연달아 못 튼 곡 수 (전부 막혀 있으면 멈추려고)
let bgmRetried = null;     // 한 번 더 시도해 본 곡

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '00:00';
  const s = Math.floor(seconds);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

function showBgmNote(message, ms = 3500) {
  clearTimeout(bgmNoteTimer);
  $('bgm-note').textContent = message;
  bgmNoteTimer = setTimeout(() => { $('bgm-note').textContent = ''; }, ms);
}

// 여러 모양의 유튜브 주소에서 영상 번호(11자리)만 뽑아요
function youtubeId(text) {
  const raw = String(text || '').trim();
  if (/^[\w-]{11}$/.test(raw)) return raw;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v');
    const m = !id && url.pathname.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/);
    if (m) id = m[2];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

// 유튜브에서 곡 제목과 채널 이름을 가져와요
async function youtubeInfo(id) {
  try {
    const page = `https://www.youtube.com/watch?v=${id}`;
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(page)}`);
    if (!res.ok) return { status: res.status };
    const data = await res.json();
    return {
      status: 200,
      title: String(data.title || '').slice(0, 100),
      artist: String(data.author_name || '').replace(/\s*-\s*Topic$/i, '').slice(0, 60),
    };
  } catch {
    return { status: 0 };  // 인터넷 문제: 제목 없이라도 넣어요
  }
}

/* --- 유튜브 플레이어 (유튜브 스크립트 없이) ---
   유튜브가 주는 스크립트를 홈피 화면에 불러오지 않고,
   유튜브 퍼가기 칸(iframe)과 메시지로만 이야기해요.
   그래서 유튜브 코드는 유튜브 칸 안에서만 돌고, 주인 로그인 정보가 있는 홈피 화면에는 못 들어와요.
   YT.Player 중에서 이 홈피가 쓰는 것만 똑같은 모양으로 만들었어요. */
const YTLite = (() => {
  const ORIGIN = 'https://www.youtube.com';
  const PlayerState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  let nextId = 1;

  class Player {
    // holderId 자리의 상자를 유튜브 칸으로 바꿔 끼워요 (YT.Player 와 같아요)
    constructor(holderId, { videoId, playerVars = {}, events = {} }) {
      this.id = nextId;
      nextId += 1;
      this.events = events;
      this.ready = false;
      this.heard = false;
      this.info = { currentTime: 0, duration: 0, playerState: PlayerState.UNSTARTED };
      const vars = {};
      for (const [k, v] of Object.entries(playerVars)) vars[k] = String(v);
      const params = new URLSearchParams({ ...vars, enablejsapi: '1', origin: location.origin, widgetid: String(this.id) });
      const frame = document.createElement('iframe');
      frame.src = `${ORIGIN}/embed/${encodeURIComponent(videoId)}?${params}`;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.title = 'YouTube video player';
      document.getElementById(holderId).replaceWith(frame);
      frame.id = holderId;
      this.frame = frame;
      this.onMessage = (event) => this.receive(event);
      window.addEventListener('message', this.onMessage);
      frame.addEventListener('load', () => this.handshake());
    }

    post(message) {
      this.frame.contentWindow?.postMessage(JSON.stringify({ ...message, id: this.id, channel: 'widget' }), ORIGIN);
    }

    // "듣고 있어요" 하고 알려 줘야 유튜브 칸이 소식을 보내 줘요 (답이 올 때까지 몇 번 더)
    handshake() {
      this.heard = false;
      let tries = 0;
      const ping = () => {
        if (this.heard || tries >= 40 || !this.frame.isConnected) return;
        tries += 1;
        this.post({ event: 'listening' });
        for (const name of ['onReady', 'onStateChange', 'onError']) {
          this.post({ event: 'command', func: 'addEventListener', args: [name] });
        }
        setTimeout(ping, 250);
      };
      ping();
    }

    receive(event) {
      if (event.origin !== ORIGIN || event.source !== this.frame.contentWindow) return;
      let data;
      try {
        data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!data || typeof data !== 'object') return;
      if (data.event === 'readyToListen') {
        this.post({ event: 'listening' });
        return;
      }
      this.heard = true;
      const info = data.info;
      if ((data.event === 'initialDelivery' || data.event === 'infoDelivery') && info && typeof info === 'object') {
        for (const key of ['currentTime', 'duration', 'playerState', 'muted', 'volume']) {
          if (key in info) this.info[key] = info[key];
        }
      } else if (data.event === 'onReady') {
        if (this.ready) return;
        this.ready = true;
        this.events.onReady?.({ target: this });
      } else if (data.event === 'onStateChange' && typeof info === 'number') {
        this.info.playerState = info;
        this.events.onStateChange?.({ data: info, target: this });
      } else if (data.event === 'onError') {
        this.events.onError?.({ data: info, target: this });
      }
    }

    command(func, args = []) {
      this.post({ event: 'command', func, args });
    }

    playVideo() { this.command('playVideo'); }
    pauseVideo() { this.command('pauseVideo'); }
    mute() { this.command('mute'); }
    unMute() { this.command('unMute'); }
    setVolume(v) { this.command('setVolume', [v]); }
    seekTo(seconds, allowSeekAhead = true) {
      this.info.currentTime = seconds;
      this.command('seekTo', [seconds, allowSeekAhead]);
    }
    loadVideoById(videoId) {
      this.info.currentTime = 0;
      this.info.duration = 0;
      this.command('loadVideoById', [{ videoId: String(videoId) }]);
    }
    cueVideoById(videoId) {
      this.info.currentTime = 0;
      this.info.duration = 0;
      this.command('cueVideoById', [{ videoId: String(videoId) }]);
    }
    getCurrentTime() { return Number(this.info.currentTime) || 0; }
    getDuration() { return Number(this.info.duration) || 0; }
    getPlayerState() { return this.info.playerState; }
    getIframe() { return this.frame; }
    destroy() {
      window.removeEventListener('message', this.onMessage);
      this.frame.remove();
    }
  }

  return { Player, PlayerState };
})();

// 예전에는 유튜브 스크립트를 불러왔는데, 이제는 필요 없어요 (YTLite 가 대신해요)
function loadYouTubeApi() {
  return Promise.resolve();
}

function currentTrack() {
  const tracks = state.bgm.tracks;
  return tracks.find((t) => t.id === bgmCurrent) || tracks[0] || null;
}

async function setupPlayer() {
  const track = currentTrack();
  if (!track || ytPlayer) return;
  bgmCurrent = track.id;
  try {
    await loadYouTubeApi();
  } catch {
    showBgmNote('유튜브에 연결하지 못했어요. 잠시 뒤에 새로고침해 주세요.');
    return;
  }
  if (ytPlayer || !$('bgm-player')) return;

  ytFirstVideo = track.videoId;
  ytPlayer = new YTLite.Player('bgm-player', {
    videoId: track.videoId,
    playerVars: { playsinline: 1, rel: 0, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, origin: location.origin },
    events: {
      onReady: () => {
        ytReady = true;
        const frame = ytPlayer.getIframe();
        frame.title = '배경음악 유튜브 플레이어';
        frame.tabIndex = -1;  // 숨겨 둔 플레이어라 키보드로는 건너뛰어요
        ytPlayer.setVolume(70);
        if (bgmMuted) ytPlayer.mute();
        const now = currentTrack();
        if (!now) return;
        if (bgmWantPlay) ytPlayer.loadVideoById(now.videoId);
        else if (now.videoId !== ytFirstVideo) ytPlayer.cueVideoById(now.videoId);
      },
      onStateChange: onBgmState,
      onError: onBgmError,
    },
  });
  renderBgmNow();
}

function destroyPlayer() {
  ytPlayer?.destroy();
  ytPlayer = null;
  ytReady = false;
  bgmPlaying = false;
  bgmWantPlay = false;
  if (!$('bgm-player')) {
    const holder = el('div');
    holder.id = 'bgm-player';
    $('bgm-hidden-player').append(holder);
  }
  revealPlayer(false);
  updatePlayButton();
  updateBgmProgress();
}

// 휴대폰에서 재생이 막혔을 때만 숨겨 둔 플레이어를 잠깐 보여 줘요 (직접 누르면 재생돼요)
function revealPlayer(on) {
  $('bgm-hidden-player').classList.toggle('is-revealed', on);
  $('bgm-hidden-player').setAttribute('aria-hidden', String(!on));
  ytPlayer?.getIframe?.()?.setAttribute('tabindex', on ? '0' : '-1');
}

function onBgmState(event) {
  const S = YTLite.PlayerState;
  if (event.data === S.PLAYING) {
    bgmPlaying = true;
    bgmWantPlay = false;
    bgmErrors = 0;
    bgmRetried = null;
    revealPlayer(false);
    $('bgm-note').textContent = '';
  } else if (event.data === S.PAUSED || event.data === S.CUED) {
    bgmPlaying = false;
  } else if (event.data === S.ENDED) {
    bgmPlaying = false;
    nextTrack(true);
  }
  updatePlayButton();
  markBgmCurrent();
}

function onBgmError(event) {
  bgmPlaying = false;
  updatePlayButton();

  // 가끔 처음 한 번만 실패하는 경우가 있어서, 같은 곡을 한 번 더 시도해 봐요
  const track = currentTrack();
  if (track && bgmRetried !== track.videoId) {
    bgmRetried = track.videoId;
    setTimeout(() => ytPlayer?.loadVideoById(track.videoId), 800);
    return;
  }

  bgmErrors += 1;
  const why = [101, 150].includes(event.data) ? '유튜브에서 퍼가기를 막아 둔 곡이라' : '재생할 수 없는 곡이라';
  if (bgmErrors >= state.bgm.tracks.length) {
    bgmErrors = 0;
    showBgmNote(`${why} 멈췄어요`, 6000);
    return;
  }
  showBgmNote(`${why} 다음 곡으로 넘어갈게요`, 5000);
  nextTrack(false);
}

function playTrack(id, autoplay = true) {
  const track = state.bgm.tracks.find((t) => t.id === id);
  if (!track) return;
  bgmCurrent = id;
  renderBgmNow();
  markBgmCurrent();
  if (!ytPlayer || !ytReady) {
    bgmWantPlay = autoplay;
    setupPlayer();
    return;
  }
  if (autoplay) ytPlayer.loadVideoById(track.videoId);
  else ytPlayer.cueVideoById(track.videoId);
}

// auto: 곡이 끝나서 저절로 넘어가는 경우 (한 곡 반복이면 같은 곡을 다시)
function nextTrack(auto = false) {
  const tracks = state.bgm.tracks;
  if (!tracks.length) return;
  if (auto && bgmRepeatOne && ytReady) {
    ytPlayer.seekTo(0, true);
    ytPlayer.playVideo();
    return;
  }
  const i = Math.max(0, tracks.findIndex((t) => t.id === bgmCurrent));
  let n = (i + 1) % tracks.length;
  if (bgmShuffle && tracks.length > 1) {
    do { n = Math.floor(Math.random() * tracks.length); } while (n === i);
  }
  playTrack(tracks[n].id, true);
}

function prevTrack() {
  const tracks = state.bgm.tracks;
  if (!tracks.length) return;
  if (ytReady && ytPlayer.getCurrentTime() > 3) {
    ytPlayer.seekTo(0, true);  // 3초 넘게 들었으면 이 곡 처음으로
    return;
  }
  const i = Math.max(0, tracks.findIndex((t) => t.id === bgmCurrent));
  playTrack(tracks[(i - 1 + tracks.length) % tracks.length].id, true);
}

function updatePlayButton() {
  const b = $('bgm-play');
  b.textContent = bgmPlaying ? '❚❚' : '▶';
  b.closest('.bgm-window').classList.toggle('is-playing', bgmPlaying);
  b.setAttribute('aria-label', bgmPlaying ? '멈춤' : '재생');
}

// 재생 막대와 시간
function updateBgmProgress() {
  const cur = ytReady ? ytPlayer.getCurrentTime() || 0 : 0;
  const dur = ytReady ? ytPlayer.getDuration() || 0 : 0;
  const ratio = dur ? Math.min(1, cur / dur) : 0;
  $('bgm-bar').style.width = `${ratio * 100}%`;
  $('bgm-progress').setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
  $('bgm-cur').textContent = formatTime(cur);
  $('bgm-dur').textContent = formatTime(dur);
}

setInterval(() => { if (ytReady) updateBgmProgress(); }, 500);

// 지금 곡 제목·가수
function renderBgmNow() {
  const track = currentTrack();
  $('bgm-song').textContent = track ? (track.title || '제목 없는 곡') : '배경음악 없음';
  $('bgm-artist').textContent = track ? (track.artist || '-') : '-';

  // 작은 표지: 유튜브 영상의 미리보기 그림을 가운데만 잘라서 써요
  const cover = $('bgm-cover');
  const videoId = track?.videoId || '';
  if (cover.dataset.video === videoId) return;
  cover.dataset.video = videoId;
  if (!videoId) {
    cover.replaceChildren(el('span', 'bgm-cover-empty', '♪'));
    return;
  }
  const img = el('img');
  img.src = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => cover.replaceChildren(el('span', 'bgm-cover-empty', '♪'));
  cover.replaceChildren(img);
}

// 플레이리스트에서 지금 곡 표시 (편집 중인 칸을 다시 그리지 않으려고 표시만 바꿔요)
function markBgmCurrent() {
  const id = currentTrack()?.id;
  document.querySelectorAll('#bgm-list > li[data-id]').forEach((li) => {
    li.classList.toggle('is-current', li.dataset.id === id);
    li.classList.toggle('is-playing', li.dataset.id === id && bgmPlaying);
  });
}

function removeTrack(id) {
  const tracks = state.bgm.tracks;
  const i = tracks.findIndex((t) => t.id === id);
  if (i < 0) return;
  const wasCurrent = currentTrack()?.id === id;
  tracks.splice(i, 1);
  saveNow('bgm');
  if (!tracks.length) {
    bgmCurrent = null;
    destroyPlayer();
  } else if (wasCurrent) {
    playTrack(tracks[Math.min(i, tracks.length - 1)].id, bgmPlaying);
  }
  renderBgm();
}

function renderBgmList() {
  const list = $('bgm-list');
  const tracks = state.bgm.tracks;
  $('bgm-count').textContent = tracks.length ? `(${tracks.length})` : '';

  list.replaceChildren(...tracks.map((track, index) => {
    const li = el('li', 'bgm-track');
    li.dataset.id = track.id;
    const num = el('span', 'bgm-num', pad(index + 1));

    if (editing) {
      const title = textInput(track.title, '곡 제목', (value) => {
        track.title = value;
        saveLater('bgm');
        renderBgmNow();
      });
      title.maxLength = 100;
      const artist = textInput(track.artist, '가수', (value) => {
        track.artist = value;
        saveLater('bgm');
        renderBgmNow();
      });
      artist.maxLength = 60;

      const up = button('▲', 'mini-btn', () => {
        if (moveItem(tracks, index, -1)) { saveNow('bgm'); renderBgmList(); }
      });
      const down = button('▼', 'mini-btn', () => {
        if (moveItem(tracks, index, 1)) { saveNow('bgm'); renderBgmList(); }
      });
      up.disabled = index === 0;
      down.disabled = index === tracks.length - 1;
      up.setAttribute('aria-label', '위로');
      down.setAttribute('aria-label', '아래로');
      const play = button('▶', 'mini-btn', () => playTrack(track.id, true));
      play.setAttribute('aria-label', '이 곡 틀기');

      const tools = el('div', 'bgm-track-tools');
      tools.append(play, up, down, confirmButton('삭제', 'mini-btn danger', '정말?', () => removeTrack(track.id)));
      li.append(num, title, artist, tools);
    } else {
      const pick = button('', 'bgm-track-btn', () => playTrack(track.id, true));
      pick.title = track.artist ? `${track.title} - ${track.artist}` : track.title;
      pick.append(num, el('span', 'bgm-track-title', track.title || '제목 없는 곡'));
      li.append(pick);
    }
    return li;
  }));

  if (!tracks.length) {
    list.append(el('li', 'bgm-empty', editing ? '아래 칸에 유튜브 링크를 붙여 넣어 첫 곡을 추가해요' : '아직 곡이 없어요'));
  }
  markBgmCurrent();
}

function renderBgm() {
  renderBgmNow();
  renderBgmList();
}

$('bgm-play').addEventListener('click', () => {
  if (!state.bgm.tracks.length) {
    showBgmNote(editing ? '아래 칸에 유튜브 링크를 붙여 넣어 곡을 추가해요' : '아직 곡이 없어요');
    return;
  }
  if (!ytReady) {
    bgmWantPlay = true;
    setupPlayer();
    showBgmNote('불러오는 중…', 2000);
    return;
  }
  if (bgmPlaying) {
    ytPlayer.pauseVideo();
    return;
  }
  ytPlayer.playVideo();
  // 휴대폰(특히 아이폰)에서 막히는 경우가 있어서, 그때만 플레이어를 꺼내 직접 누르게 해요
  setTimeout(() => {
    if (!bgmPlaying && ytReady && ytPlayer.getPlayerState() !== YTLite.PlayerState.BUFFERING) {
      revealPlayer(true);
      showBgmNote('재생이 막혔어요. 위에 나타난 작은 화면을 한 번 눌러 주세요', 8000);
    }
  }, 2500);
});

$('bgm-next').addEventListener('click', () => nextTrack(false));
$('bgm-prev').addEventListener('click', prevTrack);

$('bgm-shuffle').addEventListener('click', (event) => {
  bgmShuffle = !bgmShuffle;
  event.currentTarget.setAttribute('aria-pressed', String(bgmShuffle));
  showBgmNote(bgmShuffle ? '섞어 듣기 켰어요' : '순서대로 들어요', 1800);
});

$('bgm-repeat').addEventListener('click', (event) => {
  bgmRepeatOne = !bgmRepeatOne;
  event.currentTarget.setAttribute('aria-pressed', String(bgmRepeatOne));
  showBgmNote(bgmRepeatOne ? '한 곡만 반복해요' : '플레이리스트 전체를 반복해요', 1800);
});

$('bgm-mute').addEventListener('click', (event) => {
  bgmMuted = !bgmMuted;
  if (ytReady) {
    if (bgmMuted) ytPlayer.mute();
    else ytPlayer.unMute();
  }
  event.currentTarget.setAttribute('aria-pressed', String(bgmMuted));
  event.currentTarget.textContent = bgmMuted ? '✕' : '♪';
  event.currentTarget.setAttribute('aria-label', bgmMuted ? '소리 켜기' : '소리 끄기');
});

// 재생 막대를 눌러서 원하는 곳으로
$('bgm-progress').addEventListener('click', (event) => {
  if (!ytReady) return;
  const rect = event.currentTarget.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  ytPlayer.seekTo(ratio * (ytPlayer.getDuration() || 0), true);
  updateBgmProgress();
});

$('bgm-progress').addEventListener('keydown', (event) => {
  if (!ytReady || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const step = event.key === 'ArrowLeft' ? -5 : 5;
  ytPlayer.seekTo(Math.max(0, ytPlayer.getCurrentTime() + step), true);
  updateBgmProgress();
});

// 유튜브 링크로 곡 추가 (편집 모드)
$('bgm-add').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = $('bgm-link');
  const submit = event.currentTarget.querySelector('button');
  const videoId = youtubeId(input.value);
  if (!videoId) {
    showBgmNote('유튜브 영상 링크가 맞는지 확인해 주세요', 4000);
    return;
  }
  submit.disabled = true;
  showBgmNote('곡 정보를 가져오는 중…', 8000);
  const info = await youtubeInfo(videoId);
  submit.disabled = false;

  if (info.status === 401 || info.status === 403) {
    showBgmNote('이 영상은 유튜브에서 퍼가기를 막아 뒀거나 비공개라서 여기서 틀 수 없어요. 같은 곡의 다른 영상을 찾아 보세요.', 7000);
    return;
  }
  if (info.status === 400 || info.status === 404) {
    showBgmNote('영상을 찾지 못했어요. 지워졌거나 비공개인 영상일 수 있어요.', 6000);
    return;
  }

  const track = { id: uid(), videoId, title: info.title || '제목 없는 곡', artist: info.artist || '' };
  state.bgm.tracks.push(track);
  input.value = '';
  const ok = await saveNow('bgm');
  showBgmNote(ok ? `"${track.title}" 추가했어요` : '저장하지 못했어요. 인터넷 연결을 확인해 주세요.', 4000);
  if (state.bgm.tracks.length === 1) bgmCurrent = track.id;
  renderBgm();
  if (!ytPlayer) setupPlayer();
});


/* ---------- 16. 디데이 ----------
   커플 날짜 세는 방식이에요: 사귄 날이 1일, 100일은 사귄 날 + 99일.
   50일 단위 기념일과 주년을 모두 계산해서 보여 줘요 (달력에도 같이 표시돼요). */

const DAY_MS = 24 * 60 * 60 * 1000;
let ddayShownDay = null;

function dayNumber(iso) {  // 'YYYY-MM-DD' → 날짜만 있는 숫자
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function todayNumber() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatDayNumber(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`;
}

// from ~ to 사이의 기념일: 50일 단위(50일, 100일, 150일…)와 주년(1주년, 2주년…)
// 디데이 창과 달력이 같이 써요
function ddayAnniversaries(start, from, to) {
  const list = [];
  const firstN = Math.max(50, Math.ceil(((from - start) / DAY_MS + 1) / 50) * 50);
  for (let n = firstN; ; n += 50) {
    const at = start + (n - 1) * DAY_MS;  // 사귄 날이 1일이니까 N일은 사귄 날 + (N-1)일
    if (at > to) break;
    list.push({ label: `${n.toLocaleString()}일`, at, kind: 'days' });
  }
  const s = new Date(start);
  for (let k = 1; k < 200; k += 1) {
    const at = Date.UTC(s.getUTCFullYear() + k, s.getUTCMonth(), s.getUTCDate());
    if (at > to) break;
    if (at >= from) list.push({ label: `${k}주년`, at, kind: 'year' });
  }
  return list.sort((a, b) => a.at - b.at || (a.kind === 'year' ? -1 : 1));
}

// 디데이 창에 넣을 기념일 전체: 지난 것부터 적어도 10주년까지 (오늘보다 2년 앞까지는 늘 있어요)
function ddayMilestones(start, today) {
  const tenYears = Date.UTC(new Date(start).getUTCFullYear() + 10, new Date(start).getUTCMonth(), new Date(start).getUTCDate());
  return ddayAnniversaries(start, start, Math.max(tenYears, today + 730 * DAY_MS));
}

// 반반 하트: 왼쪽 반은 보라(캐릭터 1), 오른쪽 반은 형광 파랑(캐릭터 2) (고정된 그림이라 안전해요)
// 오른쪽 색으로 하트 전체를 그린 다음, 왼쪽 반을 번개처럼 지그재그로 잘라 위에 덮어요
const DDAY_HEART_SVG = '<svg viewBox="0 0 28 24">'
  + '<path class="h-right" d="M14 23C14 23 1 15 1 7.5C1 3.5 4 1 7.5 1C10.5 1 12.8 2.8 14 5C15.2 2.8 17.5 1 20.5 1C24 1 27 3.5 27 7.5C27 15 14 23 14 23Z"/>'
  + '<path class="h-left" d="M14 5C12.8 2.8 10.5 1 7.5 1C4 1 1 3.5 1 7.5C1 15 14 23 14 23L12.5 16L16 11.5L12 8Z"/></svg>';

// 디데이 · 주인 댓글에 같이 써요
function ddayHeart(className = 'dday-heart') {
  const heart = el('span', className);
  heart.setAttribute('aria-hidden', 'true');
  heart.innerHTML = TT.html(DDAY_HEART_SVG);
  return heart;
}

// 보기 화면: [왼쪽 이름] 하트 [오른쪽 이름]
function ddayNames(left, right) {
  const row = el('p', 'dday-names');
  row.append(el('span', 'dday-name is-left', left), ddayHeart(), el('span', 'dday-name is-right', right));
  return row;
}

function fillDdayView(view) {
  const { left, right, date } = state.dday;
  // 편집 중에는 위쪽 입력 칸이 이름 자리를 대신해요
  view.replaceChildren();
  if (!editing) view.append(ddayNames(left, right));

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    view.append(el('p', 'dday-empty', editing ? '위에서 사귄 날을 골라 주세요' : 'coming soon ♥'));
    return;
  }

  const start = dayNumber(date);
  const today = todayNumber();
  const days = Math.floor((today - start) / DAY_MS) + 1;  // 오늘이 며칠째

  if (days < 1) {
    view.append(el('p', 'dday-num', `D-${1 - days}`), el('p', 'dday-since', `${formatDayNumber(start)} 시작`));
    return;
  }

  view.append(ddayClockView(start), el('p', 'dday-since', `since ${formatDayNumber(start)}`));

  // 기념일 전체 목록: 창 안에서 위아래로 넘겨 볼 수 있고, 다음에 올 기념일이 맨 위에 보여요
  const list = el('ul', 'dday-list');
  list.tabIndex = 0;
  list.setAttribute('aria-label', '기념일 목록 (50일·주년)');
  let next = null;
  ddayMilestones(start, today).forEach((m) => {
    const left = Math.round((m.at - today) / DAY_MS);
    const li = el('li', left === 0 ? 'is-today' : left < 0 ? 'is-past' : '');
    if (m.kind === 'year') li.classList.add('is-year');
    if (!next && left >= 0) {
      next = li;
      li.classList.add('is-next');
    }
    li.append(
      el('span', 'dday-m-label', m.label),
      el('span', 'dday-m-date', formatDayNumber(m.at)),
      el('span', 'dday-m-left', left === 0 ? '오늘 ♥' : left < 0 ? '✓' : `D-${left}`),
    );
    list.append(li);
  });
  view.append(list);
  // 화면에 붙은 다음에 다음 기념일로 목록을 넘겨 둬요
  requestAnimationFrame(() => {
    if (next && list.isConnected) list.scrollTop = next.offsetTop - list.offsetTop - list.clientTop;
  });
}

/* 디데이 숫자: "492 일째" 큰 숫자 + 그 아래 오늘 지난 시간 "03시간 12분 34초 51" 이 실시간으로 올라가요
   (며칠째는 아래 기념일 목록처럼 사귄 날을 1일로 세요. 화면이 번쩍이지 않고 숫자만 바뀌어요) */
let ddayClock = null;         // 지금 화면에 있는 디데이 시계
let ddayClockRunning = false;

// 지금 시각으로 며칠째 · 오늘 지난 시간을 글자로
function ddayNow(start) {
  const now = new Date();
  const ms = now - new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const two = (n) => String(n).padStart(2, '0');
  return {
    days: (Math.floor((todayNumber() - start) / DAY_MS) + 1).toLocaleString(),
    h: two(Math.floor(ms / 3600000)),
    m: two(Math.floor(ms / 60000) % 60),
    s: two(Math.floor(ms / 1000) % 60),
    cs: two(Math.floor(ms / 10) % 100),
  };
}

function ddayClockView(start) {
  const t = ddayNow(start);
  const root = el('div', 'dday-clock');

  const num = el('p', 'dday-num');
  const days = el('span', 'dday-n', t.days);
  num.append(days, el('span', 'dday-unit', '일째'));

  // 시간 · 분 · 초 · 1/100초 (화면 읽기 프로그램은 매번 읽지 않게 숨겨요)
  const time = el('p', 'dday-time');
  time.setAttribute('aria-hidden', 'true');
  const part = (value, unit, cls) => {
    const n = el('b', cls || '', value);
    time.append(n);
    if (unit) time.append(el('span', '', unit));
    return n;
  };
  const h = part(t.h, '시간');
  const m = part(t.m, '분');
  const sec = part(t.s, '초');
  const cs = part(t.cs, '', 'is-cs');

  root.append(num, time);
  ddayClock = { root, start, days, h, m, s: sec, cs };
  if (!ddayClockRunning) {
    ddayClockRunning = true;
    requestAnimationFrame(tickDdayClock);
  }
  return root;
}

// 화면이 그려질 때마다 숫자를 맞춰요. 시계가 화면에서 빠지면 멈춰요
function tickDdayClock() {
  const c = ddayClock;
  if (!c || !c.root.isConnected) {
    ddayClockRunning = false;
    return;
  }
  const t = ddayNow(c.start);
  ['days', 'h', 'm', 's', 'cs'].forEach((k) => {
    if (c[k].dataset.moving) return;  // 숫자가 굴러가는 중이면 끝난 다음에 맞춰요
    if (c[k].textContent !== t[k]) c[k].textContent = t[k];
  });
  requestAnimationFrame(tickDdayClock);
}

function renderDday() {
  const box = $('dday');
  box.replaceChildren();
  ddayShownDay = todayNumber();
  const view = el('div', 'dday-view');

  if (editing) {
    // 하트 양옆에 이름을 바로 써넣어요. 글자색은 자기 쪽 하트 반쪽 색
    const nameInput = (side, label) => {
      const input = textInput(state.dday[side], '이름', (value) => {
        state.dday[side] = value;
        saveLater('dday');
      });
      input.classList.add('dday-name-input', side === 'left' ? 'is-left' : 'is-right');
      input.maxLength = 12;
      input.setAttribute('aria-label', label);
      return input;
    };
    const names = el('div', 'dday-names is-editing');
    names.append(nameInput('left', '하트 왼쪽 이름 (보라)'), ddayHeart(), nameInput('right', '하트 오른쪽 이름 (형광 파랑)'));

    const date = el('input', 'edit-input');
    date.type = 'date';
    date.value = state.dday.date || '';
    date.addEventListener('change', () => {
      state.dday.date = date.value;
      saveNow('dday');
      fillDdayView(view);
      renderCalendar();  // 달력의 ♥ 기념일도 새 날짜로
    });
    const fields = el('div', 'dday-fields');
    fields.append(names, field('사귄 날 (이날이 1일)', date));
    box.append(fields);
  }

  fillDdayView(view);
  box.append(view);
}

// 자정이 지나면 날짜를 새로 세요 (달력의 '오늘' 표시도)
setInterval(() => {
  if (ddayShownDay !== null && todayNumber() !== ddayShownDay && !editing) {
    renderDday();
    renderCalendar();
  }
}, 60 * 1000);


/* ---------- 16-1. 달력 (…/#calendar) ----------
   주인이 넣은 일정과 디데이 기념일(♥)을 한 달씩 보여 줘요.
   날짜를 누르면 아래에 그날 일정이 나오고, 주인은 거기서 일정을 넣고 고치고 지울 수 있어요. */

// 앞의 영어 이름은 저장되는 값이라 그대로 두고, 보이는 이름과 색만 새 디자인에 맞췄어요 (색은 style.css의 .c-이름)
const CAL_COLORS = [['purple', '보라'], ['sky', '형광 파랑'], ['pink', '분홍'], ['green', '초록'], ['orange', '주황']];
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

let calYear = null;
let calMonth = null;     // 0~11
let calSelected = null;  // 고른 날 'YYYY-MM-DD'
let calEditId = null;    // null · 'new' · 고치는 일정 id

const isoOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const isoOfDayNumber = (ms) => {
  const d = new Date(ms);
  return isoOf(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

// 저장된 일정을 한 번 다듬어요 (이상한 값이 섞여 있어도 달력이 깨지지 않게)
function normalizeCalendar() {
  state.calendar = state.calendar
    .filter((e) => e && typeof e === 'object' && ISO_DAY.test(e.date))
    .map((e) => ({
      id: typeof e.id === 'string' && e.id ? e.id : uid(),
      date: e.date,
      end: ISO_DAY.test(e.end || '') && e.end > e.date ? e.end : '',
      time: /^\d{2}:\d{2}$/.test(e.time || '') ? e.time : '',
      title: typeof e.title === 'string' ? e.title : '',
      memo: typeof e.memo === 'string' ? e.memo : '',
      color: CAL_COLORS.some(([c]) => c === e.color) ? e.color : 'purple',
      yearly: e.yearly === true,
    }));
}

// 그날 일정 (여러 날 일정 · 매년 반복 포함), 시간 순
function eventsOn(iso) {
  return state.calendar.filter((e) => {
    if (iso < e.date) return false;
    if (!e.yearly) return iso <= (e.end || e.date);
    const md = iso.slice(5);
    const from = e.date.slice(5);
    const to = (e.end || e.date).slice(5);
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
  }).sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title));
}

// 디데이 기념일: 날짜 → ['300일', '1주년'…]
function anniversariesIn(fromIso, toIso) {
  const map = new Map();
  const date = state.dday.date;
  if (!ISO_DAY.test(date || '')) return map;
  const start = dayNumber(date);
  const add = (iso, label) => {
    if (!map.has(iso)) map.set(iso, []);
    map.get(iso).push(label);
  };
  const from = dayNumber(fromIso);
  const to = dayNumber(toIso);
  if (start >= from && start <= to) add(date, '1일 (시작한 날)');
  ddayAnniversaries(start, from, to).forEach((m) => add(isoOfDayNumber(m.at), m.label));
  return map;
}

function calGoTo(iso) {
  const [y, m] = iso.split('-').map(Number);
  calYear = y;
  calMonth = m - 1;
}

function calMove(step) {
  const d = new Date(calYear, calMonth + step, 1);
  calYear = d.getFullYear();
  calMonth = d.getMonth();
  renderCalendar();
}

function renderCalendar() {
  const today = todayISO();
  if (calYear === null) calGoTo(today);
  if (!calSelected) calSelected = today;
  if (calEditId && calEditId !== 'new' && !state.calendar.some((e) => e.id === calEditId)) calEditId = null;
  $('cal-month').textContent = `${calYear}년 ${calMonth + 1}월`;

  // 1일이 있는 주의 일요일부터, 마지막 날이 있는 주의 토요일까지
  const offset = new Date(calYear, calMonth, 1).getDay();
  const daysIn = new Date(calYear, calMonth + 1, 0).getDate();
  const total = Math.ceil((offset + daysIn) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => new Date(calYear, calMonth, 1 - offset + i));
  const isos = cells.map((d) => isoOf(d.getFullYear(), d.getMonth(), d.getDate()));
  const annis = anniversariesIn(isos[0], isos[isos.length - 1]);

  const head = WEEKDAYS.map((w, i) => el('span', `cal-wd${i === 0 ? ' is-sun' : i === 6 ? ' is-sat' : ''}`, w));
  const days = cells.map((d, i) => {
    const iso = isos[i];
    const items = [
      ...(annis.get(iso) || []).map((label) => ({ text: `♥ ${label}`, cls: 'is-anni' })),
      ...eventsOn(iso).map((e) => ({ text: e.title || '(제목 없음)', cls: `c-${e.color}` })),
    ];
    const cell = button('', 'cal-cell', () => {
      calSelected = iso;
      calEditId = null;
      if (d.getMonth() !== calMonth) calGoTo(iso);  // 옆 달 날짜를 누르면 그 달로 넘어가요
      renderCalendar();
    });
    if (d.getMonth() !== calMonth) cell.classList.add('is-other');
    if (d.getDay() === 0) cell.classList.add('is-sun');
    if (d.getDay() === 6) cell.classList.add('is-sat');
    if (iso === today) cell.classList.add('is-today');
    if (iso === calSelected) cell.classList.add('is-selected');
    cell.setAttribute('aria-pressed', String(iso === calSelected));
    cell.setAttribute('aria-label', `${d.getMonth() + 1}월 ${d.getDate()}일${iso === today ? ' 오늘' : ''}${items.length ? `, ${items.map((it) => it.text).join(', ')}` : ''}`);

    const chips = el('span', 'cal-chips');
    items.slice(0, 3).forEach((it) => chips.append(el('span', `cal-chip ${it.cls}`, it.text)));
    if (items.length > 3) chips.append(el('span', 'cal-more', `+${items.length - 3}`));
    cell.append(el('span', 'cal-num', String(d.getDate())), chips);
    return cell;
  });

  $('cal-grid').replaceChildren(...head, ...days);
  renderCalDay();
}

// 고른 날의 일정 (아래 칸)
function renderCalDay() {
  const box = $('cal-day');
  const iso = calSelected;
  const [y, m, d] = iso.split('-').map(Number);

  const head = el('div', 'cal-day-head');
  head.append(el('h3', 'cal-day-title', `${y}년 ${m}월 ${d}일 ${WEEKDAYS[new Date(y, m - 1, d).getDay()]}요일`));
  if (iso === todayISO()) head.append(el('span', 'cal-day-badge', 'TODAY'));
  if (canWrite() && calEditId !== 'new') {
    head.append(button('+ 일정 넣기', 'mini-btn cal-add', () => { calEditId = 'new'; renderCalDay(); }));
  }

  const list = el('ul', 'cal-events');
  const { left, right } = state.dday;
  (anniversariesIn(iso, iso).get(iso) || []).forEach((label) => {
    const li = el('li', 'cal-event is-anni');
    const top = el('div', 'cal-event-top');
    top.append(el('strong', 'cal-event-title', `♥ ${label}`));
    if (left || right) top.append(el('span', 'cal-event-sub', `${left} ♥ ${right}`.trim()));
    li.append(top);
    list.append(li);
  });

  eventsOn(iso).forEach((e) => {
    if (e.id === calEditId) {
      const li = el('li', 'cal-event-editing');
      li.append(calEventForm(e));
      list.append(li);
      return;
    }
    const li = el('li', `cal-event c-${e.color}`);
    const top = el('div', 'cal-event-top');
    if (e.time) top.append(el('span', 'cal-event-time', e.time));
    top.append(el('strong', 'cal-event-title', e.title || '(제목 없음)'));
    const sub = [];
    if (e.end) sub.push(`${formatShort(e.date)} ~ ${formatShort(e.end)}`);
    if (e.yearly) sub.push('매년');
    if (sub.length) top.append(el('span', 'cal-event-sub', sub.join(' · ')));
    li.append(top);
    if (e.memo) li.append(el('p', 'cal-event-memo free-text', e.memo));
    if (canWrite()) {
      const tools = el('div', 'item-tools');
      tools.append(
        button('수정', 'mini-btn', () => { calEditId = e.id; renderCalDay(); }),
        confirmButton('삭제', 'mini-btn danger', '정말 삭제?', () => {
          state.calendar = state.calendar.filter((x) => x.id !== e.id);
          saveNow('calendar');
          renderCalendar();
        }),
      );
      li.append(tools);
    }
    list.append(li);
  });

  const parts = [head];
  if (list.children.length) parts.push(list);
  else if (calEditId !== 'new') parts.push(el('p', 'empty', '일정이 없어요.'));
  if (canWrite() && calEditId === 'new') parts.push(calEventForm(null));
  box.replaceChildren(...parts);
}

// 일정 넣기 · 고치기 칸
function calEventForm(existing) {
  const form = el('form', 'cal-form');

  const title = textInput(existing?.title || '', '일정 이름', () => {});
  title.required = true;
  title.maxLength = 60;

  const dateInput = (value) => {
    const input = el('input', 'edit-input');
    input.type = 'date';
    input.value = value;
    return input;
  };
  const date = dateInput(existing?.date || calSelected);
  date.required = true;
  const end = dateInput(existing?.end || '');
  end.min = date.value;
  date.addEventListener('change', () => { end.min = date.value; });
  const time = el('input', 'edit-input');
  time.type = 'time';
  time.value = existing?.time || '';

  let color = existing?.color || 'purple';
  const colors = el('div', 'cal-colors');
  colors.setAttribute('role', 'group');
  colors.setAttribute('aria-label', '색');
  const swatches = CAL_COLORS.map(([c, name]) => {
    const b = button('', `cal-color c-${c}`, () => {
      color = c;
      swatches.forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
    });
    b.setAttribute('aria-label', name);
    b.title = name;
    b.setAttribute('aria-pressed', String(c === color));
    return b;
  });
  colors.append(...swatches);
  const colorField = el('div', 'field');
  colorField.append(el('span', 'field-label', '색'), colors);

  const memo = textArea(existing?.memo || '', '메모 (안 써도 돼요)', () => {}, 2);
  memo.maxLength = 300;

  const yearlyLabel = el('label', 'cal-check');
  const yearly = el('input');
  yearly.type = 'checkbox';
  yearly.checked = !!existing?.yearly;
  yearlyLabel.append(yearly, el('span', '', '매년 반복 (생일·기념일)'));

  const row = el('div', 'cal-form-row');
  row.append(field('날짜', date), field('끝나는 날 (여러 날이면)', end), field('시간 (안 써도 돼요)', time));

  const actions = el('div', 'form-actions');
  const submit = el('button', 'btn', existing ? '고치기' : '넣기');
  submit.type = 'submit';
  actions.append(button('취소', 'mini-btn', () => { calEditId = null; renderCalDay(); }), submit);

  form.append(field('일정', title), row, colorField, field('메모', memo), yearlyLabel, actions);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!title.value.trim() || !ISO_DAY.test(date.value)) return;
    const data = {
      title: title.value.trim(),
      date: date.value,
      end: ISO_DAY.test(end.value) && end.value > date.value ? end.value : '',
      time: time.value,
      memo: memo.value.trim(),
      color,
      yearly: yearly.checked,
    };
    if (existing) Object.assign(existing, data);
    else state.calendar.push({ id: uid(), ...data });
    saveNow('calendar');
    calEditId = null;
    calSelected = data.date;
    calGoTo(data.date);
    renderCalendar();
  });

  setTimeout(() => title.focus(), 0);
  return form;
}

$('cal-prev').addEventListener('click', () => calMove(-1));
$('cal-next').addEventListener('click', () => calMove(1));
$('cal-today').addEventListener('click', () => {
  calSelected = todayISO();
  calEditId = null;
  calGoTo(calSelected);
  renderCalendar();
});


/* ---------- 17. 말랑 클리커 ----------
   그림을 누르면 고른 효과음과 함께 말랑하게 움직여요.
   효과음은 녹음 파일이 아니라, 누를 때마다 브라우저가 직접 만들어 내는 소리예요 (Web Audio).
   그래서 누를 때마다 조금씩 다르게 들려요. */

const CLICKER_SOUNDS = [
  { id: 'slime', name: '슬라임', bits: ['●', '○', '◦'], colors: ['#2ad5ff', '#8f4dff', '#a3f0ff'] },
  { id: 'butter', name: '버터슬라임', bits: ['●', '◆'], colors: ['#ecebf1', '#c4a3ff', '#9aa1ff'] },
  { id: 'wax', name: '왁뿌볼', bits: ['■', '▪', '▴'], colors: ['#2333ff', '#8f4dff', '#2ad5ff', '#ecebf1'] },
];

// 누를 때 그림이 움직이는 모양 (아래쪽을 바닥 삼아 찌그러져요)
const CLICKER_MOTION = {
  slime: {
    duration: 760,
    frames: [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.2, 0.78)', offset: 0.18 },
      { transform: 'scale(0.86, 1.16)', offset: 0.38 },
      { transform: 'scale(1.1, 0.92)', offset: 0.56 },
      { transform: 'scale(0.95, 1.05)', offset: 0.74 },
      { transform: 'scale(1.02, 0.99)', offset: 0.88 },
      { transform: 'scale(1, 1)' },
    ],
  },
  butter: {
    duration: 820,
    easing: 'ease-in-out',
    frames: [
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.13, 0.86)', offset: 0.35 },
      { transform: 'scale(1.06, 0.94)', offset: 0.6 },
      { transform: 'scale(1, 1)' },
    ],
  },
  // 왁뿌볼: 빠각! 빠각! 두 번 꾹꾹 눌리며 살짝 흔들려요
  wax: {
    duration: 480,
    frames: [
      { transform: 'scale(1, 1) rotate(0deg)' },
      { transform: 'scale(1.07, 0.9) rotate(-2deg)', offset: 0.1 },
      { transform: 'scale(1.02, 0.97) rotate(1deg)', offset: 0.24 },
      { transform: 'scale(1.06, 0.91) rotate(2deg)', offset: 0.36 },
      { transform: 'scale(1.01, 0.98) rotate(-1deg)', offset: 0.52 },
      { transform: 'scale(1.02, 0.97) rotate(0.5deg)', offset: 0.7 },
      { transform: 'scale(1, 1) rotate(0deg)' },
    ],
  },
};

// 효과음 만들기
const Asmr = (() => {
  let ctx = null;
  let out = null;
  let noise = null;

  function setup() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const limiter = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(limiter);
    limiter.connect(ctx.destination);
    // 1초짜리 "쉬이" 소리(백색 소음)를 만들어 두고 잘라 써요
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  const rand = (a, b) => a + Math.random() * (b - a);

  // 필터를 거친 짧은 소음: 공기 빠지는 소리, 바삭 부서지는 소리
  function hiss(t, { dur, peak, attack = 0.005, type = 'lowpass', from, to = from, q = 0.7 }) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t, rand(0, 0.5));
    src.stop(t + dur + 0.02);
  }

  // 뽁 하고 터지는 방울 소리
  function pop(t, { freq, rise = 2.2, dur = 0.05, peak = 0.3 }) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * rise, t + dur * 0.7);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    // 슬라임: 찌걱거리는 물기 + 뽁뽁 터지는 작은 방울들
    slime(t) {
      hiss(t, { dur: 0.26, peak: 0.22, attack: 0.02, type: 'bandpass', from: 550, to: 1700, q: 1.6 });
      const n = 4 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i += 1) {
        pop(t + rand(0, 0.24), { freq: rand(260, 760), rise: rand(1.8, 3), dur: rand(0.03, 0.06), peak: rand(0.12, 0.3) });
      }
    },
    // 버터슬라임: 부드럽고 묵직하게 푸욱
    butter(t) {
      hiss(t, { dur: 0.4, peak: 0.5, attack: 0.05, from: 950, to: 200 });
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i += 1) {
        pop(t + rand(0.05, 0.3), { freq: rand(130, 250), rise: rand(1.4, 1.9), dur: rand(0.06, 0.09), peak: rand(0.1, 0.18) });
      }
    },
    // 왁뿌볼: 얇은 왁스 껍질이 빠각빠각 깨지는 소리
    // 한 번 누르면 "빠각"이 2~3번 이어져요. 빠 = 껍질이 탁 깨지는 또렷한 소리, 각 = 금 가며 잘게 부서지는 조각
    wax(t) {
      const cracks = 2 + Math.floor(Math.random() * 2);
      let at = t;
      for (let c = 0; c < cracks; c += 1) {
        const level = 1 - c * 0.18;  // 뒤로 갈수록 조금씩 작게
        // 빠: 짧고 또렷하게 (너무 높은 소리는 빼서 귀가 아프지 않게)
        hiss(at, { dur: 0.018, peak: 1.1 * level, attack: 0.0006, type: 'bandpass', from: rand(1800, 2600), to: rand(1200, 1600), q: 1.2 });
        // 껍질 두께감 (살짝 묵직한 몸통)
        hiss(at, { dur: 0.035, peak: 0.45 * level, attack: 0.001, type: 'bandpass', from: rand(700, 1000), q: 1 });
        // 각: 바로 뒤따라 잘게 갈라지는 조각들
        const n = 8 + Math.floor(Math.random() * 6);
        for (let i = 0; i < n; i += 1) {
          hiss(at + 0.006 + Math.pow(Math.random(), 1.6) * 0.06, {
            dur: rand(0.004, 0.012), peak: rand(0.15, 0.5) * level, attack: 0.0006,
            type: 'bandpass', from: rand(1500, 4500), q: rand(1, 2.5),
          });
        }
        at += rand(0.09, 0.14);
      }
      // 마지막에 부스러기가 사르르
      for (let i = 0; i < 8; i += 1) {
        hiss(at + rand(0, 0.08), {
          dur: rand(0.005, 0.012), peak: rand(0.02, 0.06), attack: 0.001,
          type: 'bandpass', from: rand(2000, 4000), q: 1.2,
        });
      }
    },
  };

  function play(id) {
    try {
      setup();
      (SOUNDS[id] || SOUNDS.slime)(ctx.currentTime + 0.005);
    } catch {
      // 소리를 못 내는 브라우저여도 움직임은 그대로
    }
  }

  return { play };
})();

const CLICK_COUNT_KEY = 'rastabannest:clicks';
const CLICK_SOUND_KEY = 'rastabannest:clickerSound';

function localGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function localSet(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* 저장 못 해도 괜찮아요 */ }
}

let clickCount = Number(localGet(CLICK_COUNT_KEY)) || 0;

function clickerSound() {
  const id = localGet(CLICK_SOUND_KEY) || state.clicker.sound;
  return CLICKER_SOUNDS.find((s) => s.id === id) || CLICKER_SOUNDS[0];
}

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

// 누른 자리에서 작은 조각이 톡톡 튀어나와요
function spawnBits(stage, x, y, sound) {
  const count = sound.id === 'wax' ? 10 : 6;
  for (let i = 0; i < count; i += 1) {
    const bit = el('span', 'clicker-bit', pickOne(sound.bits));
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.color = pickOne(sound.colors);
    stage.append(bit);
    const angle = Math.random() * Math.PI * 2;
    const dist = 28 + Math.random() * 42;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 18;
    bit.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.4)`, opacity: 0 },
    ], { duration: 500 + Math.random() * 300, easing: 'cubic-bezier(.2, .7, .4, 1)' }).onfinish = () => bit.remove();
  }
}

// 누른 자리에서 동그란 물결이 하늘색 조각 끝까지 퍼져요
function spawnRing(stage, x, y) {
  const tile = stage.closest('.clicker-window');
  const box = tile.getBoundingClientRect();
  const ring = el('span', 'clicker-ring');
  ring.setAttribute('aria-hidden', 'true');
  ring.style.left = `${x - box.left}px`;
  ring.style.top = `${y - box.top}px`;
  tile.append(ring);
  ring.animate([
    { width: '30px', height: '30px', borderWidth: '15px' },
    { width: '340px', height: '340px', borderWidth: '0px' },
  ], { duration: 720, easing: MO_OUT, fill: 'forwards' }).onfinish = () => ring.remove();
}

function updateClickCount() {
  $('clicker-count').textContent = clickCount ? `꾹꾹 ${clickCount.toLocaleString()}` : '';
}

function pressClicker(point, sound = clickerSound(), counted = true) {
  Asmr.play(sound.id);

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const toy = $('clicker-toy');
    const motion = CLICKER_MOTION[sound.id];
    toy.getAnimations().forEach((a) => a.cancel());
    toy.animate(motion.frames, { duration: motion.duration, easing: motion.easing || 'ease-out' });

    const stage = $('clicker-stage');
    const rect = stage.getBoundingClientRect();
    const x = point ? point.x - rect.left : rect.width / 2;
    const y = point ? point.y - rect.top : rect.height / 2;
    spawnBits(stage, x, y, sound);
    spawnRing(stage, rect.left + x, rect.top + y);
  }

  if (counted) {
    clickCount += 1;
    localSet(CLICK_COUNT_KEY, clickCount);
    updateClickCount();
  }
}

function renderClickerSounds() {
  const current = clickerSound().id;
  $('clicker-sounds').replaceChildren(...CLICKER_SOUNDS.map((sound) => {
    const b = button(sound.name, 'mini-btn clicker-chip', () => {
      localSet(CLICK_SOUND_KEY, sound.id);
      if (editing) {
        state.clicker.sound = sound.id;  // 편집 중에 고르면 손님에게 처음 들리는 소리로 저장
        saveNow('clicker');
      }
      renderClickerSounds();
      pressClicker(null, sound, false);  // 고르면 한 번 들려줘요
    });
    b.setAttribute('aria-pressed', String(sound.id === current));
    return b;
  }));
}

async function renderClicker() {
  const toy = $('clicker-toy');
  const id = state.clicker.image;
  const url = id ? await Store.photoURL(id) : '';
  const stage = $('clicker-stage');
  toy.querySelector('img')?.remove();
  stage.style.removeProperty('--ratio');
  $('clicker-default').style.display = url ? 'none' : '';
  if (url) {
    const img = el('img', 'clicker-img');
    // 그림 칸을 그림 비율에 맞춰요 (칸이 그림에 딱 맞게 줄어들고, 투명한 부분은 뒤가 비쳐요)
    img.addEventListener('load', () => {
      if (img.isConnected && img.naturalWidth && img.naturalHeight) {
        stage.style.setProperty('--ratio', (img.naturalWidth / img.naturalHeight).toFixed(4));
      }
    });
    img.src = url;
    img.alt = '';
    img.draggable = false;
    toy.append(img);
  }
  $('clicker-photo-remove').hidden = !id;
  renderClickerSounds();
  updateClickCount();
}

// 마우스·손가락은 누르는 순간 바로 반응하고, 키보드(엔터·스페이스)는 click으로 받아요
$('clicker-stage').addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  pressClicker({ x: event.clientX, y: event.clientY });
});

$('clicker-stage').addEventListener('click', (event) => {
  if (event.detail === 0) pressClicker(null);
});

$('clicker-photo-btn').addEventListener('click', () => $('clicker-photo-input').click());

$('clicker-photo-input').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    $('save-status').textContent = '사진 올리는 중…';
    const id = await uploadSmall(file, 600, true);  // 투명한 배경을 살려서 올려요
    const old = state.clicker.image;
    state.clicker.image = id;
    if (await saveNow('clicker') && old) Store.removePhoto(old);
    renderClicker();
  } catch (error) {
    $('save-status').textContent = error.message;
  }
});

armButton($('clicker-photo-remove'), '정말?', async () => {
  if (!state.clicker.image) return;
  const old = state.clicker.image;
  state.clicker.image = null;
  if (await saveNow('clicker')) Store.removePhoto(old);
  renderClicker();
});


/* ---------- 17-1. 움직임 ----------
   · 시작: 색 조각이 하나씩 펼쳐지고 → 제목 글자가 올라오고 → 내용과 숫자가 채워져요 (한 번 들어올 때 한 번만)
   · 페이지 이동: 조각들이 새 자리로 미끄러져 가요 (브라우저의 View Transitions. 없는 브라우저는 바로 바뀌어요)
   · 꾸미기 모드이거나, 컴퓨터·휴대폰 설정에서 "동작 줄이기"를 켠 사람에게는 움직이지 않아요
   모양과 순서는 design.css 6번, 여기는 언제 움직일지와 글자·숫자만 맡아요. */

const MO_OUT = 'cubic-bezier(.16, 1, .3, 1)';
const moReduce = matchMedia('(prefers-reduced-motion: reduce)');
const moStill = () => moReduce.matches || editing;

let moState = 'wait';    // wait 준비 → open 조각 펼치기 → fill 내용 채우기 → done 끝
let moLoaded = false;    // 저장된 내용이 화면에 다 그려졌는지
let moTimer = null;
let moTransition = null;

/* 글자를 하나씩 움직여요. 원래 글자는 그 자리에 투명하게 두고 똑같은 자리에 겹친 글자만 움직여서
   배치가 흔들리지 않고, 화면 읽기 프로그램도 원래 글자를 그대로 읽어요. */
function overlayChars(node) {
  const text = node.firstChild;
  if (node.dataset.moving || !text || text.nodeType !== Node.TEXT_NODE) return null;
  const base = node.getBoundingClientRect();
  if (!base.width) return null;
  const range = document.createRange();
  const chars = [...text.data].flatMap((char, i) => {
    range.setStart(text, i);
    range.setEnd(text, i + 1);
    const box = range.getBoundingClientRect();
    if (!char.trim() || !box.width) return [];
    const slot = el('i', 'mo-char');  // span 이면 제목 조각(.site-title span)의 파란 바탕이 글자마다 붙어요
    slot.setAttribute('aria-hidden', 'true');
    slot.style.cssText = `left:${box.left - base.left}px;top:${box.top - base.top}px;height:${box.height}px;line-height:${box.height}px`;
    const inner = el('i', '', char);
    slot.append(inner);
    return [{ char, slot, inner, height: box.height }];
  });
  if (!chars.length) return null;
  node.dataset.moving = '1';
  node.append(...chars.map((c) => c.slot));
  const clear = () => {
    chars.forEach((c) => c.slot.remove());
    delete node.dataset.moving;
  };
  return { chars, clear };
}

// 글자가 아래에서 하나씩 올라와요
function riseText(node, delay = 0, step = 30) {
  const over = node && overlayChars(node);
  if (!over) return;
  Promise.all(over.chars.map((c, i) => c.inner.animate(
    [{ transform: 'translateY(105%)' }, { transform: 'none' }],
    { duration: 760, delay: delay + i * step, easing: MO_OUT, fill: 'both' },
  ).finished)).catch(() => {}).then(over.clear);
}

// 숫자가 굴러서 제자리에 멈춰요
function rollNumber(node, delay = 0) {
  if (moStill() || document.hidden || !node || currentPage !== 'home') return;
  if (moState === 'wait' || moState === 'open') return;  // 시작할 때는 fillIn 이 불러요
  const over = overlayChars(node);
  if (!over) return;
  Promise.all(over.chars.map((c, i) => {
    if (!/\d/.test(c.char)) return null;
    const steps = 6 + i * 3;
    c.slot.classList.add('is-num');
    const column = Array.from({ length: steps + 1 }, (_, k) => String((Number(c.char) + steps * 9 + k) % 10));
    c.inner.textContent = column.join('\n');
    return c.inner.animate(
      [{ transform: 'none' }, { transform: `translateY(${-steps * c.height}px)` }],
      { duration: 1000 + i * 160, delay, easing: MO_OUT, fill: 'both' },
    ).finished;
  })).catch(() => {}).then(over.clear);
}

// 시작 움직임 1: 색 조각 펼치기 (hold: 인트로 막이 걷히기를 조금 기다리는 시간)
async function startOpening(hold = 0) {
  if (moState !== 'wait') return;
  const body = document.body;
  if (moStill() || body.dataset.page !== 'home') {
    moState = 'done';
    body.classList.remove('mo-wait');
    return;
  }
  moState = 'open';
  // 제목 글꼴이 오기 전에 글자를 재면 자리가 어긋나요 (늦으면 그냥 시작해요)
  await Promise.race([
    document.fonts.load("100px Anton", 'Rastabannest').catch(() => {}),
    new Promise((resolve) => { setTimeout(resolve, 700); }),
  ]);
  if (moState !== 'open') return;
  body.style.setProperty('--mo-hold', `${hold}ms`);
  body.classList.add('mo-open');
  body.classList.remove('mo-wait');
  document.querySelectorAll('.site-title span').forEach((line, i) => riseText(line, hold + 160 + i * 140, 34));
  moTimer = setTimeout(fillIn, moLoaded ? hold + 380 : 8000);  // 저장소가 아주 느려도 8초 뒤에는 보여 줘요
}

// 시작 움직임 2: 내용 채우기
async function fillIn() {
  if (moState !== 'open') return;
  clearTimeout(moTimer);
  moState = 'fill';
  // 프로필 사진이 다 온 다음에 펼쳐요 (최대 0.8초만 기다려요)
  for (let i = 0; i < 16; i += 1) {
    const img = document.querySelector('#profile-photo img');
    if (state.profilePhoto ? img?.complete : true) break;
    await new Promise((resolve) => { setTimeout(resolve, 50); });
  }
  if (moState !== 'fill') return;
  document.body.classList.add('mo-fill');
  rollNumber($('today-count'), 100);
  rollNumber($('total-count'), 200);
  rollNumber(document.querySelector('.dday-n'), 200);
  moTimer = setTimeout(endOpening, 1900);
}

function endOpening() {
  clearTimeout(moTimer);
  moState = 'done';
  document.body.classList.remove('mo-wait', 'mo-open', 'mo-fill');
}

// 내용이 다 그려졌어요
function moContentReady() {
  moLoaded = true;
  if (moState === 'open') {
    clearTimeout(moTimer);
    moTimer = setTimeout(fillIn, 380);
  } else if (moState === 'done') {
    enterPage(currentPage);
  }
}

// 안쪽 페이지에 들어왔을 때: 큰 제목 글자가 올라오고 내용이 위에서부터 차례로 따라와요
function enterPage(name) {
  if (moStill() || document.hidden || name === 'home') return;
  const page = $(`page-${name}`);
  riseText(page.querySelector(':scope > h2'), 60, 34);
  const items = [...page.children].filter((node) => node.tagName !== 'H2').flatMap((node) => {
    const list = node.matches('.gallery, .ns-chars, #diary-list, #gb-list, #capsule-list')
      ? node : node.querySelector(':scope > :is(.post-list, .gallery)');
    return list && list.children.length ? [...list.children] : [node];
  }).filter((node) => node.getClientRects().length).slice(0, 20);
  items.forEach((node, i) => {
    const isPhoto = node.matches('.photo-card, .ns-char');
    node.animate(
      isPhoto
        ? [{ clipPath: 'inset(100% 0 0 0)', transform: 'translateY(26px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }]
        : [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }],
      { duration: isPhoto ? 700 : 560, delay: 140 + Math.min(i * 45, 420), easing: MO_OUT, fill: 'backwards' },
    );
  });
}

// 페이지 이동: swap() 이 진짜로 화면을 바꾸는 일이고, 그 앞뒤를 브라우저가 이어서 움직여 줘요
function movePage(from, to, swap) {
  if (from !== to) endOpening();
  if (!moLoaded || from === to || moStill() || !document.startViewTransition) {
    swap();
    if (moLoaded) enterPage(to);
    return;
  }
  const root = document.documentElement;
  root.classList.add('mo-move');  // 조각 이름은 움직이는 동안에만 붙여요
  const move = document.startViewTransition(() => {
    swap();
    enterPage(to);
  });
  moTransition = move;
  move.ready.catch(() => {});  // 빨리 연달아 누르면 앞의 움직임은 건너뛰어요 (고장 아님)
  move.finished.catch(() => {}).then(() => {
    if (moTransition === move) root.classList.remove('mo-move');
  });
}

/* 커서 물결: 어디를 누르든 누른 자리에서 물결이 클릭 미 조각만큼 크게 퍼져요.
   클릭 미 조각 안은 원래 있던 큰 물결(spawnRing)이 맡고, 파랑·보라 조각과 인트로 위에서는 흰 물결이에요. */
const RING_LIGHT = '.site-title, .welcome, .dday-window, .intro, .btn, #lightbox';

function cursorRing(event) {
  if (moStill() || !(event.target instanceof Element) || event.target.closest('.clicker-stage')) return;
  // 창(dialog)이 떠 있으면 그 안에 넣어야 창 위에 보여요
  const host = event.target.closest('dialog[open]') || document.body;
  const ring = el('span', 'clicker-ring cursor-ring');
  ring.setAttribute('aria-hidden', 'true');
  ring.classList.toggle('is-light', !!event.target.closest(RING_LIGHT));
  ring.style.left = `${event.clientX}px`;
  ring.style.top = `${event.clientY}px`;
  // 메뉴를 눌러 조각들이 움직이는 동안에도 맨 위에 보이게, 이름은 가장 새 물결 하나에만
  document.querySelectorAll('.cursor-ring').forEach((old) => old.classList.remove('is-last'));
  ring.classList.add('is-last');
  host.append(ring);
  ring.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, delay: 240, fill: 'forwards' });  // 끝은 스르르
  ring.animate([
    { width: '24px', height: '24px', borderWidth: '12px' },
    { width: '340px', height: '340px', borderWidth: '2px' },
  ], { duration: 800, easing: MO_OUT, fill: 'forwards' }).finished
    .then(() => moTransition?.finished)  // 조각들이 움직이는 중이면 끝난 다음에 치워요
    .catch(() => {})
    .then(() => ring.remove());
}

// 마우스는 누르는 순간, 손가락은 뗄 때 (화면을 밀어 넘길 때는 안 나와요)
document.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button === 0) cursorRing(event);
}, { capture: true, passive: true });
document.addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'mouse') cursorRing(event);
}, { capture: true, passive: true });

// 홈 프로필 사진: 마우스를 올리면 사진이 살짝 커지고 마우스를 따라 움직여요
document.querySelector('.profile-photo-wrap').addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || moStill()) return;
  const box = event.currentTarget.getBoundingClientRect();
  const photo = $('profile-photo');
  photo.style.setProperty('--px', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
  photo.style.setProperty('--py', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
});


/* ---------- 18. 시작하기 ---------- */

function renderAll() {
  renderInlineText('owner-name', 'ownerName', '이름', 20);
  renderFreeText('side-text', 'side', '나를 자유롭게 소개해요');
  renderProfilePhoto();
  renderWelcomeTitle();
  renderFreeText('welcome-text', 'welcome', '손님에게 하고 싶은 인사');
  renderNews();
  renderRows('now-rows', 'now', 'list');
  renderRows('profile-rows', 'profileRows', 'table');
  renderFreeText('profile-intro', 'profileIntro', '나를 소개하는 글');
  renderNostalgia();
  renderDiary();
  renderGallery();
  renderMyBanner();
  renderIntroSetting();
  renderPageBgSetting();
  renderBanners();
  renderBoard();
  renderGuestbook();
  renderCapsules();
  renderCalendar();
  renderBgm();
  renderDday();
  renderClicker();
  renderStories();
}

// 저장된 내용의 모양이 기본 내용과 같은지 확인해요 (망가진 데이터 대비)
function sameShape(value, fallback) {
  if (fallback === null) return value === null || typeof value === 'string';
  if (Array.isArray(fallback)) return Array.isArray(value);
  return value !== null && typeof value === typeof fallback && !Array.isArray(value);
}

async function init() {
  // 인터넷 저장소에서 내용을 불러와요
  try {
    await Store.init();
  } catch {
    loadFailed = true;
    showNotice('인터넷 저장소에 연결하지 못해서 기본 내용을 보여 주고 있어요. 잠시 뒤에 새로고침해 주세요.');
  }

  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const loaded = await Store.load(key, undefined);
    state[key] = loaded !== undefined && sameShape(loaded, fallback) ? loaded : structuredClone(fallback);
  }
  if (!Array.isArray(state.board.cats) || !Array.isArray(state.board.posts)) {
    state.board = structuredClone(DEFAULTS.board);
  }
  // 예전 BGM(음악 파일 방식) 내용은 유튜브 플레이리스트로 새로 시작해요
  if (!Array.isArray(state.bgm.tracks)) state.bgm = { tracks: [] };
  state.bgm.tracks = state.bgm.tracks.filter((t) => t && typeof t.id === 'string' && /^[\w-]{11}$/.test(t.videoId));
  // 예전 "제목"(예: 블프 ♥ 누구)은 하트를 기준으로 왼쪽·오른쪽 이름으로 나눠요
  if (typeof state.dday.left !== 'string' || typeof state.dday.right !== 'string') {
    const old = typeof state.dday.title === 'string' ? state.dday.title.trim() : '';
    const [first = '', ...rest] = old.split(/\s*[♥❤♡]️?\s*/);
    if (typeof state.dday.left !== 'string') state.dday.left = first;
    if (typeof state.dday.right !== 'string') state.dday.right = rest.join(' ');
  }
  delete state.dday.title;
  if (typeof state.dday.date !== 'string') state.dday.date = '';
  if (!CLICKER_SOUNDS.some((s) => s.id === state.clicker.sound)) state.clicker.sound = 'slime';
  if (typeof state.clicker.image !== 'string') state.clicker.image = null;
  if (typeof state.intro.image !== 'string') state.intro.image = null;
  if (typeof state.intro.bg !== 'string') state.intro.bg = null;
  if (typeof state.intro.text !== 'string') state.intro.text = DEFAULTS.intro.text;
  normalizeNostalgia();
  normalizeCalendar();
  state.guestbook = [];

  // 홈페이지 전체 배경 그림
  applyPageBg();

  // 주소 뒤에 # 없이 들어왔으면 인트로부터 (가운데 그림 · 인트로 배경 그림이 둘 다 없으면 바로 홈)
  if (introOpen) openIntro();

  // 주소 끝에 #board 나 #board/글번호 처럼 붙어 있으면 그 페이지(그 글·사진·일기)부터 열어요
  const startPage = readRoute();
  if (startPage) showPage(startPage);

  // 전에 로그인해 둔 주인이면 처음부터 글쓰기 버튼을 보여 줘요
  // (손님은 로그인 기록이 없어서 인터넷에 묻지 않고 바로 넘어가요)
  if (!loadFailed && !FRAMED) {
    try {
      owner = await Store.isOwner();
    } catch {
      owner = false;
    }
  }
  if (!loadFailed) await Store.checkMembers().catch(() => false);  // 방명록·댓글이 회원제인지
  updateOwnerUI();

  // 인트로가 떠 있으면 그 그림부터 받아요. 뒤에 가려진 홈의 사진과 유튜브는 그다음이에요 (그 전에 누르면 바로 시작해요)
  await introPicReady;

  renderAll();
  noteSeen();
  scrollToDiaryFocus();
  moContentReady();
  countVisit();
  reloadGuestbook();
  reloadCapsules();
  reloadComments();
  if (Store.mailReturn && Store.membersOn()) finishMailReturn();  // 메일 링크로 돌아왔으면 방명록으로
  else refreshMember();
  setupPlayer();  // 곡이 있으면 유튜브 화면을 미리 준비해 둬요 (누르면 바로 나오게)
}

// 인트로가 없으면 바로 시작 움직임. 안쪽 페이지 주소로 왔으면 홈이 먼저 보이지 않게 그 페이지부터 펴 둬요
if (!introOpen) {
  const first = location.hash.slice(1).split('/')[0].toLowerCase();
  const page = PAGE_OF[first] || first;
  if (page && page !== 'home' && document.getElementById(`page-${page}`)) paintPage(page);
  startOpening();
}

init();
