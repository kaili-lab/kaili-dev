import { describe, expect, it } from 'vitest'

import {
  filterProjects,
  HOME_LIMITS,
  normalizeProject,
  normalizeSiteText,
  parseProjectKind,
  projectForLanguage,
  projectLogs,
  validateProject,
  validateSiteText,
  shelfBooks,
  shelfYears,
  spineLook,
} from '../src/features/site-content.ts'
import {
  groupByYear,
  searchWritingPosts,
} from '../src/features/writing-list.ts'
import siteSeed from '../src/server/data/site-seed.json'

const book = (title, finished, reading = false) => ({
  title,
  author: 'A',
  status: reading ? '在读' : '读完',
  reading,
  finished,
})

describe('D-190 homepage window', () => {
  it('keeps fixed limits whatever the totals are', () => {
    expect(HOME_LIMITS).toEqual({ articles: 5, projects: 4, books: 8 })
  })

  it('shows reading books first, then the latest finished, at most eight', () => {
    const books = [
      book('old', '2020-01'),
      ...Array.from({ length: 9 }, (_, index) =>
        book(`b${index}`, `2025-${String(index + 1).padStart(2, '0')}`),
      ),
      book('now', undefined, true),
    ]
    const shelf = shelfBooks(books)
    expect(shelf).toHaveLength(8)
    expect(shelf[0].title).toBe('now')
    expect(shelf[1].title).toBe('b8')
    expect(shelf.map((entry) => entry.title)).not.toContain('old')
  })

  it('gives each spine a stable size and cycles seven colours', () => {
    expect(spineLook('Refactoring', 0)).toEqual(spineLook('Refactoring', 0))
    expect(spineLook('x', 0).color).toBe(1)
    expect(spineLook('x', 6).color).toBe(7)
    expect(spineLook('x', 7).color).toBe(1)
    for (const title of [
      'A',
      '原则',
      'Designing Data-Intensive Applications',
    ]) {
      const look = spineLook(title, 3)
      expect(look.height).toBeGreaterThanOrEqual(150)
      expect(look.height).toBeLessThanOrEqual(186)
      expect(look.width).toBeGreaterThanOrEqual(38)
      expect(look.width).toBeLessThanOrEqual(50)
    }
  })

  it('labels the shelf span from finished dates', () => {
    expect(shelfYears([book('a', '2025-03'), book('b', '2026-08')])).toBe(
      '2025–2026',
    )
    expect(shelfYears([book('a', '2026-03')])).toBe('2026')
    expect(shelfYears([book('a', undefined, true)])).toBe('')
  })
})

describe('D-190 projects', () => {
  it('accepts only software and hardware', () => {
    expect(parseProjectKind('software')).toBe('software')
    expect(parseProjectKind('hardware')).toBe('hardware')
    expect(() => parseProjectKind('firmware')).toThrow(/Unknown project kind/)
  })

  it('filters by kind and keeps everything without one', () => {
    const projects = [{ kind: 'software' }, { kind: 'hardware' }]
    expect(filterProjects(projects, undefined)).toHaveLength(2)
    expect(filterProjects(projects, 'hardware')).toEqual([{ kind: 'hardware' }])
  })

  it('ships a valid first seed in both languages (D-195)', () => {
    for (const project of siteSeed.projects) {
      parseProjectKind(project.kind)
      expect(
        validateProject(project, { isNew: true, takenIds: new Set() }),
      ).toEqual([])
    }
    expect(
      validateSiteText({ axioms: siteSeed.axioms, about: siteSeed.about }),
    ).toEqual([])
    expect(siteSeed.about.zh.cards).toHaveLength(3)
  })
})

const post = (title, summary, tags, publishedAt = '2026-01-01') => ({
  slug: title,
  version: { title, summary, tags, publishedAt },
})

describe('D-190 writing search and year groups', () => {
  const posts = [
    post('Idempotent refunds', 'Storage boundaries', ['idempotency']),
    post('Event loop', 'libuv threadpool', ['nodejs']),
  ]
  const label = (slug) => ({ nodejs: 'Node.js' })[slug] ?? slug

  it('matches title, summary and tags case-insensitively', () => {
    expect(searchWritingPosts(posts, '', label)).toHaveLength(2)
    expect(searchWritingPosts(posts, 'REFUND', label)).toHaveLength(1)
    expect(searchWritingPosts(posts, 'libuv', label)[0].slug).toBe('Event loop')
    expect(searchWritingPosts(posts, 'node.js', label)[0].slug).toBe(
      'Event loop',
    )
  })

  it('searches only tags after #', () => {
    expect(searchWritingPosts(posts, '#idem', label)).toHaveLength(1)
    expect(searchWritingPosts(posts, '#refunds', label)).toHaveLength(0)
    expect(searchWritingPosts(posts, '#', label)).toHaveLength(2)
  })

  it('groups newest-first posts by year', () => {
    const groups = groupByYear([
      post('a', '', [], '2026-05-01'),
      post('b', '', [], '2026-01-01'),
      post('c', '', [], '2025-12-31'),
    ])
    expect(groups.map((group) => [group.year, group.posts.length])).toEqual([
      ['2026', 2],
      ['2025', 1],
    ])
  })
})

