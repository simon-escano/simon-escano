/**
 * Which vault projects the site shows, in display order: those with a portfolio `rating`, highest first.
 * Shared by dataService (the pages) and the build's sitemap (vite.config.ts), so the two can't disagree.
 * No `@/` imports here: vite.config.ts loads this file outside Vite's alias resolution.
 */
export function shownProjects<T extends { rating?: number }>(projects: T[]): T[] {
  return projects.filter((p) => p.rating != null).sort((a, b) => b.rating! - a.rating!);
}

/** Project URLs used to be /projects/solution-N (data.json ids); keep those links working. */
export const LEGACY_PROJECT_IDS: Record<string, string> = {
  'solution-0': 'night-shift-at-freddys',
  'solution-1': 'seizuki',
  'solution-2': 'dittobase',
  'solution-3': 'pawductive',
  'solution-4': 'fasaar',
  'solution-5': 'teknotes',
  'solution-6': 'fashion-mnist-classifier',
  'solution-7': 'autopbi',
  'solution-8': 'sprout',
  'solution-9': 'pixcell',
  'solution-10': 'stemiflow',
  'solution-11': 'gitlore',
  'solution-12': 'lupus-lens',
  'solution-13': 'kaagapai',
  'solution-14': 'trellis',
};
