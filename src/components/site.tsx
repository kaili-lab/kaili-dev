import { useEffect, useId, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'

import { K2Link } from '#/components/k2'
import type { Language } from '#/features/routing'
import { SITE_THEMES, type SiteTheme } from '#/features/site-theme'
import type { ThemePreference } from '#/features/theme'
import type { SiteProject } from '#/features/site-content'
import {
  getServerSiteTheme,
  getSiteTheme,
  setSiteTheme,
  subscribeSiteTheme,
} from '#/lib/site-theme-store'
import {
  getServerThemePreference,
  getThemePreference,
  setThemePreference,
  subscribeTheme,
} from '#/lib/theme-store'

/** Same client-side link as K2 (D-165); only the styling changed. */
export const SiteLink = K2Link

export const EMAIL = 'hello@kaili.dev'

export const SOCIAL = {
  github: 'https://github.com/kaili-lab',
  x: 'https://x.com/kaili_dev',
  linkedin: 'https://www.linkedin.com/in/kai-li-696024230/',
}

/** `2026-10-09` → `2026.10` (lists) or `2026.10.09` (article page). */
export function formatDate(date: string, precision: 'month' | 'day') {
  const parts = date.slice(0, 10).split('-')
  return (precision === 'month' ? parts.slice(0, 2) : parts).join('.')
}

/** `https://say-right.kaili.dev/` → `say-right.kaili.dev`. */
export function urlHost(url: string) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

const TOAST_EVENT = 'site-toast'

function showToast(message: string) {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: message }))
}

/** Older or embedded browsers may refuse the async clipboard API. */
function copyWithSelection(value: string) {
  const area = document.createElement('textarea')
  area.value = value
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  try {
    return document.execCommand('copy')
  } finally {
    area.remove()
  }
}

export async function copyEmail(language: Language) {
  try {
    await navigator.clipboard.writeText(EMAIL).catch(() => {
      if (!copyWithSelection(EMAIL)) throw new Error('copy refused')
    })
    showToast(
      language === 'zh' ? `已复制邮箱：${EMAIL}` : `Copied email: ${EMAIL}`,
    )
  } catch {
    showToast(
      language === 'zh'
        ? `无法访问剪贴板，邮箱是 ${EMAIL}`
        : `Clipboard unavailable. The address is ${EMAIL}`,
    )
  }
}

/** Shows and hides at once: the site has no motion (D-129). */
function Toast() {
  const [message, setMessage] = useState('')
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    let hide: number | undefined
    let clear: number | undefined
    const show = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail)
      // Paint the hidden state first so the slide-in has somewhere to start.
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => setVisible(true)),
      )
      window.clearTimeout(hide)
      window.clearTimeout(clear)
      hide = window.setTimeout(() => setVisible(false), 2200)
      // Keep the text while it fades out (D-194), then empty the live region.
      clear = window.setTimeout(() => setMessage(''), 2450)
    }
    window.addEventListener(TOAST_EVENT, show)
    return () => {
      window.removeEventListener(TOAST_EVENT, show)
      window.clearTimeout(hide)
      window.clearTimeout(clear)
    }
  }, [])
  return (
    <div className="site-toast" aria-live="polite">
      {message ? <span data-visible={visible}>{message}</span> : null}
    </div>
  )
}

const swatchClass: Record<SiteTheme, string> = {
  moss: 'site-swatch site-swatch-moss',
  bauhaus: 'site-swatch site-swatch-bauhaus',
  retro: 'site-swatch site-swatch-retro',
}

const themeNames: Record<SiteTheme, { zh: string; en: string }> = {
  moss: { zh: '抹茶陶土', en: 'Moss & Clay' },
  bauhaus: { zh: '瑞士包豪斯', en: 'Swiss Bauhaus' },
  retro: { zh: '复古像素 OS', en: 'Retro OS' },
}

