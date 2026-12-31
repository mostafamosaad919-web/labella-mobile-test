// Round 2: builds confirm_v4.js (fixed) and t2.js (test.js + new checks). Used only inside the test browser.
const fs = require('fs');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('no match: ' + a.slice(0, 60)); return s.split(a).join(b); };
const F = 'https://files.easy-orders.net/';
(async () => {
  let v = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : await (await fetch(F + '1798711893806007332LA_BELLA_CONFIRM_ORDER_V3.js')).text();
  v = swap(v, "if(!form||!form.querySelector('[name=full_name],[name=phone]'))return null;",
    "if(!form)return null;\nvar seen=form.querySelector('[name=phone]')||form.querySelector('[name=full_name]');\nif(!seen||!seen.offsetHeight)return null; /* hidden form on product pages: leave the buy button alone */");
  new Function(v); fs.writeFileSync('confirm_v4.js', v);
  let t = fs.readFileSync('test.js', 'utf8');
  t = swap(t, "JOB = process.argv[2];", "JOB = process.argv[2], V4 = !JOB.includes('v1') && fs.readFileSync('confirm_v4.js', 'utf8');");
  t = swap(t, "if (BLOCK.test(rt.request().url())) return rt.abort().catch(() => {});", "const U = rt.request().url(); if (V4 && /CONFIRM_ORDER_V\\d/.test(U)) return rt.fulfill({ contentType: 'application/javascript', body: V4 }); if (BLOCK.test(U) || (o.block && o.block.test(U))) return rt.abort().catch(() => {}); if (o.hold && o.hold.test(U)) await Promise.race([page.shown, sleep(120000)]);");
  t = swap(t, "page.setDefaultTimeout(15000);", "page.setDefaultTimeout(15000); page.shown = new Promise(r => { page.show = r; });");
  t = swap(t, "await p.locator('a[href*=\"bundle-three\"]:visible').first().click(); await p.waitForURL(/bundle-three/);", "await p.getByText('عرض الثلاث قطع').first().click(); await p.waitForURL(/bundle-three/);");
  t = swap(t, "const n = await p.locator('a[href*=\"/products/bundle-\"]:visible').count(); return [n >= 5", "const n = (one(await p.locator('body').innerText()).match(/سعر القطعة/g) || []).length; return [n >= 5");
  t = swap(t, "JOB.endsWith('ios')", "JOB.includes('ios')");
  t = swap(t, "async function productsJob() {", `for (const i of [0, 1, 2]) FLOWS['duo' + i] = async p => { await p.goto(BASE + '/products/bundle-two?lbduo=' + i); await p.waitForSelector('[name=full_name]:visible', { timeout: 40000 }); await sleep(2500); const s = one(await p.locator('body').innerText()); return [/510/.test(s), 'checkout 510']; };
FLOWS.cartThenBuy = async p => { await p.goto(BASE + '/products/Sauvage-Dior'); await sleep(5000); await p.getByRole('radio', { name: '100 ملي' }).first().click(); await p.locator('button:visible', { hasText: 'أضف للسلة' }).first().click(); await sleep(3500); await p.goto(BASE + '/checkout'); await p.waitForSelector('[name=full_name]:visible', { timeout: 30000 }); await buy(p).click(); await sleep(1200); const bar = await p.locator('.lbc-top').count(); await p.goto(BASE + '/products/Khamrah-Lattafa-man'); await sleep(5000); await p.getByRole('radio', { name: '100 ملي' }).first().click(); await buy(p).click(); await p.waitForURL(/checkout/, { timeout: 20000 }); return [true, 'bar on checkout ' + bar + ', buy after that ok']; };
FLOWS.whatsapp = async p => { const v = async () => p.locator('.labella-whatsapp').first().isVisible().catch(() => false); await p.goto(BASE); await sleep(5000); const a = await v(); await p.goto(BASE + '/products/bundle-two?lbduo=0'); await p.waitForSelector('[name=full_name]:visible', { timeout: 40000 }); await sleep(1500); const b = await v(); return [a && !b, 'home ' + a + ', checkout ' + b]; };
const JS = /files\\.easy-orders\\.net\\/.*\\.js/, IMG = /\\.(webp|png|jpe?g|mp4)(\\?|$)/;
const PERF = { base: {}, noOurJs: { block: JS }, lateOurJs: { hold: JS }, noVideo: { block: /\\.mp4/ }, lateImages: { hold: IMG }, lateBoth: { hold: new RegExp(JS.source + '|' + IMG.source) }, noFonts: { block: /fonts\\.(googleapis|gstatic)/ }, noCaptcha: { block: /captcha|challenges\\.cloudflare/ } };
async function perfJob() {
  const b = await C.launch(); const path = JOB.includes('product') ? '/products/Khamrah-Lattafa-man' : '/', want = path === '/' ? WANT.home : 'h1';
  for (const [k, o] of Object.entries(PERF)) {
    const p = await open(b, d('Pixel 5'), { slow: 1, ...o }); const r = { job: JOB, test: k }, t0 = Date.now(); const L = [];
    p.on('requestfinished', async q => { const s = await q.sizes().catch(() => null); L.push([+((Date.now() - t0) / 1000).toFixed(1), Math.round(((s && s.responseBodySize) || 0) / 1024), q.url().split('?')[0].slice(-70)]); });
    try {
      await p.goto(BASE + path, { waitUntil: 'commit', timeout: 60000 });
      r.ready = await p.waitForSelector(want, { state: 'visible', timeout: 110000 }).then(() => +((Date.now() - t0) / 1000).toFixed(1)).catch(() => 'NEVER'); p.show(); await shot(p, k + '-ready');
      r.fcp = await p.evaluate(() => Math.round((performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime / 100) / 10);
      const kb = re => L.filter(x => re.test(x[2])).reduce((a, x) => a + x[1], 0);
      r.kb = { all: kb(/./), ours: kb(/LA_BELLA|^.*\\d{16,}.*\\.js$/i), platform: kb(/_next/), media: kb(IMG), wasm: kb(/wasm/) }; r.note = 'ready ' + r.ready + ' fcp ' + r.fcp + ' ' + JSON.stringify(r.kb); if (k === 'base') r.list = L.slice();
    } catch (e) { r.fail = one(e.message).slice(0, 200); }
    r.ok = r.ready !== 'NEVER' && !r.fail; rec(r); await p.context().close(); await sleep(3000);
  }
  for (const [k, o] of [['nostore', {}], ['nostore-noOurJs', { block: JS }]]) {
    const p = await open(b, d('Pixel 5'), { nostore: 1, ...o }); const c = []; p.on('console', m => { if (m.type() === 'error') c.push(m.text().slice(0, 500)); });
    await p.goto(BASE + path).catch(() => {}); await sleep(6000); rec({ job: JOB, test: k, ok: !/Application error/.test(await p.locator('body').innerText()), errors: p.E, console: c.filter(x => !/400|ERR_/.test(x)).slice(0, 5) }); await p.context().close();
  }
  await b.close();
}
async function productsJob() {`);
  t = swap(t, "(JOB === 'products' ? productsJob()", "(JOB.startsWith('perf') ? perfJob() : JOB === 'products' ? productsJob()");
  fs.writeFileSync('t2.js', t);
})();
