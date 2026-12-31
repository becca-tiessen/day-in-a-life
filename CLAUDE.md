# Day in a Life: notes for whoever works on this next

A free, non-commercial career quiz for students and for adults who want a change. Canada first, US too. The point is to show people jobs they might **love**, especially ones they have never heard of, and to be honest about them. Lead with what someone would love, not with what they would hate.

Everything is in `index.html`: no build step, no libraries. Run `node check.js` after every change.

The same file is also a private claude.ai artifact, "Day in a Life career quiz" (slug `c68a8d27-8555-48a3-b8f1-de11f0336a7f`). Update both.

## Adding a job

Pick a 4-letter id and add an entry to each of these in `index.html`:

| Where | What |
|---|---|
| `J` | Name, one-liner, why it matters, 3 things to love, good to know, sample day, US pay `pay`, growth `g`, openings `op`, school `yrs`, `path`, `med` (0 none, 1 some, 2 very medical), trait weights `w`, 3 similar jobs `sim` |
| `CA` | Canadian hourly wage `h` (or yearly `pay`), school, path, job market label `m` and text `mt`, Job Bank page number `u`. `as` says who else the wage covers |
| `GO` | Odds `r` as [training spot, first job, contacts], 1 hard to 5 easy. How to get in, a sourced fact `ev`, 4 career steps, 3 moves that keep your skills |
| `TH` | What people think it is, what it actually is |
| `PIC` | A 100x100 picture |
| `KIND` | Which filter buttons it appears under |

Only if they apply: `OPEN` (Canadian openings score, when the label misleads), `uo` in `J` (the same for the US), `WK` (well-known jobs, at most two in the top five), and for the degree web `DG` (`d` right away, `m` more school first), `OP` (openings) and `OWN` (lines that are our call, not on the official list). `WJ` holds jobs that are only on the degree web. When one gets a full page, delete it from `WJ` and keep its id.

Write in US spelling. `uk()` turns the shared text Canadian, but **not** the text inside `CA`, so write that in Canadian spelling.

## Where numbers come from

- Canadian wages: Job Bank, newest reference period. Outlook: COPS 2026 to 2035, by NOC code
- US pay, growth and openings: BLS and O*NET, 2025 to 2035
- Hiring facts in `ev` need a link that says exactly that
- Everything else (sample days, think/actually, timelines, moves, three of the four odds) is an estimate, and the page says so. Keep saying so until someone who does the job has checked it
- Optometrist pay in Canada is from the 2021 census (2020 income), so it is low

## How the quiz works

- `Q` holds the questions. Each answer is `[label, {trait: points}, "because you..." phrase]`. `flow()` picks the order: workers get `keep` and `done` in place of `sub`
- `match()` adds up trait points, takes off what random answers would give, compares with each job's `w`, then lowers jobs that need more school than wanted or are too medical
- `five()` gives the top five, `also()` the longer list (40 in total at 80 jobs), plus one wild card
- Answers are saved by position in the visitor's browser under `sideDoors`, the site's old name. Add new answers at the **end** of a list, and don't rename that key

## Next up: update the quiz

The questions were written when there were 30 jobs. Each new job was matched to them, but they have not been rethought for 80. Known weak spots:

- People who like history get actuary and accountant in their top five
- Nothing asks about shift work, being away from home, steady versus freelance pay, or physical work, and those now separate many jobs (ship's officer, dispatcher, animator, arborist)
- Nothing asks about music, food, performing or languages other than English
- `node check.js` lists the jobs that almost never reach the top five
