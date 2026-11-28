#!/usr/bin/env node
/* PLAN-137 stash filter components — Gemini batch via raw CDP.
 * Reuses the already-open background Canary Gemini tab; creates no windows/tabs.
 * Every prompt waits for a NEW generated image count before capture (T-25). */
import WebSocket from 'ws';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RUN = path.resolve('.mw/runs/plan137-stash-filter-gemini-20261127');
const REF = path.resolve('.mw/specs/hud-eventi/refs/ref-eventi-filter-components-crop.png');
const PIECES = ['round-base','pill-empty','icon-all','icon-equipment','icon-consumable','all-pill-reference'];
const only = process.argv[2];
const wanted = only ? only.split(',') : PIECES;
const todo = PIECES.filter((x) => wanted.includes(x));
if (!todo.length) { console.error('unknown piece', only); process.exit(2); }

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = list.find((t) => t.type === 'page' && t.url.includes('gemini.google.com'));
if (!target) { console.error('NO_GEMINI_TAB'); process.exit(3); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 });
let seq = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
ws.on('message', (buf) => {
  const msg = JSON.parse(String(buf));
  if (!msg.id || !pending.has(msg.id)) return;
  const p = pending.get(msg.id); pending.delete(msg.id);
  if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
});
await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
await send('Runtime.enable');
await send('DOM.enable');

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('evaluate exception');
  return r.result?.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const generatedCount = () => evaluate(`[...document.querySelectorAll('GENERATED-IMAGE img, SINGLE-IMAGE img')].filter((i) => i.naturalWidth > 200).length`);
const inspect = await evaluate(`JSON.stringify({title:document.title,url:location.href,generated:${'0'}})`);
console.log('gemini tab:', JSON.parse(inspect).title, target.url.slice(0, 80));
if (!/Gold Game UI Panel Redraw/i.test(JSON.parse(inspect).title)) console.log('WARN title mismatch — continuing because target is the known Gemini tab');

async function ensureUploadInput() {
  const { root } = await send('DOM.getDocument', { depth: -1, pierce: true });
  let q = await send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'input[type=file]' });
  let imageNode = null;
  for (const nodeId of q.nodeIds) {
    const d = await send('DOM.describeNode', { nodeId });
    const attrs = d.node.attributes || [];
    const accept = attrs[attrs.indexOf('accept') + 1] || '';
    if (accept.includes('image/*')) { imageNode = nodeId; break; }
  }
  if (imageNode) return imageNode;
  await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find((x)=>(x.getAttribute('aria-label')||'').includes('Caricamento')); if(b){b.click(); return true} return false})()`);
  await sleep(1800);
  const doc2 = await send('DOM.getDocument', { depth: -1, pierce: true });
  q = await send('DOM.querySelectorAll', { nodeId: doc2.root.nodeId, selector: 'input[type=file]' });
  for (const nodeId of q.nodeIds) {
    const d = await send('DOM.describeNode', { nodeId });
    const attrs = d.node.attributes || [];
    const accept = attrs[attrs.indexOf('accept') + 1] || '';
    if (accept.includes('image/*')) return nodeId;
  }
  return null;
}

async function attachReferenceOnce() {
  const nodeId = await ensureUploadInput();
  if (!nodeId) throw new Error('no image upload input');
  await send('DOM.setFileInputFiles', { nodeId, files: [REF] });
  await sleep(7000);
  console.log('reference attached');
}

async function insertAndSend(text) {
  const ok = await evaluate(`(()=>{const eds=[...document.querySelectorAll('[contenteditable=true]')].filter((e)=>e.getAttribute('aria-label')==='Inserisci un prompt per Gemini'||e.className.includes('ql-editor')); const el=eds[0]; if(!el)return false; el.focus(); document.execCommand('insertText', false, ${JSON.stringify('')} ); document.execCommand('insertText', false, ${JSON.stringify('')} ); return true})()`);
  if (!ok) throw new Error('composer not found');
  await evaluate(`(()=>{const el=[...document.querySelectorAll('[contenteditable=true]')].filter((e)=>e.getAttribute('aria-label')==='Inserisci un prompt per Gemini'||e.className.includes('ql-editor'))[0]; el.focus(); document.execCommand('insertText', false, ${JSON.stringify('')} ); document.execCommand('insertText', false, ${JSON.stringify('')} ); return true})()`);
  await evaluate(`(()=>{const el=[...document.querySelectorAll('[contenteditable=true]')].filter((e)=>e.getAttribute('aria-label')==='Inserisci un prompt per Gemini'||e.className.includes('ql-editor'))[0]; el.focus(); document.execCommand('insertText', false, ${JSON.stringify('')} ); document.execCommand('insertText', false, ${JSON.stringify('')} ); return true})()`);
  // Insert as one expression-built string; JSON embedding avoids shell/quoting issues.
  await evaluate(`(()=>{const el=[...document.querySelectorAll('[contenteditable=true]')].filter((e)=>e.getAttribute('aria-label')==='Inserisci un prompt per Gemini'||e.className.includes('ql-editor'))[0]; el.focus(); document.execCommand('insertText', false, ${JSON.stringify('PLACEHOLDER')} ); return true})()`.replace('\"PLACEHOLDER\"', JSON.stringify(text)));
  await sleep(700);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
}

async function captureNewest(outFile) {
  const expression = `(()=>{const els=[...document.querySelectorAll('GENERATED-IMAGE img, SINGLE-IMAGE img')].filter((e)=>e.naturalWidth>200); const el=els[els.length-1]; if(!el)return null; const c=document.createElement('canvas'); c.width=el.naturalWidth; c.height=el.naturalHeight; c.getContext('2d').drawImage(el,0,0); return {w:c.width,h:c.height,data:c.toDataURL('image/png').split(',')[1]}})()`;
  const saved = await evaluate(expression);
  if (!saved?.data) throw new Error('capture failed');
  fs.writeFileSync(outFile, Buffer.from(saved.data, 'base64'));
  return saved;
}

let refAttached = false;
for (const piece of todo) {
  const promptFile = path.join(RUN, 'prompts', `${piece}.txt`);
  const outFile = path.join(RUN, 'raw', `${piece}.png`);
  const prompt = `Crea un'immagine.\n\n${fs.readFileSync(promptFile, 'utf8')}`;
  const before = await generatedCount();
  if (!refAttached) { await attachReferenceOnce(); refAttached = true; }
  console.log(piece, 'before', before, 'sending');
  await insertAndSend(prompt);
  const deadline = Date.now() + 300000;
  let count = before;
  while (Date.now() < deadline) {
    await sleep(5000);
    count = await generatedCount();
    if (count > before) break;
  }
  if (count <= before) { console.error(piece, 'NO_NEW_IMAGE'); process.exit(4); }
  // Let the fresh image settle; then capture the newest element only.
  let lastSig = '', stable = 0;
  for (let i = 0; i < 12; i++) {
    await sleep(3000);
    const sig = await evaluate(`(()=>{const els=[...document.querySelectorAll('GENERATED-IMAGE img, SINGLE-IMAGE img')].filter((e)=>e.naturalWidth>200); const el=els[els.length-1]; return el?el.naturalWidth+'x'+el.naturalHeight+':'+el.src.slice(-80):'none'})()`);
    if (sig === lastSig) stable += 1; else { stable = 0; lastSig = sig; }
    if (stable >= 2) break;
  }
  const saved = await captureNewest(outFile);
  console.log(piece, 'saved', saved.w + 'x' + saved.h, outFile);
  await sleep(2500);
}
console.log('chat', target.url);
process.exit(0);
