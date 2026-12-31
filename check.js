// Opens every page at phone and desktop width, in both countries, then tries 4,000 random sets of quiz answers
// and a few kinds of people (PEOPLE), with their other answers random.
// Run: node check.js
const {chromium} = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, 'index.html');

// [who, their answers by the start of the label, jobs that should show up in at least this % of their top fives, jobs that should stay under 7%]
const PEOPLE = [
  ['history fan', {who: 'Still in school', sub: 'History', sat: 'The true story'}, {cura: 50, arch: 50}, ['actu', 'acct']],
  ['history fan at a laptop', {who: 'Still in school', sub: 'History', sat: 'The true story', plc: 'At home with', ppl: 'Mostly leave'}, {cura: 50, arch: 50}, ['actu', 'acct']],
  ['music fan', {fun: 'Play, mix'}, {soun: 36, must: 22}, []],
  ['cook', {fun: 'Cook'}, {chef: 40, food: 25, diet: 10}, []],
  ['performer', {fun: 'Perform'}, {actr: 35, cost: 12, sign: 10}, []],
  ['language fan', {fun: 'Learn another'}, {tran: 31, sign: 35}, []],
  ['worker who loves animals', {who: 'Ready for a change', keep: ['Working with animals', 'Quiet time']}, {zook: 25, vett: 15}, []],
  ['worker who organizes', {who: 'Ready for a change', keep: ['Planning', 'Working with numbers']}, {logi: 25}, []],
  ['worker who teaches', {who: 'Ready for a change', keep: ['Teaching', 'Writing']}, {inst: 25, teac: 20}, []],
  ['worker in health care', {who: 'Ready for a change', keep: ['Looking after', 'Staying calm'], med: 'Fascinated', plc: 'A hospital'}, {nurs: 20, resp: 20}, []],
  ['degree holder who wants little more school', {who: 'Ready for a change, with a univ', keep: ['Writing', 'Selling'], more: 'Little'}, {fund: 35, tech: 20}, ['law', 'doct', 'vetn']],
  ['office person', {plc: 'An office'}, {logi: 20, para: 15}, ['wind', 'line']],
  ['office worker who runs things', {who: 'Ready for a change', keep: ['Planning', 'Getting people'], plc: 'An office'}, {hrsp: 20, proj: 20}, ['wind', 'line']],
  ['likes kids and stories', {who: 'Still in school', sub: 'Music', win: 'I explained', plc: 'A school'}, {ecee: 20}, ['actu']],
  ['seller who likes medicine', {who: 'Ready for a change', keep: ['Selling', 'Looking after'], med: 'Fascinated', plc: ['A hospital', 'Out and about']}, {mdev: 25}, ['actu']],
  ['host', {who: 'Ready for a change', keep: 'Hosting', win: 'I made a whole', plc: 'A kitchen'}, {even: 25, chef: 15}, ['actu']],
  ['helps neighbors', {win: 'I helped one', sat: 'Why people argue', plc: 'A school'}, {cwor: 25}, []],
  ['up for none of it', {up: []}, {}, ['ship', 'wind', 'line', 'disp', 'resp', 'airt']],
  ['up for all of it', {up: [0, 1, 2, 3, 4], plc: 'Out and about'}, {ship: 20, wind: 20, line: 20}, []],
];

