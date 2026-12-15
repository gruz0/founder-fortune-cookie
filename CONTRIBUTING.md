# Contributing to Founder Fortune Cookie

Contributions should keep its central promise: one fortune a day, identical for everyone, running entirely in the browser with no backend and no AI.

## Prerequisites

- [Bun](https://bun.sh/) 1.4.2
- Google Chrome, only when regenerating the Open Graph image

## Local setup

```bash
bun install
bun run dev
```

## Project layout

| Path | Purpose |
| --- | --- |
| `src/lib/fortunes.ts` | The daily engine (a pure function of the date), the three content lists and the streak rule |
| `src/lib/fortunes.test.ts` | Determinism and append-only checks for the engine |
| `src/components/fortune-cookie.tsx` | The cookie, the crack animation, the fortune slip, sharing and the countdown |
| `src/App.tsx` | Page shell and footer |
| `src/lib/site.ts` | Author, repository and site links |
| `src/analytics.ts` | Umami loader and the three fixed events |
| `docs/PRD.md` | The original product spec |

## Project scripts

| Command | Purpose |
| --- | --- |
| `bun run build` | Type-check and create a production build |
| `bun run check` | Check formatting, lint rules, unused code, and dependencies |
| `bun run check:fix` | Apply safe Biome formatting and lint fixes |
| `bun run dev` | Start the Vite development server |
| `bun run test` | Run the test suite once |
| `bun run capture:og` | Recreate `public/og-image.png` (1200×630) from the running app |

## Favicons

`public/favicon.svg` is the source. The `.ico`, the PNG icons and `manifest.webmanifest` next to it are generated from it: do not edit them by hand. After changing the SVG, run this from the [`faviconka`](https://github.com/gruz0/faviconka) repo (a sibling of this one) and look at the result:

```bash
bun run faviconka <path to this repo>/public/favicon.svg --base '%BASE_URL%'
```

Without cloning it, the [browser version of Faviconka](https://gruz0.github.io/faviconka/?utm_source=founder-fortune-cookie&utm_medium=contributing) does the same: drop in the SVG, download the files and unpack them into `public/`.

## Before submitting a change

```bash
bun run check
bun run test
bun run build
```

Add or update tests when the engine changes. The fortune, metric and advice lists are append-only: never reorder or remove an entry. Keep dependencies pinned to exact versions and commit `bun.lock` when dependency resolution changes.

## Deployment

Pull requests targeting `master` run the quality checks in `.github/workflows/ci.yml`. Merges to `master` update the Release Please pull request. Merging it creates a version tag and GitHub release, then builds and deploys that exact release to GitHub Pages at `https://gruz0.github.io/founder-fortune-cookie/`.

Release Please uses Conventional Commit prefixes: `fix:` is a patch, `feat:` a minor, and `!` or a `BREAKING CHANGE:` footer a major release.

This repository needs its own `RELEASE_PLEASE_TOKEN` secret (a token created in the owner's GitHub profile), so that release pull requests trigger CI. The workflow falls back to `GITHUB_TOKEN` without it. A manual run can rebuild and redeploy an existing `vMAJOR.MINOR.PATCH` tag.
