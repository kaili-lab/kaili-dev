import { expect, test } from '@playwright/test'

// D-195 on the seeded site: boundary-example (zh + en) and zh-only-example
// (zh) were published with the project kaili-v2.

test('build log: several posts open the filtered list, one opens the post', async ({
  page,
}) => {
  await page.goto('/zh/projects')
  const card = page.locator('.site-proj-large').filter({
    has: page.getByRole('heading', { name: '个人站 v2 多主题引擎' }),
  })
  await expect(card).toContainText('软件 · 迭代中')
  // Placeholder projects have no links yet (F1).
  await expect(card.locator('.site-proj-meta a')).toHaveCount(0)
  await card.getByRole('link', { name: '阅读建造日志 (2) →' }).click()
  await expect(page).toHaveURL('/zh/writing?project=kaili-v2')
  await expect(page.locator('.site-writing-list h3')).toHaveText([
    '把边界写清楚',
    '只有中文的文章',
  ])
  // The chip removes the project condition.
  await page.getByRole('link', { name: '项目：个人站 v2 多主题引擎 ×' }).click()
  await expect(page).toHaveURL('/zh/writing')

  await page.goto('/en/projects')
  await expect(
    page.getByRole('link', { name: 'Read build log (1) →' }),
  ).toHaveAttribute('href', '/en/writing/boundary-example')
  await expect(page.getByText('No build log yet')).toHaveCount(5)
})

test('an unknown project in the list address is dropped with one redirect', async ({
  request,
}) => {
  const response = await request.get(
    '/zh/writing?project=nope&tag=typescript',
    {
      maxRedirects: 0,
    },
  )
  expect(response.status()).toBe(302)
  expect(response.headers().location).toBe('/zh/writing?tag=typescript')
})

test('an article published with a project ends with its card', async ({
  page,
}) => {
  await page.goto('/zh/writing/boundary-example')
  const card = page.locator('.site-article-project')
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('所属作品')
  await expect(card).toContainText('个人站 v2 多主题引擎')
  await expect(card.getByRole('link')).toHaveAttribute('href', '/zh/projects')
  await page.goto('/en/writing/en-only-example')
  await expect(page.locator('.site-article-project')).toHaveCount(0)
})

test('category buttons show counts that stay out of their names', async ({
  page,
}) => {
  await page.goto('/zh/writing')
  const engineering = page.getByRole('link', { name: '工程', exact: true })
  await expect(engineering).toHaveText('工程 (2)')
  await expect(
    page.getByRole('link', { name: '全部', exact: true }),
  ).toHaveText('全部 (2)')
})
