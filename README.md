# Founder Fortune Cookie

One startup fortune a day, and everyone gets the same one. Crack the cookie for a deadpan founder fortune, a lucky and an unlucky metric, and one line of advice. A new fortune unlocks every morning.

[Open Founder Fortune Cookie](https://gruz0.github.io/founder-fortune-cookie/) · [Connect with Alexander Kadyrov](https://www.linkedin.com/in/alexanderkadyrov/) · [View the source](https://github.com/gruz0/founder-fortune-cookie)

![Founder Fortune Cookie showing a cracked cookie with the day's fortune on a paper slip](public/og-image.png)

## Why it exists

Founders read meaning into a single signup spike. A fortune cookie is the affectionate way to poke at that. The point is that the fortune is shared: when everyone gets the same one, there is something to screenshot and reply to.

## How it works

- The fortune is a pure function of your local date: no randomness, no backend, no AI. Everyone with the same date sees the same fortune, and it rolls over at local midnight.
- Each day mixes one fortune, one lucky/unlucky metric pair and one line of advice from three fixed lists.
- You cannot re-roll. Once you have cracked today's cookie, it stays open until the countdown reaches zero.
- A streak badge appears from the second consecutive day.
- Every 13th fortune is a rare one, with an amber shadow.
- "Share on X" and "Share on Threads" open the platform's own compose window with the fortune filled in. Nothing is posted for you.

It is for fun, not advice. The cookie deals in vibes.

## Data and privacy

Everything runs in the browser. There is no backend, no account and no database. The number of the last fortune you opened and your streak are kept in your browser's `localStorage` on your device only, and they are not sent anywhere.

The app uses cookie-free Umami analytics on its production host for page visits and three fixed events (cookie cracked, fortune shared, consultation link clicked). The events carry no fortune, streak or other details.

## Adding fortunes

The lists in `src/lib/fortunes.ts` are append-only. Reordering or removing an entry changes the fortune every past and future date maps to, and `src/lib/fortunes.test.ts` is there to catch accidents.

## Run locally

```bash
bun install
bun run dev
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for project scripts, checks and deployment notes. The original product spec is in [docs/PRD.md](docs/PRD.md).

## About the author

I'm [Alexander Kadyrov](https://alexkadyrov.com/), a founding engineer based in Dubai with 20+ years of shipping software. I take a product from the first user conversation to production, without a manager. Founder Fortune Cookie is one of the small experiments I build for fun.

**I'm open to founding engineer roles.** I'm looking for an early startup with a problem worth solving, where I own a part of the product end to end. If that's you, [email me](mailto:hi@alexkadyrov.com?subject=Founding%20engineer%20role) or message me on [LinkedIn](https://www.linkedin.com/in/alexanderkadyrov/). In the meantime I take on short projects; for an actual second opinion on your build, [book a founder consultation](https://alexkadyrov.com/services/founder-consultation).

I'm also building [Say42](https://say42.com/?utm_source=founder-fortune-cookie&utm_medium=readme), which helps you post on social media every day, even when your week gets busy.
