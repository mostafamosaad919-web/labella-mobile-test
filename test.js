// Mobile checks for labella-perfume.com. Never submits an order (dry-run flag + order endpoints blocked).
const pw = require('playwright'); const { webkit, chromium, devices: D } = pw; const fs = require('fs');
const BASE = 'https://www.labella-perfume.com', JOB = process.argv[2];
const FBI = ' [FBAN/FBIOS;FBAV/480.0.0.0;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/17.4;FBLC/ar_AR]', FBA = ' [FB_IAB/FB4A;FBAV/480.0.0.0;]', IGI = ' Instagram 330.0.0.0 (iPhone14,5; iOS 17_4; ar_AR; scale=3.00)';
const d = (n, ua) => { const x = D[n]; if (!x) throw new Error('no device ' + n); return ua ? { ...x, userAgent: x.userAgent + ua } : x; };
const W = webkit, C = chromium;
const RUNS = {
  'iphone13': [W, d('iPhone 13')], 'iphone13-slow': [W, d('iPhone 13'), { slow: 1 }], 'iphone13-facebook': [W, d('iPhone 13', FBI)],
  'iphone13-instagram': [W, d('iPhone 13', IGI)], 'iphoneSE-small': [W, d('iPhone SE')], 'iphone8': [W, d('iPhone 8')],
  'iphone14promax': [W, d('iPhone 14 Pro Max')], 'iphone13-landscape': [W, d('iPhone 13 landscape')], 'iphone13-nostorage': [W, d('iPhone 13'), { nostore: 1 }],
  'ipad-mini': [W, d('iPad Mini')], 'pixel5': [C, d('Pixel 5')], 'pixel5-slow3g': [C, d('Pixel 5'), { slow: 1 }], 'pixel5-veryslow': [C, d('Pixel 5'), { slow: 2 }],
  'pixel5-weakcpu': [C, d('Pixel 5'), { cpu: 6 }], 'galaxyS9-facebook': [C, d('Galaxy S9+', FBA)], 'galaxyS5-small': [C, d('Galaxy S5')],
  'pixel5-dark': [C, d('Pixel 5'), { ctx: { colorScheme: 'dark' } }], 'pixel5-nostorage': [C, d('Pixel 5'), { nostore: 1 }]
};
const PAGES = [['home', '/'], ['offers', '/collections/bundles'], ['men', '/collections/Men-perfumes'], ['women', '/collections/Women-perfumes'], ['product', '/products/Khamrah-Lattafa-man'],
  ['bundle', '/products/bundle-two'], ['stage', '/?lbstage=1'], ['policy', '/pages/shipping-policy'], ['checkout', '/products/bundle-two?lbduo=0']];
