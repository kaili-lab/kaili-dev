import { useEffect, useState, type ReactNode } from 'react'
import { createFileRoute, useRouterState } from '@tanstack/react-router'

import type { Language } from '#/features/routing'
import { loadWritingList } from '#/features/posts.functions'
import {
  groupByYear,
  searchWritingPosts,
  writingHref,
  type FilterOption,
  type WritingFilter,
} from '#/features/writing-list'
import { writingQueryRedirect } from '#/server/writing-middleware'
import { SiteArticleRow, SiteLink, SiteTagChip } from '#/components/site'
import { PublicLayout, PublicPageHeading } from '#/components/public-site'

const text = {
  zh: {
    title: '全部文章',
    lead: '按固定的一级分类与自由扩展的 #标签 共同组织。',
    search: '按标题、关键词或 #标签 搜索…',
    searchLabel: '搜索文章',
    noMatch: '没有找到匹配的文章。',
    clearTag: '清除标签 ×',
    project: (name: string) => `项目：${name} ×`,
    description: 'Kai Li 已发布的中文文章。',
    category: '分类',
    tag: '标签',
    all: '全部',
    notice: '这篇文章暂无中文版',
    clear: '看全部文章 →',
  },
  en: {
    title: 'Writing',
    lead: 'Organized by fixed categories and flexible #tags.',
    search: 'Search by title, keyword, or #tag...',
    searchLabel: 'Search writing',
    noMatch: 'No matching posts found.',
    clearTag: 'Clear ×',
    project: (name: string) => `Project: ${name} ×`,
    description: 'Published English writing by Kai Li.',
    category: 'Category',
    tag: 'Tag',
    all: 'All',
    notice: "This article isn't available in English.",
    clear: 'See all articles →',
  },
}

export const Route = createFileRoute('/$lang/writing/')({
  server: { middleware: [writingQueryRedirect] },
  validateSearch: (search: Record<string, unknown>) => ({
    category: typeof search.category === 'string' ? search.category : undefined,
    tag: typeof search.tag === 'string' ? search.tag : undefined,
    project: typeof search.project === 'string' ? search.project : undefined,
  }),
  loaderDeps: ({ search }) => ({
    category: search.category,
    tag: search.tag,
    project: search.project,
  }),
  loader: ({ params, deps }) =>
    loadWritingList({
      data: { language: params.lang as Language, ...deps },
    }),
  head: ({ params }) => ({
    meta: [
      {
        title: `${params.lang === 'zh' ? '写作' : 'Writing'} · Kai Li`,
      },
      {
        name: 'description',
        content: text[params.lang as Language].description,
      },
    ],
    // D-143: filters stay in the address bar only.
    links: [
      { rel: 'canonical', href: `/${params.lang}/writing` },
      { rel: 'alternate', hrefLang: 'zh-CN', href: '/zh/writing' },
      { rel: 'alternate', hrefLang: 'en', href: '/en/writing' },
    ],
  }),
  component: WritingList,
})

