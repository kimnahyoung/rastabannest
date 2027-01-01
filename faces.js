/* =========================================================
   faces.js — 그림 속 얼굴을 찾아요 (사진첩 · 홈 썸네일을 얼굴에 맞추려고)

   · 주인이 사진을 올리거나 꾸미기 모드에서 "얼굴 찾기"를 누를 때만 불러와요 (손님은 안 받아요).
   · 얼굴은 이 브라우저 안에서 찾아요. 그림을 다른 곳으로 보내지 않아요.
   · 여기서는 얼굴이 "어디 있는지"만 알아내요. 칸 모양에 맞춰 자르는 건 script.js 의 aimSpot 이 해요.
   · 도구는 vendor/face 폴더에 있어요 (어디서 받았는지는 그 폴더의 LICENSE.txt).
     index.html 의 CSP 에 'wasm-unsafe-eval' 이 있어야 돌아가요.
   ========================================================= */

const TOOLS = new URL('./vendor/face/', import.meta.url).href;
const SIZE = 640;       // 얼굴 찾는 도구가 보는 그림 크기
const SCORE = 0.278;    // 이 점수보다 낮으면 얼굴로 안 쳐요 (만든 쪽이 권하는 값)
const SMALL = 0.25;     // 가장 큰 얼굴의 4분의 1보다 작은 얼굴은 뒤쪽 사람으로 보고 빼요

let ready = null;  // 도구는 처음 쓸 때 한 번만 불러와요

function loadTool() {
  ready ??= (async () => {
    const ort = await import(`${TOOLS}ort.wasm.min.mjs`);
    ort.env.wasm.wasmPaths = TOOLS;
    ort.env.wasm.numThreads = 1;
    const response = await fetch(`${TOOLS}model.onnx`);
    if (!response.ok) throw new Error('얼굴 찾는 파일을 못 받았어요');
    const model = new Uint8Array(await response.arrayBuffer());
    const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
    return { ort, session };
  })();
  ready.catch(() => { ready = null; });  // 실패하면 다음에 다시 불러와 봐요
  return ready;
}

// 두 네모가 겹친 정도 (0 = 안 겹침, 1 = 똑같음)
function overlap(a, b) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / (a.w * a.h + b.w * b.h - w * h);
}

// 얼굴 네모들을 찾아요 (단위는 사진의 픽셀)
async function findFaces(bitmap) {
  const { ort, session } = await loadTool();
  const scale = SIZE / Math.max(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = 'rgb(114, 114, 114)';  // 남는 칸은 회색 (도구가 배울 때 쓴 색)
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(bitmap, 0, 0, bitmap.width * scale, bitmap.height * scale);

  // 빨강 · 초록 · 파랑을 따로 모아 0~1 숫자로 넘겨요
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  const n = SIZE * SIZE;
  const input = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    input[i] = data[i * 4] / 255;
    input[n + i] = data[i * 4 + 1] / 255;
    input[n * 2 + i] = data[i * 4 + 2] / 255;
  }
  const output = await session.run({
    [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]),
  });

  // 답은 [가운데 x, 가운데 y, 너비, 높이, 점수] 가 줄줄이 와요
  const answer = output[session.outputNames[0]];
  const count = answer.dims[2];
  const found = [];
  for (let i = 0; i < count; i += 1) {
    const score = answer.data[count * 4 + i];
    if (score < SCORE) continue;
    const [cx, cy, w, h] = [0, 1, 2, 3].map((k) => answer.data[count * k + i] / scale);
    found.push({ x: cx - w / 2, y: cy - h / 2, w, h, score });
  }

  // 같은 얼굴을 여러 번 찾은 건 점수가 가장 높은 것 하나만 남겨요
  found.sort((a, b) => b.score - a.score);
  const faces = [];
  found.forEach((f) => { if (!faces.some((g) => overlap(f, g) > 0.5)) faces.push(f); });
  return faces;
}

const areaOf = (f) => f.w * f.h;

// 얼굴들을 모두 감싸는 네모
function around(faces) {
  const x = Math.min(...faces.map((f) => f.x));
  const y = Math.min(...faces.map((f) => f.y));
  return {
    x,
    y,
    w: Math.max(...faces.map((f) => f.x + f.w)) - x,
    h: Math.max(...faces.map((f) => f.y + f.h)) - y,
  };
}

/* 사진 파일 하나 → { r: 가로÷세로, face: 가장 큰 얼굴, all: 여러 명이면 모두 감싸는 네모 }
   네모는 [왼쪽, 위, 너비, 높이] 이고 사진에 대한 0~1 비율이에요. 얼굴이 없으면 { r } 만 와요 */
export async function findSpot(blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    const { width: W, height: H } = bitmap;
    const round = (value) => Math.round(value * 1000) / 1000;
    const box = (f) => [f.x / W, f.y / H, f.w / W, f.h / H].map(round);
    const spot = { r: round(W / H) };
    const faces = await findFaces(bitmap);
    if (faces.length === 0) return spot;
    const biggest = faces.reduce((a, b) => (areaOf(b) > areaOf(a) ? b : a));
    spot.face = box(biggest);
    const group = faces.filter((f) => areaOf(f) >= areaOf(biggest) * SMALL);
    if (group.length > 1) spot.all = box(around(group));
    return spot;
  } finally {
    bitmap.close?.();
  }
}