const WANT = { home: '.lb-mob-offers, #lbQuiz, main section', offers: 'a[href*="/products/bundle-"] img', men: 'a[href*="/products/"] img', women: 'a[href*="/products/"] img', product: 'h1', bundle: 'button.pl', stage: '#lbs-spray .lbs-st', policy: 'main', checkout: '[name=full_name]' };
const BLOCK = /facebook\.(com|net)|statics\.easy-orders\.net|missed-orders|\/api\/v1\/logs|\/api\/v1\/orders?(\/|\?|$)/;
const sleep = ms => new Promise(r => setTimeout(r, ms)), one = s => String(s || '').replace(/\s+/g, ' ').trim();
const DIR = 'out/' + JOB; fs.mkdirSync(DIR, { recursive: true }); const out = [];
const rec = r => { out.push(r); console.log(JSON.stringify(r)); fs.writeFileSync(DIR + '/result.json', JSON.stringify(out, null, 1)); };
async function open(browser, dev, o = {}) {
  const ctx = await browser.newContext({ ...dev, locale: 'ar-EG', timezoneId: 'Africa/Cairo', ...(o.ctx || {}) });
  await ctx.addInitScript(() => { window.__lbDryRun = true; });
  if (o.nostore) await ctx.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  const page = await ctx.newPage(); page.setDefaultTimeout(15000); page.E = []; page.F = [];
  page.on('pageerror', e => page.E.push(one(e.message).slice(0, 160)));
  page.on('requestfailed', r => { if (!BLOCK.test(r.url())) page.F.push(((r.failure() || {}).errorText || '') + ' ' + r.url().split('?')[0].slice(-80)); });
  page.on('response', r => { if ([403, 429].includes(r.status()) || r.status() >= 500) page.F.push(r.status() + ' ' + r.url().split('?')[0].slice(-80)); });
  const cr = browser.browserType().name() === 'chromium', delay = o.slow && !cr ? 500 : 0;
  await page.route('**/*', async rt => { if (BLOCK.test(rt.request().url())) return rt.abort().catch(() => {}); if (delay) await sleep(delay); return rt.continue().catch(() => {}); });
  if (cr && (o.slow || o.cpu)) {
    const c = await ctx.newCDPSession(page); await c.send('Network.enable'); const v = o.slow === 2;
    if (o.slow) await c.send('Network.emulateNetworkConditions', { offline: false, latency: v ? 800 : 400, downloadThroughput: (v ? 25 : 50) * 1024, uploadThroughput: (v ? 10 : 25) * 1024 });
    if (o.cpu) await c.send('Emulation.setCPUThrottlingRate', { rate: o.cpu });
  }
  return page;
}
const shot = (p, n) => p.screenshot({ path: `${DIR}/${n}.jpg`, type: 'jpeg', quality: 55 }).catch(() => {});
const buy = p => p.locator('button:visible', { hasText: /إتمام الطلب|اضغط هنا للشراء/ }).first();
async function pagesJob() {
  const [type, dev, o] = RUNS[JOB]; const b = await type.launch();
  for (const [name, path] of PAGES) {
    const p = await open(b, dev, o); const r = { job: JOB, test: name }, t0 = Date.now();
    try {
      const res = await p.goto(BASE + path, { waitUntil: 'commit', timeout: 60000 }); r.status = res && res.status();
      await sleep(3000); await shot(p, name + '-3s');
      r.ready = await p.waitForSelector(WANT[name], { state: 'visible', timeout: 90000 }).then(() => +((Date.now() - t0) / 1000).toFixed(1)).catch(() => 'NEVER');
      await sleep(3000);
      Object.assign(r, await p.evaluate(() => ({ path: location.pathname, text: document.body.innerText.trim().length, broken: [...document.images].filter(i => i.complete && !i.naturalWidth && i.src && i.offsetWidth > 5).map(i => i.src.slice(-50)).slice(0, 5), wa: (e => e ? getComputedStyle(e).display : 'none')(document.querySelector('.labella-whatsapp')) })));
      if (name === 'checkout' && r.ready !== 'NEVER') { await buy(p).click(); await sleep(1500); r.bar = one(await p.locator('.lbc-top').innerText({ timeout: 3000 }).catch(() => 'NOT SHOWN')); }
    } catch (e) { r.fail = one(e.message).slice(0, 200); }
    await shot(p, name + '-end'); r.errors = [...new Set(p.E)].slice(0, 6); r.failed = [...new Set(p.F)].slice(0, 6);
    r.ok = r.status === 200 && r.ready !== 'NEVER' && !r.fail && !(r.broken || []).length && (name !== 'checkout' || /لسه ماتبعتش/.test(r.bar || ''));
    rec(r); await p.context().close(); await sleep(3000);
  }
  await b.close();
}
const FLOWS = {
  async menu(p) { await p.goto(BASE); await sleep(5000); await p.locator('button', { hasText: 'Open menu' }).first().click(); await sleep(1500); const n = await p.locator('[role=dialog] a:visible').count(); return [n >= 3, 'links ' + n]; },
  async search(p) { await p.goto(BASE + '/search'); await sleep(4000); await p.locator('input:visible').first().fill('خمرة'); await p.locator('button:visible', { hasText: 'بحث' }).first().click(); await sleep(5000); const t = one(await p.locator('body').innerText()); const n = (t.match(/خمرة/g) || []).length; return [n >= 2, 'matches ' + n]; },
  async addNoSize(p) { await p.goto(BASE + '/products/Khamrah-Lattafa-man'); await sleep(5000); await p.locator('button:visible', { hasText: 'أضف للسلة' }).first().click(); await sleep(1500); const t = await p.locator('body').innerText(); return [/يجب عليك اختيار الحجم/.test(t), 'size message']; },
  async single(p) { await p.goto(BASE + '/products/Khamrah-Lattafa-man'); await sleep(5000); await p.getByRole('radio', { name: '100 ملي' }).first().click(); await buy(p).click(); await p.waitForSelector('[name=full_name]:visible', { timeout: 20000 }); await sleep(2500); const t = one(await p.locator('body').innerText()); return [/270/.test(t) && /345/.test(t), 'total 345: ' + /345/.test(t)]; },
  async minOrder(p) { await p.goto(BASE + '/products/Khamrah-Lattafa-man'); await sleep(5000); await p.getByRole('radio', { name: /10 ملي/ }).first().click(); await buy(p).click(); await sleep(5000); const t = one(await p.locator('body').innerText()); return [/150/.test(t), 'min 150 shown ' + /150/.test(t) + ' at ' + new URL(p.url()).pathname]; },
  async reload(p) { await p.goto(BASE + '/products/bundle-two?lbduo=1'); await p.waitForSelector('[name=full_name]:visible', { timeout: 40000 }); await p.reload(); await sleep(6000); const t = one(await p.locator('body').innerText()); return [/510/.test(t), 'cart kept after reload']; },
  async back(p) { await p.goto(BASE + '/collections/bundles'); await sleep(5000); await p.locator('a[href*="bundle-three"]:visible').first().click(); await p.waitForURL(/bundle-three/); await sleep(4000); await p.goBack(); await sleep(4000); const n = await p.locator('a[href*="/products/bundle-"]:visible').count(); return [n >= 5, 'offers after back ' + n]; },
  async stage(p) { await p.goto(BASE + '/?lbstage=1'); await sleep(7000); await p.locator('.lbs-st').first().click(); await sleep(3500); const n = await p.locator('.lbs-n').count(); const a = one(await p.locator('#lbs-spray').innerText()).slice(0, 120); await p.locator('#lbs-spray button:visible', { hasText: 'التالي' }).first().click(); await sleep(3500); const c = one(await p.locator('#lbs-spray').innerText()).slice(0, 120); return [n > 0 && a !== c, 'notes ' + n + ', next changes ' + (a !== c)]; },
  async quiz(p) { await p.goto(BASE); await sleep(6000); await p.locator('#lbQuiz').scrollIntoViewIfNeeded(); let s = 0; for (let i = 0; i < 7; i++) { const b = p.locator('#lbQuiz button:visible'); const before = one(await p.locator('#lbQuiz').innerText()); const n = await b.count(); if (!n) break; for (let k = 0; k < n; k++) { await b.nth(k).click({ timeout: 3000 }).catch(() => {}); await sleep(900); if (one(await p.locator('#lbQuiz').innerText()) !== before) { s++; break; } } } return [s >= 3, 'steps ' + s + ': ' + one(await p.locator('#lbQuiz').innerText()).slice(0, 120)]; },
  async validation(p) {
    await p.goto(BASE + '/products/bundle-two?lbduo=2'); await p.waitForSelector('[name=full_name]:visible', { timeout: 40000 }); await sleep(3000);
    const go = async () => { await buy(p).click(); await sleep(900); return { bar: one(await p.locator('.lbc-top').innerText({ timeout: 800 }).catch(() => '')), msg: (await p.locator('.lbc-msg').allInnerTexts()).map(one), pop: one(await p.locator('.lbc-box').innerText({ timeout: 800 }).catch(() => '')) }; };
    const n = []; const add = (k, ok) => n.push([k, ok]); let r = await go(); add('empty', r.msg.length === 4 && !r.pop);
    await p.fill('[name=full_name]', 'تجربة'); await p.fill('[name=address]', 'تجربة فقط');
    for (const [k, v] of [['short', '0100000'], ['landline', '02345678901'], ['code20', '20100000000']]) { await p.fill('[name=phone]', v); r = await go(); add(k, r.msg.length === 2 && !r.pop); }
    await p.fill('[name=phone]', '٠١٠٠٠٠٠٠٠٠٠'); r = await go(); add('noGov', r.msg.length === 1 && /المحافظة/.test(r.bar) && !r.pop);
    const opts = (await p.locator('[name=government] option').allInnerTexts()).map(one); const ship = [];
    for (const g of opts.slice(1)) { await p.selectOption('[name=government]', { label: g }); await sleep(900); const t = one(await p.locator('body').innerText()); ship.push(g + '=' + ((t.match(/تكلفة الشحن\s*(\d+)/) || [])[1] || '?')); }
    add('shipping', !ship.some(x => /\?/.test(x))); r = await go(); add('popup', r.pop.includes(opts[opts.length - 1]) && /01000000000/.test(r.pop));
    await p.locator('.lbc-ok').click(); await sleep(500); add('dryRun', await p.evaluate(() => window.__lbDryRunResult === 'WOULD_SUBMIT'));
    return [n.every(x => x[1]), n.map(x => x[0] + ':' + (x[1] ? 'ok' : 'FAIL')).join(' ') + ' | ' + ship.join(' ')];
  }
};
[['three', 3], ['four', 4], ['five', 5], ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10], ['two', 2]].forEach(([w, n]) => {
  FLOWS['bundle-' + w] = async p => {
    await p.goto(BASE + '/products/bundle-' + w); await p.waitForSelector('button.pl:visible', { timeout: 30000 }); await sleep(3000);
    await p.evaluate(async n => { const z = ms => new Promise(r => setTimeout(r, ms)), all = () => [...document.querySelectorAll('button.pl')].filter(b => b.offsetHeight), T = b => !!b.closest('.lb-tester-note__content'); for (let i = 0; i < n; i++) { const l = all().filter(b => !T(b)); l[i * 3].click(); await z(400); } for (let i = 0; i < 6; i++) { const l = all().filter(T); if (!l.length) break; l[i * 2].click(); await z(400); } }, n);
    const picked = (one(await p.locator('body').innerText()).match(/اخترت [^🔍👇]{0,40}/g) || []).map(s => s.slice(0, 30)).join(' / ');
    await buy(p).click(); await p.waitForSelector('[name=full_name]:visible', { timeout: 25000 }); await sleep(3000);
    const t = one(await p.locator('body').innerText()); const sub = (t.match(/اجمالي المنتجات\s*(\d+)/) || [])[1]; return [!!sub, picked + ' | subtotal ' + sub];
  };
});
async function flowsJob() {
  const ios = JOB.endsWith('ios'), part = JOB.includes('bundles'); const b = await (ios ? W : C).launch(), dev = ios ? d('iPhone 13') : d('Pixel 5');
  for (const [name, fn] of Object.entries(FLOWS).filter(([k]) => k.startsWith('bundle-') === part)) {
    const p = await open(b, dev); const r = { job: JOB, test: name };
    try { [r.ok, r.note] = await fn(p); } catch (e) { r.ok = false; r.fail = one(e.message).slice(0, 220); }
    await shot(p, name); r.errors = [...new Set(p.E)].slice(0, 6); r.failed = [...new Set(p.F)].slice(0, 6); rec(r); await p.context().close(); await sleep(4000);
  }
  await b.close();
}
async function productsJob() {
  const b = await C.launch(), p = await open(b, d('Pixel 5')); await p.goto(BASE + '/pages/shipping-policy'); await sleep(4000);
  const L = await p.evaluate(async () => { const r = await (await fetch('https://api.easy-orders.net/api/v1/products?limit=200&fields=id,name,slug,thumb')).json(); return (r.data || r).map(x => ({ slug: x.slug, thumb: x.thumb })); });
  for (const x of L) { const r = await p.evaluate(async x => { const o = { job: 'products', test: x.slug }; try { const a = await fetch('/products/' + encodeURIComponent(x.slug)); o.status = a.status; o.text = (await a.text()).length; o.img = await new Promise(z => { const i = new Image(); i.onload = () => z(i.naturalWidth); i.onerror = () => z(0); i.src = x.thumb; }); } catch (e) { o.fail = String(e); } o.ok = o.status === 200 && o.img > 0; return o; }, x); rec(r); await sleep(2500); }
  await b.close();
}
(JOB === 'products' ? productsJob() : JOB.startsWith('flows') ? flowsJob() : pagesJob()).catch(e => { rec({ job: JOB, test: 'JOB', ok: false, fail: one(e.message).slice(0, 300) }); process.exit(0); });
