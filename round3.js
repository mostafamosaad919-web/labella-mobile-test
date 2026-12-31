// Round 3: compares the live site with the speed ideas, inside the test browser only. No orders.
const { chromium, webkit, devices: D } = require('playwright'); const fs = require('fs'), sharp = require('sharp');
const BASE = 'https://www.labella-perfume.com', JOB = process.argv[2], DIR = 'out/' + JOB; fs.mkdirSync(DIR, { recursive: true });
const FIRST = fs.readFileSync('first.js', 'utf8'), LOGO = '1792996782007208406.webp';
const BLOCK = /facebook\.(com|net)|statics\.easy-orders\.net|missed-orders|\/api\/v1\/logs|\/api\/v1\/orders?(\/|\?|$)/;
const sleep = ms => new Promise(r => setTimeout(r, ms)), out = [];
const rec = r => { out.push(r); console.log(JSON.stringify(r)); fs.writeFileSync(DIR + '/result.json', JSON.stringify(out, null, 1)); };
let small;
async function open(b, dev, fix, slow) {
  const c = await b.newContext({ ...dev, locale: 'ar-EG' }), p = await c.newPage(); p.E = []; p.on('pageerror', e => p.E.push(String(e.message).slice(0, 150)));
  await p.route('**/*', async rt => {
    const q = rt.request(), u = q.url(); if (BLOCK.test(u)) return rt.abort().catch(() => {});
    try {
      if (q.resourceType() === 'document' && u.startsWith(BASE)) { const r = await rt.fetch(); let t = await r.text(); if (slow) await sleep(1500); if (fix) t = t.replace('<!--CLAUDE-LOADER-->', () => '<script>' + FIRST + '</script><!--CLAUDE-LOADER-->'); return await rt.fulfill({ response: r, body: t }); }
      if (fix && small && u.includes(LOGO)) { if (slow) await sleep(400 + small.length / 50); return await rt.fulfill({ contentType: 'image/webp', body: small }); }
      await rt.continue();
    } catch (e) {}
  });
  if (slow) { const s = await c.newCDPSession(p); p.cdp = s; await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50 * 1024, uploadThroughput: 25 * 1024 }); }
  return p;
}
const seen = path => { const v = e => { if (!e || !e.offsetHeight) return false; for (let x = e; x; x = x.parentElement) if (+getComputedStyle(x).opacity < 0.9) return false; return true; };
  const main = [...document.querySelectorAll('main section, .lb-mob-offers, #lbQuiz')].some(e => e.offsetHeight > 40);
  return { first: v(document.querySelector('#lb-first a')), main: path === '/' ? main : v(document.querySelector('h1.product_name, h1')) }; };
(async () => {
  const raw = Buffer.from(await (await fetch('https://files.easy-orders.net/' + LOGO)).arrayBuffer()), m = await sharp(raw).metadata();
  small = await sharp(raw).resize({ width: Math.min(m.width, 360) }).webp({ quality: 90, alphaQuality: 95 }).toBuffer();
  fs.writeFileSync(DIR + '/logo-old.webp', raw); fs.writeFileSync(DIR + '/logo-new.webp', small);
  rec({ job: JOB, test: 'logo', ok: true, note: m.width + 'x' + m.height + ' pages ' + (m.pages || 1) + ' ' + Math.round(raw.length / 1024) + 'KB -> ' + Math.round(small.length / 1024) + 'KB' });
  if (JOB === 'slow') {
    const b = await chromium.launch();
    for (const [name, path] of [['home', '/'], ['product', '/products/Khamrah-Lattafa-man'], ['bundle', '/products/bundle-three']]) for (const fix of [0, 1, 0, 1]) {
      const p = await open(b, D['Pixel 5'], fix, 1), t0 = Date.now(), r = { job: JOB, test: name + (fix ? '-new' : '-now') }, T = [4, 8, 12, 20, 30, 40]; const go = p.goto(BASE + path, { timeout: 90000 }).catch(() => {});
      while (Date.now() - t0 < 60000) {
        const s = (Date.now() - t0) / 1000; const v = await p.evaluate(seen, path).catch(() => null);
        if (v && v.first && !r.first) r.first = +s.toFixed(1); if (v && v.main && !r.main) r.main = +s.toFixed(1);
        if (T.length && s >= T[0]) { const n = T.shift(); const g = await p.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 55 }).catch(() => null); if (g) fs.writeFileSync(`${DIR}/${r.test}-${n}s.jpg`, Buffer.from(g.data, 'base64')); }
        if (r.main && s > r.main + 3 && (!T.length || r.main < T[0])) break; await sleep(200);
      }
      r.left = await p.locator('#lb-first').count(); r.errors = p.E.slice(0, 3); r.ok = !!r.main && !r.left; rec(r); await p.context().close(); await go; await sleep(2000);
    }
    await b.close();
  } else {
    const ios = JOB === 'ios', b = await (ios ? webkit : chromium).launch(), dev = D[ios ? 'iPhone 13' : 'Pixel 5'];
    const T = async (n, f) => { const p = await open(b, dev, 1, 0), r = { job: JOB, test: n }; try { [r.ok, r.note] = await f(p); } catch (e) { r.ok = false; r.fail = String(e.message).slice(0, 200); } r.errors = p.E.slice(0, 3); await p.screenshot({ path: `${DIR}/${n}.jpg`, type: 'jpeg', quality: 60 }).catch(() => {}); rec(r); await p.context().close(); await sleep(2500); };
    await T('home', async p => { const t0 = Date.now(); await p.goto(BASE, { waitUntil: 'commit' }); await p.waitForSelector('#lb-first', { timeout: 15000 }); const a = Date.now() - t0; await p.waitForSelector('#lb-first', { state: 'detached', timeout: 30000 }); return [true, 'first ' + a + 'ms, gone ' + (Date.now() - t0) + 'ms']; });
    for (const [n, re] of [['شوف العروض', /bundles/], ['عطور رجالي', /Men-/], ['عطور حريمي', /Women-/]]) await T('click-' + re.source, async p => { await p.goto(BASE, { waitUntil: 'commit' }); await p.locator('#lb-first a', { hasText: n }).click({ timeout: 15000 }); await p.waitForURL(re, { timeout: 20000 }); await sleep(4000); return [!(await p.locator('#lb-first').count()), p.url().split('/').pop()]; });
    await T('no-first-elsewhere', async p => { await p.goto(BASE + '/?lbstage=1'); await sleep(4000); const a = await p.locator('#lb-first').count(); await p.goto(BASE + '/checkout'); await sleep(3000); return [!a && !(await p.locator('#lb-first').count()), 'stage and checkout']; });
    await T('buy', async p => { await p.goto(BASE + '/products/Khamrah-Lattafa-man'); await sleep(5000); await p.getByRole('radio', { name: '100 ملي' }).first().click(); await p.locator('button:visible', { hasText: 'اضغط هنا للشراء' }).first().click(); await p.waitForURL(/checkout/, { timeout: 20000 }); return [true, 'reached checkout']; });
    await T('home-to-product-back', async p => { await p.goto(BASE); await sleep(7000); await p.evaluate(() => { document.querySelector('.lb-mob-offers a, a[href*="/products/bundle"]').click(); }); await p.waitForURL(/products/, { timeout: 20000 }); await sleep(3000); await p.goBack(); await sleep(5000); const n = await p.locator('#lb-first').count(); return [!n, 'after back: ' + n]; });
    await b.close();
  }
})().catch(e => { rec({ job: JOB, test: 'JOB', ok: false, fail: String(e.message).slice(0, 300) }); });
