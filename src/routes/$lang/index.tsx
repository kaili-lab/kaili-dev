import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import type { Language } from '#/features/routing'

import { loadPublishedPosts } from '#/features/posts.functions'
import { PublicLayout } from '#/components/public-site'
import {
  SiteArticleRow,
  SiteLink,
  SiteModule,
  SiteProjectCard,
} from '#/components/site'
import { SiteShelf } from '#/components/site-shelf'
import { HOME_LIMITS, shelfYears } from '#/features/site-content'
import { loadSiteContent } from '#/features/site-content.functions'

export const Route = createFileRoute('/$lang/')({
  loader: async ({ params }) => {
    const language = params.lang as Language
    const [posts, content] = await Promise.all([
      loadPublishedPosts({ data: language }),
      loadSiteContent({ data: language }),
    ])
    return { posts, content }
  },
  head: ({ params }) => ({
    meta: [
      {
        title:
          params.lang === 'zh'
            ? 'Kai Li · 写作与思考'
            : 'Kai Li · Writing and thinking',
      },
      {
        name: 'description',
        content:
          params.lang === 'zh'
            ? 'Kai Li 的写作、项目和书架。'
            : 'Writing, projects, and bookshelf by Kai Li.',
      },
    ],
    links: [
      { rel: 'canonical', href: `/${params.lang}` },
      { rel: 'alternate', hrefLang: 'zh-CN', href: '/zh' },
      { rel: 'alternate', hrefLang: 'en', href: '/en' },
    ],
  }),
  component: LanguageHome,
})

const text = {
  zh: {
    axioms: '工程信条（可轮换）',
    nextAxiom: '换一条',
    writing: '文章（含读后感与建造日志）',
    projects: '个人作品 · 软硬件与建造日志',
    books: '书架',
    shownPosts: (shown: number, total: number) =>
      `首页精选 ${shown} / 共 ${total} 篇`,
    allPosts: (total: number) => `全部文章 (${total}) →`,
    shownProjects: (shown: number, total: number) =>
      `精选 ${shown} / 共 ${total} 个`,
    allProjects: (total: number) => `全部作品 (${total}) →`,
    allBooks: (total: number) => `完整书架 (${total}) →`,
    noPosts: '还没有已发布的文章。',
    software: '软件',
    hardware: '硬件',
  },
  en: {
    axioms: 'Engineering Axiom (Rotating)',
    nextAxiom: 'Next axiom',
    writing: 'Writing (Essays, Notes & Build Logs)',
    projects: 'Projects · Software, Hardware & Logs',
    books: 'Bookshelf',
    shownPosts: (shown: number, total: number) =>
      `Showing ${shown} of ${total}`,
    allPosts: (total: number) => `All writing (${total}) →`,
    shownProjects: (shown: number, total: number) =>
      `Featured ${shown} of ${total}`,
    allProjects: (total: number) => `All projects (${total}) →`,
    allBooks: (total: number) => `Full bookshelf (${total}) →`,
    noPosts: 'No articles published yet.',
    software: 'Software',
    hardware: 'Hardware',
  },
}

const pad = (value: number) => String(value).padStart(2, '0')

function LanguageHome() {
  const { lang } = Route.useParams()
  const language = lang as Language
  const t = text[language]
  const { posts, content } = Route.useLoaderData()
  const [axiomIndex, setAxiomIndex] = useState(0)
  const axioms = content.axioms
  const axiom = axioms.length ? axioms[axiomIndex % axioms.length] : undefined
  const visiblePosts = posts.slice(0, HOME_LIMITS.articles)
  const visibleProjects = content.projects.slice(0, HOME_LIMITS.projects)
  const years = shelfYears(content.books)

  return (
    <PublicLayout language={language}>
      <h1 className="site-sr-only">Kai Li</h1>
      <div className="site-stack">
        {axiom ? (
          <SiteModule
            variant="plain"
            title={t.axioms}
            aside={
              axioms.length > 1 ? (
                <button
                  type="button"
                  className="site-small-btn"
                  aria-label={t.nextAxiom}
                  onClick={() => setAxiomIndex((index) => index + 1)}
                >
                  {pad((axiomIndex % axioms.length) + 1)}/{pad(axioms.length)} ↻
                </button>
              ) : null
            }
          >
            <p className="site-axiom-q">“{axiom.text}”</p>
            <p className="site-axiom-note">{axiom.note}</p>
          </SiteModule>
        ) : null}

        <div className="site-l1">
          <SiteModule
            title={t.writing}
            aside={<span>{pad(visiblePosts.length)}</span>}
            foot={
              <>
                <span>{t.shownPosts(visiblePosts.length, posts.length)}</span>
                <SiteLink
                  className="site-link-btn"
                  href={`/${language}/writing`}
                >
                  {t.allPosts(posts.length)}
                </SiteLink>
              </>
            }
          >
            {visiblePosts.length ? (
              visiblePosts.map((post) => {
                const version = post[language]
                if (!version) return null
                return (
                  <SiteArticleRow
                    key={post.slug}
                    title={version.title}
                    summary={version.summary}
                    category={post.categoryName}
                    date={version.publishedAt}
                    href={`/${language}/writing/${post.slug}`}
                  />
                )
              })
            ) : (
              <p className="site-empty">{t.noPosts}</p>
            )}
          </SiteModule>

          <SiteModule
            variant="inv"
            title={t.projects}
            aside={<span>{pad(visibleProjects.length)}</span>}
            foot={
              <>
                <span>
                  {t.shownProjects(
                    visibleProjects.length,
                    content.projects.length,
                  )}
                </span>
                <SiteLink
                  className="site-link-btn"
                  href={`/${language}/projects`}
                >
                  {t.allProjects(content.projects.length)}
                </SiteLink>
              </>
            }
          >
            <div className="site-proj-list">
              {visibleProjects.map((project) => (
                <SiteProjectCard
                  key={project.id}
                  project={project}
                  language={language}
                />
              ))}
            </div>
          </SiteModule>
        </div>

        {content.books.length ? (
          <SiteModule
            title={years ? `${t.books} · ${years}` : t.books}
            aside={
              <SiteLink
                className="site-link-btn"
                href={`/${language}/bookshelf`}
              >
                {t.allBooks(content.books.length)}
              </SiteLink>
            }
          >
            <SiteShelf books={content.books} language={language} />
          </SiteModule>
        ) : null}
      </div>
    </PublicLayout>
  )
}
