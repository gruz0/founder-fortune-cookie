import { Check, Copy, Share2, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { trackEvent } from '../analytics'
import { type DailyFortune, fortuneForDate, localDateStr, nextStreak } from '../lib/fortunes'
import { APP_URL, CONSULTATION_URL } from '../lib/site'

// ── Acid Lime Brutalism palette (shared with Post or No) ──────
// Canvas: ink (set in App). Accent: acid lime. Warn / "unlucky" / rare-cookie pop: hot amber.
// Surfaces (cookie body + fortune slip): paper. Thick black borders, hard
// offset shadows, sharp corners, zero gradients.
const LIME = '#C6FF3A'
const AMBER = '#FF8A3D'
const PAPER = '#F5F3EA'

// Sharp corners are part of the look, so rounded-none lives on BORDER.
const BORDER = 'rounded-none border-[3px] border-black'
const SHADOW_LIME = 'shadow-[6px_6px_0_0_#C6FF3A]'
const SHADOW_AMBER = 'shadow-[6px_6px_0_0_#FF8A3D]'
const SHADOW_BLACK = 'shadow-[6px_6px_0_0_#000]'
// Tactile press: slam the element onto its shadow.
const PRESS = 'transition-all active:translate-x-[6px] active:translate-y-[6px] active:shadow-none'
// Hover lift: pop up-left and grow the hard black shadow.
const HOVER_LIFT = 'hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[10px_10px_0_0_#000]'
// Same lift, but grows the amber shadow (for the lime CRACK CTA, whose resting
// shadow is amber — keeps the color consistent through the hover).
const HOVER_LIFT_AMBER = 'hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[10px_10px_0_0_#FF8A3D]'
const SECONDARY_BTN = 'flex items-center gap-1.5 underline decoration-2 underline-offset-4 transition hover:opacity-60'

// localStorage keys. Guard every access — private mode / disabled storage must
// silently no-op, never throw (the user can just re-crack).
const LS_LAST_OPENED = 'ffc:lastOpenedNumber'
const LS_STREAK = 'ffc:streak'
const LS_STREAK_DATE = 'ffc:streakDate'

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

// Format the local YYYY-MM-DD as "MON DD, YYYY" without going through Date
// (Date.parse treats it as UTC and could shift the day for some timezones).
function formatStamp(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}, ${y}`
}

function readLastOpened(): number | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(LS_LAST_OPENED)
    return raw ? Number(raw) : null
  } catch {
    return null
  }
}

function writeLastOpened(n: number) {
  try {
    window.localStorage.setItem(LS_LAST_OPENED, String(n))
  } catch {
    /* storage disabled — accept the loss, the user can re-crack */
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// ── Streak (localStorage only, per-device by design) ─────────────────────────
function readStreak(): { streak: number; streakDate: string | null } {
  if (typeof window === 'undefined') return { streak: 0, streakDate: null }
  try {
    return {
      streak: Number(window.localStorage.getItem(LS_STREAK)) || 0,
      streakDate: window.localStorage.getItem(LS_STREAK_DATE),
    }
  } catch {
    return { streak: 0, streakDate: null }
  }
}

// Record today's crack and return the resulting streak length. The transition
// rule lives in fortunes.ts (nextStreak) so it can be unit-tested; this just
// reads/writes storage around it. Idempotent for the same local day.
function bumpStreak(todayStr: string): number {
  const { streak, streakDate } = readStreak()
  const next = nextStreak(streak, streakDate, todayStr)
  try {
    window.localStorage.setItem(LS_STREAK, String(next))
    window.localStorage.setItem(LS_STREAK_DATE, todayStr)
  } catch {
    /* storage disabled — streak simply won't persist; never throw */
  }
  return next
}

// ms until the next LOCAL midnight — the moment a fresh fortune unlocks.
function msUntilLocalMidnight(): number {
  const next = new Date()
  next.setHours(24, 0, 0, 0)
  return next.getTime() - Date.now()
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

type View = 'locked' | 'cracking' | 'revealed'

export function FortuneCookie() {
  // null = not resolved yet; the fortune is picked from the visitor's local date
  // right after mount.
  const [daily, setDaily] = useState<DailyFortune | null>(null)
  const [view, setView] = useState<View>('locked')
  const [alreadyOpened, setAlreadyOpened] = useState(false)
  const [countdown, setCountdown] = useState('')
  const [copied, setCopied] = useState(false)
  // Consecutive days this device has cracked a cookie. 0 = none yet today /
  // unknown. Shown on the card (and in the share text) from day 2 on.
  const [streak, setStreak] = useState(0)
  const crackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Resolve today's fortune on mount, and short-circuit to revealed if this
  // device already cracked today's cookie.
  const resolveToday = useCallback(() => {
    const today = fortuneForDate(localDateStr())
    setDaily(today)
    const opened = readLastOpened() === today.number
    setAlreadyOpened(opened)
    setView(opened ? 'revealed' : 'locked')
    // If already cracked today, the streak was bumped at crack time and already
    // includes today — just read it back for display. On a fresh locked day,
    // hold the streak hidden (0) until they actually crack.
    setStreak(opened ? readStreak().streak : 0)
  }, [])

  useEffect(() => {
    resolveToday()
  }, [resolveToday])

  // Live countdown to the next fortune; at rollover, re-resolve (fresh cookie).
  useEffect(() => {
    const tick = () => {
      const ms = msUntilLocalMidnight()
      setCountdown(formatCountdown(ms))
      if (ms <= 1000) {
        // New local day — recompute and reset to a fresh locked cookie.
        setCopied(false)
        resolveToday()
      }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [resolveToday])

  useEffect(() => {
    return () => {
      if (crackTimer.current) clearTimeout(crackTimer.current)
    }
  }, [])

  const crack = () => {
    if (!daily || view !== 'locked') return
    trackEvent('cookie_cracked')
    const finish = () => {
      writeLastOpened(daily.number)
      const s = bumpStreak(localDateStr())
      setStreak(s)
      setAlreadyOpened(false) // they just cracked it live this session
      setView('revealed')
    }
    // Reduced motion: skip the theater (finish() does a fast fade to reveal).
    if (prefersReducedMotion()) {
      finish()
      return
    }
    setView('cracking')
    crackTimer.current = setTimeout(finish, 1200)
  }

  // A streak ≥ 2 is the personal layer riding on top of the shared fortune —
  // it makes this sharer's card (and tweet) distinct from everyone else's.
  const streakPrefix = streak >= 2 ? `Day ${streak} 🔥 — ` : ''
  const shareText = daily ? `${streakPrefix}Today's founder fortune: "${daily.fortune}" 🥠 What did yours say?` : ''

  const shareApp = async () => {
    if (!daily) return
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Founder Fortune Cookie',
          text: shareText,
          url: APP_URL,
        })
        trackEvent('cookie_shared')
      } catch {
        /* user dismissed the share sheet — do nothing */
      }
      return
    }
    trackEvent('cookie_shared')
    window.open(
      `https://x.com/intent/post?text=${encodeURIComponent(`${shareText} 👉 ${APP_URL}`)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  const intentUrl = (base: 'x' | 'threads') => {
    const text = encodeURIComponent(`${shareText} 👉 ${APP_URL}`)
    return base === 'x' ? `https://x.com/intent/post?text=${text}` : `https://www.threads.net/intent/post?text=${text}`
  }

  const copyFortune = async () => {
    if (!daily) return
    try {
      await navigator.clipboard.writeText(`${shareText} 👉 ${APP_URL}`)
      setCopied(true)
      trackEvent('cookie_shared')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked — no-op */
    }
  }

  const rare = daily?.rare ?? false
  const cookieShadow = rare ? SHADOW_AMBER : SHADOW_LIME

  return (
    <div className="px-4 pt-14 pb-8 text-white">
      {/* Crack-animation keyframes — pure CSS, no JS animation loop. */}
      <style>{KEYFRAMES}</style>

      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1
            className="text-5xl font-black tracking-tighter uppercase sm:text-6xl"
            style={{ color: LIME, lineHeight: 0.9 }}
          >
            Founder Fortune Cookie
          </h1>
          <div className="mx-auto mt-4 h-2 w-44" style={{ backgroundColor: LIME }} />
          <p className="mx-auto mt-5 max-w-md text-sm font-medium tracking-wide text-white/70 uppercase">
            One fortune a day. Same one for everyone.
          </p>
        </div>

        {/* Fortune # / date stamp — present in every state so the screenshot is
            self-dating. Mono, like the Post or No confidence readout. */}
        {daily && (
          <div className="mb-6 text-center font-mono text-xs font-bold tracking-widest text-white/50 uppercase">
            Fortune #{daily.number} · {formatStamp(localDateStr())}
            {rare && (
              <span className="ml-2" style={{ color: AMBER }}>
                ✦ RARE
              </span>
            )}
          </div>
        )}

        {/* ── Locked / Cracking: the cookie ───────────────────────────────── */}
        {(view === 'locked' || view === 'cracking') && (
          <div className="flex flex-col items-center">
            <div
              className="relative my-4 flex items-center justify-center"
              style={{ width: 260, height: 180 }}
              aria-hidden
            >
              {/* Slip slides up out of the gap during the crack */}
              <div
                className={`absolute ${BORDER}`}
                style={{
                  width: 150,
                  height: 92,
                  backgroundColor: PAPER,
                  zIndex: 1,
                  transformOrigin: 'bottom center',
                  opacity: view === 'cracking' ? undefined : 0,
                  animation: view === 'cracking' ? 'ffc-slip 520ms ease-out 600ms both' : 'none',
                }}
              />
              {/* The cookie: two paper wedges meeting at a center pinch. On
                  crack, each half rotates + slides apart and fades. */}
              <CookieSvg rare={rare} animating={view === 'cracking'} />
              {/* Crumbs */}
              {view === 'cracking' &&
                CRUMBS.map((c, i) => (
                  <span
                    key={`${c.dx}:${c.dy}`}
                    className="absolute"
                    style={{
                      width: 10,
                      height: 10,
                      backgroundColor: i % 2 ? AMBER : PAPER,
                      border: '2px solid #000',
                      zIndex: 3,
                      ['--dx' as string]: `${c.dx}px`,
                      ['--dy' as string]: `${c.dy}px`,
                      animation: `ffc-crumb 420ms ease-out ${c.delay}ms both`,
                    }}
                  />
                ))}
            </div>

            {view === 'cracking' && (
              <p className="mt-2 animate-pulse text-sm font-black tracking-widest uppercase" style={{ color: LIME }}>
                The cookie knows…
              </p>
            )}

            {view === 'locked' && (
              <button
                type="button"
                onClick={crack}
                className={`mt-4 flex items-center justify-center gap-2 px-10 py-4 text-2xl font-black tracking-wide text-black uppercase ${BORDER} ${SHADOW_AMBER} ${HOVER_LIFT_AMBER} ${PRESS}`}
                style={{ backgroundColor: LIME }}
              >
                <Sparkles className="h-6 w-6" />
                Crack it
              </button>
            )}
          </div>
        )}

        {/* ── Revealed: the fortune slip ──────────────────────────────────── */}
        {view === 'revealed' && daily && (
          <div className="flex flex-col items-center">
            {alreadyOpened && (
              <div
                className={`mb-5 px-3 py-1 font-mono text-xs font-bold tracking-widest text-black uppercase ${BORDER}`}
                style={{ backgroundColor: PAPER }}
              >
                Already opened today
              </div>
            )}

            <div
              className={`w-full max-w-md p-7 text-black ${BORDER} ${cookieShadow}`}
              style={{
                backgroundColor: PAPER,
                transform: 'rotate(-1deg)',
                animation: 'ffc-fade 320ms ease-out both',
              }}
            >
              {/* Streak — the personal layer. Distinct per device, so it makes
                  this card the sharer's own. Hidden until day 2 (a "1-day
                  streak" isn't a streak). */}
              {streak >= 2 && (
                <div className="mb-4 flex justify-center">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-black tracking-wide whitespace-nowrap text-black uppercase ${BORDER}`}
                    style={{ backgroundColor: AMBER }}
                  >
                    🔥 {streak}-day streak
                  </span>
                </div>
              )}

              {/* The fortune — hero. Softer, larger, sentence case: reads like a
                  "real" fortune line, not a brutalist shout. */}
              <p className="text-center text-2xl leading-snug font-bold sm:text-[28px]">{daily.fortune}</p>

              {/* Today's reading. Each field is explicitly labeled so the card
                  makes sense to someone who has never seen the app: the chips
                  spell out the valence ("ON YOUR SIDE" / "AGAINST YOU") rather
                  than a bare "Lucky", and the advice gets its own "DO THIS
                  TODAY" label so it isn't mistaken for a second sentence of the
                  fortune. */}
              <div className="mt-7 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center">
                  <span
                    className="border-[3px] border-black px-2 py-0.5 text-xs font-black tracking-wide whitespace-nowrap text-black uppercase"
                    style={{ backgroundColor: LIME }}
                  >
                    On your side
                  </span>
                  <span className="text-sm font-bold">{daily.lucky}</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center">
                  <span
                    className="border-[3px] border-black px-2 py-0.5 text-xs font-black tracking-wide whitespace-nowrap text-black uppercase"
                    style={{ backgroundColor: AMBER }}
                  >
                    Against you
                  </span>
                  <span className="text-sm font-bold">{daily.unlucky}</span>
                </div>
              </div>

              {/* Advice — labeled so it reads as its own thing, not a trailing
                  fortune sentence. */}
              <div className="mt-6 border-t-[3px] border-dashed border-black/40 pt-5 text-center">
                <div className="font-mono text-[11px] font-bold tracking-widest uppercase" style={{ color: '#9a6a12' }}>
                  ▶ Do this today
                </div>
                <p className="mt-1.5 text-base font-semibold text-black/85">{daily.advice}</p>
              </div>

              <div className="mt-6 text-center font-mono text-[11px] font-bold tracking-widest text-black/55 uppercase">
                Founder Fortune Cookie · #{daily.number} · {formatStamp(localDateStr())}
              </div>
            </div>

            {/* Share row */}
            <div className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center">
              <ShareButton
                href={intentUrl('x')}
                label="Share on X"
                bg="#000"
                fg={LIME}
                onClick={() => trackEvent('cookie_shared')}
              />
              <ShareButton
                href={intentUrl('threads')}
                label="Share on Threads"
                bg={PAPER}
                fg="#000"
                onClick={() => trackEvent('cookie_shared')}
              />
            </div>

            <div className="mt-5 flex justify-center gap-6 text-sm font-black tracking-wide text-white uppercase">
              <button type="button" onClick={shareApp} className={SECONDARY_BTN}>
                <Share2 className="h-4 w-4" />
                Share this
              </button>
              <button type="button" onClick={copyFortune} className={SECONDARY_BTN}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy fortune'}
              </button>
            </div>
          </div>
        )}

        {/* Countdown — always visible, makes the return explicit. */}
        <div className="mt-12 text-center">
          <p className="text-xs font-bold tracking-widest text-white/40 uppercase">Next fortune in</p>
          <p className="mt-1 font-mono text-3xl font-black tracking-tight" style={{ color: LIME }}>
            {countdown || '00:00:00'}
          </p>
        </div>

        {/* Footer: disclaimer + soft CTA to the consultation service. */}
        <p className="mt-10 text-center text-xs font-bold tracking-widest text-white/40 uppercase">
          This is for fun, not actual advice. The cookie deals in vibes.{' '}
          <a
            href={CONSULTATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('cta_clicked')}
            className="underline decoration-2 underline-offset-2 transition hover:opacity-70"
            style={{ color: LIME }}
          >
            For an actual second opinion on your build, that&apos;s me
          </a>
        </p>
      </div>
    </div>
  )
}

// The CSS-drawn fortune cookie: two paper wedges (trapezoids) meeting at a
// center pinch, drawn as an SVG so the 3px black border is a crisp stroke and
// the hard brutalist shadow is a clean drop-shadow (lime, or amber when rare).
// Each half is its own <polygon> so it can rotate + slide apart on the crack.
function CookieSvg({ rare, animating }: { rare: boolean; animating: boolean }) {
  const shadowColor = rare ? AMBER : LIME
  // Left wedge: tall on the outer (left) edge, pinched toward center (x≈128).
  const left = '12,28 128,76 128,104 12,152'
  const right = '248,28 132,76 132,104 248,152'
  const halfStyle = (side: 'left' | 'right'): React.CSSProperties => ({
    transformBox: 'fill-box',
    transformOrigin: side === 'left' ? 'right center' : 'left center',
    animation: animating ? `ffc-crack-${side} 700ms ease-out both` : 'none',
  })
  return (
    <svg
      width={260}
      height={180}
      viewBox="0 0 260 180"
      aria-hidden
      style={{
        position: 'absolute',
        zIndex: 2,
        overflow: 'visible',
        filter: `drop-shadow(6px 6px 0 ${shadowColor})`,
      }}
    >
      <polygon
        points={left}
        fill={PAPER}
        stroke="#000"
        strokeWidth={3}
        strokeLinejoin="round"
        style={halfStyle('left')}
      />
      <polygon
        points={right}
        fill={PAPER}
        stroke="#000"
        strokeWidth={3}
        strokeLinejoin="round"
        style={halfStyle('right')}
      />
    </svg>
  )
}

function ShareButton({
  href,
  label,
  bg,
  fg,
  onClick,
}: {
  href: string
  label: string
  bg: string
  fg: string
  onClick?: () => void
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`flex items-center justify-center gap-2 px-6 py-3 text-base font-black tracking-wide uppercase ${BORDER} ${SHADOW_BLACK} ${PRESS} ${HOVER_LIFT}`}
      style={{ backgroundColor: bg, color: fg }}
    >
      <Share2 className="h-4 w-4" />
      {label}
    </a>
  )
}

// Staggered crumb particles for the crack. Cosmetic, per-render jitter is fine
// (NOT part of the deterministic fortune selection).
const CRUMBS = [
  { dx: -70, dy: -30, delay: 80 },
  { dx: 70, dy: -36, delay: 120 },
  { dx: -54, dy: 34, delay: 160 },
  { dx: 60, dy: 30, delay: 100 },
  { dx: -20, dy: -56, delay: 140 },
  { dx: 24, dy: 48, delay: 180 },
]

const KEYFRAMES = `
@keyframes ffc-crack-left {
  0% { transform: translateX(0) rotate(0deg); opacity: 1; }
  100% { transform: translateX(-46px) rotate(-9deg); opacity: 0; }
}
@keyframes ffc-crack-right {
  0% { transform: translateX(0) rotate(0deg); opacity: 1; }
  100% { transform: translateX(46px) rotate(9deg); opacity: 0; }
}
@keyframes ffc-slip {
  0% { transform: translateY(24px) scaleY(0); opacity: 0; }
  55% { opacity: 1; }
  100% { transform: translateY(-10px) scaleY(1); opacity: 1; }
}
@keyframes ffc-crumb {
  0% { transform: translate(0,0) scale(1); opacity: 1; }
  100% { transform: translate(var(--dx), var(--dy)) scale(0.4); opacity: 0; }
}
@keyframes ffc-fade {
  0% { opacity: 0; transform: rotate(-1deg) translateY(8px); }
  100% { opacity: 1; transform: rotate(-1deg) translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  [style*="ffc-crack"], [style*="ffc-slip"], [style*="ffc-crumb"] {
    animation: none !important;
  }
}
`
