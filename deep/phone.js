// how the phone box reacts to pasted numbers, with no fix and with two ways of fixing it
const { webkit, chromium, devices: D } = require('playwright'), fs = require('fs');
const BLOCK = /facebook\.(com|net)|statics\.easy-orders\.net|missed-orders|abandon|\/api\/v1\/logs|\/api\/v1\/orders?(\/|\?|$)|wa\.me|whatsapp/i;
const A = fs.readFileSync('hookA.txt', 'utf8');
const DG = `var digits=function(s){return String(s).replace(/[\\u0660-\\u0669]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[\\u06F0-\\u06F9]/g,function(c){return c.charCodeAt(0)-0x6F0}).replace(/\\D/g,'')};`;
const B = `window.addEventListener('input',function(e){var t=e.target;if(!t||(t.name!=='phone'&&t.name!=='phone_alt')||t.lbFix)return;var d=digits(t.value),n=d.replace(/^(0020|20)(?=1[0125][0-9]{8}$)/,'0');if(n===d)return;e.stopImmediatePropagation();var S=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setTimeout(function(){t.lbFix=1;S.call(t,n);t.dispatchEvent(new Event('input',{bubbles:true}));t.lbFix=0},0)},true);`;
(async () => { const out = {}; for (const [bn, T, dev] of [['webkit', webkit, D['iPhone 13']], ['chromium', chromium, D['Pixel 5']]]) for (const [hn, h] of [['none', ''], ['A', A], ['B', B]]) { const k = bn + '-' + hn; try {
  const b = await T.launch(), c = await b.newContext({ ...dev, serviceWorkers: 'block' }), p = await c.newPage(); await p.route(u => BLOCK.test(u.href), r => r.abort());
  await p.goto('https://www.labella-perfume.com/products/bundle-two?lbduo=0', { waitUntil: 'domcontentloaded' }); await p.waitForURL(/checkout/, { timeout: 60000 }); await p.waitForSelector('form [name=phone]', { timeout: 60000 }); await p.waitForTimeout(6000);
  if (h) await p.evaluate(s => { const e = document.createElement('script'); e.textContent = s; document.head.appendChild(e); }, '(function(){' + DG + h + '})()');
  await p.evaluate(() => { window.LOG = []; for (const ph of [true, false]) window.addEventListener('input', e => { if (e.target.name === 'phone') LOG.push((ph ? 'cap ' : 'bub ') + e.target.value); }, ph); });
  const R = {}, L = p.locator('form [name=phone]');
  for (const v of ['01012345678', '+201012345678', '00201112345678', '201512345678', '010000000000']) for (const how of ['insert', 'fill', 'type']) { await L.fill(''); await L.focus(); await p.evaluate(() => { LOG.length = 0; }); if (how === 'insert') await p.evaluate(v => document.execCommand('insertText', false, v), v); else if (how === 'fill') await L.fill(v); else await L.pressSequentially(v, { delay: 40 }); await p.waitForTimeout(500); R[how + ' ' + v] = (await L.inputValue()) + (how === 'type' ? '' : ' | ' + (await p.evaluate(() => LOG.join(' ; ')))); }
  out[k] = R; await b.close(); } catch (e) { out[k] = String(e).slice(0, 300); } }
fs.mkdirSync('deep/phone_x', { recursive: true }); fs.writeFileSync('deep/phone_x/phone.json', JSON.stringify(out, null, 1)); })();
