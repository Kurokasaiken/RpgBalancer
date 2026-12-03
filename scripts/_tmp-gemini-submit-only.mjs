#!/usr/bin/env node
/**
 * _tmp-gemini-submit-only — submit a prompt to a fresh Gemini chat (background tab),
 * capture the server-side chat URL, exit WITHOUT waiting for generation.
 * Generation continues server-side; grab later with grab-gemini-last-image.mjs.
 *
 * Usage: node scripts/_tmp-gemini-submit-only.mjs --prompt <txt> [--ref <img>] --ledger <jsonl> --name <n>
 */
import fs from 'fs';

const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const promptFile = get('--prompt');
const refFile = get('--ref');
const ledger = get('--ledger');
const name = get('--name', 'unnamed');
if (!promptFile || !ledger) { console.error('usage'); process.exit(2); }
const promptText = fs.readFileSync(promptFile, 'utf8').trim();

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

const { targetId } = await send('Target.createTarget', { url: 'https://gemini.google.com/app', background: true });
console.log('target:', targetId);
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId).catch(() => {});
await send('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId).catch(() => {});
await send('Page.setWebLifecycleState', { state: 'active' }, sessionId).catch(() => {});
const tryEval = (expr, ms = 30000) =>
  send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId, ms)
    .then((r) => {
      if (r.exceptionDetails) throw new Error('js: ' + JSON.stringify(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 200));
      return r.result.value;
    });

/* wait for hydrated composer */
let ready = false;
for (let i = 0; i < 60 && !ready; i++) {
  ready = await tryEval(`!!(document.querySelector('.ql-editor') && (document.querySelector('.ql-editor').__ngContext__ || document.querySelector('input-area-v2, INPUT-AREA-V2')?.__ngContext__))`, 15000).catch(() => false);
  if (!ready) { await sleep(3000); await send('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId).catch(() => {}); }
}
if (!ready) { console.error('composer never hydrated'); process.exit(3); }
await sleep(1500);

if (refFile) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await tryEval(`(() => { const b = [...document.querySelectorAll('button')].find(b => /Caricamento|pload|llega|Attach/i.test(b.getAttribute('aria-label')||'')); b && b.click(); return !!b; })()`).catch(() => {});
    await sleep(1200);
    const { root } = await send('DOM.getDocument', { depth: 2 }, sessionId);
    const { nodeIds } = await send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'input[type="file"]' }, sessionId);
    if (nodeIds.length) {
      await send('DOM.setFileInputFiles', { nodeId: nodeIds[0], files: [refFile] }, sessionId);
      break;
    }
    await tryEval(`(() => { const it = [...document.querySelectorAll('[role="menuitem"],button,[role="option"]')].find(e => /file/i.test(e.textContent||'')); it && it.click(); return !!it; })()`).catch(() => false);
    await sleep(800);
  }
  await sleep(2000);
}

await tryEval(`(() => { const e = document.querySelector('.ql-editor, [contenteditable="true"]'); if (e) { e.focus(); e.click(); } return !!e; })()`).catch(() => {});
await sleep(300);
await send('Input.insertText', { text: promptText }, sessionId);
await sleep(500);
const res = await tryEval(`(() => {
  const sendBtn = [...document.querySelectorAll('button')].find(b => {
    const l = b.getAttribute('aria-label') || '';
    return /nvia|end mess|submit/i.test(l) && !b.disabled;
  }) || document.querySelector('button.send-button, .send-button-container button');
  if (!sendBtn) return 'no-sendbtn';
  sendBtn.click();
  return 'submitted';
})()`);
console.log('submit:', res);
if (!String(res).includes('submit')) { console.error('submit failed'); process.exit(4); }

/* capture the server-side chat URL (SPA navigates to /app/<hex> within seconds) */
let chatUrl = null;
for (let i = 0; i < 40 && !chatUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9222/json')).json();
    const u = (list.find((t) => t.id === targetId) || {}).url || '';
    if (/\/app\/[0-9a-f]{8,}/i.test(u)) chatUrl = u;
  } catch {}
  if (!chatUrl) await sleep(700);
}
if (!chatUrl) { console.error('no chat url — submission may have died with the tab'); process.exit(5); }
fs.appendFileSync(ledger, JSON.stringify({ name, chatUrl, targetId, ts: new Date().toISOString() }) + '\n');
console.log('CHAT-URL:', chatUrl);
process.exit(0);
