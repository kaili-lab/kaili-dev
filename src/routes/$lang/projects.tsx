import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'

import { SiteProjectCard } from '#/components/site'
import { filterProjects, type ProjectKind } from '#/features/site-content'
import { PublicLayout, PublicPageHeading } from '#/components/public-site'
import type { Language } from '#/features/routing'
import { loadSiteContent } from '#/features/site-content.functions'

export const Route = createFileRoute('/$lang/projects')({
  loader: async ({ params }) =>
    loadSiteContent({ data: params.lang as Language }),
  head: ({ params }) => ({
    meta: [
      {
        title: params.lang === 'zh' ? '全部作品 — Kai Li' : 'Projects — Kai Li',
      },
    ],
    links: [
      { rel: 'canonical', href: `/${params.lang}/projects` },
      { rel: 'alternate', hrefLang: 'zh-CN', href: '/zh/projects' },
      { rel: 'alternate', hrefLang: 'en', href: '/en/projects' },
    ],
  }),
  component: ProjectsPage,
})

const text = {
  zh: {
    title: '全部作品',
    lead: '我亲手做过的软件小工具与硬件折腾记录。',
    filter: '按类型筛选',
    all: '全部',
    software: '软件',
    hardware: '硬件',
    empty: '这一类还没有作品。',
  },
  en: {
    title: 'Projects',
    lead: 'Software tools and hardware builds I made myself.',
    filter: 'Filter by kind',
    all: 'All',
    software: 'Software',
    hardware: 'Hardware',
    empty: 'Nothing in this kind yet.',
  },
}

function ProjectsPage() {
  const { lang } = Route.useParams()
  const language = lang as Language
  const t = text[language]
  const content = Route.useLoaderData()
  const [kind, setKind] = useState<ProjectKind>()
  const shown = filterProjects(content.projects, kind)
  const options: Array<[ProjectKind | undefined, string]> = [
    [undefined, t.all],
    ['software', t.software],
    ['hardware', t.hardware],
  ]
  return (
    <PublicLayout language={language} page="projects">
      <div className="site-narrow">
        <PublicPageHeading title={t.title} introduction={t.lead} />
        <div className="site-filter-row" role="group" aria-label={t.filter}>
          {options.map(([value, label]) => (
            <button
              key={value ?? 'all'}
              type="button"
              className="site-small-btn"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
            >
              {label} ({filterProjects(content.projects, value).length})
            </button>
          ))}
        </div>
        {shown.length ? (
          <div className="site-proj-grid">
            {shown.map((project) => (
              <SiteProjectCard
                key={project.id}
                large
                project={project}
                language={language}
              />
            ))}
          </div>
        ) : (
          <p className="site-empty">{t.empty}</p>
        )}
      </div>
    </PublicLayout>
  )
}