function ThemeDots({ language }: { language: Language }) {
  const current = useSyncExternalStore(
    subscribeSiteTheme,
    getSiteTheme,
    getServerSiteTheme,
  )
  return (
    <div
      className="site-theme-dots"
      role="group"
      aria-label={language === 'zh' ? '主题' : 'Theme'}
    >
      {SITE_THEMES.map((theme) => (
        <button
          key={theme}
          type="button"
          className={swatchClass[theme]}
          aria-pressed={current === theme}
          aria-label={themeNames[theme][language]}
          title={`${themeNames[theme].zh} / ${themeNames[theme].en}`}
          onClick={() => setSiteTheme(theme)}
        />
      ))}
    </div>
  )
}

const modeLabels: Record<ThemePreference, Record<Language, string>> = {
  light: { zh: '浅', en: 'Light' },
  dark: { zh: '深', en: 'Dark' },
  auto: { zh: '自动', en: 'Auto' },
}

/** Light / dark / follow the system (D-116, D-191); shared with the admin. */
function ModeSwitch({ language }: { language: Language }) {
  const current = useSyncExternalStore(
    subscribeTheme,
    getThemePreference,
    getServerThemePreference,
  )
  return (
    <div
      className="site-mode"
      role="group"
      aria-label={language === 'zh' ? '明暗模式' : 'Colour mode'}
    >
      {(['light', 'dark', 'auto'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={current === mode}
          onClick={() => setThemePreference(mode)}
        >
          {modeLabels[mode][language]}
        </button>
      ))}
    </div>
  )
}

export type SiteNavItem = { label: string; href: string; current: boolean }

export function SiteHeader({
  language,
  navigation,
  languageHref,
  onLanguageChange,
}: {
  language: Language
  navigation: SiteNavItem[]
  languageHref: string
  onLanguageChange?: () => void
}) {
  const other = language === 'zh' ? 'en' : 'zh'
  return (
    <header className="site-header">
      <SiteLink className="site-brand" href={`/${language}`}>
        <span className="site-brand-mark" aria-hidden="true" />
        Kai Li
      </SiteLink>
      <div className="site-header-nav">
        <nav
          className="site-nav-links"
          aria-label={language === 'zh' ? '主导航' : 'Main navigation'}
        >
          {navigation.map((item) => (
            <SiteLink
              key={item.href}
              className="site-nav-link"
              href={item.href}
              aria-current={item.current ? 'page' : undefined}
            >
              {item.label}
            </SiteLink>
          ))}
        </nav>
        <span className="site-nav-sep" aria-hidden="true" />
        <div className="site-header-utils">
          <SiteLink
            className="site-lang-toggle"
            href={languageHref}
            lang={other === 'zh' ? 'zh-CN' : 'en'}
            onClick={onLanguageChange}
          >
            {other === 'zh' ? '中文' : 'EN'}
          </SiteLink>
          <ModeSwitch language={language} />
          <ThemeDots language={language} />
        </div>
      </div>
    </header>
  )
}

export function SiteFooter({ language }: { language: Language }) {
  return (
    <footer className="site-footer">
      <span>© 2026 Kai Li · kaili.dev</span>
      <div className="site-footer-links">
        <SiteLink href={`/${language}/bookshelf`}>
          {language === 'zh' ? '书架' : 'Bookshelf'}
        </SiteLink>
        <button type="button" onClick={() => void copyEmail(language)}>
          Email
        </button>
        <a href={SOCIAL.github}>GitHub</a>
        <a href={SOCIAL.x}>X</a>
      </div>
    </footer>
  )
}

export function SiteShell({
  language,
  header,
  children,
}: {
  language: Language
  header: ReactNode
  children: ReactNode
}) {
  return (
    <div className="site" lang={language === 'zh' ? 'zh-CN' : 'en'}>
      <div className="site-wrap">
        {header}
        <main>{children}</main>
        <SiteFooter language={language} />
      </div>
      <Toast />
    </div>
  )
}

/** A titled block. `plain` drops the card in moss; `inv` is the dark block. */
export function SiteModule({
  title,
  aside,
  foot,
  variant,
  className,
  children,
}: {
  title: ReactNode
  aside?: ReactNode
  foot?: ReactNode
  variant?: 'plain' | 'inv'
  className?: string
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <section
      className={['site-mod', variant && `site-mod-${variant}`, className]
        .filter(Boolean)
        .join(' ')}
      aria-labelledby={titleId}
    >
      <div className="site-mod-head">
        <h2 id={titleId}>{title}</h2>
        {aside}
      </div>
      <div className="site-mod-body">{children}</div>
      {foot ? <div className="site-mod-foot">{foot}</div> : null}
    </section>
  )
}