function WritingList() {
  const { lang } = Route.useParams()
  const { posts, categories, tags, emptyText, total, project } =
    Route.useLoaderData()
  // D-165: links and the current marks follow the address, not the loaded
  // list. With client-side navigation the address changes first and the list
  // arrives later; building links from the old list would drop a filter that
  // was just chosen (click 工程, then TypeScript before the list returns).
  // Invalid values never reach here: the server middleware cleans them on a
  // document request (D-154), and our own links only carry valid slugs.
  // `location` changes as soon as navigation starts; the route's own search
  // only after its loader finishes, which is the stale window to avoid.
  const filter = useRouterState({
    select: (state) => {
      const search = state.location.search as Record<string, unknown>
      const text = (value: unknown) =>
        typeof value === 'string' ? value : undefined
      return {
        category: text(search.category),
        tag: text(search.tag),
        project: text(search.project),
      }
    },
    structuralSharing: true,
  })
  const language = lang as Language
  const t = text[language]
  // D-036: shown once, right after the language switch that led here. With
  // client-side navigation (D-165) this page stays mounted, so the notice
  // is tied to the address it appeared on and goes away on the next move.
  const href = useRouterState({ select: (state) => state.location.href })
  const [noticeAt, setNoticeAt] = useState<string | null>(null)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (sessionStorage.getItem('kaili-language-notice') !== language) return
      sessionStorage.removeItem('kaili-language-notice')
      setNoticeAt(href)
    }, 0)
    return () => window.clearTimeout(timer)
    // Only on arrival in a language; later filter moves never show it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language])
  // Leaving the address drops the notice for good (back does not restore it).
  if (noticeAt !== null && noticeAt !== href) setNoticeAt(null)
  const notice = noticeAt === href
  const [query, setQuery] = useState('')
  const tagLabel = (slug: string) =>
    tags.find((tag) => tag.slug === slug)?.label ?? slug
  const shown = searchWritingPosts(posts, query, tagLabel)
  return (
    <PublicLayout language={language}>
      <div className="site-narrow">
        <PublicPageHeading title={t.title} introduction={t.lead} />
        {notice ? (
          <p role="status" className="site-writing-notice">
            {t.notice}
          </p>
        ) : null}
        <input
          className="site-search-input"
          type="search"
          value={query}
          placeholder={t.search}
          aria-label={t.searchLabel}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="site-writing-filters">
          <FilterRow
            name={t.category}
            all={t.all}
            options={categories}
            total={total}
            current={filter.category}
            link={(category) => writingHref(language, { ...filter, category })}
            // D-195: a project condition shows as a current button at the
            // end of the row; following it removes the condition.
            extra={
              project && filter.project === project.slug ? (
                <SiteLink
                  href={writingHref(language, {
                    ...filter,
                    project: undefined,
                  })}
                  aria-current="page"
                  className="site-small-btn"
                >
                  {t.project(project.label)}
                </SiteLink>
              ) : null
            }
          />
          <div className="site-filter-row">
            <span className="site-filter-name">TAGS:</span>
            {tags.map((tag) => (
              <SiteTagChip
                key={tag.slug}
                label={tag.label}
                current={filter.tag === tag.slug}
                href={writingHref(language, {
                  ...filter,
                  tag: filter.tag === tag.slug ? undefined : tag.slug,
                })}
              />
            ))}
            {filter.tag ? (
              <SiteLink
                className="site-link-btn"
                href={writingHref(language, { ...filter, tag: undefined })}
              >
                {t.clearTag}
              </SiteLink>
            ) : null}
          </div>
        </div>
        {posts.length === 0 ? (
          <div className="site-writing-empty">
            <p>{emptyText}</p>
            <SiteLink
              className="site-link-btn"
              href={writingHref(language, {})}
            >
              {t.clear}
            </SiteLink>
          </div>
        ) : shown.length === 0 ? (
          <p className="site-empty">{t.noMatch}</p>
        ) : (
          <div className="site-writing-list">
            {groupByYear(shown).map((group) => (
              <section key={group.year} aria-label={group.year}>
                <h2 className="site-year-head">{group.year}</h2>
                {group.posts.map((post) => (
                  <SiteArticleRow
                    key={post.slug}
                    title={post.version.title}
                    summary={post.version.summary}
                    category={post.categoryName}
                    date={post.version.publishedAt}
                    href={`/${language}/writing/${post.slug}`}
                    tags={post.version.tags.map((slug) => ({
                      label: tagLabel(slug),
                      href: writingHref(language, { ...filter, tag: slug }),
                      current: filter.tag === slug,
                    }))}
                  />
                ))}
              </section>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  )
}

function FilterRow({
  name,
  all,
  options,
  total,
  current,
  link,
  extra,
}: {
  name: string
  all: string
  options: FilterOption[]
  total: number
  current?: string
  extra?: ReactNode
  link: (slug: WritingFilter[keyof WritingFilter]) => string
}) {
  return (
    <div className="site-filter-row" role="group" aria-label={name}>
      {[{ slug: undefined, label: all, count: total }, ...options].map(
        (option) => {
          const active = option.slug === current
          return (
            <SiteLink
              key={option.slug ?? ''}
              href={link(option.slug)}
              aria-current={active ? 'page' : undefined}
              className="site-small-btn"
            >
              {option.label}
              {/* The count is visual; the button's name stays the category. */}
              <span aria-hidden="true"> ({option.count ?? 0})</span>
            </SiteLink>
          )
        },
      )}
      {extra}
    </div>
  )
}
