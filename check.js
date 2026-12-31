// Opens every page at phone and desktop width, in both countries, then tries 4,000 random sets of quiz answers.
// Run: node check.js
const {chromium} = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, 'index.html');

async function pages(browser, width, country) {
  const page = await browser.newPage({viewport: {width, height: 800}}), bad = [];
  page.on('pageerror', e => bad.push('error: ' + e.message));
  await page.goto(url);
  await page.click('#' + country);
  const hashes = await page.evaluate(() => ['home', 'jobs', 'degrees',
    ...sideDoors.J.map(j => 'job-' + j.id), ...Object.keys(sideDoors.DG).map(d => 'degrees-' + d)]);
  for (const h of hashes) {
    const r = await page.evaluate(async h => {
      location.hash = h;
      await new Promise(r => setTimeout(r, 25));
      return {wide: document.documentElement.scrollWidth > innerWidth, odd: /undefined|NaN|\[object/.test(document.body.innerText)};
    }, h);
    if (r.wide) bad.push(h + ' scrolls sideways');
    if (r.odd) bad.push(h + ' shows undefined or NaN');
  }
  await page.close();
  return {name: `${width}px ${country}: ${hashes.length} pages`, bad};
}

async function quiz(browser) {
  const page = await browser.newPage();
  await page.goto(url);
  const r = await page.evaluate(() => {
    const {J, Q, match} = sideDoors, seen = {}, bad = [];
    for (const j of J) seen[j.id] = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      const a = {};
      for (const q in Q) a[q] = Math.floor(Math.random() * Q[q][1].length);
      const m = match(a).filter(x => !(a.med === 2 && x.j.med));
      for (const x of m.slice(0, 5)) seen[x.j.id]++;
    }
    const pct = Object.entries(seen).map(([k, v]) => [k, +(v / N * 100).toFixed(1)]).sort((x, y) => x[1] - y[1]);
    for (const [k, v] of pct) if (!v) bad.push(k + ' never reaches the top five');
    return {bad, low: pct.slice(0, 8), high: pct.slice(-8)};
  });
  await page.close();
  const show = l => l.map(([k, v]) => `${k} ${v}%`).join(', ');
  return {name: `quiz. Rarest in top five: ${show(r.low)}. Most common: ${show(r.high)}`, bad: r.bad};
}

(async () => {
  const browser = await chromium.launch();
  const runs = await Promise.all([pages(browser, 360, 'ca'), pages(browser, 360, 'us'), pages(browser, 1100, 'ca'), pages(browser, 1100, 'us'), quiz(browser)]);
  await browser.close();
  for (const r of runs) console.log(r.bad.length ? 'FAIL' : 'ok  ', r.name, r.bad.slice(0, 10).join(' | '));
  process.exit(runs.some(r => r.bad.length) ? 1 : 0);
})();
