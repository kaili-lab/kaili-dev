import { expect, test, type Page } from '@playwright/test'

import { open, reset } from './helpers'

// D-195: projects, axioms and About are edited in the admin; saving is live.
// Seed: six projects (site-seed.json); boundary-example (zh + en) and
// zh-only-example (zh) are published with the project kaili-v2.

test.beforeEach(async ({ request, page }) => {
  await reset(request, 'default', page)
})

const rows = (page: Page) => page.locator('.ad-list-scroll tbody tr')
const status = (page: Page) => page.locator('.ad-feedback.ad-ok')
const alert = (page: Page) => page.locator('.ad-feedback.ad-error')

test('projects: list, create with checks, reorder, and delete only unlinked ones', async ({
  page,
}) => {
  await open(page, '/admin/projects')
  await expect(page.locator('.ad-nav a[aria-current="page"]')).toHaveText(
    '作品',
  )
  await expect(rows(page)).toHaveCount(6)
  const linked = rows(page).filter({ hasText: '个人站 v2 多主题引擎' })
  await expect(linked.locator('td[data-label="关联文章"]')).toHaveText('2')
  await expect(linked.locator('td[data-label="网址"]')).toHaveText('未填')

  // A linked project is refused, with the reason.
  await linked.getByRole('button', { name: /删除/ }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '删除' })
    .click()
  await expect(alert(page)).toHaveText(
    /^有 2 篇文章关联这个作品（含已发布、已撤下的版本），不能删除。/,
  )
  await expect(rows(page)).toHaveCount(6)

  await page.getByRole('link', { name: '新建作品' }).click()
  await page.locator('.ad-root[data-hydrated]').waitFor()
  await page.getByLabel('编号（必填，建好后不能改）').fill('Bad Id')
  await page.getByLabel('网址（可空）').fill('http://example.com')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.locator('#field-id + small + small')).toHaveText(
    '编号只能用小写字母、数字和连字符（1–80 个字符，不以连字符开头或结尾）',
  )
  await expect(
    page.locator('.ad-field-error', {
      hasText: '网址要以 https:// 开头，或者留空',
    }),
  ).toBeVisible()
  await expect(
    page.locator('.ad-field-error', { hasText: '请填写中文名称' }),
  ).toBeVisible()
  await expect(
    page.locator('.ad-field-error', { hasText: '请填写英文一句话' }),
  ).toBeVisible()

  await page.getByLabel('编号（必填，建好后不能改）').fill('new-tool')
  await page.getByLabel('类型').selectOption('hardware')
  await page.getByLabel('网址（可空）').fill('https://tool.example.com')
  const zh = page.locator('fieldset', { hasText: '中文' })
  const en = page.locator('fieldset', { hasText: 'English' })
  await zh.getByLabel('名称（必填）').fill('新工具')
  await zh.getByLabel('一句话（必填）').fill('一句话介绍。')
  await en.getByLabel('名称（必填）').fill('New tool')
  await en.getByLabel('一句话（必填）').fill('One line.')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/projects\/new-tool$/)
  await expect(page.getByLabel('编号（必填，建好后不能改）')).toHaveAttribute(
    'readonly',
    '',
  )

  // Live on the public site at once, last in order.
  await page.goto('/zh/projects')
  const card = page.locator('.site-proj-large').last()
  await expect(card).toContainText('硬件')
  await expect(card).toContainText('新工具')
  await expect(card).toContainText('tool.example.com ↗')
  await expect(card).toContainText('暂无建造日志')

  // Move it up one place; the public order follows.
  await open(page, '/admin/projects')
  await rows(page)
    .filter({ hasText: '新工具' })
    .getByRole('button', { name: '上移「新工具」' })
    .click()
  await expect(rows(page).nth(5)).toContainText('新工具')
  await page.goto('/zh/projects')
  await expect(page.locator('.site-proj-large').nth(5)).toContainText('新工具')

  // An unlinked project deletes after confirmation.
  await open(page, '/admin/projects')
  await rows(page)
    .filter({ hasText: '新工具' })
    .getByRole('button', { name: '删除「新工具」' })
    .click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '删除' })
    .click()
  await expect(status(page)).toHaveText('已删除，网站已更新')
  await expect(rows(page)).toHaveCount(6)
})