export function SitePageHead({
  title,
  lead,
}: {
  title: string
  lead?: string
}) {
  return (
    <div className="site-page-head">
      <h1 className="site-page-title">{title}</h1>
      {lead ? <p className="site-page-lead">{lead}</p> : null}
    </div>
  )
}

export type TagLink = { label: string; href: string; current?: boolean }

export function SiteTagChip({ label, href, current }: TagLink) {
  return (
    <SiteLink
      className="site-tag-chip"
      href={href}
      aria-current={current ? 'page' : undefined}
    >
      #{label}
    </SiteLink>
  )
}

export function SiteArticleRow({
  title,
  summary,
  category,
  date,
  href,
  tags,
}: {
  title: string
  summary?: string
  category: string
  date: string
  href: string
  tags?: TagLink[]
}) {
  return (
    <article className="site-w-item">
      <SiteLink className="site-w-link" href={href}>
        <div className="site-w-top">
          <div>
            <span className="site-badge">{category}</span>
            <h3 className="site-w-title">{title}</h3>
          </div>
          <time className="site-w-date" dateTime={date}>
            {formatDate(date, 'month')}
          </time>
        </div>
        {summary ? <p className="site-w-sub">{summary}</p> : null}
      </SiteLink>
      {tags?.length ? (
        <div className="site-w-tags">
          {tags.map((tag) => (
            <SiteTagChip key={tag.href} {...tag} />
          ))}
        </div>
      ) : null}
    </article>
  )
}

const kindLabel = {
  zh: { software: '软件', hardware: '硬件' },
  en: { software: 'Software', hardware: 'Hardware' },
}

/** "软件 · 在维护", or only the kind when the status is empty. */
export function projectMeta(project: SiteProject, language: Language) {
  const kind = kindLabel[language][project.kind]
  return project.status ? `${kind} · ${project.status}` : kind
}

/**
 * D-195: one post opens it; several open the list filtered by the project.
 */
export function buildLogHref(project: SiteProject, language: Language) {
  return project.logs.slug && project.logs.count === 1
    ? `/${language}/writing/${project.logs.slug}`
    : `/${language}/writing?project=${encodeURIComponent(project.id)}`
}

const logText = {
  zh: {
    short: (count: number) => `建造日志 · ${count} 篇 →`,
    long: (count: number) => `阅读建造日志 (${count}) →`,
    none: '暂无建造日志',
    source: '源代码',
  },
  en: {
    short: (count: number) => `Build Log · ${count} →`,
    long: (count: number) => `Read build log (${count}) →`,
    none: 'No build log yet',
    source: 'Source',
  },
}

export function SiteProjectCard({
  project,
  language,
  large = false,
}: {
  project: SiteProject
  language: Language
  /** The projects page card: introduction, source link, build log always. */
  large?: boolean
}) {
  const t = logText[language]
  const { count } = project.logs
  const log = count ? (
    <SiteLink className="site-log-pill" href={buildLogHref(project, language)}>
      {large ? t.long(count) : t.short(count)}
    </SiteLink>
  ) : large ? (
    <span className="site-log-none">{t.none}</span>
  ) : null
  const source = large && project.repository ? project.repository : ''
  return (
    <article className={large ? 'site-mod site-proj-large' : 'site-proj-card'}>
      <div>
        <div className="site-proj-meta">
          <span>{projectMeta(project, language)}</span>
          {project.url ? (
            <a href={project.url}>{urlHost(project.url)} ↗</a>
          ) : null}
        </div>
        <h3 className="site-proj-name">{project.name}</h3>
        <p className="site-proj-desc">{project.why}</p>
        {large && project.introduction ? (
          <p className="site-proj-detail">{project.introduction}</p>
        ) : null}
      </div>
      {source || log ? (
        <div className="site-proj-foot">
          {source ? (
            <a className="site-link-btn" href={source}>
              {t.source} ↗
            </a>
          ) : (
            <span />
          )}
          {log}
        </div>
      ) : null}
    </article>
  )
}
