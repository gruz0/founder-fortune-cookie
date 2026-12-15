// Founder Fortune Cookie — deterministic daily engine + content banks.
// No React, no DOM: a pure function of the date. Imported by the component (the
// UI) and fortunes.test.ts (the regression test), so the shared-daily guarantee
// is tested against the exact code the page runs.
//
// The whole product is "everyone gets the same fortune today". That only holds
// if selection is pure(date) — never Math.random()/Date.now(). See pickIndex.

// ───────────────────────── seed primitives ─────────────────────────
// FNV-1a 32-bit — the same hash the Ramen Profitable Daily Challenge uses.
export function hashString(str: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// Fortune #1 = launch day. dateStr below is the player's LOCAL date as
// YYYY-MM-DD (Wordle-style: the fortune rolls over at local midnight, matching
// the Ramen Daily Challenge and the "fresh fortune every morning" ritual).
export const EPOCH = '2026-06-23'

// Both EPOCH and dateStr are 'YYYY-MM-DD', so both parse as UTC midnight and
// the subtraction is timezone-consistent. Never mix this with a local Date.
export function dailyNumber(dateStr: string): number {
  return Math.floor((Date.parse(dateStr) - Date.parse(EPOCH)) / 86_400_000) + 1
}

// The user's LOCAL calendar date as YYYY-MM-DD. Must be called client-side
// only, after mount, never at module load.
export function localDateStr(d = new Date()): string {
  const y = d.getFullYear()
  const m = d.getMonth() + 1
  const day = d.getDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// One deterministic pick per channel per day. hash(date:channel) % len is
// exact, dependency-free and trivially testable — mulberry32 is only needed for
// a *stream* of rolls (as Ramen consumes inside a run), which we don't have.
// Three independent channels off the same date let the banks mix-and-match day
// to day instead of moving in lockstep.
export function pickIndex(dateStr: string, channel: string, len: number): number {
  return hashString(`${dateStr}:${channel}`) % len
}

// Every 13th fortune is a cosmetic "gold cookie" — same rule for everyone, so
// the collectible holds across the community. Purely visual (v1.1).
export function isRareNumber(n: number): boolean {
  return n % 13 === 0
}

// ───────────────────────── streak (per-device) ─────────────────────────
// The local calendar day before `dateStr` (YYYY-MM-DD), as YYYY-MM-DD. Both
// parse/format go through UTC (like dailyNumber), so subtracting one day is
// calendar-correct regardless of the viewer's timezone.
export function prevDateStr(dateStr: string): string {
  const d = new Date(Date.parse(dateStr) - 86_400_000)
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// Pure streak transition: given the stored streak + the day it was last
// recorded, what is the streak after cracking on `todayStr`?
//   • same day      → unchanged (re-cracking today never re-increments)
//   • yesterday     → +1 (the streak continues)
//   • gap / unknown → 1 (reset)
export function nextStreak(prevStreak: number, prevDate: string | null, todayStr: string): number {
  if (prevDate === todayStr) return prevStreak || 1
  if (prevDate === prevDateStr(todayStr)) return prevStreak + 1
  return 1
}

export interface DailyFortune {
  number: number
  fortune: string
  lucky: string
  unlucky: string
  advice: string
  rare: boolean
}

// The single source of truth the UI renders. Pure(dateStr).
export function fortuneForDate(dateStr: string): DailyFortune {
  const metric = METRICS[pickIndex(dateStr, 'metric', METRICS.length)]
  return {
    number: dailyNumber(dateStr),
    fortune: FORTUNES[pickIndex(dateStr, 'fortune', FORTUNES.length)],
    lucky: metric.lucky,
    unlucky: metric.unlucky,
    advice: ADVICE[pickIndex(dateStr, 'advice', ADVICE.length)],
    rare: isRareNumber(dailyNumber(dateStr)),
  }
}

// ───────────────────────── content banks ─────────────────────────
// IMPORTANT: these banks are APPEND-ONLY once live. Appending is safe;
// reordering or removing an entry changes everyone's past *and* future
// fortunes (pickIndex is positional), breaking the shared-daily guarantee and
// the determinism test's known-date assertions. Add to the end, never splice.

export const FORTUNES: string[] = [
  'A great pivot is just a mistake you got to before your investors did.',
  "The feature you're avoiding is the one your users actually want.",
  "Today is a good day to delete code. And one cofounder's bad idea.",
  'Your runway is longer than your anxiety believes and shorter than your roadmap pretends.',
  'Someone will tell you "this won\'t scale." Build it anyway. Scaling is a luxury problem.',
  'The customer who complains the loudest is writing your roadmap for free.',
  'Ship the embarrassing version. The polished version ships never.',
  'A "quick call" is never quick and rarely a call about anything quick.',
  "Your competitor's launch tweet is not your obituary.",
  'Talk to one user today. It will hurt. Do it anyway.',
  'The dashboard you refresh hourly has nothing new to tell you.',
  'Charge more. Yes, more than that.',
  'The roadmap is fiction. The changelog is history. Live in the changelog.',
  "Your best growth channel is the one you're too lazy to do consistently.",
  'Perfect onboarding for a product nobody wants is a beautifully wrapped empty box.',
  'The investor who "loves the space" will pass in 9 business days.',
  'Done is a feature. Ship it.',
  'Today the universe grants you one (1) guilt-free day off. Use it or lose it.',
  "The bug you can't reproduce is real and it hates you specifically.",
  'Your landing page has too many words and not enough nerve.',
  'Founders who journal their burn sleep better. Founders who ignore it sleep less, then not at all.',
  "The cofounder conversation you're dreading gets harder every week you delay it.",
  "Raise less than you think you need and you'll build more than you thought you could.",
  'The meeting could have been a Loom. The Loom could have been a sentence.',
  'Your "10x engineer" is one well-rested normal engineer.',
  "Retention is the only growth that doesn't leak.",
  "The TODO you've moved to tomorrow 14 times is not getting done. Delete it or do it.",
  'A waitlist is not validation. A second payment is.',
  "The market doesn't care about your tech stack. Your users care less.",
  'Build the boring thing that works before the clever thing that demos.',
  "Today, reply to the user email you've been avoiding. They're nicer than your imagination.",
  'Your North Star metric is fine. Your obsession with it at 2am is not.',
  'The pitch that needs 40 slides needs a different pitch.',
  'Momentum is a vitamin you take daily, not a painkiller you take at the end.',
  'The integration nobody asked for will become the demo everybody remembers.',
  'You will overestimate week one and underestimate year one.',
  'The "overnight success" you envy spent four years being ignored. So can you.',
  'Cut the feature. Keep the promise.',
  'Your churned users left a trail. Read it before you build anything new.',
  'Two reluctant yeses are worth more than fifty polite maybes.',
  'The thing you call "technical debt" your users call "it crashes."',
  'Today: archive a Slack channel, close a tab, end a meeting early. Reclaim your brain.',
  'A demo that works once is a magic trick. A demo that works thrice is a product.',
  'The advisor with the most opinions has the least skin in your game.',
  'Your pricing page is a confidence test. Stop apologizing in the copy.',
  'Stop benchmarking against the version of competitors they post about.',
  "The standup that takes 40 minutes is not a standup. It's grief.",
  'Founders ship. The rest research shipping.',
  'You don\'t have a marketing problem. You have a "nobody understands the first sentence" problem.',
  'Some days the win is that nothing broke. Take the win.',
  'The user who emails at midnight is your most valuable focus group.',
  "Kill the project that's only alive because you're embarrassed to kill it.",
  "The fundraise you're delaying isn't getting easier; the metrics are getting staler.",
  'One clear sentence beats one clever paragraph. Rewrite the headline.',
  'Your gut is data too — just the most overfit model you own.',
  'The feature flag you added "temporarily" turns one year old today. Pour one out.',
  "Build for the ten people who'd cry if you shut down, not the thousand who'd shrug.",
  "Today's distraction is tomorrow's \"why didn't we ship that.\"",
  "The competitor copying you is doing your validation for free. Send a thank-you card. Don't.",
  'You are closer than it feels and further than the slide deck claims. Keep going.',
  'The "just one more feature before launch" is the launch\'s natural predator.',
  'Answer support yourself this week. The roadmap will write itself by Friday.',
  "A cofounder's silence in the all-hands is louder than their words in the 1:1.",
  "The metric that's up and to the right is the one you forgot to instrument honestly.",
  'Touch grass. The servers will alert you if it matters.',
]

export interface MetricPair {
  lucky: string
  unlucky: string
}

export const METRICS: MetricPair[] = [
  { lucky: 'DAU', unlucky: 'burn rate' },
  { lucky: 'a reply from a cold email', unlucky: 'your CAC' },
  { lucky: 'week-4 retention', unlucky: 'vanity signups' },
  { lucky: 'a second payment', unlucky: 'a refund request' },
  { lucky: 'NPS from a power user', unlucky: 'a Trustpilot review' },
  { lucky: 'organic search traffic', unlucky: 'that one churned whale' },
  { lucky: 'time-to-first-value', unlucky: 'time-in-meetings' },
  { lucky: 'a warm intro', unlucky: 'a "let\'s circle back"' },
  { lucky: 'gross margin', unlucky: 'AWS at 3am' },
  { lucky: 'a user who tweets unprompted', unlucky: 'an investor who lurks' },
  { lucky: 'activation rate', unlucky: 'bounce rate on pricing' },
  {
    lucky: "a feature request that's already built",
    unlucky: "a feature request that's a roadmap",
  },
  { lucky: 'MRR', unlucky: 'MRR you forgot is annual' },
  { lucky: 'a clean deploy', unlucky: 'a Friday deploy' },
  {
    lucky: 'a user calling it "obvious"',
    unlucky: 'a user calling it "interesting"',
  },
  { lucky: 'referral coefficient', unlucky: 'unsubscribe rate' },
  { lucky: 'a quiet on-call shift', unlucky: 'a PagerDuty at dinner' },
  { lucky: 'a closed-won', unlucky: 'a "we went with a spreadsheet"' },
  { lucky: 'payback period under a year', unlucky: 'a board deck due Monday' },
  {
    lucky: 'a usage spike you can explain',
    unlucky: "a usage spike you can't",
  },
  {
    lucky: 'a testimonial with a real name',
    unlucky: "a logo you can't name-drop yet",
  },
  {
    lucky: 'low support volume',
    unlucky: "low support volume because nobody's using it",
  },
  { lucky: 'a renewal', unlucky: 'a "pausing for now"' },
  { lucky: 'a fast no', unlucky: 'a slow maybe' },
  { lucky: 'cash in the bank', unlucky: 'cash in the pipeline' },
  { lucky: 'an honest cofounder', unlucky: 'an honest calendar' },
  {
    lucky: 'code coverage on the path that matters',
    unlucky: 'coverage theater everywhere else',
  },
]

export const ADVICE: string[] = [
  'Ship one thing before noon.',
  "Email a user. Don't pitch. Just ask.",
  'Raise your prices by lunch.',
  'Close one tab. Then ten.',
  'Write the changelog entry first; let it boss the work.',
  'Say no to one "quick call" today.',
  'Delete the feature you keep defending.',
  'Read your last 3 churn replies, then stop.',
  'Touch the scariest part of the codebase for 25 minutes.',
  "Reply to the angry user. They're a gift.",
  'Cut your landing page copy in half.',
  'Take the afternoon. Seriously.',
  'Demo to a stranger before you demo to the board.',
  'Pick the boring solution today.',
  "Tell your cofounder the thing you've been not telling them.",
  'Instrument one honest metric. Ignore the rest.',
  'End a meeting ten minutes early. Bank the time.',
  'Write the scary email. Send it before you reread it twice.',
  'Do the unscalable thing once more.',
  'Ship the embarrassing version. Tonight.',
  'Talk to the user who almost left.',
  'Charge the next customer 20% more and see what happens.',
]
