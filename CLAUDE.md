# Day in a Life: notes for whoever works on this next

A free, non-commercial career quiz for students and for adults who want a change. Canada first, US too. The point is to show people jobs they might **love**, especially ones they have never heard of, and to be honest about them. Lead with what someone would love, not with what they would hate.

Everything is in `index.html`: no build step, no libraries. Run `node check.js` after every change.

The same file is also a private claude.ai artifact, "Day in a Life career quiz" (slug `c68a8d27-8555-48a3-b8f1-de11f0336a7f`). Update both.

Commit and push straight to `main`. Nobody else works on this, so there is no need for branches or pull requests.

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

Only if they apply: `LIFE` (the job normally comes with emergencies, nights or weekends, time away from home, freelance work or hard physical work), `OPEN` (Canadian openings score, when the label misleads), `uo` in `J` (the same for the US), `gig` in `J` (pay is shown by the hour only, with `hr` for the US, because few people get full-time hours and a yearly figure would mislead), `WK` (well-known jobs, at most two in the top five), and for the degree web `DG` (`d` right away, `m` more school first), `OP` (openings) and `OWN` (lines that are our call, not on the official list). `WJ` holds jobs that are only on the degree web. When one gets a full page, delete it from `WJ` and keep its id.

Write in US spelling. `uk()` turns the shared text Canadian, but **not** the text inside `CA`, so write that in Canadian spelling.

## Where numbers come from

- Canadian wages: Job Bank, newest reference period. Outlook: COPS 2026 to 2035, by NOC code
- US pay, growth and openings: BLS and O*NET, 2025 to 2035
- Hiring facts in `ev` need a link that says exactly that
- Everything else (sample days, think/actually, timelines, moves, `LIFE`, three of the four odds) is an estimate, and the page says so. Keep saying so until someone who does the job has checked it
- Actor pay in Canada ($24.44) is from Job Bank's summary page for NOC 53121, seen through a search in December 2026 without its reference period. An older Job Bank page says $24.13 for 2023 to 2024. Check it when you next can
- Optometrist pay in Canada is from the 2021 census (2020 income), so it is low
- Some official groups fit a job badly, and `as` or `usas` says so on the page. Project manager in Canada is grouped with administrative officers, so its pay looks low. Policy analyst in the US is grouped with political scientists, so its pay looks high. Medical device sales rep is grouped with every kind of technical sales in both countries, and real pay swings with commission
- Canadian pay for the eleven jobs added in December 2026 (HR to medical device sales rep) came from Job Bank through a search, because the site was blocked. Most are for 2023 to 2024; early childhood educator and librarian are for 2024 to 2025. Newer figures may exist for the rest
- These `ev` facts were also read only through a search: policy analyst, project manager, baker and librarian. Open the links when you next can
- There is no grants officer, because neither country has clean pay data for it. Settlement work is part of community worker for the same reason

## How the quiz works

- Ten questions for everyone. Keep it to about ten: to add one, merge or drop another
- `Q` holds the questions. Each answer is `[label, {trait: points}, "because you..." phrase, LIFE key]`. `flow()` picks the order: adults who want a change (`who` 2 to 4) get `keep` in place of `sub`, and `more` in place of `sch`
- `sch` counts all school after high school. `more` counts only what is still to go, so `left()` gives credit for the diploma or degree picked in `who`. It is a rough estimate, and the results say "maybe". `ANY` lists jobs that hire people with a degree in almost anything
- A number after a question's answers is how many can be picked. `keep` and `plc` allow three, because most people would keep more than one part of their work and be happy in more than one place. Its "none of it" answer became the None of these button, so its label is empty: don't delete it, or older saved answers shift
- `up` ("Which of these would you be up for?") lets people pick any number, and is saved as a list. Jobs that come with something they didn't pick drop a little and get a heads-up. They are not removed
- `match()` adds up trait points, takes off what random answers would give, compares with each job's `w`, then lowers jobs that need more school than wanted, are too medical, or come with something not picked in `up`
- `five()` gives the top five, `also()` the longer list (40 in total), plus one wild card
- Answers are saved by position in the visitor's browser under `sideDoors`, the site's old name. Add new answers at the **end** of a list, and don't rename that key. Someone with older saved answers is sent to the first question they haven't answered

## Random doors

`#doors` shows three closed doors with a clue, for people who don't want a quiz. The clue is a line from the job's sample day, so every line should make sense and be fun on its own: one real, specific moment, under about 60 characters, no jargon, and no jokes at the expense of patients or clients. Lines that share a word with the job's name are never used as clues. `deal()` goes through every job before repeating.

## Tryouts

`#try-disp`, `#try-medi` and `#try-buye` are two-minute games, in the `G` object. Each has `be`, `line`, `real` (what the game leaves out), `init`, `view` (must start with an `h1`) and `act`. The game in progress is `play` and isn't saved. How it felt is saved as `st.t` (2 loved it, 1 OK, 0 not for me) and `match` uses it: loving one lifts that job and similar ones, disliking one lowers them (`TRYJOB`, `TRYLIKE`, both our call).

A good tryout has one real decision from the job, a surprise that teaches something true, and no way to lose badly. No jokes at the expense of the person who needs help. The stories, prices and sales numbers are made up; the 100 to 120 pushes a minute in the dispatcher game is the standard CPR rate, so don't change it.

## Testing the quiz

`node check.js` tries random answers and the people in `PEOPLE` (a history fan, a cook, an office worker who runs things, someone up for no nights or travel). When you add a trait or a question, add a person who should get those jobs. Check that every job has at least one `keep` answer that fits what it is mostly about, since that is the only question just for workers. Today only sound engineer, music therapist, translator and sign language interpreter don't, and `fun` covers those.

Known weak spots:

- No real person's results have been checked yet, only made-up answers. That is the test that matters most
- Anesthesiologist, meteorologist, family doctor and occupational therapist still rarely reach the top five on random answers. The first three do come up for people who fit them
- Food and performing still have few jobs behind them. Musician is only on the degree web, and there is no dancer
- `LIFE` was filled in from what the job pages already say, not from a source
