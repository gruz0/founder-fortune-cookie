> Historical spec, written when this app lived inside alexkadyrov.com (Next.js, `/experiments/founder-fortune-cookie`). The app now lives in this repo as a Vite app, so file paths, registration steps and the OG image route below are out of date; the product description still holds.

# Founder Fortune Cookie — PRD

> Build-ready product spec. Drop this file into Claude Code and it has everything needed to ship the app end to end. Engine, content bank, file map, registration steps, and design are all specified inline.

---

## 1. TL;DR

A daily ritual for founders and indie hackers. Every day, **everyone gets the same fortune** — deterministically seeded from the date, exactly like the Ramen Daily Challenge in this repo. You crack a brutalist fortune cookie, it splits open, and out comes one absurd-but-occasionally-wise **startup fortune**, a **lucky / unlucky metric** pairing, and one line of **deadpan advice**. Shareable card, then a "next fortune in HH:MM" countdown so you come back tomorrow.

No backend. No LLM. A pure function of the date → a fixed bank → identical output for every visitor on the planet that day.

One-liner: **Your startup horoscope. One fortune a day, the same one for everyone — crack it and find out what the algorithm has decided about your runway.**

---

## 2. Why build this

**The itch.** Founders are superstitious in a way they'd never admit — they refresh dashboards like tarot, read meaning into a single signup spike, and treat "the universe is telling me something" as a real input. A fortune cookie weaponizes that affectionately. It's the funniest possible wrapper for startup truisms.

**The insight (this is the whole product).** A _shared daily_ fortune is categorically more viral than a random one. If everyone gets a different output, there's nothing to talk about. If everyone gets **the same** output, you get the Wordle dynamic: "did you get today's? 💀", screenshots that match, replies that pile onto one shared joke. The fortune becomes a tiny daily event the founder community can react to together.

**Why daily return matters.** Most tiny tools are single-use — you try them once, screenshot, leave. The daily mechanic is the moat: it converts a one-off novelty into a habit with a built-in reason to come back (a _new_ shared fortune at midnight) and a built-in reason to share _again tomorrow_. Returning visitors are the metric that separates a brand from a gimmick. This repo already proved the pattern works with Ramen's Daily Challenge — reuse the muscle.

**Timing.** Build-in-public / founder Twitter/Threads/Bluesky culture is at peak appetite for short, funny, screenshot-native artifacts with a wink of self-awareness. A daily one reinforces the "tiny tools" brand (Post or No, Ramen, the Dubai calculators) on a recurring cadence rather than a one-time spike.

**Cost.** Effectively zero. Static content bank + deterministic seed = no API, no LLM tokens, no rate limits, no moderation queue, instant render, fully cacheable/static.

---

## 3. Who it's for

- **The bootstrapped indie hacker** — runs on vibes and Stripe notifications; will screenshot "today's fortune predicts your MRR" unironically-ironically.
- **The early-stage founder mid-fundraise** — anxious, refresh-happy, primed to read meaning into anything. The deadpan-wise fortunes land hardest here.
- **The startup-Twitter lurker** — doesn't build, but loves the genre and reposts the funny ones. This persona drives reach.
- **The screenshot persona (design for them):** someone who opens it on mobile at their desk, cracks the cookie, screenshots the revealed card, and pastes it into a group chat or quote-tweets it with "this app called me out." Every design decision optimizes for _that screenshot being legible and funny on its own_, with the app name visible so viewers know where it came from.

---

## 4. Core mechanic

```
local/UTC date ─► dailyNumber(date) ─► seeded index ─► { fortune, metric, advice }
                                            │
                              [LOCKED COOKIE]  ── user taps "CRACK IT" ──►  [CRACKING anim ~1.2s]
                                            │
                                  [REVEALED FORTUNE CARD]  ── share / screenshot ──►  habit
                                            │
                              "NEXT FORTUNE IN 14:22:07"  ── come back tomorrow ──►  new shared fortune
```

