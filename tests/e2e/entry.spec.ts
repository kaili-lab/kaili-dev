import { expect, test, type Page } from '@playwright/test'

// D-190: three public themes on <html data-site-theme>; moss is the default.
const themes = ['moss', 'bauhaus', 'retro'] as const
type Theme = (typeof themes)[number]
const themeLabels: Record<'zh' | 'en', Record<Theme, string>> = {
  zh: { moss: '抹茶陶土', bauhaus: '瑞士包豪斯', retro: '复古像素 OS' },
  en: { moss: 'Moss & Clay', bauhaus: 'Swiss Bauhaus', retro: 'Retro OS' },
}
const backgrounds: Record<Theme, string> = {
  moss: 'rgb(236, 238, 233)',
  bauhaus: 'rgb(255, 255, 255)',
  retro: 'rgb(228, 226, 219)',
}
// D-191: each theme has a dark variant, chosen by the shared light / dark /
// auto preference (D-116) on <html data-theme>.
const darkBackgrounds: Record<Theme, string> = {
  moss: 'rgb(20, 26, 22)',
  bauhaus: 'rgb(10, 10, 10)',
  retro: 'rgb(21, 22, 27)',
}

async function pageBackground(page: Page) {
  return page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  )
}

for (const language of ['zh', 'en'] as const) {
  const title =
    language === 'zh' ? 'Kai Li · 写作与思考' : 'Kai Li · Writing and thinking'
  const swatch = (page: Page, theme: Theme) =>
    page.getByRole('button', {
      name: themeLabels[language][theme],
      exact: true,
    })

  for (const width of [1440, 820, 390]) {
    for (const theme of themes) {
      test(`entry ${language} ${width} ${theme}`, async ({
        page,
      }, testInfo) => {
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text())
        })
        await page.addInitScript((stored) => {
          if (stored === 'moss') localStorage.removeItem('kaili_theme')
          else localStorage.setItem('kaili_theme', stored)
        }, theme)
        await page.setViewportSize({ width, height: 900 })
        const response = await page.goto(`/${language}`)
        expect(response?.status()).toBe(200)
        await expect(page).toHaveURL(new RegExp(`/${language}$`))
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          'Kai Li',
        )
        await expect(page).toHaveTitle(title)
        await expect(page.locator('html')).toHaveAttribute(
          'data-site-theme',
          theme,
        )
        expect(await pageBackground(page)).toBe(backgrounds[theme])
        await page.evaluate(() => document.fonts.ready)
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
        ).toBe(true)
        expect(errors).toEqual([])
        await page.screenshot({
          path: testInfo.outputPath(`entry-${language}-${width}-${theme}.png`),
          fullPage: true,
        })
      })
    }
  }

  for (const scenario of [
    { theme: null, mode: null, system: 'light', expected: 'moss', dark: false },
    {
      theme: 'bauhaus',
      mode: null,
      system: 'dark',
      expected: 'bauhaus',
      dark: true,
    },
    {
      theme: 'retro',
      mode: 'dark',
      system: 'light',
      expected: 'retro',
      dark: true,
    },
    {
      theme: 'retro',
      mode: 'light',
      system: 'dark',
      expected: 'retro',
      dark: false,
    },
  ] as const) {
    const name = `${scenario.theme ?? 'moss'} ${scenario.mode ?? 'auto'} system-${scenario.system}`
    test(`theme ${language} before hydration: ${name}`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ colorScheme: scenario.system })
      await page.addInitScript(
        ({ theme, mode }) => {
          if (theme) localStorage.setItem('kaili_theme', theme)
          else localStorage.removeItem('kaili_theme')
          if (mode) localStorage.setItem('kaili-theme', mode)
          else localStorage.removeItem('kaili-theme')
        },
        { theme: scenario.theme, mode: scenario.mode },
      )
      // Hold every external script: the server HTML must choose the theme by itself.
      await page.route('**/*', (route) =>
        route.request().resourceType() === 'script'
          ? route.abort()
          : route.continue(),
      )
      const response = await page.goto(`/${language}`)
      const html = await response!.text()
      for (const marker of ['dataset.siteTheme', 'root.dataset.theme']) {
        const position = html.indexOf(marker)
        expect(position, marker).toBeGreaterThan(-1)
        expect(position, marker).toBeLessThan(html.indexOf('rel="stylesheet"'))
      }
      await expect(page.locator('html')).toHaveAttribute(
        'data-site-theme',
        scenario.expected,
      )
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        scenario.dark ? 'dark' : 'light',
      )
      expect(await pageBackground(page)).toBe(
        (scenario.dark ? darkBackgrounds : backgrounds)[scenario.expected],
      )
      await page.screenshot({
        path: testInfo.outputPath(
          `before-hydration-${language}-${name.replaceAll(' ', '-')}.png`,
        ),
      })
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute(
        'data-site-theme',
        scenario.expected,
      )
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true)
    })
  }

  test(`light / dark / auto ${language} persists with every theme`, async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.emulateMedia({ colorScheme: 'light' })
    const modeButton = (mode: 'light' | 'dark' | 'auto') =>
      page
        .getByRole('group', {
          name: language === 'zh' ? '明暗模式' : 'Colour mode',
        })
        .getByRole('button', {
          name:
            language === 'zh'
              ? { light: '浅', dark: '深', auto: '自动' }[mode]
              : { light: 'Light', dark: 'Dark', auto: 'Auto' }[mode],
          exact: true,
        })
    await page.goto(`/${language}`)
    await expect(modeButton('auto')).toHaveAttribute('aria-pressed', 'true')
    await modeButton('dark').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(modeButton('dark')).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => localStorage.getItem('kaili-theme'))).toBe(
      'dark',
    )
    for (const theme of themes) {
      await swatch(page, theme).click()
      await expect.poll(() => pageBackground(page)).toBe(darkBackgrounds[theme])
    }
    await page
      .getByRole('link', {
        name: language === 'zh' ? '文章' : 'Writing',
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(new RegExp(`/${language}/writing$`))
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(modeButton('dark')).toHaveAttribute('aria-pressed', 'true')
    await modeButton('light').click()
    await expect.poll(() => pageBackground(page)).toBe(backgrounds.retro)
    await modeButton('auto').click()
    expect(
      await page.evaluate(() => localStorage.getItem('kaili-theme')),
    ).toBeNull()
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(await pageBackground(page)).toBe(darkBackgrounds.retro)
    expect(errors).toEqual([])
  })

  test(`manual theme ${language} persists and moss clears the preference`, async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.goto(`/${language}`)
    await expect(swatch(page, 'moss')).toHaveAttribute('aria-pressed', 'true')
    await swatch(page, 'bauhaus').click()
    await expect(page.locator('html')).toHaveAttribute(
      'data-site-theme',
      'bauhaus',
    )
    await expect(swatch(page, 'bauhaus')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(await page.evaluate(() => localStorage.getItem('kaili_theme'))).toBe(
      'bauhaus',
    )
    expect(await pageBackground(page)).toBe(backgrounds.bauhaus)
    await page.reload()
    await expect(swatch(page, 'bauhaus')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await swatch(page, 'retro').click()
    await page
      .getByRole('link', {
        name: language === 'zh' ? '作品' : 'Projects',
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(new RegExp(`/${language}/projects$`))
    await expect(page.locator('html')).toHaveAttribute(
      'data-site-theme',
      'retro',
    )
    await swatch(page, 'moss').click()
    expect(
      await page.evaluate(() => localStorage.getItem('kaili_theme')),
    ).toBeNull()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute(
      'data-site-theme',
      'moss',
    )
    expect(errors).toEqual([])
  })

  test(`theme ${language} remains usable when local storage is unavailable`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Unavailable', 'SecurityError')
        },
      })
    })
    await page.goto(`/${language}`)
    await expect(page.locator('html')).toHaveAttribute(
      'data-site-theme',
      'moss',
    )
    await swatch(page, 'retro').click()
    await expect(page.locator('html')).toHaveAttribute(
      'data-site-theme',
      'retro',
    )
  })
}
