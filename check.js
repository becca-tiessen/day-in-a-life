// Opens every page at phone and desktop width, in both countries, then tries 4,000 random sets of quiz answers
// and a few kinds of people (PEOPLE), with their other answers random.
// Also plays the tryouts with random choices.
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
    ...Object.keys(sideDoors.G).map(id => 'try-' + id), ...sideDoors.J.map(j => 'job-' + j.id), ...Object.keys(sideDoors.DG).map(d => 'degrees-' + d)]);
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

// Tryouts: press random buttons through each game many times, say if it was fun, and see that the quiz leans the right way
async function tryouts(browser, width, country) {
  const page = await browser.newPage({viewport: {width, height: 800}}), bad = [];
  page.on('pageerror', e => bad.push('error: ' + e.message));
  await page.goto(url);
  await page.click('#' + country);
  bad.push(...await page.evaluate(async () => {
    const {G, GOODS, want, profit, best, pace, match, Q} = sideDoors, bad = [], $ = s => [...document.querySelectorAll(s)];
    const pick = l => l[Math.floor(Math.random() * l.length)], ends = {};
    for (const id in G) {
      location.hash = 'try-' + id;
      await new Promise(r => setTimeout(r, 30));
      ends[id] = new Set();
      for (let n = 0; n < (id === 'medi' ? 250 : 40); n++) {  // the best mediator ending comes up 1 time in 27
        let steps = 0;
        while (!$('[data-fun]').length && ++steps < 60) {
          const b = pick($('#game [data-p]:not(:disabled)'));
          if (!b) { bad.push(id + ' got stuck'); break; }
          b.click();
          if (/undefined|NaN|\[object/.test(document.body.innerText)) bad.push(id + ' shows undefined or NaN');
          if (document.documentElement.scrollWidth > innerWidth) bad.push(id + ' scrolls sideways');
          if (!$('#game h1').length) bad.push(id + ' has a step with no heading');
        }
        // The buyer can swap boxes back and forth for a long time, so finish it by hand
        if (!$('[data-fun]').length) $('[data-p="more0"]:not(:disabled)')[0]?.click(), $('[data-p="open"]')[0]?.click();
        if (!$('[data-fun]').length) { bad.push(id + ' never ends'); break; }
        ends[id].add($('#game h1')[0].textContent);
        pick($('[data-fun]')).click();
        if (!$('#after a').length) bad.push(id + ' has no next step');
        $('#replay')[0].click();
      }
    }
    if (ends.medi.size < 4) bad.push('mediator has only ' + ends.medi.size + ' endings');
    if (pace([500, 500, 500]) !== 120) bad.push('pace is off');
    for (const wet of [true, false]) for (const craze of [true, false]) {
      const w = want({wet, craze}), top = best(w), one = GOODS.map((g, i) => profit(1, i, w));
      if (one[2] >= 0) bad.push('the scarves should lose money');
      for (let k = 0; k < 500; k++) {
        const n = GOODS.map(() => 0);
        for (let b = 0; b < 10; b++) n[Math.floor(Math.random() * 6)]++;
        if (n.reduce((s, x, i) => s + profit(x, i, w), 0) > top) bad.push('a guess beat the best possible store');
      }
    }
    // Loving a job should lift it, and not liking it should drop it, whatever the other answers are
    const N = 400, rate = {};
    for (const id in G) for (const v of [2, 1, 0]) {
      let hit = 0;
      for (let k = 0; k < N; k++) {
        const a = {};
        for (const q in Q) { const all = Q[q][1].map((_, i) => i).filter(i => Q[q][1][i][0]); a[q] = q === 'up' ? all : Q[q][2] ? [pick(all)] : pick(all); }
        hit += match(a, {[id]: v}).slice(0, 5).some(x => x.j.id === id);
      }
      rate[id + v] = Math.round(hit / N * 100);
    }
    for (const id in G) if (rate[id + 2] < 30 || rate[id + 2] > 85 || rate[id + 0] > 3) bad.push(`${id} in top five: loved ${rate[id + 2]}%, OK ${rate[id + 1]}%, not for me ${rate[id + 0]}%`);
    return bad;
  }));
  // The rhythm game by hand, then what is saved after a reload
  await page.goto(url + '#home');
  await page.goto(url + '#try-disp');
  for (const p of ['ask2', 'send2', 'on', '2']) await page.click(`[data-p="${p}"]`);
  for (let i = 0; i < 40 && await page.locator('#tap').count(); i++) { await page.click('#tap'); await page.waitForTimeout(400); }
  if (!/pushes a minute/.test(await page.locator('#game').innerText())) bad.push('tapping does not finish the call');
  await page.click('[data-fun="2"]');
  await page.reload();
  await page.click('nav a >> nth=0');
  if (!/loved it/.test(await page.locator('.tryout').innerText())) bad.push('the answer is not saved');
  await page.close();
  return {name: `tryouts ${width}px ${country}`, bad: [...new Set(bad)]};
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
  const runs = await Promise.all([pages(browser, 360, 'ca'), pages(browser, 360, 'us'), pages(browser, 1100, 'ca'), pages(browser, 1100, 'us'), doors(browser), tryouts(browser, 360, 'ca'), tryouts(browser, 1100, 'us'),
    Promise.all([0, 1, 2, 3].map(i => quiz(browser, 1000, PEOPLE.filter((_, k) => k % 4 === i)))).then(p => total(p, 4000))]);
  await browser.close();
  for (const r of runs) console.log(r.bad.length ? 'FAIL' : 'ok  ', r.name, r.bad.slice(0, 10).join(' | '));
  process.exit(runs.some(r => r.bad.length) ? 1 : 0);
})();
