import type { Language, PublicPost } from '#/features/posts'
import { visiblePosts } from '#/features/routing'

/** D-195: `project` lists one project's build log (its linked posts). */
export type WritingFilter = {
  category?: string
  tag?: string
  project?: string
}
export type FilterKey = keyof WritingFilter
export type FilterOption = { slug: string; label: string; count?: number }
type Known = {
  categories: readonly string[]
  tags: readonly string[]
  /** Project ids; project ids are matched exactly like taxonomy slugs. */
  projects?: readonly string[]
}

const keys: FilterKey[] = ['category', 'tag', 'project']

/**
 * D-132 / D-154: reduce a raw query string to the filter it means, and the
 * canonical query string when the address must change. Unknown parameters
 * are kept in place; only `category` / `tag` are rewritten.
 */
export function normalizeWritingSearch(
  search: string,
  known: Known,
): { filter: WritingFilter; canonicalSearch?: string } {
  const params = new URLSearchParams(search)
  const filter: WritingFilter = {}
  let changed = false
  for (const key of keys) {
    const values = params.getAll(key)
    if (values.length === 0) continue
    if (values.length > 1) changed = true
    const value = values[0]!
    const slug = value.toLowerCase()
    const list =
      key === 'category'
        ? known.categories
        : key === 'tag'
          ? known.tags
          : (known.projects ?? [])
    if (value !== '' && list.includes(slug)) {
      if (slug !== value) changed = true
      filter[key] = slug
    } else {
      changed = true
    }
  }
  if (!changed) return { filter }

  // Rewrite only the filter keys; every other segment is copied verbatim so
  // its encoding (`%20` vs `+`, a bare `flag`) survives the redirect.
  const raw = search.startsWith('?') ? search.slice(1) : search
  const output: string[] = []
  const written = new Set<FilterKey>()
  for (const segment of raw === '' ? [] : raw.split('&')) {
    const key = decodeKey(segment)
    if (key === 'category' || key === 'tag' || key === 'project') {
      if (written.has(key)) continue
      written.add(key)
      const slug = filter[key]
      if (slug) output.push(`${key}=${encodeURIComponent(slug)}`)
    } else {
      output.push(segment)
    }
  }
  return {
    filter,
    canonicalSearch: output.length > 0 ? `?${output.join('&')}` : '',
  }
}

function decodeKey(segment: string): string {
  const key = segment.split('=')[0] ?? ''
  try {
    return decodeURIComponent(key.replaceAll('+', ' '))
  } catch {
    return key
  }
}

/** Current-language published posts matching both conditions, newest first. */
export function filterWritingPosts(
  posts: PublicPost[],
  language: Language,
  filter: WritingFilter,
): PublicPost[] {
  return visiblePosts(posts, language).filter(
    (post) =>
      // The language's published snapshot, not the shared editing value
      // (D-155 ⑤).
      (!filter.category || post[language]!.category === filter.category) &&
      (!filter.tag || post[language]!.tags.includes(filter.tag)) &&
      (!filter.project || post[language]!.project === filter.project),
  )
}

/**
 * D-154: list the entries that have at least one published post in this
 * language, plus the current selection so it can still be shown as current.
 */
export function filterOptions(
  entries: readonly { slug: string; zh: string; en: string }[],
  used: ReadonlySet<string>,
  language: Language,
  current: string | undefined,
): FilterOption[] {
  return entries
    .filter((entry) => used.has(entry.slug) || entry.slug === current)
    .map((entry) => ({ slug: entry.slug, label: entry[language] }))
}

/** Query string for a filter link; `undefined` removes that condition. */
export function writingHref(language: Language, filter: WritingFilter): string {
  const query = new URLSearchParams()
  if (filter.category) query.set('category', filter.category)
  if (filter.tag) query.set('tag', filter.tag)
  if (filter.project) query.set('project', filter.project)
  const search = query.toString()
  return `/${language}/writing${search ? `?${search}` : ''}`
}

