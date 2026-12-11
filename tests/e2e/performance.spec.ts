import { expect, test } from '@playwright/test'

// D-152: the @font-face list must not block first paint.
test.describe('T3.5 first-screen weight', () => {
  for (const language of ['zh', 'en']) {
    test(`/${language} keeps fonts off the critical path`, async ({
      page,
      request,
    }) => {
      const html = await (await request.get(`/${language}`)).text()
      const blocking = [
        ...html
          .replace(/<noscript>.*?<\/noscript>/gs, '')
          .matchAll(/<link rel="stylesheet" href="([^"]+)"\/>/g),
      ].map((match) => match[1]!)
      expect(blocking).toHaveLength(1)
      const main = await request.get(blocking[0]!)
      const css = await main.text()
      expect(css).not.toContain('@font-face')
      expect(css.length).toBeLessThan(60_000)
      // The font sheet is injected by a script that runs after the main
      // stylesheet has loaded, so it is not in the HTML at all.
      expect(html).not.toMatch(/<link[^>]+id="k2-fonts"/)
      expect(html).toContain("l.id='k2-fonts'")
      expect(html).toMatch(
        /<noscript><link rel="stylesheet" href="[^"]+"\/><\/noscript>/,
      )

      await page.goto(`/${language}`)
      await expect(page.locator('#k2-fonts')).toHaveAttribute('media', 'all')
      expect(await page.evaluate(() => document.fonts.size)).toBeGreaterThan(
        100,
      )

      // D-190: the public pages show no project screenshots any more.
      await expect(page.locator('main img')).toHaveCount(0)
    })
  }
})