test('site text: axioms and About save together and show at once', async ({
  page,
}) => {
  await open(page, '/admin/site')
  const first = page.locator('.ad-site-item').first()
  await first.getByLabel('中文信条（必填）').fill('新的第一条信条。')
  await first.getByLabel('English信条（必填）').fill('A new first axiom.')
  await page.getByLabel('中文标题（必填）').fill('关于 Kai')
  await page
    .getByLabel('中文正文（空一行分段，可空）')
    .fill('第一段。\n\n第二段。')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(status(page)).toHaveText('已保存，网站已更新')

  await page.goto('/zh')
  await expect(page.getByText('新的第一条信条。')).toBeVisible()
  await page.goto('/en')
  await expect(page.getByText('A new first axiom.')).toBeVisible()
  await page.goto('/zh/about')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('关于 Kai')
  await expect(page.locator('main')).toContainText('第一段。')
  await expect(page.locator('main')).toContainText('第二段。')

  // Required fields are checked by the server and named in place.
  await open(page, '/admin/site')
  await page.getByLabel('English标题（必填）').fill(' ')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(alert(page)).toHaveText('有必填项没填，见下方红字')
  await expect(
    page.locator('.ad-field-error', { hasText: '请填写英文标题' }),
  ).toBeVisible()

  // The last axiom cannot be removed.
  await open(page, '/admin/site')
  const items = page
    .locator('fieldset', { hasText: '工程信条' })
    .locator('.ad-site-item')
  while ((await items.count()) > 1)
    await items.last().getByRole('button', { name: /^删除/ }).click()
  await expect(
    items.first().getByRole('button', { name: /^删除/ }),
  ).toBeDisabled()
})

test('article editor: the owning project is shared metadata snapshotted on publish', async ({
  page,
}) => {
  await open(page, '/admin/posts/en-only-example?lang=en')
  const project = page.getByLabel('所属作品')
  await expect(project).toHaveValue('')
  await project.selectOption('say-right')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.locator('.ad-toolbar').getByRole('status')).toContainText(
    '已保存',
  )
  // Saving changes no public content: still no build log for Say Right.
  await page.goto('/en/projects')
  const card = page
    .locator('.site-proj-large')
    .filter({ has: page.getByRole('heading', { name: 'Say Right' }) })
  await expect(card).toContainText('No build log yet')

  await open(page, '/admin/posts/en-only-example?lang=en')
  await page.getByRole('button', { name: '发布英文' }).click()
  await expect(page.locator('.ad-toolbar').getByRole('status')).toContainText(
    '已发布',
  )
  await page.goto('/en/projects')
  await expect(
    card.getByRole('link', { name: 'Read build log (1) →' }),
  ).toHaveAttribute('href', '/en/writing/en-only-example')
  await page.goto('/en/writing/en-only-example')
  await expect(
    page.getByRole('heading', { name: 'Linked Project' }),
  ).toBeVisible()
  await expect(page.locator('.site-article-project')).toContainText(
    'say-right.kaili.dev',
  )

  // Home shows the first four projects; Say Right is second (pill visible).
  await page.goto('/en')
  await expect(
    page
      .locator('.site-proj-card')
      .getByRole('link', { name: 'Build Log · 1 →' }),
  ).toHaveAttribute('href', '/en/writing/en-only-example')

  // Clearing the project and saving is not enough: the published snapshot
  // still links it. Republishing releases it, then it can be deleted.
  await open(page, '/admin/posts/en-only-example?lang=en')
  await page.getByLabel('所属作品').selectOption('')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.locator('.ad-toolbar').getByRole('status')).toContainText(
    '已保存',
  )
  const remove = async () => {
    await open(page, '/admin/projects')
    await rows(page)
      .filter({ hasText: 'Say Right' })
      .getByRole('button', { name: '删除「Say Right」' })
      .click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: '删除' })
      .click()
  }
  await remove()
  await expect(alert(page)).toContainText('有 1 篇文章关联这个作品')
  await open(page, '/admin/posts/en-only-example?lang=en')
  await page.getByRole('button', { name: '发布英文' }).click()
  await expect(page.locator('.ad-toolbar').getByRole('status')).toContainText(
    '已发布',
  )
  await remove()
  await expect(status(page)).toHaveText('已删除，网站已更新')
})
