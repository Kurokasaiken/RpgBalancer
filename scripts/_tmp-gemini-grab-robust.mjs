#!/usr/bin/env node
/**
 * _tmp-gemini-grab-robust — open a Gemini chat URL in a background tab, wait for
 * the generated image, fetch the lh3 URL directly (no canvas, no CORS issue).
 * Usage: node scripts/_tmp-gemini-grab-robust.mjs <chatUrl> <out.png> [--wait 120]
 */
import fs from 'fs';

const [chatUrl, outFile, ...rest] = process.argv.slice(2);
const maxWait = rest.includes('--wait') ? parseInt(rest[rest.indexOf('--wait') + 1], 10) : 120;
if (!chatUrl || !outFile) { console.error('usage'); process.exit(2); }

const { webSocketDebuggerUrl } = await (await fetch('http://127.0.0.1:9222/json/version')).json();
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let msgId = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  const key = m.sessionId ? `${m.sessionId}:${m.id}` : `:${m.id}`;
  if (pending.has(key)) { pending.get(key)(m); pending.delete(key); }
};
const rawSend = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const id = ++msgId;
  const key = sessionId ? `${sessionId}:${id}` : `:${id}`;
  pending.set(key, (m) => (m.error ? rej(new Error(method + ': ' + JSON.stringify(m.error))) : res(m.result)));
  ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
});
const send = (method, params = {}, sessionId, ms = 30000) =>
  Promise.race([rawSend(method, params, sessionId), new Promise((_, rej) => setTimeout(() => rej(new Error(method + ' TIMEOUT')), ms))]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { targetId } = await send('Target.createTarget', { url: chatUrl, background: true });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId).catch(() => {});
await send('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId).catch(() => {});
await send('Page.setWebLifecycleState', { state: 'active' }, sessionId).catch(() => {});
const tryEval = (expr, ms = 30000) =>
  send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId, ms)
    .then((r) => {
      if (r.exceptionDetails) throw new Error('js: ' + JSON.stringify(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 150));
      return r.result.value;
    });

const IMGFIND = `[...document.querySelectorAll('img')].filter(e => e.naturalWidth >= 256 && e.complete && !e.closest('USER-QUERY-FILE-PREVIEW, user-query-file-preview') && !/mavatar|user-icon|sparkle/i.test(e.className||'') && !/profile|avatar/i.test(e.src||''))`;
let urls = null;
for (let s = 0; s < maxWait; s += 4) {
  urls = await tryEval(`JSON.stringify(${IMGFIND}.map(e => e.src))`, 15000).then((v) => JSON.parse(v || '[]')).catch(() => []);
  if (urls.length) break;
  await sleep(4000);
}
if (!urls || !urls.length) { console.error('no image found'); process.exit(5); }
const src = urls[urls.length - 1];
console.log('img src:', src.slice(0, 90));
/* upgrade lh3 size param for full res */
const full = src.replace(/=s\d+(-[a-z])?$/i, '=s2048').replace(/=w\d+-h\d+.*$/i, '=s2048');
let buf = null;
for (const u of [full, src]) {
  try {
    const r = await fetch(u);
    if (r.ok) { buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 20000) break; }
  } catch {}
}
if (!buf || buf.length < 10000) {
  /* fallback: canvas grab in-page (same-origin blob/data urls only) */
  const b64 = await tryEval(`(() => { const els = ${IMGFIND}; const el = els[els.length-1];
    try { const c = document.createElement('canvas'); c.width = el.naturalWidth; c.height = el.naturalHeight;
    c.getContext('2d').drawImage(el, 0, 0); return c.toDataURL('image/png').split(',')[1]; } catch(e) { return ''; } })()`);
  if (b64) buf = Buffer.from(b64, 'base64');
}
if (!buf) { console.error('download failed'); process.exit(6); }
fs.mkdirSync(outFile.split('/').slice(0, -1).join('/'), { recursive: true });
fs.writeFileSync(outFile, buf);
console.log('saved', outFile, buf.length, 'bytes');
/* hygiene: close the grabber tab */
await send('Target.closeTarget', { targetId }).catch(() => {});
process.exit(0);
