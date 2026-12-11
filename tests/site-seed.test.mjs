import { readdirSync, readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'

import seed from '../src/server/data/site-seed.json'

// D-195: the site tables start with the same rows everywhere: the migration
// (production), the local seed (public e2e) and the JSON the test reset uses.
const directory = new URL('../drizzle/', import.meta.url)
const migrations = readdirSync(directory)
  .filter((name) => name.endsWith('.sql'))
  .sort()

function migrated() {
  const database = new DatabaseSync(':memory:')
  database.exec('PRAGMA foreign_keys = ON')
  for (const name of migrations)
    database.exec(readFileSync(new URL(name, directory), 'utf8'))
  return database
}

function siteRows(database) {
  return {
    projects: database
      .prepare('SELECT * FROM site_projects ORDER BY position')
      .all()
      .map((row) => ({
        id: row.id,
        kind: row.kind,
        url: row.url,
        repository: row.repository,
        zh: JSON.parse(row.zh_json),
        en: JSON.parse(row.en_json),
      })),
    positions: database
      .prepare('SELECT position FROM site_projects ORDER BY position')
      .all()
      .map((row) => row.position),
    blocks: Object.fromEntries(
      database
        .prepare('SELECT * FROM site_blocks ORDER BY key')
        .all()
        .map((row) => [
          row.key,
          { zh: JSON.parse(row.zh_json), en: JSON.parse(row.en_json) },
        ]),
    ),
  }
}

const expected = {
  projects: seed.projects,
  positions: seed.projects.map((_, index) => index + 1),
  blocks: { about: seed.about, axioms: seed.axioms },
}

describe('D-195 site seed', () => {
  it('the migration inserts exactly the seed', () => {
    const database = migrated()
    try {
      expect(siteRows(database)).toEqual(expected)
    } finally {
      database.close()
    }
  })

  it('the local seed resets to exactly the seed and links two posts to kaili-v2', () => {
    const database = migrated()
    try {
      database.exec(
        readFileSync(
          new URL('../scripts/seed-local-d1.sql', import.meta.url),
          'utf8',
        ),
      )
      expect(siteRows(database)).toEqual(expected)
      expect(
        database
          .prepare(
            `SELECT article_id, language FROM article_languages
             WHERE published_project_id = 'kaili-v2' ORDER BY article_id, language`,
          )
          .all()
          .map((row) => `${row.article_id}/${row.language}`),
      ).toEqual([
        'boundary-example/en',
        'boundary-example/zh',
        'zh-only-example/zh',
      ])
    } finally {
      database.close()
    }
  })

  it('a linked project cannot be deleted and unknown projects cannot be linked', () => {
    const database = migrated()
    try {
      database.exec(
        readFileSync(
          new URL('../scripts/seed-local-d1.sql', import.meta.url),
          'utf8',
        ),
      )
      expect(() =>
        database.exec(`DELETE FROM site_projects WHERE id = 'kaili-v2'`),
      ).toThrow(/FOREIGN KEY/)
      expect(() =>
        database.exec(
          `UPDATE articles SET project_id = 'nope' WHERE id = 'private-example'`,
        ),
      ).toThrow(/FOREIGN KEY/)
      database.exec(`DELETE FROM site_projects WHERE id = 'local-agent'`)
      expect(
        database.prepare('SELECT COUNT(*) AS count FROM site_projects').get()
          .count,
      ).toBe(seed.projects.length - 1)
    } finally {
      database.close()
    }
  })

  it('placeholder projects carry no links yet (F1)', () => {
    const placeholders = seed.projects.filter((project) =>
      ['local-agent', 'gt1030-pc', 'kaili-v2'].includes(project.id),
    )
    expect(
      placeholders.map((project) => [project.url, project.repository]),
    ).toEqual([
      ['', ''],
      ['', ''],
      ['', ''],
    ])
    expect(
      seed.projects.find((project) => project.id === 'gt1030-pc').kind,
    ).toBe('hardware')
  })
})
