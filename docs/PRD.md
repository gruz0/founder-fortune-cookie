# Founder Fortune Cookie — PRD

> Product spec: concept, engine, content banks, states and design.

---

## 1. TL;DR

A daily ritual for founders and indie hackers. Every day, **everyone gets the same fortune**, deterministically seeded from the date. You crack a brutalist fortune cookie, it splits open, and out comes one absurd-but-occasionally-wise **startup fortune**, a **lucky / unlucky metric** pairing, and one line of **deadpan advice**. Shareable card, then a "next fortune in HH:MM:SS" countdown so you come back tomorrow.

No backend. No LLM. A pure function of the date → a fixed bank → identical output for every visitor with the same local date.

One-liner: **Your startup horoscope. One fortune a day, the same one for everyone — crack it and find out what the algorithm has decided about your runway.**

---

## 2. Why build this

**The itch.** Founders are superstitious in a way they'd never admit — they refresh dashboards like tarot, read meaning into a single signup spike, and treat "the universe is telling me something" as a real input. A fortune cookie weaponizes that affectionately. It's the funniest possible wrapper for startup truisms.

**The insight (this is the whole product).** A _shared daily_ fortune is categorically more viral than a random one. If everyone gets a different output, there's nothing to talk about. If everyone gets **the same** output, you get the Wordle dynamic: "did you get today's? 💀", screenshots that match, replies that pile onto one shared joke. The fortune becomes a tiny daily event the founder community can react to together.

**Why daily return matters.** Most tiny tools are single-use — you try them once, screenshot, leave. The daily mechanic is the moat: it converts a one-off novelty into a habit with a built-in reason to come back (a _new_ shared fortune at midnight) and a built-in reason to share _again tomorrow_.

**Timing.** Build-in-public / founder Twitter/Threads/Bluesky culture is at peak appetite for short, funny, screenshot-native artifacts with a wink of self-awareness. A daily one gives that a recurring cadence rather than a one-time spike.

**Cost.** Effectively zero. Static content bank + deterministic seed = no API, no LLM tokens, no rate limits, no moderation queue, instant render, fully static.

---

## 3. Who it's for

- **The bootstrapped indie hacker** — runs on vibes and Stripe notifications; will screenshot "today's fortune predicts your MRR" unironically-ironically.
- **The early-stage founder mid-fundraise** — anxious, refresh-happy, primed to read meaning into anything. The deadpan-wise fortunes land hardest here.
- **The startup-Twitter lurker** — doesn't build, but loves the genre and reposts the funny ones. This persona drives reach.
- **The screenshot persona (design for them):** someone who opens it on mobile at their desk, cracks the cookie, screenshots the revealed card, and pastes it into a group chat or quote-tweets it with "this app called me out." Every design decision optimizes for _that screenshot being legible and funny on its own_, with the app name visible so viewers know where it came from.

---

## 4. Core mechanic

```
local date ─► dailyNumber(date) + seeded indices ─► { fortune, metric, advice }
                                            │
                              [LOCKED COOKIE]  ── user taps "CRACK IT" ──►  [CRACKING anim ~1.2s]
                                            │
                                  [REVEALED FORTUNE CARD]  ── share / screenshot ──►  habit
                                            │
                              "NEXT FORTUNE IN 14:22:07"  ── come back tomorrow ──►  new shared fortune
```

1. On load, compute today's fortune number and picks from the local date (§9). Same date → same fortune for everyone.
2. Show a **locked, intact** brutalist fortune cookie with a single CTA: **CRACK IT**.
3. Tap → ~1.2s **crack animation** (cookie splits, slip of paper slides out). CSS-driven theater — a short wait so the reveal feels earned.
4. **Reveal**: the fortune (hero), the lucky/unlucky metric pairing, the one-line advice, a "Fortune #N · date" stamp, and share buttons.
5. If they already cracked today (localStorage), skip straight to the revealed card on next visit — no re-crack, with an "Already opened today" note.
6. **Countdown** to the next fortune ("NEXT FORTUNE IN HH:MM:SS") makes the return explicit.

The fortune is **locked to the date** — you cannot re-roll for a different one. That's the discipline that makes it shareable; re-rolling would destroy the "we all got the same one" dynamic.

---

## 5. Features

- Deterministic daily fortune (fortune + lucky/unlucky metric + advice), identical for everyone with the same local date.
- Locked cookie → crack animation → reveal. Reduced-motion fallback (`prefers-reduced-motion`) skips the animation and fades straight to the card.
- "Fortune #N · MON DD, YYYY" stamp above the cookie, and "Founder Fortune Cookie · #N · MON DD, YYYY" on the card.
- Share to X and Threads (intent links), a "Share this" button (native share sheet, X intent fallback) and "Copy fortune" (§11).
- "Already opened today" short-circuit via localStorage.
- Live "next fortune in HH:MM:SS" countdown.
- **Streak counter** — "🔥 N-day streak" via localStorage only (record last-cracked date + count; increment if yesterday, reset after a gap). Shown on the card from day 2 and prefixed to the share text. No backend, no accounts.
- **Rare "gold cookie"** — every 13th fortune (purely cosmetic, deterministic from N): amber shadow on the cookie and slip, and a "✦ RARE" mark next to the stamp. Collectible bait.
- Static Open Graph image (§11).
- Footer disclaimer and soft CTA to a consultation page (§12).