/** Empty-result sentence (design.md §9, D-154), given the selected labels. */
export function emptyListText(
  language: Language,
  category?: string,
  tag?: string,
  project?: string,
): string {
  // D-195: a project's list is its build log.
  if (project) {
    const narrowed = Boolean(category || tag)
    return language === 'zh'
      ? `「${project}」还没有${narrowed ? '符合条件的' : ''}建造日志。`
      : `No ${narrowed ? 'matching ' : ''}build log for “${project}” yet.`
  }
  if (language === 'zh') {
    if (category && tag)
      return `「${category}」分类下没有带「${tag}」标签的文章。`
    if (category) return `「${category}」分类下还没有文章。`
    if (tag) return `还没有带「${tag}」标签的文章。`
    return '还没有已发布的文章。'
  }
  if (category && tag)
    return `No articles in “${category}” are tagged “${tag}”.`
  if (category) return `No articles in “${category}” yet.`
  if (tag) return `No articles are tagged “${tag}” yet.`
  return 'No articles published yet.'
}

type Entry = { slug: string; zh: string; en: string }

/**
 * Everything the list page shows for one language and filter. Pure, so the
 * "this language has no published posts yet" path is testable without a
 * second fixture site (T4.2 review).
 */
export function writingListView(
  posts: PublicPost[],
  language: Language,
  filter: WritingFilter,
  taxonomy: {
    categories: readonly Entry[]
    tags: readonly Entry[]
    /** D-195: projects as entries (slug = project id). */
    projects?: readonly Entry[]
  },
  label: (slug: string) => string,
) {
  const known = (list: readonly Entry[], value?: string) =>
    value && list.some((entry) => entry.slug === value) ? value : undefined
  const applied = {
    category: known(taxonomy.categories, filter.category),
    tag: known(taxonomy.tags, filter.tag),
    project: known(taxonomy.projects ?? [], filter.project),
  }
  const published = visiblePosts(posts, language)
  const categories = filterOptions(
    taxonomy.categories,
    new Set(published.map((post) => post[language]!.category)),
    language,
    applied.category,
  )
  const tags = filterOptions(
    taxonomy.tags,
    new Set(published.flatMap((post) => post[language]!.tags)),
    language,
    applied.tag,
  )
  // D-194: each category button shows how many posts this language has in
  // it, whatever the other filters are (as in the prototype).
  const perCategory = new Map<string, number>()
  for (const post of published) {
    const slug = post[language]!.category
    perCategory.set(slug, (perCategory.get(slug) ?? 0) + 1)
  }
  for (const option of categories)
    option.count = perCategory.get(option.slug) ?? 0
  const shown = filterWritingPosts(posts, language, applied).map((post) => ({
    slug: post.slug,
    categoryName: label(post[language]!.category),
    version: post[language]!,
  }))
  const name = (options: FilterOption[], slug?: string) =>
    options.find((option) => option.slug === slug)?.label
  const project = taxonomy.projects?.find(
    (entry) => entry.slug === applied.project,
  )
  return {
    filter: applied,
    total: published.length,
    posts: shown,
    categories,
    tags,
    project: project
      ? { slug: project.slug, label: project[language] }
      : undefined,
    emptyText:
      shown.length > 0
        ? undefined
        : emptyListText(
            language,
            name(categories, applied.category),
            name(tags, applied.tag),
            project?.[language],
          ),
  }
}

/**
 * D-190: free-text search over the loaded list (title, summary, tag slugs
 * and labels), case-insensitive. A leading `#` matches tags only.
 */
export function searchWritingPosts<
  T extends { version: { title: string; summary: string; tags: string[] } },
>(posts: T[], query: string, tagLabel: (slug: string) => string): T[] {
  const text = query.trim().toLowerCase()
  if (!text) return posts
  const tagOnly = text.startsWith('#')
  const needle = tagOnly ? text.slice(1) : text
  if (!needle) return posts
  return posts.filter(({ version }) => {
    const tags = version.tags.flatMap((slug) => [slug, tagLabel(slug)])
    if (tags.some((tag) => tag.toLowerCase().includes(needle))) return true
    return (
      !tagOnly &&
      (version.title.toLowerCase().includes(needle) ||
        version.summary.toLowerCase().includes(needle))
    )
  })
}

/** Newest-first posts grouped by the year of their publish date. */
export function groupByYear<T extends { version: { publishedAt: string } }>(
  posts: T[],
): Array<{ year: string; posts: T[] }> {
  const groups: Array<{ year: string; posts: T[] }> = []
  for (const post of posts) {
    const year = post.version.publishedAt.slice(0, 4)
    const last = groups.at(-1)
    if (last?.year === year) last.posts.push(post)
    else groups.push({ year, posts: [post] })
  }
  return groups
}
