import { createServerFn } from '@tanstack/react-start'

import {
  normalizeProject,
  normalizeSiteText,
  parseProjectKind,
  validateProject,
  validateSiteText,
  type AboutText,
  type Axiom,
  type ProjectRecord,
  type ProjectText,
  type SiteText,
} from '#/features/site-content'
import { requireAdminFunctionSession } from '#/lib/require-admin-session'
import { runtimeDatabase } from '#/server/data/db'
import {
  deleteProject,
  getSiteText,
  insertProject,
  listProjects,
  moveProject,
  projectReferences,
  putSiteText,
  updateProject,
} from '#/server/data/site'

// D-195: projects and site text. Saving is live: no draft, no publish step.

function object(input: unknown): Record<string, unknown> {
  if (typeof input !== 'object' || input === null)
    throw new Error('Invalid request')
  return input as Record<string, unknown>
}
const text = (value: unknown, name: string) => {
  if (typeof value !== 'string') throw new Error(`Invalid ${name}`)
  return value
}
const array = (value: unknown, name: string) => {
  if (!Array.isArray(value)) throw new Error(`Invalid ${name}`)
  return value as unknown[]
}

function projectText(input: unknown): ProjectText {
  const value = object(input)
  return {
    name: text(value.name, 'name'),
    status: text(value.status, 'status'),
    why: text(value.why, 'why'),
    introduction: text(value.introduction, 'introduction'),
  }
}

function projectInput(input: unknown): ProjectRecord {
  const value = object(input)
  return {
    id: text(value.id, 'id'),
    kind: parseProjectKind(text(value.kind, 'kind')),
    url: text(value.url, 'url'),
    repository: text(value.repository, 'repository'),
    zh: projectText(value.zh),
    en: projectText(value.en),
  }
}

export const listAdminProjects = createServerFn({ method: 'GET' })
  .middleware([requireAdminFunctionSession])
  .handler(async () => {
    const database = await runtimeDatabase()
    const [projects, references] = await Promise.all([
      listProjects(database),
      projectReferences(database),
    ])
    return projects.map((project) => ({
      ...project,
      references: references.get(project.id) ?? 0,
    }))
  })

/** `null` for a new project; `undefined` result when the id is unknown. */
export const loadAdminProject = createServerFn({ method: 'GET' })
  .middleware([requireAdminFunctionSession])
  .validator((input: unknown) => text(input, 'id'))
  .handler(async ({ data }) => {
    const database = await runtimeDatabase()
    const project = (await listProjects(database)).find(
      (item) => item.id === data,
    )
    return project ?? null
  })

export type ProjectSaveResult =
  { ok: true; project: ProjectRecord } | { ok: false; errors: string[] }

export const saveAdminProject = createServerFn({ method: 'POST' })
  .middleware([requireAdminFunctionSession])
  .validator((input: unknown) => {
    const value = object(input)
    if (typeof value.isNew !== 'boolean') throw new Error('Invalid isNew')
    return { isNew: value.isNew, project: projectInput(value.project) }
  })
  .handler(async ({ data }): Promise<ProjectSaveResult> => {
    const database = await runtimeDatabase()
    const project = normalizeProject(data.project)
    const existing = await listProjects(database)
    const takenIds = new Set(existing.map((item) => item.id))
    const errors = validateProject(project, { isNew: data.isNew, takenIds })
    if (errors.length > 0) return { ok: false, errors }
    const now = new Date().toISOString()
    if (data.isNew) {
      if (!(await insertProject(database, project, now)))
        return { ok: false, errors: ['id-taken'] }
    } else if (!(await updateProject(database, project, now)))
      return { ok: false, errors: ['not-found'] }
    return { ok: true, project }
  })

export const removeAdminProject = createServerFn({ method: 'POST' })
  .middleware([requireAdminFunctionSession])
  .validator((input: unknown) => text(input, 'id'))
  .handler(async ({ data }) => deleteProject(await runtimeDatabase(), data))

export const moveAdminProject = createServerFn({ method: 'POST' })
  .middleware([requireAdminFunctionSession])
  .validator((input: unknown): { id: string; direction: 'up' | 'down' } => {
    const value = object(input)
    if (value.direction === 'up' || value.direction === 'down')
      return { id: text(value.id, 'id'), direction: value.direction }
    throw new Error('Invalid direction')
  })
  .handler(async ({ data }) => {
    await moveProject(await runtimeDatabase(), data.id, data.direction)
    return { ok: true as const }
  })

function axiomsInput(input: unknown): Axiom[] {
  return array(input, 'axioms').map((item) => {
    const value = object(item)
    return { text: text(value.text, 'text'), note: text(value.note, 'note') }
  })
}

function aboutInput(input: unknown): AboutText {
  const value = object(input)
  return {
    title: text(value.title, 'title'),
    lead: text(value.lead, 'lead'),
    paragraphs: array(value.paragraphs, 'paragraphs').map((item) =>
      text(item, 'paragraph'),
    ),
    cards: array(value.cards, 'cards').map((item) => {
      const card = object(item)
      return {
        label: text(card.label, 'label'),
        value: text(card.value, 'value'),
      }
    }),
  }
}

export const loadAdminSiteText = createServerFn({ method: 'GET' })
  .middleware([requireAdminFunctionSession])
  .handler(async () => getSiteText(await runtimeDatabase()))

export const saveAdminSiteText = createServerFn({ method: 'POST' })
  .middleware([requireAdminFunctionSession])
  .validator((input: unknown): SiteText => {
    const value = object(input)
    const axioms = object(value.axioms)
    const about = object(value.about)
    return {
      axioms: { zh: axiomsInput(axioms.zh), en: axiomsInput(axioms.en) },
      about: { zh: aboutInput(about.zh), en: aboutInput(about.en) },
    }
  })
  .handler(async ({ data }) => {
    const value = normalizeSiteText(data)
    const errors = validateSiteText(value)
    if (errors.length > 0) return { ok: false as const, errors }
    await putSiteText(await runtimeDatabase(), value, new Date().toISOString())
    return { ok: true as const, text: value }
  })
