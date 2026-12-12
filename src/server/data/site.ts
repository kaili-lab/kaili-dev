import type { Language } from '#/features/posts'
import {
  parseProjectKind,
  type AboutText,
  type Axiom,
  type ProjectRecord,
  type ProjectText,
  type SiteText,
} from '#/features/site-content'
import type { D1Database, D1PreparedStatement } from '#/server/data/db'
import seed from '#/server/data/site-seed.json'

// D-195: projects, axioms and About live in D1 and are edited in the admin;
// a save is what the public site shows on its next request.

type ProjectRow = {
  id: string
  position: number
  kind: string
  url: string
  repository: string
  zh_json: string
  en_json: string
}
type BlockRow = { key: string; zh_json: string; en_json: string }

const SEED_TIME = '2026-12-11T00:00:00.000Z'

function parseObject(value: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(value)
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : {}
}
const text = (value: unknown) => (typeof value === 'string' ? value : '')
const list = (value: unknown) => (Array.isArray(value) ? value : [])

function projectText(value: string): ProjectText {
  const object = parseObject(value)
  return {
    name: text(object.name),
    status: text(object.status),
    why: text(object.why),
    introduction: text(object.introduction),
  }
}

function toProject(row: ProjectRow): ProjectRecord {
  return {
    id: row.id,
    kind: parseProjectKind(row.kind),
    url: row.url,
    repository: row.repository,
    zh: projectText(row.zh_json),
    en: projectText(row.en_json),
  }
}

export async function listProjects(
  database: D1Database,
): Promise<ProjectRecord[]> {
  const result = await database
    .prepare('SELECT * FROM site_projects ORDER BY position ASC, id ASC')
    .all<ProjectRow>()
  return result.results.map(toProject)
}

/** Articles linked to each project: the editing value or any snapshot. */
export async function projectReferences(
  database: D1Database,
): Promise<Map<string, number>> {
  const result = await database
    .prepare(
      `SELECT project, COUNT(DISTINCT article_id) AS count FROM (
         SELECT project_id AS project, id AS article_id FROM articles
         WHERE project_id IS NOT NULL
         UNION ALL
         SELECT published_project_id, article_id FROM article_languages
         WHERE published_project_id IS NOT NULL
       ) GROUP BY project`,
    )
    .all<{ project: string; count: number }>()
  return new Map(
    result.results.map((row: { project: string; count: number }) => [
      row.project,
      row.count,
    ]),
  )
}

const projectValues = (project: ProjectRecord) => [
  project.kind,
  project.url,
  project.repository,
  JSON.stringify(project.zh),
  JSON.stringify(project.en),
]

/** False when the id is already taken (checked again by the primary key). */
export async function insertProject(
  database: D1Database,
  project: ProjectRecord,
  now: string,
): Promise<boolean> {
  const result = await database
    .prepare(
      `INSERT INTO site_projects
         (id, position, kind, url, repository, zh_json, en_json, updated_at)
       SELECT ?, COALESCE(MAX(position), 0) + 1, ?, ?, ?, ?, ?, ?
       FROM site_projects
       WHERE true
       ON CONFLICT(id) DO NOTHING`,
    )
    .bind(project.id, ...projectValues(project), now)
    .run()
  return (result.meta.changes ?? 0) > 0
}

/** False when the project no longer exists. */
export async function updateProject(
  database: D1Database,
  project: ProjectRecord,
  now: string,
): Promise<boolean> {
  const result = await database
    .prepare(
      `UPDATE site_projects
       SET kind = ?, url = ?, repository = ?, zh_json = ?, en_json = ?,
           updated_at = ?
       WHERE id = ?`,
    )
    .bind(...projectValues(project), now, project.id)
    .run()
  return (result.meta.changes ?? 0) > 0
}

export type ProjectDeleteResult =
  { ok: true } | { ok: false; references: number }

/** Linked projects are kept; the foreign keys refuse a racing delete too. */
export async function deleteProject(
  database: D1Database,
  id: string,
): Promise<ProjectDeleteResult> {
  const references = (await projectReferences(database)).get(id) ?? 0
  if (references > 0) return { ok: false, references }
  try {
    await database
      .prepare('DELETE FROM site_projects WHERE id = ?')
      .bind(id)
      .run()
  } catch {
    return {
      ok: false,
      references: (await projectReferences(database)).get(id) ?? 1,
    }
  }
  return { ok: true }
}

