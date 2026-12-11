/** D-190: the public site's three switchable themes; moss is the default. */
export const SITE_THEMES = ['moss', 'bauhaus', 'retro'] as const
export type SiteTheme = (typeof SITE_THEMES)[number]

export const DEFAULT_SITE_THEME: SiteTheme = 'moss'
export const SITE_THEME_STORAGE_KEY = 'kaili_theme'

export function parseSiteTheme(value: unknown): SiteTheme {
  return SITE_THEMES.includes(value as SiteTheme)
    ? (value as SiteTheme)
    : DEFAULT_SITE_THEME
}

export function readSiteTheme(
  storage: Pick<Storage, 'getItem'> | undefined,
): SiteTheme {
  return parseSiteTheme(storage?.getItem(SITE_THEME_STORAGE_KEY))
}

/** The default is stored as an absence, so a later default change applies. */
export function saveSiteTheme(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  theme: SiteTheme,
) {
  if (theme === DEFAULT_SITE_THEME) storage.removeItem(SITE_THEME_STORAGE_KEY)
  else storage.setItem(SITE_THEME_STORAGE_KEY, theme)
}
