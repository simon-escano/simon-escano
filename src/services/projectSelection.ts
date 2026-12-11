/**
 * Which vault projects the site shows, in display order: those with a portfolio `rating`, highest first.
 * Shared by dataService (the pages) and the build's sitemap (vite.config.ts), so the two can't disagree.
 * No `@/` imports here: vite.config.ts loads this file outside Vite's alias resolution.
 */
export function shownProjects<T extends { rating?: number }>(projects: T[]): T[] {
  return projects.filter((p) => p.rating != null).sort((a, b) => b.rating! - a.rating!);
}
