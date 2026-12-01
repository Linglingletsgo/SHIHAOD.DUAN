#!/usr/bin/env node
/**
 * 把 public/ 里的大文件同步到 Cloudflare R2（media.dominicduan.com），并更新 src/data/media-manifest.json。
 *
 *   npm run media:sync            上传新增 / 修改过的文件（按修改时间判断）
 *   npm run media:sync -- --dry   只列出要上传 / 删除的文件
 *   npm run media:sync -- --all   全部重新上传
 *   npm run media:sync -- --prune 同时删除 R2 上本地已经没有的文件
 *
 * 同步范围见 SOURCES。这些文件都不进 git（.gitignore），本地这份 + R2 那份就是全部副本，原片另存在 ~/cover-sources/。
 * 凭据：~/.config/dominicduan/r2.env（R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_BUCKET），只读不打印。
 * 不依赖任何 npm 包：S3 签名（SigV4）用 node:crypto 自己算。
 */
import { createHash, createHmac } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUBLIC = path.join(ROOT, 'public');
const MANIFEST = path.join(ROOT, 'src', 'data', 'media-manifest.json');

/** 同步范围：public 下的目录 + 允许的扩展名（null = 全部） */
const SOURCES = [
  { dir: 'audio', ext: null },
  { dir: 'videos', ext: null },
  { dir: 'docs', ext: null },
  { dir: 'images/covers', ext: ['mp4', 'webm'] },
];
/** 封面地址带 ?v= 版本号，可以永久缓存；其余文件地址不变，缓存一天（替换后最多一天生效，急的话在 Cloudflare 里清缓存） */
const cacheControl = (key) => (key.startsWith('images/covers/') ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
const TYPES = { mp3: 'audio/mpeg', mp4: 'video/mp4', webm: 'video/webm', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8' };

const args = new Set(process.argv.slice(2));
const dry = args.has('--dry');

function loadEnv() {
  const file = path.join(os.homedir(), '.config', 'dominicduan', 'r2.env');
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  for (const key of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET']) if (!env[key]) throw new Error(`${file} 缺少 ${key}`);
  return env;
}

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();
const encodeKey = (key) => key.split('/').map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join('/');

/** 发一个签名过的 S3 请求（payload 不签名：UNSIGNED-PAYLOAD，R2 支持） */
async function s3(env, method, key, { body, headers = {}, query = '' } = {}) {
  const host = `${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  const uri = `/${env.R2_BUCKET}${key ? `/${encodeKey(key)}` : ''}`;
  const now = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = now.slice(0, 8);
  const all = { ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])), host, 'x-amz-content-sha256': 'UNSIGNED-PAYLOAD', 'x-amz-date': now };
  const names = Object.keys(all).sort();
  const canonical = [method, uri, query, ...names.map((n) => `${n}:${String(all[n]).trim()}`), '', names.join(';'), 'UNSIGNED-PAYLOAD'].join('\n');
  const scope = `${date}/auto/s3/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', now, scope, sha256(canonical)].join('\n');
  const signingKey = ['auto', 's3', 'aws4_request'].reduce((k, part) => hmac(k, part), hmac(`AWS4${env.R2_SECRET_ACCESS_KEY}`, date));
  const signature = createHmac('sha256', signingKey).update(toSign).digest('hex');
  const { host: _host, ...sendHeaders } = all;
  const res = await fetch(`https://${host}${uri}${query ? `?${query}` : ''}`, {
    method,
    body,
    headers: { ...sendHeaders, authorization: `AWS4-HMAC-SHA256 Credential=${env.R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}` },
  });
  if (!res.ok) throw new Error(`${method} ${key || '/'} → ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res;
}

/** 列出 R2 上的全部对象 key */
async function listRemote(env) {
  const keys = [];
  let token = '';
  do {
    const query = `list-type=2${token ? `&continuation-token=${encodeURIComponent(token)}` : ''}`;
    const xml = await (await s3(env, 'GET', '', { query })).text();
    for (const m of xml.matchAll(/<Key>([^<]*)<\/Key>/g)) keys.push(m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"));
    token = xml.match(/<NextContinuationToken>([^<]*)</)?.[1] ?? '';
  } while (token);
  return keys;
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.')) return []; // .DS_Store、._xxx、.smbdelete… 等
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

/** 本地文件 → { key: { v: 版本号（修改时间，36 进制）, size } }。版本号算法和 src/data/workCovers.ts 一致 */
function scanLocal() {
  const files = {};
  for (const { dir, ext } of SOURCES) {
    for (const full of walk(path.join(PUBLIC, dir))) {
      const e = path.extname(full).slice(1).toLowerCase();
      if (ext && !ext.includes(e)) continue;
      const stat = fs.statSync(full);
      files[path.relative(PUBLIC, full).split(path.sep).join('/')] = { v: Math.floor(stat.mtimeMs).toString(36), size: stat.size };
    }
  }
  return files;
}

const env = loadEnv();
const local = scanLocal();
const previous = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
const remote = new Set(await listRemote(env));
const toUpload = Object.keys(local).filter((key) => args.has('--all') || !remote.has(key) || previous[key]?.v !== local[key].v || previous[key]?.size !== local[key].size);
const toDelete = args.has('--prune') ? [...remote].filter((key) => !local[key] && key !== 'robots.txt') : [];
const mb = (n) => `${(n / 1e6).toFixed(1)}MB`;

console.log(`本地 ${Object.keys(local).length} 个文件，R2 上 ${remote.size} 个；要上传 ${toUpload.length} 个（${mb(toUpload.reduce((s, k) => s + local[k].size, 0))}）${args.has('--prune') ? `，要删除 ${toDelete.length} 个` : ''}`);
if (dry) {
  toUpload.forEach((k) => console.log('  ↑', k));
  toDelete.forEach((k) => console.log('  ✕', k));
  process.exit(0);
}

// 媒体域名不让搜索引擎收录（论文页本身就是 noindex）
if (!remote.has('robots.txt')) await s3(env, 'PUT', 'robots.txt', { body: 'User-agent: *\nDisallow: /\n', headers: { 'content-type': TYPES.txt, 'cache-control': 'public, max-age=86400' } });

let done = 0;
const queue = [...toUpload];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const key = queue.shift();
    const ext = path.extname(key).slice(1).toLowerCase();
    await s3(env, 'PUT', key, {
      body: fs.readFileSync(path.join(PUBLIC, key)),
      headers: { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'cache-control': cacheControl(key) },
    });
    done += 1;
    if (done % 25 === 0 || done === toUpload.length) console.log(`  已上传 ${done}/${toUpload.length}`);
  }
}));
for (const key of toDelete) {
  await s3(env, 'DELETE', key);
  console.log('  已删除', key);
}

const sorted = Object.fromEntries(Object.keys(local).sort().map((k) => [k, local[k]]));
fs.writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`完成，清单已写入 ${path.relative(ROOT, MANIFEST)}（要提交到 git：线上构建靠它知道有哪些封面视频）`);
