import { SLUG } from '#/features/article-versions'
import type { Language, PublicPost } from '#/features/posts'

export type ProjectKind = 'software' | 'hardware'

/** D-195: one language of a project as the admin edits it. */
export type ProjectText = {
  name: string
  status: string
  why: string
  introduction: string
}
/** D-195: a project row; both languages are saved together. */
export type ProjectRecord = {
  id: string
  kind: ProjectKind
  url: string
  repository: string
  zh: ProjectText
  en: ProjectText
}
/** Build-log entry of a card: how many posts, and the one to open if 1. */
export type ProjectLogs = { count: number; slug?: string }
/** A project as one language of the public site shows it. */
export type SiteProject = ProjectText & {
  id: string
  kind: ProjectKind
  url: string
  repository: string
  logs: ProjectLogs
}
export type Axiom = { text: string; note: string }
export type AboutText = {
  title: string
  lead: string
  paragraphs: string[]
  cards: Array<{ label: string; value: string }>
}
/** D-195: axioms and About, both languages, saved together. */
export type SiteText = {
  axioms: Record<Language, Axiom[]>
  about: Record<Language, AboutText>
}
export type SiteBook = {
  title: string
  author: string
  status: string
  reading: boolean
  finished?: string
  note?: string
  articleSlug?: string
}
export type SiteContent = {
  introduction: string
  nowUpdated: string
  rows: Array<{ label: string; text: string; note?: string }>
  projects: SiteProject[]
  books: SiteBook[]
  quote: { text: string; source: string }
  axioms: Axiom[]
  about: AboutText
}

/** D-190: the homepage is a fixed-size window, whatever the totals grow to. */
export const HOME_LIMITS = { articles: 5, projects: 4, books: 8 } as const

/** Spines on the homepage shelf: reading first, then the latest finished. */
export function shelfBooks(books: SiteBook[]) {
  return [...books]
    .sort(
      (a, b) =>
        Number(b.reading) - Number(a.reading) ||
        (b.finished ?? '').localeCompare(a.finished ?? ''),
    )
    .slice(0, HOME_LIMITS.books)
}

/**
 * Spine colour slot (1–7, cycling) and a stable size derived from the title,
 * so the same book keeps its look across renders and languages.
 */
export function spineLook(title: string, index: number) {
  let hash = 0
  for (const character of title)
    hash = (hash * 31 + character.codePointAt(0)!) % 9973
  return {
    color: (index % 7) + 1,
    height: 150 + (hash % 5) * 9,
    width: 38 + (hash % 4) * 4,
  }
}

/** "2025–2026" style span of the shelf, or one year, or nothing. */
export function shelfYears(books: SiteBook[]) {
  const years = books
    .flatMap((book) => (book.finished ? [book.finished.slice(0, 4)] : []))
    .sort()
  const first = years[0]
  const last = years.at(-1)
  if (!first || !last) return ''
  return first === last ? first : `${first}–${last}`
}

export function parseProjectKind(value: string): ProjectKind {
  if (value === 'software' || value === 'hardware') return value
  throw new Error(`Unknown project kind: ${value}`)
}

export function filterProjects(
  projects: SiteProject[],
  kind: ProjectKind | undefined,
) {
  return kind ? projects.filter((project) => project.kind === kind) : projects
}

export function groupBooks(books: SiteBook[]) {
  const reading = books.filter((book) => book.reading)
  const finished = books
    .filter((book) => !book.reading && book.finished)
    .sort((a, b) => b.finished!.localeCompare(a.finished!))
  const groups: Array<{ title: string; reading: boolean; books: SiteBook[] }> =
    []
  if (reading.length) groups.push({ title: '', reading: true, books: reading })
  for (const book of finished) {
    const year = book.finished!.slice(0, 4)
    const last = groups.at(-1)
    if (last?.title === year) last.books.push(book)
    else groups.push({ title: year, reading: false, books: [book] })
  }
  return groups
}

const languages: Language[] = ['zh', 'en']
const blank = (value: string) => value.trim() === ''