/** Swap a project with its neighbour; nothing happens at either end. */
export async function moveProject(
  database: D1Database,
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  const projects = await database
    .prepare('SELECT id, position FROM site_projects ORDER BY position, id')
    .all<{ id: string; position: number }>()
  const rows: Array<{ id: string; position: number }> = projects.results
  const index = rows.findIndex((row) => row.id === id)
  const neighbour = rows[direction === 'up' ? index - 1 : index + 1]
  if (index < 0 || !neighbour) return
  // Renumber 1..n so equal or missing positions never stall a move.
  const order = rows.map((row) => row.id)
  const target = direction === 'up' ? index - 1 : index + 1
  order[index] = neighbour.id
  order[target] = id
  await database.batch(
    order.map((projectId, position) =>
      database
        .prepare('UPDATE site_projects SET position = ? WHERE id = ?')
        .bind(position + 1, projectId),
    ),
  )
}

function axioms(value: unknown): Axiom[] {
  return list(value).map((item) => {
    const object = (item ?? {}) as Record<string, unknown>
    return { text: text(object.text), note: text(object.note) }
  })
}

function about(value: unknown): AboutText {
  const object = (value ?? {}) as Record<string, unknown>
  return {
    title: text(object.title),
    lead: text(object.lead),
    paragraphs: list(object.paragraphs).map(text),
    cards: list(object.cards).map((card) => {
      const entry = (card ?? {}) as Record<string, unknown>
      return { label: text(entry.label), value: text(entry.value) }
    }),
  }
}

export async function getSiteText(database: D1Database): Promise<SiteText> {
  const result = await database
    .prepare('SELECT key, zh_json, en_json FROM site_blocks')
    .all<BlockRow>()
  const rows = new Map<string, BlockRow>(
    result.results.map((row: BlockRow) => [row.key, row]),
  )
  const read = (key: string, language: Language): unknown => {
    const row = rows.get(key)
    return row
      ? JSON.parse(language === 'zh' ? row.zh_json : row.en_json)
      : null
  }
  return {
    axioms: {
      zh: axioms(read('axioms', 'zh')),
      en: axioms(read('axioms', 'en')),
    },
    about: { zh: about(read('about', 'zh')), en: about(read('about', 'en')) },
  }
}

function blockStatements(
  database: D1Database,
  value: SiteText,
  now: string,
): D1PreparedStatement[] {
  return (['axioms', 'about'] as const).map((key) =>
    database
      .prepare(
        `INSERT INTO site_blocks (key, zh_json, en_json, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET
           zh_json = excluded.zh_json, en_json = excluded.en_json,
           updated_at = excluded.updated_at`,
      )
      .bind(
        key,
        JSON.stringify(value[key].zh),
        JSON.stringify(value[key].en),
        now,
      ),
  )
}

export async function putSiteText(
  database: D1Database,
  value: SiteText,
  now: string,
): Promise<void> {
  await database.batch(blockStatements(database, value, now))
}

/** The rows drizzle/0011 + 0012 produce; tests keep the three copies equal. */
export const siteSeed = {
  projects: seed.projects.map((project) => ({
    ...project,
    kind: parseProjectKind(project.kind),
  })) satisfies ProjectRecord[],
  text: { axioms: seed.axioms, about: seed.about } satisfies SiteText,
}

/**
 * Local/test reset only. Articles must be emptied first: linked projects
 * cannot be deleted.
 */
export async function resetSite(database: D1Database): Promise<void> {
  await database.batch([
    database.prepare('DELETE FROM site_projects'),
    database.prepare('DELETE FROM site_blocks'),
    ...siteSeed.projects.map((project, index) =>
      database
        .prepare(
          `INSERT INTO site_projects
             (id, position, kind, url, repository, zh_json, en_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(project.id, index + 1, ...projectValues(project), SEED_TIME),
    ),
    ...blockStatements(database, siteSeed.text, SEED_TIME),
  ])
}
