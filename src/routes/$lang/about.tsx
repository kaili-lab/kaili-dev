import { createFileRoute } from '@tanstack/react-router'

import { PublicLayout, PublicPageHeading } from '#/components/public-site'
import { copyEmail, EMAIL, SOCIAL } from '#/components/site'
import type { Language } from '#/features/routing'
import { loadSiteContent } from '#/features/site-content.functions'

export const Route = createFileRoute('/$lang/about')({
  loader: async ({ params }) =>
    loadSiteContent({ data: params.lang as Language }),
  head: ({ params }) => ({
    meta: [
      { title: params.lang === 'zh' ? '关于 — Kai Li' : 'About — Kai Li' },
    ],
    links: [
      { rel: 'canonical', href: `/${params.lang}/about` },
      { rel: 'alternate', hrefLang: 'zh-CN', href: '/zh/about' },
      { rel: 'alternate', hrefLang: 'en', href: '/en/about' },
    ],
  }),
  component: AboutPage,
})

function AboutPage() {
  const { lang } = Route.useParams()
  const language = lang as Language
  const zh = language === 'zh'
  const { about } = Route.useLoaderData()
  return (
    <PublicLayout language={language} page="about">
      <div className="site-narrow">
        <PublicPageHeading title={about.title} introduction={about.lead} />
        <div className="site-about-text">
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <div className="site-about-grid">
          {about.cards.map((card) => (
            <div key={card.label} className="site-about-card">
              <h2>{card.label}</h2>
              <p>{card.value}</p>
            </div>
          ))}
        </div>
        <section className="site-mod">
          <div className="site-mod-head">
            <h2>{zh ? '联系与链接' : 'Contact & Links'}</h2>
            <span>{EMAIL}</span>
          </div>
          <div className="site-mod-body site-contact">
            <button
              type="button"
              className="site-small-btn site-btn-primary"
              onClick={() => void copyEmail(language)}
            >
              {zh ? `复制邮箱 ${EMAIL}` : `Copy ${EMAIL}`}
            </button>
            <a className="site-small-btn" href={SOCIAL.github}>
              GitHub ↗
            </a>
            <a className="site-small-btn" href={SOCIAL.linkedin}>
              LinkedIn ↗
            </a>
            <a className="site-small-btn" href={SOCIAL.x}>
              X ↗
            </a>
          </div>
        </section>
      </div>
    </PublicLayout>
  )
}
