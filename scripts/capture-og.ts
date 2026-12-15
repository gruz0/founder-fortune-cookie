import { chromium } from 'playwright-core'

// Renders the 1200x630 Open Graph image from the running app.
const address = 'http://127.0.0.1:4173/'
const output = 'public/og-image.png'

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await fetch(address)
      if (response.ok) return
    } catch {
      // The development server is still starting.
    }
    await Bun.sleep(100)
  }
  throw new Error(`Founder Fortune Cookie did not start at ${address}`)
}

const server = Bun.spawn(['bunx', 'vite', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdout: 'ignore',
  stderr: 'inherit',
})

try {
  await waitForServer()
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'dark' })
  // Open a fixed day so the card is the same every time it is recreated.
  await page.addInitScript(() => {
    const fixed = new Date(2026, 5, 23, 12).getTime()
    const RealDate = Date
    class FixedDate extends RealDate {
      constructor(...args: ConstructorParameters<typeof Date>) {
        super(...(args.length ? args : [fixed]))
      }
      static now() {
        return fixed
      }
    }
    window.Date = FixedDate as DateConstructor
  })
  await page.goto(address, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Crack it' }).click()
  await page.getByText('On your side').waitFor()
  await page.addStyleTag({
    content: '*, *::before, *::after { animation: none !important; transition: none !important; }',
  })
  await page.screenshot({ path: output })
  await browser.close()
} finally {
  server.kill()
}