async function pages(browser, width, country) {
  const page = await browser.newPage({viewport: {width, height: 800}}), bad = [];
  page.on('pageerror', e => bad.push('error: ' + e.message));
  await page.goto(url);
  await page.click('#' + country);
  const hashes = await page.evaluate(() => ['home', 'jobs', 'degrees', 'doors',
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

// Scoring is slow, so quiz() runs several times at once, each with its share of the random answers and of PEOPLE
async function quiz(browser, N, people) {
  const page = await browser.newPage();
  await page.goto(url);
  const r = await page.evaluate(([N, people]) => {
    const {J, Q, match, LIFE} = sideDoors, seen = {}, bad = [];
    for (const j of J) seen[j.id] = 0;
    const rnd = q => {
      const all = Q[q][1].map((_, k) => k).filter(k => Q[q][1][k][0]);
      if (q === 'up') return all.filter(() => Math.random() < .5);
      const draw = () => all.splice(Math.floor(Math.random() * all.length), 1)[0];
      return Q[q][2] ? Array.from({length: 1 + Math.floor(Math.random() * Q[q][2])}, draw) : draw();
    };
    const run = (n, fixed, count) => {
      for (let i = 0; i < n; i++) {
        const a = {};
        for (const q in Q) a[q] = q in fixed ? fixed[q] : rnd(q);
        const m = match(a).filter(x => !(a.med === 2 && x.j.med));
        for (const x of m.slice(0, 5)) count[x.j.id] = (count[x.j.id] || 0) + 1;
      }
    };
    run(N, {}, seen);
    for (const k in LIFE) for (const id of LIFE[k][1].split(' ')) if (!(id in seen)) bad.push(`LIFE.${k} has unknown job ${id}`);
    for (const [who, want, atLeast, rare] of people) {
      const fixed = {}, c = {}, n = 1000;
      for (const q in want) {
        const find = l => typeof l === 'number' ? l : Q[q][1].findIndex(o => o[0].startsWith(l));
        fixed[q] = Array.isArray(want[q]) ? want[q].map(find) : find(want[q]);
        if ([fixed[q]].flat().includes(-1)) bad.push(`${who}: an answer to ${q} was not found: ${want[q]}`);
      }
      run(n, fixed, c);
      const p = id => (c[id] || 0) / n * 100;
      for (const id in atLeast) if (p(id) < atLeast[id]) bad.push(`${who} gets ${id} only ${p(id).toFixed(0)}% of the time`);
      // The highest true rate is about 4%, and 1,000 draws can be off by 2 points, so 7 only fails on a real change
      for (const id of rare) if (p(id) >= 7) bad.push(`${who} gets ${id} ${p(id).toFixed(0)}% of the time`);
    }
    return {bad, seen};
  }, [N, people]);
  await page.close();
  return r;
}

// Random doors: open three, and deal enough times to see every job
async function doors(browser) {
  const page = await browser.newPage({viewport: {width: 360, height: 800}}), bad = [];
  page.on('pageerror', e => bad.push('error: ' + e.message));
  await page.goto(url + '#doors');
  for (let i = 0; i < 3; i++) await page.click(`[data-door="${i}"]`);
  if (await page.locator('.dr a[href^="#job-"]').count() !== 3) bad.push('three doors did not open');
  await page.click('#deal');
  if (await page.locator('[data-door]').count() !== 3) bad.push('new doors are not closed');
  bad.push(...await page.evaluate(() => {
    const {J, WK, deal} = sideDoors, seen = new Set(), bad = [];
    for (let i = 0; i < 60; i++) {
      const ids = deal().map(d => d.id);
      ids.forEach(id => seen.add(id));
      if (new Set(ids).size < 3) bad.push('same job behind two doors');
      if (ids.filter(id => WK.includes(id)).length > 1) bad.push('two well-known jobs at once');
    }
    if (seen.size < J.length) bad.push(`only ${seen.size} jobs came up in 60 rounds`);
    return bad;
  }));
  await page.close();
  return {name: 'random doors', bad: [...new Set(bad)]};
}

function total(parts, N) {
  const bad = parts.flatMap(p => p.bad), pct = Object.keys(parts[0].seen)
    .map(k => [k, +(parts.reduce((s, p) => s + p.seen[k], 0) / N * 100).toFixed(1)]).sort((x, y) => x[1] - y[1]);
  for (const [k, v] of pct) if (!v) bad.push(k + ' never reaches the top five');
  const show = l => l.map(([k, v]) => `${k} ${v}%`).join(', ');
  return {name: `quiz. Rarest in top five: ${show(pct.slice(0, 8))}. Most common: ${show(pct.slice(-8))}`, bad: [...new Set(bad)]};
}

(async () => {
  const browser = await chromium.launch();
  const runs = await Promise.all([pages(browser, 360, 'ca'), pages(browser, 360, 'us'), pages(browser, 1100, 'ca'), pages(browser, 1100, 'us'), doors(browser),
    Promise.all([0, 1, 2, 3].map(i => quiz(browser, 1000, PEOPLE.filter((_, k) => k % 4 === i)))).then(p => total(p, 4000))]);
  await browser.close();
  for (const r of runs) console.log(r.bad.length ? 'FAIL' : 'ok  ', r.name, r.bad.slice(0, 10).join(' | '));
  process.exit(runs.some(r => r.bad.length) ? 1 : 0);
})();