/** A project's posts in one language: published with this owning project. */
export function projectLogs(
  posts: PublicPost[],
  language: Language,
  project: string,
): ProjectLogs {
  const own = posts.filter((post) => post[language]?.project === project)
  return own.length === 1
    ? { count: 1, slug: own[0]!.slug }
    : { count: own.length }
}

export function projectForLanguage(
  record: ProjectRecord,
  language: Language,
  posts: PublicPost[],
): SiteProject {
  return {
    id: record.id,
    kind: record.kind,
    url: record.url,
    repository: record.repository,
    ...record[language],
    logs: projectLogs(posts, language, record.id),
  }
}

export type ProjectError =
  | 'id-format'
  | 'id-taken'
  | 'url'
  | 'repository'
  | 'zh.name'
  | 'en.name'
  | 'zh.why'
  | 'en.why'

/** Empty, or an absolute https address (D-195). */
function httpsOrEmpty(value: string) {
  if (value === '') return true
  if (!value.startsWith('https://')) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * D-195: id (new projects only; it never changes), names and one-liners in
 * both languages are required; addresses are empty or https.
 */
export function validateProject(
  project: ProjectRecord,
  context: { isNew: boolean; takenIds: ReadonlySet<string> },
): ProjectError[] {
  const errors: ProjectError[] = []
  if (context.isNew) {
    if (!SLUG.test(project.id)) errors.push('id-format')
    else if (context.takenIds.has(project.id)) errors.push('id-taken')
  }
  if (!httpsOrEmpty(project.url)) errors.push('url')
  if (!httpsOrEmpty(project.repository)) errors.push('repository')
  for (const language of languages) {
    if (blank(project[language].name)) errors.push(`${language}.name`)
    if (blank(project[language].why)) errors.push(`${language}.why`)
  }
  return errors
}

/** Trim every text field; the stored row never carries outer white space. */
export function normalizeProject(project: ProjectRecord): ProjectRecord {
  const text = (value: ProjectText): ProjectText => ({
    name: value.name.trim(),
    status: value.status.trim(),
    why: value.why.trim(),
    introduction: value.introduction.trim(),
  })
  return {
    id: project.id.trim(),
    kind: project.kind,
    url: project.url.trim(),
    repository: project.repository.trim(),
    zh: text(project.zh),
    en: text(project.en),
  }
}

/**
 * Error keys name the field: `axioms`, `axioms.2.zh`, `about.en.title`,
 * `about.en.lead`, `about.cards.0.zh`. `shape` means the two languages do not
 * have the same number of axioms or cards (the form always sends pairs).
 */
export function validateSiteText(text: SiteText): string[] {
  const errors: string[] = []
  if (
    text.axioms.zh.length !== text.axioms.en.length ||
    text.about.zh.cards.length !== text.about.en.cards.length
  )
    return ['shape']
  if (text.axioms.zh.length === 0) errors.push('axioms')
  for (const language of languages) {
    text.axioms[language].forEach((axiom, index) => {
      if (blank(axiom.text)) errors.push(`axioms.${index}.${language}`)
    })
    const about = text.about[language]
    if (blank(about.title)) errors.push(`about.${language}.title`)
    if (blank(about.lead)) errors.push(`about.${language}.lead`)
    about.cards.forEach((card, index) => {
      if (blank(card.label) || blank(card.value))
        errors.push(`about.cards.${index}.${language}`)
    })
  }
  return errors
}

export function normalizeSiteText(text: SiteText): SiteText {
  const about = (value: AboutText): AboutText => ({
    title: value.title.trim(),
    lead: value.lead.trim(),
    paragraphs: value.paragraphs
      .map((paragraph) => paragraph.trim())
      .filter(Boolean),
    cards: value.cards.map((card) => ({
      label: card.label.trim(),
      value: card.value.trim(),
    })),
  })
  const axioms = (value: Axiom[]) =>
    value.map((axiom) => ({ text: axiom.text.trim(), note: axiom.note.trim() }))
  return {
    axioms: { zh: axioms(text.axioms.zh), en: axioms(text.axioms.en) },
    about: { zh: about(text.about.zh), en: about(text.about.en) },
  }
}
