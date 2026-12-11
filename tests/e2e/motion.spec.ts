import { expect, test } from '@playwright/test'

// D-194: the five prototype motions run on the public site, and visitors
// who ask for reduced motion get none of them.
test.describe('motion on', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('spines, swatches, toast and scrolling move', async ({ page }) => {
    await page.goto('/zh')
    const spine = page.locator('.site-spine').nth(1)
    expect(
      await spine.evaluate((element) => getComputedStyle(element).transition),
    ).toContain('transform 0.2s')
    await spine.click()
    await expect(spine).toHaveAttribute('aria-pressed', 'true')
    await expect
      .poll(() =>
        spine.evaluate((element) => getComputedStyle(element).transform),
      )
      .toBe('matrix(1, 0, 0, 1, 0, -12)')
    const swatch = page.getByRole('button', { name: '复古像素 OS' })
    await swatch.hover()
    await expect
      .poll(() =>
        swatch.evaluate((element) => getComputedStyle(element).transform),
      )
      .toMatch(/^matrix\(1\.18/)
    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      ),
    ).toBe('smooth')
    await page.getByRole('button', { name: 'Email', exact: true }).click()
    const toast = page.locator('.site-toast span')
    await expect(toast).toHaveAttribute('data-visible', 'true')
    expect(
      await toast.evaluate((element) => getComputedStyle(element).transition),
    ).toContain('opacity 0.2s')
  })
})

test('reduced motion keeps states but drops every transition', async ({
  page,
}) => {
  await page.goto('/zh')
  const spine = page.locator('.site-spine').nth(1)
  await spine.click()
  expect(
    await spine.evaluate((element) => getComputedStyle(element).transform),
  ).toBe('matrix(1, 0, 0, 1, 0, -12)')
  for (const selector of ['.site-spine', '.site-swatch'])
    expect(
      await page
        .locator(selector)
        .first()
        .evaluate((element) => getComputedStyle(element).transitionDuration),
    ).toBe('0s')
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe('auto')
})