1. On load, compute today's fortune number from the date (§9). Same number → same fortune for everyone.
2. Show a **locked, intact** brutalist fortune cookie with a single CTA: **CRACK IT**.
3. Tap → ~1.2s **crack animation** (cookie splits, slip of paper slides out). Fully CSS-driven theater (mirrors the "analysis theater" beat from Post or No — make them wait a moment so the reveal feels earned).
4. **Reveal**: the fortune (hero), the lucky/unlucky metric pairing, the one-line advice, a "Fortune #N · [date]" stamp, and share buttons.
5. If they already cracked today (localStorage), skip straight to the revealed card on next visit — no re-crack, with an "Already opened today" note and the countdown.
6. **Countdown** to the next fortune ("NEXT FORTUNE IN HH:MM:SS") makes the return explicit.

The fortune is **locked to the date** — you cannot re-roll for a different one (that's the discipline that makes it shareable; re-rolling would destroy the "we all got the same one" dynamic). This is the deliberate opposite of Post or No's "Roll again."

---

## 5. Feature spec

**MVP (ship this):**

- Deterministic daily fortune (fortune + lucky/unlucky metric + advice), identical for all users that day.
- Locked cookie → crack animation → reveal.
- "Fortune #N · Mon DD, YYYY" stamp on the card.
- Share to X + Threads (intent links, app URL + a teaser, NOT the fortune text — see §11 note).
- "Already opened today" short-circuit via localStorage.
- Live "next fortune in HH:MM:SS" countdown.
- Bespoke OG card (§11).
- Footer soft-CTA to a service page (§12).

**v1.1 (fast follows):**

- **Streak counter** — "🔥 7-day streak" via localStorage only (record last-opened date + count; increment if yesterday, reset if a gap). No backend, no accounts. Surfaced small on the card; great re-share fuel.
- "Copy fortune" button (copies the fortune text + app URL to clipboard).
- Subtle daily-themed accent: every Nth fortune is a "rare gold cookie" (purely cosmetic, deterministic from N) — collectible bait, same logic as Ramen's "every 3rd daily is VC hard mode."
- Reduced-motion fallback for the crack animation (`prefers-reduced-motion`).

**Out of scope (don't build for v1):**

- Any server/database/auth.
- LLM-generated fortunes (would break the shared-daily guarantee and add cost; see §9).
- User-submitted fortunes (moderation burden).
- Cross-device streak sync (localStorage is per-device by design — acceptable).

---

## 6. UX & states

State machine in `content.tsx` (`type View = 'locked' | 'cracking' | 'revealed'`):

| State                    | What's on screen                                                                                                                                                                                                                       |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Locked**               | Big intact cookie graphic (CSS), the date + "Fortune #N", one CTA: **CRACK IT** (lime, hard shadow, hover-lift/active-press). Subtitle: "One fortune a day. Same one for everyone."                                                    |
| **Cracking**             | ~1.2s: cookie halves rotate apart, a paper slip slides/unfurls from the gap, tiny crumb particles. CTA hidden. Optional one-beat label ("THE COOKIE KNOWS…"). CSS keyframes only — no JS animation loop.                               |
| **Revealed**             | Paper-slip card: the **fortune** (hero, large), then `LUCKY: <metric>  ·  UNLUCKY: <metric>`, then the advice line in smaller type, then "FORTUNE #N · MON DD, YYYY". Below: Share to X / Threads, Copy. Footer: countdown + soft-CTA. |
| **Already opened today** | On revisit (localStorage flag for today's `dailyNumber`), mount directly in `revealed` with the cookie pre-cracked and a small "ALREADY OPENED TODAY" chip; no crack animation replays.                                                |
| **Countdown**            | "NEXT FORTUNE IN 14:22:07" ticking each second; at rollover, flips back to a fresh locked cookie (re-compute `dailyNumber`).                                                                                                           |

Notes:

- Disable any "re-crack" — once revealed today, it stays revealed.
- Mobile-first; the revealed card must be sharp and self-contained at 390px wide (the screenshot target). Headline wraps gracefully; one-line metric row may wrap to two — keep it centered. (Mirror the Post or No mobile lessons: avoid floating icons next to wrapping headlines, size the hero down on mobile.)
- Hydration safety: the date is computed client-side, so render the cookie shell on the server and resolve the fortune/number in a `useEffect`-guarded client pass to avoid SSR/client date mismatch warnings.

---

## 7. Visual identity

**Decision: extend the house Acid Lime Brutalism with a "paper-slip + cookie" twist.** It must read as part of the family (Post or No, the OG cards) — same ink canvas, same hard shadows, same sharp corners — but the _fortune slip_ gets the signature paper surface so the reveal feels like a real fortune.

Palette (reuse exactly):

- `INK #0B0F0A` (canvas), `LIME #C6FF3A` (primary accent), `AMBER #FF8A3D` (warn / "unlucky" / rare-cookie pop), `PAPER #F5F3EA` (the fortune slip + the cookie body).
- Borders: `3px solid #000`. Shadows: hard `6px 6px 0` offsets (lime on paper surfaces, amber on lime elements — same rule as Post or No). `rounded-none` everywhere (fold into a `BORDER` constant `rounded-none border-[3px] border-black`). No gradients, no glass, no blur.
- Type: heavy uppercase tracking-tight for headlines/CTAs; the **fortune text itself** is the one exception — set it in a slightly softer, larger weight (still bold) so it reads like a "real" fortune line, sentence case, not shouting. Mono for the "FORTUNE #N" stamp and the countdown digits (matches the Post or No stage/confidence mono treatment).

Components:

- **Cookie (locked):** a CSS-drawn fortune cookie — a `PAPER`-filled rounded-none "wedge" pinched in the middle (two trapezoids meeting), 3px black border, hard lime shadow. Don't over-engineer it; an iconic, blocky brutalist cookie beats a realistic one. A `lucide-react` `Cookie` icon at large size inside a bordered tile is an acceptable v1 shortcut — but a hand-built CSS cookie is the better screenshot.
- **Crack animation (specify exactly):**
  - Two halves: left/right (or top/bottom) wedge `<div>`s sharing the cookie. On `cracking`, animate `transform: translateX(±) rotate(±8deg)` over ~700ms `ease-out`, opacity drifting to ~0 at the end.
  - **Slip:** a `PAPER` rectangle, `border-[3px] border-black`, starts `scaleY(0)` clipped behind the cookie, then over the back half of the timeline `translateY(up) scaleY(1)` and settles — like paper sliding out. ~500ms, delayed ~600ms.
  - **Crumbs:** 4–6 tiny `AMBER`/`PAPER` squares with staggered `translate + fade` keyframes for 400ms. Optional, cheap, adds delight.
  - Total ~1.2s, then set `view = 'revealed'`. Pure CSS keyframes + Tailwind arbitrary values; trigger by toggling a class. Honor `prefers-reduced-motion`: skip straight to revealed with a fast fade.
- **Fortune slip (revealed):** `PAPER` card, 3px black border, hard lime shadow, slight `rotate(-1deg)` for that "it just fell out" brutalist tilt (echoes the rotated "POST IT." block in the Post or No OG). Black text. The metric row uses lime for LUCKY and amber for UNLUCKY.
- **Rare "gold cookie" (v1.1):** when N hits the rare cadence, swap the cookie/slip accent shadow to AMBER and add a tiny "✦ RARE" chip. Deterministic, collectible.
- **Buttons:** identical brutalist treatment to Post or No — `BORDER` + hard shadow + `transition-all hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[10px_10px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none`.

---

## 8. Content / copy bank (the heart of the app)

Three independent banks. Each day's output = `{ fortune: FORTUNES[iF], lucky: METRICS[iL].lucky, unlucky: METRICS[iL].unlucky, advice: ADVICE[iA] }`, where the three indices are derived from the same daily seed via different channels (so a given day mixes-and-matches; see §9). Keep banks as plain TS arrays in `content.tsx` (or a colocated `fortunes.ts`).

> Tone: ~60% absurd/deadpan, ~25% genuinely-useful-disguised-as-a-fortune, ~15% gently roasting. Never mean, never doom. PG-13 max. Founder-literate (runway, churn, PMF, term sheets, standups, the dreaded "quick call").

### `FORTUNES` (aim 60+; ship at least these)

1. A great pivot is just a mistake you got to before your investors did.
2. The feature you're avoiding is the one your users actually want.
3. Today is a good day to delete code. And one cofounder's bad idea.
4. Your runway is longer than your anxiety believes and shorter than your roadmap pretends.
5. Someone will tell you "this won't scale." Build it anyway. Scaling is a luxury problem.
6. The customer who complains the loudest is writing your roadmap for free.
7. Ship the embarrassing version. The polished version ships never.
8. A "quick call" is never quick and rarely a call about anything quick.
9. Your competitor's launch tweet is not your obituary.
10. Talk to one user today. It will hurt. Do it anyway.
11. The dashboard you refresh hourly has nothing new to tell you.
12. Charge more. Yes, more than that.
13. The roadmap is fiction. The changelog is history. Live in the changelog.
14. Your best growth channel is the one you're too lazy to do consistently.
15. Perfect onboarding for a product nobody wants is a beautifully wrapped empty box.
16. The investor who "loves the space" will pass in 9 business days.
17. Done is a feature. Ship it.
18. Today the universe grants you one (1) guilt-free day off. Use it or lose it.
19. The bug you can't reproduce is real and it hates you specifically.
20. Your landing page has too many words and not enough nerve.
21. Founders who journal their burn sleep better. Founders who ignore it sleep less, then not at all.
22. The cofounder conversation you're dreading gets harder every week you delay it.
23. Raise less than you think you need and you'll build more than you thought you could.
24. The meeting could have been a Loom. The Loom could have been a sentence.
25. Your "10x engineer" is one well-rested normal engineer.
26. Retention is the only growth that doesn't leak.
27. The TODO you've moved to tomorrow 14 times is not getting done. Delete it or do it.
28. A waitlist is not validation. A second payment is.
29. The market doesn't care about your tech stack. Your users care less.
30. Build the boring thing that works before the clever thing that demos.
31. Today, reply to the user email you've been avoiding. They're nicer than your imagination.
32. Your North Star metric is fine. Your obsession with it at 2am is not.
33. The pitch that needs 40 slides needs a different pitch.
34. Momentum is a vitamin you take daily, not a painkiller you take at the end.
35. The integration nobody asked for will become the demo everybody remembers.
36. You will overestimate week one and underestimate year one.
37. The "overnight success" you envy spent four years being ignored. So can you.
38. Cut the feature. Keep the promise.
39. Your churned users left a trail. Read it before you build anything new.
40. Two reluctant yeses are worth more than fifty polite maybes.
41. The thing you call "technical debt" your users call "it crashes."
42. Today: archive a Slack channel, close a tab, end a meeting early. Reclaim your brain.
43. A demo that works once is a magic trick. A demo that works thrice is a product.
44. The advisor with the most opinions has the least skin in your game.
45. Your pricing page is a confidence test. Stop apologizing in the copy.
46. Stop benchmarking against the version of competitors they post about.
47. The standup that takes 40 minutes is not a standup. It's grief.
48. Founders ship. The rest research shipping.
49. You don't have a marketing problem. You have a "nobody understands the first sentence" problem.
50. Some days the win is that nothing broke. Take the win.
51. The user who emails at midnight is your most valuable focus group.
52. Kill the project that's only alive because you're embarrassed to kill it.
53. The fundraise you're delaying isn't getting easier; the metrics are getting staler.
54. One clear sentence beats one clever paragraph. Rewrite the headline.
55. Your gut is data too — just the most overfit model you own.
56. The feature flag you added "temporarily" turns one year old today. Pour one out.
57. Build for the ten people who'd cry if you shut down, not the thousand who'd shrug.
58. Today's distraction is tomorrow's "why didn't we ship that."
59. The competitor copying you is doing your validation for free. Send a thank-you card. Don't.
60. You are closer than it feels and further than the slide deck claims. Keep going.
61. The "just one more feature before launch" is the launch's natural predator.
62. Answer support yourself this week. The roadmap will write itself by Friday.
63. A cofounder's silence in the all-hands is louder than their words in the 1:1.
64. The metric that's up and to the right is the one you forgot to instrument honestly.
65. Touch grass. The servers will alert you if it matters.

### `METRICS` (lucky/unlucky pairings; aim 25+; deadpan)

Format on the card: `LUCKY: <lucky>` · `UNLUCKY: <unlucky>`.

1. lucky: DAU — unlucky: burn rate
2. lucky: a reply from a cold email — unlucky: your CAC
3. lucky: week-4 retention — unlucky: vanity signups
4. lucky: a second payment — unlucky: a refund request
5. lucky: NPS from a power user — unlucky: a Trustpilot review
6. lucky: organic search traffic — unlucky: that one churned whale
7. lucky: time-to-first-value — unlucky: time-in-meetings
8. lucky: a warm intro — unlucky: a "let's circle back"
9. lucky: gross margin — unlucky: AWS at 3am
10. lucky: a user who tweets unprompted — unlucky: an investor who lurks
11. lucky: activation rate — unlucky: bounce rate on pricing
12. lucky: a feature request that's already built — unlucky: a feature request that's a roadmap
13. lucky: MRR — unlucky: MRR you forgot is annual
14. lucky: a clean deploy — unlucky: a Friday deploy
15. lucky: a user calling it "obvious" — unlucky: a user calling it "interesting"
16. lucky: referral coefficient — unlucky: unsubscribe rate
17. lucky: a quiet on-call shift — unlucky: a PagerDuty at dinner
18. lucky: a closed-won — unlucky: a "we went with a spreadsheet"
19. lucky: payback period under a year — unlucky: a board deck due Monday
20. lucky: a usage spike you can explain — unlucky: a usage spike you can't
21. lucky: a testimonial with a real name — unlucky: a logo you can't name-drop yet
22. lucky: low support volume — unlucky: low support volume because nobody's using it
23. lucky: a renewal — unlucky: a "pausing for now"
24. lucky: a fast no — unlucky: a slow maybe
25. lucky: cash in the bank — unlucky: cash in the pipeline
26. lucky: an honest cofounder — unlucky: an honest calendar
27. lucky: code coverage on the path that matters — unlucky: coverage theater everywhere else

### `ADVICE` (short kicker lines; aim 20+)

1. Ship one thing before noon.
2. Email a user. Don't pitch. Just ask.
3. Raise your prices by lunch.
4. Close one tab. Then ten.
5. Write the changelog entry first; let it boss the work.
6. Say no to one "quick call" today.
7. Delete the feature you keep defending.
8. Read your last 3 churn replies, then stop.
9. Touch the scariest part of the codebase for 25 minutes.
10. Reply to the angry user. They're a gift.
11. Cut your landing page copy in half.
12. Take the afternoon. Seriously.
13. Demo to a stranger before you demo to the board.
14. Pick the boring solution today.
15. Tell your cofounder the thing you've been not telling them.
16. Instrument one honest metric. Ignore the rest.
17. End a meeting ten minutes early. Bank the time.
18. Write the scary email. Send it before you reread it twice.
19. Do the unscalable thing once more.
20. Ship the embarrassing version. Tonight.
21. Talk to the user who almost left.
22. Charge the next customer 20% more and see what happens.

---

## 9. The engine (deterministic daily seed)

**Mirror the Ramen Daily Challenge exactly.** This repo already solved "one shared seeded run per day" in `src/app/games/ramen/engine.ts` — copy its primitives rather than inventing new ones:

- `hashString(str)` — FNV-1a 32-bit (`engine.ts:45`).
- `mulberry32(a)` — seeded PRNG (`engine.ts:34`).
- `dailyNumber(dateStr)` — days since a fixed epoch + 1 (`engine.ts:77`): `Math.floor((Date.parse(dateStr) - Date.parse(EPOCH)) / 86_400_000) + 1`.
- Determinism is regression-tested by `scripts/ramen-daily-determinism.mjs` (run via `npm run ramen-daily-test`). **Add an equivalent test** for the cookie (see §15).

**Date string — pick the rollover model and document it:**

- **Recommended: local date (Wordle-style), matching Ramen.** Compute `dateStr` as the user's **local** `YYYY-MM-DD`. The fortune refreshes at _local_ midnight, which is the right ritual feel ("a fresh fortune every morning") and is consistent with the existing daily game. Tradeoff: two users in different timezones can briefly hold different "today" fortunes — acceptable, and identical to how Wordle/Ramen behave.
- **Alternative: UTC date**, if you want _every human on earth_ to see byte-identical output at the same instant (stronger "we all got the same one" guarantee, but the fortune flips at an arbitrary local hour for most users). Use `new Date().toISOString().slice(0,10)`.
- **Decision for v1: local date.** It matches the repo's existing daily pattern and the "morning fortune" ritual. State this choice in code comments so it's not mistaken for a bug.

**Index derivation (mix-and-match across the three banks):**

```ts
const EPOCH = '2026-07-01' // launch day = Fortune #1; set to the real ship date
function localDateStr(d = new Date()): string {
  const y = d.getFullYear(),
    m = d.getMonth() + 1,
    day = d.getDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
function dailyNumber(dateStr: string): number {
  return Math.floor((Date.parse(dateStr) - Date.parse(EPOCH)) / 86_400_000) + 1
}
// Three independent channels off the same date → fortune mixes vary day to day,
// not locked in lockstep. Identical for everyone because it's pure(date).
function pickIndex(dateStr: string, channel: string, len: number): number {
  return hashString(`${dateStr}:${channel}`) % len
}
const fortune = FORTUNES[pickIndex(dateStr, 'fortune', FORTUNES.length)]
const metric = METRICS[pickIndex(dateStr, 'metric', METRICS.length)]
const advice = ADVICE[pickIndex(dateStr, 'advice', ADVICE.length)]
const isRare = dailyNumber(dateStr) % 13 === 0 // v1.1 "gold cookie", same rule for all
```

Why `hash(date:channel) % len` instead of `mulberry32`: for a single deterministic pick per channel per day, the FNV-1a hash modulo length is exact, dependency-free, and trivially testable. `mulberry32` is only needed when you consume a _stream_ of rolls (as Ramen does inside a run) — not needed here, but keep `hashString` from the same source so the determinism story is identical.

**Pitfalls to avoid:**

- Do **not** use `Math.random()` or unseeded `Date.now()` for the fortune — that breaks the shared-daily guarantee (every user would see a different cookie). They're fine for purely cosmetic, per-user touches (crumb particle jitter) but never for the fortune/metric/advice selection.
- `Date.parse('YYYY-MM-DD')` parses as **UTC midnight** — both `EPOCH` and `dateStr` go through the same `Date.parse`, so the subtraction is timezone-consistent; don't mix a `Date.parse('YYYY-MM-DD')` with a local-constructed `Date`.
- GA4 / analytics: don't key any analytics dimension off a raw timezone-naive timestamp expecting it to equal `dailyNumber` — log `dailyNumber` explicitly as an event param so daily cohorts are clean (this echoes the GA4 timezone lessons elsewhere in the project).

---

## 10. Tech architecture

No API route. No LLM. No new runtime deps beyond what the repo has (`next`, `react`, `tailwindcss` v4, `lucide-react`). Fully static / client-rendered.

**File map (match the experiment convention exactly):**

```
src/app/experiments/founder-fortune-cookie/
  page.tsx              # Server component: Metadata (title/description/OG/twitter/canonical via Settings.url) + PageProps<'/experiments/founder-fortune-cookie'>; renders <FortuneCookieContent />
  content.tsx           # 'use client'. State machine (locked/cracking/revealed), date→fortune logic, crack animation, share, countdown, footer CTA. Banks can live here or in fortunes.ts.
  fortunes.ts           # (optional) FORTUNES / METRICS / ADVICE arrays + hashString/dailyNumber/pickIndex helpers (copy primitives from games/ramen/engine.ts).
  opengraph-image.tsx   # Bespoke brutalist OG card (next/og), reuse OG_SIZE/OG_CONTENT_TYPE from @/lib/og-image. Static (no per-day image needed for v1).
```

**Countdown to next fortune:** `setInterval` (1s) computing ms until next local midnight: `const next = new Date(); next.setHours(24,0,0,0); const ms = next.getTime() - Date.now();` → format `HH:MM:SS`. Clear interval on unmount. At rollover, recompute `dailyNumber` and reset to `locked`.

**localStorage keys:** `ffc:lastOpenedNumber` (the `dailyNumber` last cracked) for the already-opened short-circuit; `ffc:streak` + `ffc:streakDate` for v1.1 streak. Guard all `localStorage` access behind a `typeof window !== 'undefined'` / `useEffect` check (SSR-safe).

**Registration steps (do all three):**

1. `src/app/experiments/experiments.ts` — add `{ title: 'Founder Fortune Cookie — Your Daily Startup Horoscope', slug: 'founder-fortune-cookie', screenshot: undefined, lastModified: '<ship date>' }` (the array auto-flows into `src/app/sitemap.ts`, so the sitemap needs no edit).
2. `src/app/llms.txt/route.ts` — add a `'founder-fortune-cookie'` entry to the `experimentDescriptions` map (one or two sentences; "a daily, shared, deterministic startup fortune — same one for everyone, crack the cookie, no LLM").
3. Verify locally: `npm run test:types`, `npm run dev`, hit `/experiments/founder-fortune-cookie`, `/experiments/founder-fortune-cookie/opengraph-image`, and confirm the slug appears in `/llms.txt` and `/sitemap.xml`.

---

## 11. Shareability & distribution

**The screenshot is the unit of virality** (same as Post or No). The revealed card must be funny and legible on its own, with "FOUNDER FORTUNE COOKIE" + "Fortune #N" visible so viewers know the source.

**OG card (`opengraph-image.tsx`):** bespoke brutalist, matching the page family — INK canvas, big lime "FOUNDER FORTUNE COOKIE" headline, a rotated `PAPER` fortune-slip block with a teaser line (generic, e.g. "TODAY'S FORTUNE IS WAITING. CRACK IT.") and a hot-amber hard shadow, like the rotated "POST IT." block in the Post or No OG. v1: **static** (one evergreen card) — a per-day dynamic OG is possible later but unnecessary and complicates caching.

**Share buttons:** X (`https://x.com/intent/post?text=...`) and Threads (`https://www.threads.net/intent/post?text=...`), opening in a new tab (`target="_blank" rel="noopener noreferrer"`). Pre-fill with a teaser + the app URL, e.g. `Today's founder fortune: "<fortune>" 🥠 What did yours say? 👉 <url>`. Including the fortune text is fine here (unlike Post or No, where the user's draft was private) — sharing the fortune _is_ the point, and since everyone got the same one it reinforces the shared-daily joke. Use the native share sheet on mobile (`navigator.share`) with the X-intent fallback on desktop, exactly as Post or No does.

**Launch & habit:**

- Seed posts on launch day: "I built a startup fortune cookie. One fortune a day, same one for everyone. Today's: '<fortune>'. 🥠" + screenshot.
- Cross-link from Post or No (and vice versa) — these reinforce the tiny-tools brand.
- The daily mechanic _is_ the distribution engine: a fresh shared fortune each morning gives the community a recurring reason to screenshot and reply. Consider (later) a low-effort daily auto-post of the day's fortune from the brand account to anchor the ritual.

---

## 12. Business tie-in / soft CTA

Footer line on the revealed card, lime link, opens in a new tab — same treatment as the internal-tools CTA on Post or No.

- **Best fit: `/services/founder-consultation`.** The app's whole vibe is "a founder reading meaning into signals" — the consultation service ("bring a dev quote, a plan to pressure-test, or an idea about to be built") is the natural, non-cringe upsell.
- **CTA copy:** "The cookie deals in vibes. For an actual second opinion on your build, that's me →" linking to `/services/founder-consultation`.
- **Alternative** if you'd rather lean ongoing-relationship: `/services/fractional-cto` with "Want a technical co-pilot who isn't a cookie? →". Pick one; founder-consultation is the recommendation.

---

## 13. Success metrics

GA4 events (log `dailyNumber` as a param on each so daily cohorts are clean):

- `cookie_view` (page load) — with `daily_number`.
- `cookie_cracked` — the core engagement event; `cracked / viewed` is the activation rate.
- `cookie_shared` — `{ channel: 'x' | 'threads' | 'native' | 'copy' }`.
- `cta_clicked` — the services link.
- `streak_day` (v1.1) — `{ streak_length }`.

North-star: **returning visitors / 7-day return rate** (the whole point of "daily"). Track day-N retention and the share rate (`cookie_shared / cookie_cracked`). Watch crack-rate as the funnel's first gate.

---

## 14. Risks, edge cases, safety/moderation, legal

- **Timezone confusion (main edge case):** with local-date rollover, two users can briefly disagree on "today's" fortune. Documented and acceptable (Wordle behaves the same). If a perfectly synchronized global fortune is ever required, switch `dateStr` to UTC (§9) — one-line change, but it flips the fortune at a non-midnight local hour for most users.
- **Clock-skew / device clock wrong:** the fortune is whatever the device's clock says. Acceptable for a toy; do not attempt server time for v1 (would require an API and break the static model).
- **localStorage disabled / private mode:** the already-opened short-circuit and streak silently no-op (user can re-crack; streak shows 1). Guard all access; never throw.
- **Hydration mismatch:** never compute the date during SSR render; resolve it in a client effect (§6).
- **Content safety:** all copy is static and pre-reviewed — no user input, no UGC, no moderation queue, no injection surface. Keep fortunes PG-13, never targeting protected classes, never doom/self-harm adjacent. This is the safest possible content model.
- **Legal:** review against the project's `Documentation/Apps/LEGAL.md`. This app collects no personal data (localStorage is device-local, non-PII), shows no government branding, makes no financial/advice claims of consequence (the "advice" is obviously comedic) — but add the standard "for fun, not actual advice" disclaimer line in the footer to match the house tone (cf. Post or No's "This is for fun…"). No promotions/giveaways, so no DET permit concerns.

---

## 15. Build checklist (ordered)

1. Scaffold `src/app/experiments/founder-fortune-cookie/{page.tsx,content.tsx,opengraph-image.tsx}` mirroring an existing experiment (e.g. `post-or-no`) for metadata + conventions.
2. Copy `hashString` (FNV-1a) and `dailyNumber` from `src/app/games/ramen/engine.ts` into `fortunes.ts`; set `EPOCH` to the real ship date; add `localDateStr` and `pickIndex`.
3. Paste the three banks (`FORTUNES`, `METRICS`, `ADVICE`) from §8; expand `FORTUNES` toward 80–100 over time.
4. Build the state machine (`locked → cracking → revealed`) and the CSS crack animation (§7); honor `prefers-reduced-motion`.
5. Wire the deterministic pick (§9) and the "FORTUNE #N · date" stamp.
6. Add share (native + X/Threads intents) and Copy; footer countdown + soft-CTA (§12).
7. Add the localStorage "already opened today" short-circuit.
8. Build the bespoke OG card (§11) reusing `OG_SIZE`/`OG_CONTENT_TYPE`.
9. Register in `experiments.ts` and add the `llms.txt` description (§10). Sitemap auto-updates.
10. **Determinism test:** add `scripts/fortune-cookie-determinism.mjs` (mirror `scripts/ramen-daily-determinism.mjs`) asserting that `pickIndex` is stable for a fixed date and that a known date maps to a known fortune index; wire an `npm` script. This protects the shared-daily guarantee against future bank reordering (note: appending to banks is safe; **reordering/removing** changes everyone's past+future fortunes — document that the banks are append-only once live).
11. `npm run test:types` + `eslint` clean; verify on mobile (390px) and desktop; check `/llms.txt` and `/sitemap.xml` include the slug.
12. v1.1: streak counter + rare gold cookie.

---

## 16. Future / v2 ideas

- **Fortune archive:** "/founder-fortune-cookie/archive" listing past days' fortunes (deterministic, so the archive is free to compute) — great for SEO long-tail and for people who missed a day.
- **"Fortune of the year":** an end-of-year recap card of the most-shared fortunes.
- **Personalized paid variant:** a one-off "fortune reading for your startup" that _does_ use the LLM (paid, off the free shared path) — ties to `founder-consultation`. Keep it strictly separate from the free daily so the shared guarantee is never compromised.
- **Email/Push subscription:** "get the daily fortune in your inbox at 9am" — the highest-intent daily-habit channel; needs a backend, so post-validation only.
- **Rare-cookie collection:** track which rare (gold) cookies a user has opened (localStorage) — a tiny collectathon to deepen the daily habit.
- **Themed weeks:** deterministic "fundraising week" / "burnout week" fortune sets keyed off `dailyNumber` ranges (same rule for everyone).