// D-195: projects and site text are edited in the admin.
const text = (name, why) => ({ name, status: '', why, introduction: '' })
const project = (overrides = {}) => ({
  id: 'new-thing',
  kind: 'software',
  url: '',
  repository: '',
  zh: text('名字', '一句话'),
  en: text('Name', 'One line'),
  ...overrides,
})
const fresh = { isNew: true, takenIds: new Set(['say-right']) }

describe('D-195 project validation', () => {
  it('accepts a complete project with empty links', () => {
    expect(validateProject(project(), fresh)).toEqual([])
  })
  it.each([
    ['', 'id-format'],
    ['Has Caps', 'id-format'],
    ['-dash', 'id-format'],
    ['say-right', 'id-taken'],
  ])('new id %j → %s', (id, error) => {
    expect(validateProject(project({ id }), fresh)).toEqual([error])
  })
  it('an existing project is not checked for id (it cannot change)', () => {
    expect(
      validateProject(project({ id: 'say-right' }), {
        isNew: false,
        takenIds: new Set(['say-right']),
      }),
    ).toEqual([])
  })
  it.each([
    ['http://kaili.dev', ['url']],
    ['kaili.dev', ['url']],
    ['https://', ['url']],
    ['https://kaili.dev', []],
  ])('url %j', (url, errors) => {
    expect(validateProject(project({ url }), fresh)).toEqual(errors)
    expect(validateProject(project({ repository: url }), fresh)).toEqual(
      errors.map(() => 'repository'),
    )
  })
  it('names and one-liners are required in both languages', () => {
    expect(
      validateProject(
        project({ zh: text(' ', ''), en: text('', '\n') }),
        fresh,
      ),
    ).toEqual(['zh.name', 'zh.why', 'en.name', 'en.why'])
  })
  it('normalising trims every field', () => {
    expect(
      normalizeProject(
        project({ id: ' x ', url: ' https://a.b ', zh: text(' 名 ', ' 句 ') }),
      ),
    ).toMatchObject({
      id: 'x',
      url: 'https://a.b',
      zh: { name: '名', why: '句' },
    })
  })
})

describe('D-195 build log per project and language', () => {
  const version = (project) => ({
    title: 't',
    summary: 's',
    body: 'b',
    publishedAt: '2026-01-01',
    updatedAt: '2026-01-01',
    category: 'engineering',
    tags: [],
    ...(project ? { project } : {}),
  })
  const posts = [
    { slug: 'a', zh: version('p'), en: version('p') },
    { slug: 'b', zh: version('p') },
    { slug: 'c', zh: version('q'), en: version() },
  ]
  it('one post opens it, several open the list, none shows nothing', () => {
    expect(projectLogs(posts, 'en', 'p')).toEqual({ count: 1, slug: 'a' })
    expect(projectLogs(posts, 'zh', 'p')).toEqual({ count: 2 })
    expect(projectLogs(posts, 'en', 'q')).toEqual({ count: 0 })
  })
  it('a project is shown in one language with its logs', () => {
    expect(projectForLanguage(project({ id: 'p' }), 'en', posts)).toEqual({
      id: 'p',
      kind: 'software',
      url: '',
      repository: '',
      ...text('Name', 'One line'),
      logs: { count: 1, slug: 'a' },
    })
  })
})

describe('D-195 site text validation', () => {
  const about = (title = 'T') => ({
    title,
    lead: 'L',
    paragraphs: [],
    cards: [{ label: 'a', value: 'b' }],
  })
  const site = (overrides = {}) => ({
    axioms: { zh: [{ text: '信', note: '' }], en: [{ text: 'A', note: '' }] },
    about: { zh: about(), en: about() },
    ...overrides,
  })
  it('accepts a minimal complete text', () => {
    expect(validateSiteText(site())).toEqual([])
  })
  it('needs at least one axiom and each axiom text', () => {
    expect(validateSiteText(site({ axioms: { zh: [], en: [] } }))).toEqual([
      'axioms',
    ])
    expect(
      validateSiteText(
        site({
          axioms: {
            zh: [{ text: ' ', note: '' }],
            en: [{ text: 'A', note: '' }],
          },
        }),
      ),
    ).toEqual(['axioms.0.zh'])
  })
  it('About title, lead and every card need both languages', () => {
    const broken = {
      ...about(''),
      lead: '',
      cards: [{ label: '', value: 'x' }],
    }
    expect(
      validateSiteText(site({ about: { zh: about(), en: broken } })),
    ).toEqual(['about.en.title', 'about.en.lead', 'about.cards.0.en'])
  })
  it('languages with different counts are rejected as a whole', () => {
    expect(
      validateSiteText(
        site({ about: { zh: about(), en: { ...about(), cards: [] } } }),
      ),
    ).toEqual(['shape'])
  })
  it('normalising trims and drops empty paragraphs', () => {
    const value = normalizeSiteText(
      site({
        about: {
          zh: { ...about(' T '), paragraphs: [' 一 ', '', '  '] },
          en: about(),
        },
      }),
    )
    expect(value.about.zh).toMatchObject({ title: 'T', paragraphs: ['一'] })
  })
})
