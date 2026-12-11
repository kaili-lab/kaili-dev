import { createFileRoute, notFound } from '@tanstack/react-router'

import type { Language } from '#/features/routing'
import { loadPublishedPost } from '#/features/posts.functions'
import {
  formatDate,
  SiteLink,
  SiteModule,
  SiteTagChip,
  urlHost,
} from '#/components/site'
import { PublicLayout } from '#/components/public-site'

export const Route = createFileRoute('/$lang/writing/$slug')({
  loader: async ({ params }) => {
    const language = params.lang as Language
    const post = await loadPublishedPost({
      data: { slug: params.slug, language },
    })
    if (!post) throw notFound()
    return { language, ...post }
  },
  head: ({ params, loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.version.title} · Kai Li` },
          { name: 'description', content: loaderData.version.summary },
          { property: 'og:type', content: 'article' },
          { property: 'og:title', content: loaderData.version.title },
          { property: 'og:description', content: loaderData.version.summary },
          {
            property: 'og:url',
            content: `https://kaili.dev/${params.lang}/writing/${encodeURIComponent(params.slug)}`,
          },
          {
            property: 'og:locale',
            content: params.lang === 'zh' ? 'zh_CN' : 'en_US',
          },
          {
            property: 'og:image',
            content: `${loaderData.origin}/images/share-card.png`,
          },
          { property: 'og:image:type', content: 'image/png' },
          { property: 'og:image:width', content: '1200' },
          { property: 'og:image:height', content: '630' },
          { property: 'og:image:alt', content: 'Kai Li · kaili.dev' },
          {
            property: 'article:published_time',
            content: loaderData.version.publishedAt,
          },
        ]
      : [],
    links: loaderData
      ? [
          { rel: 'canonical', href: `/${params.lang}/writing/${params.slug}` },
          ...(['zh', 'en'] as const)
            .filter(
              (language) =>
                language === params.lang || loaderData.alternatePublished,
            )
            .map((language) => ({
              rel: 'alternate',
              hrefLang: language === 'zh' ? 'zh-CN' : 'en',
              href: `/${language}/writing/${params.slug}`,
            })),
        ]
      : [],
  }),
  component: ArticlePage,
})

function ArticlePage() {
  const {
    language,
    version,
    slug,
    category,
    categoryName,
    alternatePublished,
    rendered,
    tags,
    previous,
    next,
    project,
  } = Route.useLoaderData()
  const zh = language === 'zh'
  return (
    <PublicLayout language={language} article={{ slug, alternatePublished }}>
      <article className="site-article">
        <SiteLink className="site-back-link" href={`/${language}/writing`}>
          ← {zh ? '返回文章列表' : 'Back to Writing'}
        </SiteLink>
        <div className="site-article-meta">
          <SiteLink
            className="site-badge"
            href={`/${language}/writing?category=${encodeURIComponent(category)}`}
          >
            {categoryName}
          </SiteLink>
          <time dateTime={version.publishedAt}>
            {formatDate(version.publishedAt, 'day')}
          </time>
          <span aria-hidden="true">·</span>
          <span>
            {rendered.minutes} {zh ? '分钟' : 'min'}
          </span>
          {tags.map((tag) => (
            <SiteTagChip
              key={tag.slug}
              label={tag.label}
              href={`/${language}/writing?tag=${encodeURIComponent(tag.slug)}`}
            />
          ))}
        </div>
        <h1 className="site-article-title">{version.title}</h1>
        {version.summary ? (
          <p className="site-article-summary">{version.summary}</p>
        ) : null}
        <div
          className="site-prose"
          dangerouslySetInnerHTML={{ __html: rendered.html }}
        />
        {project ? (
          <SiteModule
            className="site-article-project"
            title={zh ? '所属作品' : 'Linked Project'}
            aside={
              <span>
                {project.url
                  ? urlHost(project.url)
                  : zh
                    ? { software: '软件', hardware: '硬件' }[project.kind]
                    : { software: 'Software', hardware: 'Hardware' }[
                        project.kind
                      ]}
              </span>
            }
          >
            <h3 className="site-proj-name">{project.name}</h3>
            <p className="site-proj-desc">{project.why}</p>
            <SiteLink className="site-link-btn" href={`/${language}/projects`}>
              {zh
                ? '前往作品页查看全部详情 →'
                : 'See all details on the projects page →'}
            </SiteLink>
          </SiteModule>
        ) : null}
        <nav
          className="site-article-nav"
          aria-label={zh ? '文章翻页' : 'Article pagination'}
        >
          {previous ? (
            <SiteLink className="site-link-btn" href={previous.href} rel="prev">
              ← {previous.title}
            </SiteLink>
          ) : (
            <span />
          )}
          {next ? (
            <SiteLink className="site-link-btn" href={next.href} rel="next">
              {next.title} →
            </SiteLink>
          ) : (
            <span />
          )}
        </nav>
      </article>
    </PublicLayout>
  )
}
