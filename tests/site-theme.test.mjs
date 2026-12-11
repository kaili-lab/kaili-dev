import { describe, expect, it } from 'vitest'

import {
  parseSiteTheme,
  readSiteTheme,
  saveSiteTheme,
} from '../src/features/site-theme.ts'
import { siteThemeBootstrap } from '../src/lib/site-theme-store.ts'

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

describe('D-190 site theme preference', () => {
  it.each([
    ['moss', 'moss'],
    ['bauhaus', 'bauhaus'],
    ['retro', 'retro'],
    ['dark', 'moss'],
    [null, 'moss'],
    [undefined, 'moss'],
  ])('parses %s as %s', (value, expected) => {
    expect(parseSiteTheme(value)).toBe(expected)
  })

  it('reads kaili_theme and falls back to moss', () => {
    expect(readSiteTheme(undefined)).toBe('moss')
    expect(readSiteTheme(memoryStorage({ kaili_theme: 'retro' }))).toBe('retro')
    expect(readSiteTheme(memoryStorage({ kaili_theme: 'sepia' }))).toBe('moss')
  })

  it('stores non-default themes and clears the default', () => {
    const storage = memoryStorage()
    saveSiteTheme(storage, 'bauhaus')
    expect(storage.values.get('kaili_theme')).toBe('bauhaus')
    saveSiteTheme(storage, 'moss')
    expect(storage.values.has('kaili_theme')).toBe(false)
  })

  it('applies the stored theme before paint and survives blocked storage', () => {
    for (const [stored, expected, blocked] of [
      ['retro', 'retro', false],
      ['nope', 'moss', false],
      [null, 'moss', true],
    ]) {
      const dataset = {}
      const localStorage = {
        getItem: () => {
          if (blocked) throw new Error('blocked')
          return stored
        },
      }
      new Function('localStorage', 'document', siteThemeBootstrap)(
        localStorage,
        { documentElement: { dataset } },
      )
      expect(dataset.siteTheme).toBe(expected)
    }
  })
})
