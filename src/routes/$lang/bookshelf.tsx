import { createFileRoute } from '@tanstack/react-router'

import { SiteLink } from '#/components/site'
import { PublicLayout, PublicPageHeading } from '#/components/public-site'
import { loadPublishedPosts } from '#/features/posts.functions'
import type { Language } from '#/features/routing'
import { groupBooks } from '#/features/site-content'
import { loadSiteContent } from '#/features/site-content.functions'

export const Route = createFileRoute('/$lang/bookshelf')({
  loader: async ({ params }) => {
    const language = params.lang as Language
    const [content, posts] = await Promise.all([
      loadSiteContent({ data: language }),
      loadPublishedPosts({ data: language }),
    ])
    return { content, posts }
  },
  head: ({ params }) => ({
    meta: [
      {
        title:
          params.lang === 'zh' ? '完整书架 — Kai Li' : 'Bookshelf — Kai Li',
      },
    ],
    links: [
      { rel: 'canonical', href: `/${params.lang}/bookshelf` },
      { rel: 'alternate', hrefLang: 'zh-CN', href: '/zh/bookshelf' },
      { rel: 'alternate', hrefLang: 'en', href: '/en/bookshelf' },
    ],
  }),
  component: BookshelfPage,
})

function BookshelfPage() {
  const { lang } = Route.useParams()
  const language = lang as Language
  const { content, posts } = Route.useLoaderData()
  const groups = groupBooks(content.books)
  const publishedArticles = new Map(
    posts.flatMap((post) => {
      const version = post[language]
      return version
        ? [
            [
              post.slug,
              {
                title: version.title,
                href: `/${language}/writing/${post.slug}`,
              },
            ] as const,
          ]
        : []
    }),
  )

  const zh = language === 'zh'
  return (
    <PublicLayout language={language} page="bookshelf">
      <div className="site-narrow">
        <PublicPageHeading
          title={zh ? '完整书架' : 'Bookshelf'}
          introduction={
            zh
              ? '首页书脊只摆最近读过的几本，这里按年份保留完整书单与一句话笔记。'
              : 'The homepage keeps a compact shelf of recent spines; this archive tracks every book and short note by year.'
          }
        />
        {groups.map((group) =>
          group.reading ? (
            group.books.map((book) => (
              <section
                key={`${book.title}:${book.author}`}
                className="site-mod site-reading-card"
              >
                <div className="site-mod-head">
                  <h2>{zh ? '案头在读' : 'Currently Reading'}</h2>
                  <span>{book.status}</span>
                </div>
                <div className="site-mod-body">
                  <div className="site-reader-title">{book.title}</div>
                  <div className="site-reader-author">{book.author}</div>
                  {book.note ? (
                    <p className="site-reader-note">{book.note}</p>
                  ) : null}
                </div>
              </section>
            ))
          ) : (
            <section key={group.title} aria-label={group.title}>
              <h2 className="site-year-head">
                {group.title}
                <span>
                  {zh
                    ? `${group.books.length} 本`
                    : `${group.books.length} ${group.books.length === 1 ? 'book' : 'books'}`}
                </span>
              </h2>
              {group.books.map((book) => {
                const article = book.articleSlug
                  ? publishedArticles.get(book.articleSlug)
                  : undefined
                return (
                  <div
                    key={`${book.title}:${book.author}`}
                    className="site-book-row"
                  >
                    <div className="site-book-top">
                      <strong>{book.title}</strong>
                      {book.finished ? (
                        <time dateTime={book.finished}>
                          {book.finished.replace('-', '.')}
                        </time>
                      ) : null}
                    </div>
                    <div className="site-book-author">{book.author}</div>
                    {book.note ? (
                      <p className="site-book-note">{book.note}</p>
                    ) : null}
                    {article ? (
                      <SiteLink className="site-link-btn" href={article.href}>
                        {zh ? '写过：' : 'Wrote: '}
                        {article.title} →
                      </SiteLink>
                    ) : null}
                  </div>
                )
              })}
            </section>
          ),
        )}
      </div>
    </PublicLayout>
  )
}
