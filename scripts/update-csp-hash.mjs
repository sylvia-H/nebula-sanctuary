// 重算 index.html 內嵌 <script> 的 SHA-256，並寫回 CSP meta 的 script-src。
// 為什麼需要：CSP 用雜湊放行唯一那段內嵌腳本，不開 'unsafe-inline'；
// 所以每次改了 <script> 內任何一個字元，都要執行一次：  node scripts/update-csp-hash.mjs
// 加 --check 則只檢查、不寫入（雜湊不符時以非零狀態結束，可接在提交前或 CI）。
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../index.html', import.meta.url));
const html = readFileSync(file, 'utf8');

// 帶屬性的內嵌腳本（type="module"、defer…）也要算進來；有 src 的外部腳本不算。
// src 前面要求空白或斜線而不是 \b：data-src= 之類的屬性不代表外部腳本，仍要算雜湊；
// <script/src=…> 在 HTML 解析器裡斜線也是屬性分隔，所以斜線也算。
const inline = [...html.matchAll(/<script(?![^>]*[\s/]src\s*=)[^>]*>([\s\S]*?)<\/script>/gi)];
if (inline.length !== 1) {
  console.error(`預期只有 1 段內嵌 <script>，實際找到 ${inline.length} 段；請先調整 CSP 或這支腳本。`);
  process.exit(2);
}
// 瀏覽器的 HTML 解析器會先把 CRLF／CR 正規化成 LF 再算雜湊；檔案若是 CRLF，這裡也要照做才會一致。
const body = inline[0][1].replace(/\r\n?/g, '\n');
const hash = 'sha256-' + createHash('sha256').update(body, 'utf8').digest('base64');

const re = /(<meta http-equiv="Content-Security-Policy"[^>]*?script-src[^>]*?)'sha256-[A-Za-z0-9+/=]+'/;
if (!re.test(html)) {
  console.error('找不到 CSP meta 中的 script-src sha256 雜湊。');
  process.exit(2);
}
const next = html.replace(re, `$1'${hash}'`);

if (next === html) { console.log('CSP 雜湊已是最新：' + hash); process.exit(0); }
if (process.argv.includes('--check')) { console.error('CSP 雜湊過期，請執行 node scripts/update-csp-hash.mjs\n應為：' + hash); process.exit(1); }
writeFileSync(file, next, 'utf8');
console.log('已更新 CSP 雜湊：' + hash);
