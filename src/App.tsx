import { FortuneCookie } from './components/fortune-cookie'
import { AUTHOR_URL, REPOSITORY_URL, SAY42_URL } from './lib/site'

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F0A] text-white">
      <main className="flex-1">
        <FortuneCookie />
      </main>

      <footer className="px-4 pb-8 text-center text-xs font-bold tracking-widest text-white/40 uppercase">
        <p>
          Built by{' '}
          <a
            href={AUTHOR_URL}
            className="text-[#C6FF3A] underline decoration-2 underline-offset-2 transition hover:opacity-70"
          >
            Alexander Kadyrov
          </a>{' '}
          ·{' '}
          <a
            href={REPOSITORY_URL}
            className="text-[#C6FF3A] underline decoration-2 underline-offset-2 transition hover:opacity-70"
          >
            Source on GitHub
          </a>
        </p>
        <p className="mt-2">
          Also by Alexander:{' '}
          <a
            href={SAY42_URL}
            className="text-[#C6FF3A] underline decoration-2 underline-offset-2 transition hover:opacity-70"
          >
            Say42
          </a>
          , post on social media every day, even when your week gets busy.
        </p>
      </footer>
    </div>
  )
}
