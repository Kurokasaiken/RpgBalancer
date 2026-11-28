/* Raw-CDP Gemini follow-up; creates/uses only background targets. Never foreground. */
import fs from 'node:fs';
const [chatId, promptFile, outPng] = process.argv.slice(2);
if (!chatId || !promptFile || !outPng) { console.error('usage: node script <chatId> <promptFile> <outPng>'); process.exit(2); }
const prompt = fs.readFileSync(promptFile, 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ver = await (await fetch('http://127.0.0.1:9222/json/version')).json();
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map();
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    if (msg.error) p.rej(new Error(JSON.stringify(msg.error))); else p.res(msg.result);
  }
};
function send(method, params = {}, sessionId) {
  const id = ++seq;
  const msg = { id, method, params };
  if (sessionId) msg.sessionId = sessionId;
  ws.send(JSON.stringify(msg));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}
async function evaluate(expression, sessionId) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error('evaluate exception: ' + JSON.stringify(r.exceptionDetails).slice(0,500));
  return r.result?.value;
}
const targets = await send('Target.getTargets');
const pages = targets.targetInfos.filter(t => t.type === 'page');
console.log('pageTargets', pages.length);
if (pages.length === 0) { console.error('ZERO_HOST_WINDOWS fail-closed T-34'); process.exit(7); }
let target = pages.find(t => t.url.includes(chatId));
if (!target) {
  const made = await send('Target.createTarget', { url: `https://gemini.google.com/app/${chatId}`, background: true });
  target = { targetId: made.targetId };
  console.log('createdBackgroundTarget', made.targetId);
} else console.log('usingExistingBackgroundPageTarget', target.targetId);
const attached = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
const sid = attached.sessionId;
await send('Runtime.enable', {}, sid);
await send('Page.enable', {}, sid);
// wait for Gemini editor / app shell
let ready = false;
for (let i = 0; i < 45 && !ready; i++) {
  await sleep(1000);
  try {
    ready = await evaluate(`(()=>!!document.querySelector('.ql-editor[contenteditable="true"], div[contenteditable="true"]'))()`, sid);
  } catch {}
}
if (!ready) { console.error('NO_EDITOR'); process.exit(3); }
await sleep(4000);
const countExpr = `(()=>[...document.querySelectorAll('img')].filter(i=>i.complete&&i.naturalWidth>400&&i.src.startsWith('blob:')).length)()`;
const base = await evaluate(countExpr, sid) || 0;
console.log('baseImages', base);
const ins = await evaluate(`(()=>{const ed=document.querySelector('.ql-editor.textarea[contenteditable="true"]') || document.querySelector('.ql-editor[contenteditable="true"]'); if(!ed)return 'NOED'; ed.focus(); document.execCommand('insertText',false,${JSON.stringify(prompt)}); return ed.innerText.length;})()`, sid);
console.log('insertedChars', ins);
await sleep(500);
await send('Input.dispatchKeyEvent', { type:'keyDown', key:'Enter', code:'Enter', windowsVirtualKeyCode:13, nativeVirtualKeyCode:13, modifiers:0 }, sid);
await send('Input.dispatchKeyEvent', { type:'keyUp', key:'Enter', code:'Enter', windowsVirtualKeyCode:13, nativeVirtualKeyCode:13, modifiers:0 }, sid);
console.log('followupSent');
let stable = 0, done = false, lastCount = base;
for (let i = 0; i < 95 && !done; i++) {
  await sleep(3000);
  try {
    const n = await evaluate(countExpr, sid) || 0;
    if (n !== lastCount) { console.log('imageCount', n); lastCount = n; }
    if (n > base) { stable++; if (stable >= 3) done = true; } else stable = 0;
  } catch {}
}
if (!done) { console.error('NO_NEW_IMAGE'); process.exit(4); }
const dataUrl = await evaluate(`(()=>{const ims=[...document.querySelectorAll('img')].filter(i=>i.complete&&i.naturalWidth>400&&i.src.startsWith('blob:')); const im=ims.at(-1); if(!im)return ''; const c=document.createElement('canvas'); c.width=im.naturalWidth;c.height=im.naturalHeight; c.getContext('2d').drawImage(im,0,0); return c.toDataURL('image/png');})()`, sid);
if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) { console.error('HARVEST_FAIL'); process.exit(5); }
fs.writeFileSync(outPng, Buffer.from(dataUrl.split(',')[1], 'base64'));
console.log('saved', outPng);
try { await send('Target.closeTarget', { targetId: target.targetId }); } catch {}
ws.close();
process.exit(0);
