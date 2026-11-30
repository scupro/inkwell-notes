// 在載入共用 API 之前，把 Vercel 提供的環境變量對應到共用程式使用的名稱。
// （ESM 依 import 順序執行，api/index.js 先載入本檔，再載入 netlify/functions/api.mjs）
// 以底線開頭的檔案不會被 Vercel 當成獨立函數。
const e = process.env;

// 正式網址：Netlify 自動提供 URL；Vercel 對應的是 VERCEL_PROJECT_PRODUCTION_URL（不含協議）。
// 會被永遠保留在 bucket CORS 白名單裡。
if (!e.URL && e.VERCEL_PROJECT_PRODUCTION_URL) e.URL = 'https://' + e.VERCEL_PROJECT_PRODUCTION_URL;

// 透過 Vercel Marketplace 安裝 Neon 時，連接字串可能只以 POSTGRES_URL 提供。
if (!e.DATABASE_URL && !e.NETLIFY_DATABASE_URL && e.POSTGRES_URL) e.DATABASE_URL = e.POSTGRES_URL;
