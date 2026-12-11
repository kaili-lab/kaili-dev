import {
  DEFAULT_SITE_THEME,
  parseSiteTheme,
  saveSiteTheme,
  SITE_THEME_STORAGE_KEY,
  type SiteTheme,
} from '#/features/site-theme'

// Runs in <head> before styles and React so the first paint already has the
// chosen theme (no flash). Storage may be unavailable in private contexts.
export const siteThemeBootstrap = `(() => {
  let theme = ${JSON.stringify(DEFAULT_SITE_THEME)};
  try {
    const stored = localStorage.getItem(${JSON.stringify(SITE_THEME_STORAGE_KEY)});
    if (stored === 'bauhaus' || stored === 'retro') theme = stored;
  } catch {}
  document.documentElement.dataset.siteTheme = theme;
})()`

export function getSiteTheme(): SiteTheme {
  return parseSiteTheme(document.documentElement.dataset.siteTheme)
}

export function getServerSiteTheme(): SiteTheme {
  return DEFAULT_SITE_THEME
}

export function setSiteTheme(theme: SiteTheme) {
  try {
    saveSiteTheme(window.localStorage, theme)
  } catch {
    // Still apply the choice for this page when browser storage is disabled.
  }
  document.documentElement.dataset.siteTheme = theme
  window.dispatchEvent(new Event('sitethemechange'))
}

export function subscribeSiteTheme(onChange: () => void) {
  window.addEventListener('sitethemechange', onChange)
  return () => window.removeEventListener('sitethemechange', onChange)
}
