/**
 * The job titles the site rotates through (Home hero, navbar, About): the vault profile's `titles`,
 * or just its `headline` when there are none. Shared by dataService (the pages) and the build's head tags
 * (vite.config.ts), so the two can't disagree.
 * No `@/` imports here: vite.config.ts loads this file outside Vite's alias resolution.
 */
export function rotatingTitles(profile: { headline?: string; titles?: string[] } | null | undefined): string[] {
  const titles = (profile?.titles ?? []).map((t) => t.trim()).filter(Boolean);
  if (titles.length) return titles;
  return profile?.headline ? [profile.headline] : [];
}

/** The scrolling banner above each page's contact CTA: the titles in capitals between fixed phrases. */
export function marqueeText(titles: string[], handle: string): string {
  return ['LET\'S BUILD SOMETHING EXTRAORDINARY TOGETHER', ...titles, handle]
    .map((t) => t.toUpperCase())
    .join(' ✦ ') + ' ✦ ';
}

/**
 * The browser title for a page: "<page> | <handle>" (e.g. "PixCell | simon-escano"), or "<handle> | <headline>"
 * for the home page (page null). Shared by the build's per-page HTML (vite.config.ts) and the app's tab title.
 */
export function pageTitle(page: string | null, handle: string, headline: string): string {
  return page ? `${page} | ${handle}` : `${handle} | ${headline}`;
}

/** The page name for a path: "Projects", "About", "Contact", a project's title, or null for home and unknown pages. */
export function pageName(pathname: string, projectTitle: (idOrSlug: string) => string | undefined): string | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/projects') return 'Projects';
  if (path === '/about') return 'About';
  if (path === '/contact') return 'Contact';
  const m = /^\/projects\/([^/]+)$/.exec(path);
  return m ? projectTitle(decodeURIComponent(m[1])) ?? null : null;
}
