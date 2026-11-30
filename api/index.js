// Vercel Serverless Function — 所有 /api/* 請求都由這裡處理（vercel.json 把 /api/* 改寫到 /api）。
// 與 Netlify 版共用同一份實作（netlify/functions/api.mjs：筆記、分類、上傳、文件管理、MCP、AI 設定），
// 這裡只負責 Node.js req/res ↔ Web 標準 Request/Response 的轉換，兩個平台的功能因此永遠一致。
import './_vercel-env.js';
import api from '../netlify/functions/api.mjs';

const first = (v) => String(Array.isArray(v) ? v[0] : v || '').split(',')[0].trim();

// 讀取原始請求體。Vercel 的 Node helpers 可能已經把請求體讀完並解析到 req.body，這時改用它。
async function rawBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  if (chunks.length) return Buffer.concat(chunks);
  let b;
  try { b = req.body; } catch { return undefined; }
  if (b === undefined || b === null) return undefined;
  if (Buffer.isBuffer(b) || typeof b === 'string') return b;
  return JSON.stringify(b);
}

function toRequest(req, body) {
  const proto = first(req.headers['x-forwarded-proto']) || (req.socket?.encrypted ? 'https' : 'http');
  const host = first(req.headers['x-forwarded-host']) || first(req.headers.host) || 'localhost';
  const url = new URL(req.url || '/', `${proto}://${host}`);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else headers.set(k, String(v));
  }
  return new Request(url, { method: req.method, headers, body });
}

async function send(res, r, method) {
  res.statusCode = r.status;
  r.headers.forEach((v, k) => { if (k !== 'set-cookie') res.setHeader(k, v); });
  const cookies = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  if (cookies.length) res.setHeader('set-cookie', cookies);
  if (method === 'HEAD' || !r.body) return res.end();
  res.end(Buffer.from(await r.arrayBuffer()));
}

export default async function handler(req, res) {
  let r;
  try {
    const method = (req.method || 'GET').toUpperCase();
    const body = method === 'GET' || method === 'HEAD' ? undefined : await rawBody(req);
    r = await api(toRequest(req, body));
  } catch (e) {
    console.error(e);
    r = new Response(JSON.stringify({ error: e.message || 'server error' }), {
      status: 500, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  await send(res, r, req.method);
}