**Out of scope:**

- Any server/database/auth.
- LLM-generated fortunes (would break the shared-daily guarantee and add cost; see §9).
- User-submitted fortunes (moderation burden).
- Cross-device streak sync (localStorage is per-device by design — acceptable).

---

## 6. UX & states

State machine in `src/components/fortune-cookie.tsx` (`type View = 'locked' | 'cracking' | 'revealed'`):

| State                    | What's on screen                                                                                                                                                                                                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Locked**               | Header "FOUNDER FORTUNE COOKIE" with the subtitle "One fortune a day. Same one for everyone.", the "Fortune #N · date" stamp, a big intact cookie, and one CTA: **CRACK IT** (lime, hard amber shadow, hover-lift/active-press).                                                     |
| **Cracking**             | ~1.2s: cookie halves rotate apart, a paper slip slides up from the gap, tiny crumb particles. CTA hidden. One-beat label "THE COOKIE KNOWS…". CSS keyframes only — no JS animation loop.                                                                                           |
| **Revealed**             | Paper-slip card: optional streak chip, the **fortune** (hero, large), then two labelled rows — **ON YOUR SIDE** `<lucky>` and **AGAINST YOU** `<unlucky>` — then a "▶ DO THIS TODAY" label over the advice, then "FOUNDER FORTUNE COOKIE · #N · MON DD, YYYY". Below: Share on X / Share on Threads, Share this, Copy fortune. |
| **Already opened today** | On revisit (localStorage holds today's `dailyNumber`), mount directly in `revealed` with an "ALREADY OPENED TODAY" chip; no crack animation replays.                                                                                                                              |
| **Countdown**            | "NEXT FORTUNE IN 14:22:07" below every state, ticking each second; at rollover, re-resolves today's fortune and flips back to a fresh locked cookie.                                                                                                                               |

Notes:

- No "re-crack" — once revealed today, it stays revealed.
- Mobile-first; the revealed card must be sharp and self-contained at 390px wide (the screenshot target). The fortune wraps gracefully; each metric row may wrap — keep it centered.
- The date is read from the visitor's clock right after mount, never at module load.

---

## 7. Visual identity

**Acid Lime Brutalism with a "paper-slip + cookie" twist.** Ink canvas, hard shadows, sharp corners — but the _fortune slip_ gets a paper surface so the reveal feels like a real fortune.

Palette:

- `INK #0B0F0A` (canvas), `LIME #C6FF3A` (primary accent), `AMBER #FF8A3D` (warn / "against you" / rare-cookie pop), `PAPER #F5F3EA` (the fortune slip + the cookie body).
- Borders: `3px solid #000`. Shadows: hard `6px 6px 0` offsets (lime on paper surfaces, amber on the lime CTA). `rounded-none` everywhere (a `BORDER` constant `rounded-none border-[3px] border-black`). No gradients, no glass, no blur.
- Type: heavy uppercase tracking-tight for headlines/CTAs; the **fortune text itself** is the one exception — set in a slightly softer, larger weight (still bold), sentence case, so it reads like a "real" fortune line, not shouting. Mono for the "FORTUNE #N" stamp and the countdown digits.

Components:

- **Cookie (locked):** an SVG of two `PAPER` wedges (trapezoids) meeting at a center pinch, 3px black stroke, hard lime drop shadow (amber when rare). An iconic, blocky brutalist cookie beats a realistic one.
- **Crack animation:**
  - Two halves: each wedge animates `translateX(±46px) rotate(±9deg)` over 700ms `ease-out`, fading to 0.
  - **Slip:** a `PAPER` rectangle with a 3px black border, starting at `scaleY(0)` and sliding up to `scaleY(1)` — like paper sliding out. 520ms, delayed 600ms.
  - **Crumbs:** 6 tiny `AMBER`/`PAPER` squares with staggered `translate + fade` keyframes, 420ms each.
  - Total ~1.2s, then `view = 'revealed'`. Pure CSS keyframes, triggered by state. With `prefers-reduced-motion`, skip straight to revealed with a fast fade.
- **Fortune slip (revealed):** `PAPER` card, 3px black border, hard lime shadow (amber when rare), slight `rotate(-1deg)` for that "it just fell out" tilt. Black text. The ON YOUR SIDE chip is lime, AGAINST YOU is amber.
- **Rare "gold cookie":** when N is a multiple of 13, the cookie and slip shadows switch to AMBER and a "✦ RARE" mark appears next to the stamp. Deterministic, collectible.
- **Buttons:** `BORDER` + hard shadow + `transition-all hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[10px_10px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none`.

---

## 8. Content / copy bank (the heart of the app)

Three independent banks. Each day's output = `{ fortune: FORTUNES[iF], lucky: METRICS[iL].lucky, unlucky: METRICS[iL].unlucky, advice: ADVICE[iA] }`, where the three indices are derived from the same date via different channels (so a given day mixes-and-matches; see §9). The banks are plain TS arrays in `src/lib/fortunes.ts` and are **append-only** once live (§9).

> Tone: ~60% absurd/deadpan, ~25% genuinely-useful-disguised-as-a-fortune, ~15% gently roasting. Never mean, never doom. PG-13 max. Founder-literate (runway, churn, PMF, term sheets, standups, the dreaded "quick call").

### `FORTUNES` (65)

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

### `METRICS` (27 lucky/unlucky pairings; deadpan)

On the card, `lucky` is labelled **ON YOUR SIDE** and `unlucky` **AGAINST YOU**.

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

### `ADVICE` (22 short kicker lines)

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

All in `src/lib/fortunes.ts`, with no React or DOM, so the tests exercise the exact code the page runs.

- `hashString(str)` — FNV-1a 32-bit.
- `dailyNumber(dateStr)` — days since a fixed epoch + 1: `Math.floor((Date.parse(dateStr) - Date.parse(EPOCH)) / 86_400_000) + 1`. `EPOCH = '2026-06-23'` is Fortune #1.
- `pickIndex(dateStr, channel, len)` — `` hashString(`${dateStr}:${channel}`) % len ``.

**Date string: local date (Wordle-style).** `dateStr` is the user's **local** `YYYY-MM-DD`. The fortune refreshes at _local_ midnight, which is the right ritual feel ("a fresh fortune every morning"). Tradeoff: two users in different timezones can briefly hold different "today" fortunes — acceptable, and identical to how Wordle behaves.

**Index derivation (mix-and-match across the three banks):**

```ts
const EPOCH = '2026-06-23' // Fortune #1
function localDateStr(d = new Date()): string {
  const y = d.getFullYear()
  const m = d.getMonth() + 1
  const day = d.getDate()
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
const rare = dailyNumber(dateStr) % 13 === 0 // "gold cookie", same rule for all
```

Why `hash(date:channel) % len` instead of a seeded PRNG: for a single deterministic pick per channel per day, the FNV-1a hash modulo length is exact, dependency-free, and trivially testable. A PRNG is only needed when you consume a _stream_ of rolls.

**Streak rule** (`nextStreak`): cracking again on the same day leaves the streak unchanged; cracking the day after the last recorded day adds 1; any gap (or no record) resets it to 1.

**Pitfalls to avoid:**

- Do **not** use `Math.random()` or unseeded `Date.now()` for the fortune — that breaks the shared-daily guarantee (every user would see a different cookie). They're fine for purely cosmetic touches, never for the fortune/metric/advice selection.
- `Date.parse('YYYY-MM-DD')` parses as **UTC midnight** — both `EPOCH` and `dateStr` go through the same `Date.parse`, so the subtraction is timezone-consistent; don't mix a `Date.parse('YYYY-MM-DD')` with a local-constructed `Date`.
- **The banks are append-only.** `pickIndex` is positional: appending is safe, but reordering or removing an entry changes everyone's past and future fortunes. `src/lib/fortunes.test.ts` locks known-date indices to catch this.

---

## 10. Tech architecture

Vite + React + TypeScript, Tailwind CSS and `lucide-react`. No API, no LLM. Fully static and client-rendered, deployed to GitHub Pages.

**File map:**

```
src/lib/fortunes.ts                 # Engine (hashString, dailyNumber, pickIndex, nextStreak, fortuneForDate) + the three banks
src/lib/fortunes.test.ts            # Vitest: determinism, channel independence, epoch/rare rule, known-date lock, streaks
src/components/fortune-cookie.tsx   # State machine, crack animation, fortune slip, share, countdown, footer CTA
src/App.tsx                         # Page shell and footer
src/analytics.ts                    # Umami loader and the three fixed events
scripts/capture-og.ts               # Recreates public/og-image.png
```

**Countdown to next fortune:** `setInterval` (1s) computing ms until next local midnight: `const next = new Date(); next.setHours(24,0,0,0); const ms = next.getTime() - Date.now();` → format `HH:MM:SS`. Cleared on unmount. At rollover, re-resolve today's fortune and reset to `locked`.

**localStorage keys:** `ffc:lastOpenedNumber` (the `dailyNumber` last cracked) for the already-opened short-circuit; `ffc:streak` + `ffc:streakDate` for the streak. Every access is wrapped in try/catch.

---

## 11. Shareability & distribution

**The screenshot is the unit of virality.** The revealed card must be funny and legible on its own, with "FOUNDER FORTUNE COOKIE" + "#N" visible so viewers know the source.

**OG image:** a static `public/og-image.png` (1200×630), a screenshot of the revealed card for a fixed date, recreated with `bun run capture:og`. One evergreen image; a per-day dynamic OG is unnecessary.

**Share text:** `Today's founder fortune: "<fortune>" 🥠 What did yours say? 👉 <url>`, prefixed with `Day N 🔥 — ` when the streak is 2 or more. Including the fortune text is the point: everyone got the same one, so it reinforces the shared-daily joke.

**Share buttons:**

- **Share on X** (`https://x.com/intent/post?text=...`) and **Share on Threads** (`https://www.threads.net/intent/post?text=...`), opening in a new tab (`target="_blank" rel="noopener noreferrer"`). Nothing is posted for the user.
- **Share this** uses the native share sheet (`navigator.share`) where available and falls back to the X intent.
- **Copy fortune** copies the share text + app URL to the clipboard.

**Launch & habit:**

- Seed posts on launch day: "I built a startup fortune cookie. One fortune a day, same one for everyone. Today's: '<fortune>'. 🥠" + screenshot.
- The daily mechanic _is_ the distribution engine: a fresh shared fortune each morning gives the community a recurring reason to screenshot and reply. Consider (later) a low-effort daily auto-post of the day's fortune from the brand account to anchor the ritual.

---

## 12. Business tie-in / soft CTA

Footer line below the countdown, lime link, opens in a new tab.

- **Target: `https://alexkadyrov.com/services/founder-consultation`.** The app's whole vibe is "a founder reading meaning into signals" — a founder consultation is the natural, non-cringe upsell.
- **Copy:** "This is for fun, not actual advice. The cookie deals in vibes. For an actual second opinion on your build, that's me".

---

## 13. Success metrics

Umami, production only (on `gruz0.github.io`), cookie-free. Page visits come from Umami's own pageview tracking. Three fixed events, with **no properties** — the fortune, streak and date never leave the browser:

- `cookie_cracked` — the core engagement event; `cracked / visits` is the activation rate.
- `cookie_shared` — any of Share on X, Share on Threads, Share this (after the native sheet succeeds) or Copy fortune.
- `cta_clicked` — the consultation link.

North-star: **returning visitors** (the whole point of "daily"). Also watch the share rate (`cookie_shared / cookie_cracked`) and crack rate as the funnel's first gate.

---

## 14. Risks, edge cases, safety/moderation, legal

- **Timezone confusion (main edge case):** with local-date rollover, two users can briefly disagree on "today's" fortune. Documented and acceptable (Wordle behaves the same). If a perfectly synchronized global fortune is ever required, switch `dateStr` to UTC (`new Date().toISOString().slice(0, 10)`) — a one-line change, but it flips the fortune at a non-midnight local hour for most users.
- **Clock-skew / device clock wrong:** the fortune is whatever the device's clock says. Acceptable for a toy; server time would require an API and break the static model.
- **localStorage disabled / private mode:** the already-opened short-circuit and streak silently no-op (the user can re-crack; no streak shows). Never throw.
- **Content safety:** all copy is static and pre-reviewed — no user input, no UGC, no moderation queue, no injection surface. Keep fortunes PG-13, never targeting protected classes, never doom/self-harm adjacent.
- **Legal:** the app collects no personal data (localStorage is device-local, non-PII) and makes no financial/advice claims of consequence (the "advice" is obviously comedic). The footer carries the "This is for fun, not actual advice" disclaimer — keep it.

---

## 15. Future / v2 ideas

- **Fortune archive:** a page listing past days' fortunes (deterministic, so the archive is free to compute) — great for SEO long-tail and for people who missed a day.
- **"Fortune of the year":** an end-of-year recap card of the year's fortunes.
- **Personalized paid variant:** a one-off "fortune reading for your startup" that _does_ use an LLM (paid, off the free shared path) — ties to the founder consultation. Keep it strictly separate from the free daily so the shared guarantee is never compromised.
- **Email/Push subscription:** "get the daily fortune in your inbox at 9am" — the highest-intent daily-habit channel; needs a backend, so post-validation only.
- **Rare-cookie collection:** track which rare (gold) cookies a user has opened (localStorage) — a tiny collectathon to deepen the daily habit.
- **Themed weeks:** deterministic "fundraising week" / "burnout week" fortune sets keyed off `dailyNumber` ranges (same rule for everyone).
- **Bigger banks:** grow `FORTUNES` toward 80–100 over time, appending only.
