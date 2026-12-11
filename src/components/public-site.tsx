import type { ReactNode } from 'react'

import { useRouterState } from '@tanstack/react-router'
import {
  SiteHeader,
  SiteLink,
  SitePageHead,
  SiteShell,
} from '#/components/site'
import type { Language } from '#/features/routing'

export type PublicPage = 'projects' | 'bookshelf' | 'about'

export function PublicLayout({
  language,
  children,
  article,
  page,
  notFound = false,
}: {
  language: Language
  children: ReactNode
  article?: { slug: string; alternatePublished: boolean }
  page?: PublicPage
  notFound?: boolean
}) {
  const location = useRouterState({
    select: (state) => state.location,
  })
  const currentPage = location.pathname
  const other: Language = language === 'zh' ? 'en' : 'zh'
  const languageHref = (() => {
    if (notFound) return `/${other}`
    if (article) {
      return article.alternatePublished
        ? `/${other}/writing/${article.slug}`
        : `/${other}/writing`
    }
    if (currentPage.endsWith('/writing')) {
      return `/${other}/writing${location.searchStr}`
    }
    return `/${other}${page ? `/${page}` : ''}`
  })()

  function chooseLanguage() {
    document.cookie = `kaili-language=${other}; Path=/; Max-Age=31536000; SameSite=Lax`
    if (article && !article.alternatePublished) {
      sessionStorage.setItem('kaili-language-notice', other)
    }
  }

  const zh = language === 'zh'
  return (
    <SiteShell
      language={language}
      header={
        <SiteHeader
          language={language}
          navigation={[
            {
              label: zh ? '文章' : 'Writing',
              href: `/${language}/writing`,
              current: currentPage.startsWith(`/${language}/writing`),
            },
            {
              label: zh ? '作品' : 'Projects',
              href: `/${language}/projects`,
              current: page === 'projects',
            },
            {
              label: zh ? '关于' : 'About',
              href: `/${language}/about`,
              current: page === 'about',
            },
          ]}
          languageHref={languageHref}
          onLanguageChange={notFound ? undefined : chooseLanguage}
        />
      }
    >
      {children}
    </SiteShell>
  )
}

export function PublicPageHeading({
  title,
  introduction,
}: {
  title: string
  introduction?: string
}) {
  return <SitePageHead title={title} lead={introduction} />
}

export function PublicNotFound() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const language =
    pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'zh'
  return (
    <PublicLayout language={language} notFound>
      <div className="site-narrow">
        <PublicPageHeading
          title={
            language === 'zh' ? '404 · 页面不存在' : '404 · Page not found'
          }
        />
        <p className="site-not-found">
          {language === 'zh'
            ? '这个地址没有可公开访问的页面。'
            : 'There is no public page at this address.'}{' '}
          <SiteLink className="site-link-btn" href={`/${language}`}>
            {language === 'zh' ? '返回首页 →' : 'Back to home →'}
          </SiteLink>
        </p>
      </div>
    </PublicLayout>
  )
}
