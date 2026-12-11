/**
 * The site's data, adapted from the career-vault's public export (src/data/vault.json, refreshed with
 * `npm run sync-vault`) to the PortfolioData types the pages use.
 *
 * Selection and order:
 * - projects: those with a `rating`, highest first (the vault's portfolio ranking; see projectSelection.ts)
 * - achievements: those with a `featured` position, in that order
 * - experience: newest first; credentials: education, then certifications newest first
 * - skills: only rated items (the pages draw 1–10 bars)
 */
import rawVault from '@/data/vault.json';
import {
  PortfolioData,
  Profile,
  Project,
  Experience,
  TechStackMap,
  Achievement,
  AchievementLink,
  Credential,
  Language,
  MetricItem,
} from '@/types/data';
import { rotatingTitles } from '@/services/profileTitles';
import type { VaultExport, VaultImage, VaultLink, VaultPeriod, VaultProject } from '@/types/vault';
import { shownProjects } from '@/services/projectSelection';

const FALLBACK_IMAGE = '/images/Escano_Business-Profile-Image_Transparent.png';

/** Project URLs used to be /projects/solution-N (data.json ids); keep those links working. */
const LEGACY_PROJECT_IDS: Record<string, string> = {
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

// ── formatting ─────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-06" or "2025-06-14" → "Jun 2025"; "2025" → "2025". */
function monthYear(date?: string): string {
  if (!date) return '';
  const [y, m] = date.split('-');
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}

/** "2022-08-23" → "Aug 23, 2022"; less precise dates fall back to monthYear. */
function fullDate(date?: string): string {
  const [y, m, d] = (date ?? '').split('-');
  return d ? `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}` : monthYear(date);
}

function range(period: VaultPeriod, fmt: (d?: string) => string): string {
  const end = period.end === 'present' ? 'Present' : fmt(period.end);
  return [fmt(period.start), end].filter(Boolean).join(' - ');
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const newestFirst = (a?: string, b?: string) => (b ?? '').localeCompare(a ?? '');

/** Cover image first, then the rest in vault order. */
function gallery(images: VaultImage[]): string[] {
  const cover = images.find((i) => i.cover);
  return [...(cover ? [cover] : []), ...images.filter((i) => i !== cover)].map((i) => i.src);
}

function linkIcon(link: VaultLink): string {
  if (link.icon) return link.icon;
  if (link.kind === 'repo') return 'github';
  if (link.kind === 'live' || link.kind === 'demo') return 'external-link';
  return 'link';
}

/** Cover image if one is marked, else the first. */
const coverImage = (images: VaultImage[]): VaultImage | undefined => images.find((i) => i.cover) ?? images[0];

/** Vault link labels carry notes for Simon in a trailing "(...)"; the site shows the label without it. */
function achievementLink(link: VaultLink): AchievementLink {
  const label = link.label.replace(/\s*\([^()]*\)\s*$/, '').trim() || link.label;
  return { label, title: link.label, url: link.url, kind: link.kind };
}

const RESULT_SLOTS = ['performance', 'scale', 'utility'] as const;

/**
 * The site has three result slots. Projects still written as Performance / Scale / Utility fill them by label;
 * projects whose results are awards fill them in vault order, with the award name kept in the text
 * (the page shows only icon + text). Empty slots have text '' and are not rendered.
 */
function results(p: VaultProject): Project['results'] {
  const byLabel = p.results.some((r) => (RESULT_SLOTS as readonly string[]).includes(r.label.toLowerCase()));
  const pick = (slot: (typeof RESULT_SLOTS)[number], i: number): MetricItem => {
    const r = byLabel ? p.results.find((x) => x.label.toLowerCase() === slot) : p.results[i];
    if (!r) return { icon: '', text: '' };
    return { icon: r.icon ?? '', text: byLabel ? r.text : `${r.label}: ${r.text}` };
  };
  return { performance: pick('performance', 0), scale: pick('scale', 1), utility: pick('utility', 2) };
}

// ── adapter ────────────────────────────────────────────────────

export function adaptVault(vault: VaultExport): PortfolioData {
  const p = vault.profile;
  const profile: Profile = {
    name: p?.name ?? '',
    handle: p?.display_name ?? 'simon-escano',
    role: p?.headline ?? '',
    titles: rotatingTitles(p),
    contact: { email: p?.contact.email ?? '', github: p?.contact.github ?? '', linkedin: p?.contact.linkedin ?? '' },
    mobile: p?.contact.phone ?? '',
    philosophy: p?.philosophy ?? '',
    hobbies: p?.hobbies ?? [],
  };

  const projects: Project[] = shownProjects(vault.projects).map((x) => ({
      id: x.slug,
      title: x.title,
      one_liner: x.one_liner ?? '',
      contributions: x.role ?? '',
      problem: x.problem ?? '',
      goal: x.goal ?? '',
      key_features: x.key_features.map((k) => ({ icon: k.icon ?? '', text: k.text })),
      architecture_diagram_code: x.architecture_mermaid ?? '',
      tech_stack: x.tech_stack.map((t) => ({ name: t.name, role: capitalize(t.role) })),
      stack_reason: x.stack_reason ?? '',
      results: results(x),
      links: x.links.map((l) => ({ icon: linkIcon(l), label: l.label, url: l.url })),
      gallery: gallery(x.images),
      source: 'career-vault',
      rating: x.rating,
    }));

  const experience: Experience[] = [...vault.experience]
    .sort((a, b) => newestFirst(a.period.start, b.period.start))
    .map((e) => ({
      id: e.slug,
      company: e.company,
      role: e.role,
      location: e.location ?? '',
      date_range: range(e.period, monthYear),
      contributions: e.highlights.map((h) => h.text),
    }));

  const tech: TechStackMap = {};
  for (const c of vault.skills) {
    const items = c.items.filter((i) => i.proficiency != null).map((i) => ({ title: i.name, proficiency: i.proficiency! }));
    if (items.length) tech[c.name] = { icon: c.icon ?? '', items };
  }

  const achievements: Achievement[] = vault.achievements
    .filter((a) => a.featured != null)
    .sort((a, b) => a.featured! - b.featured!)
    .map((a) => ({
      id: a.slug,
      title: a.title,
      description: a.description ?? '',
      verifiable: a.verifiable,
      image: coverImage(a.images)?.src ?? FALLBACK_IMAGE,
      imageFocus: coverImage(a.images)?.focus,
      links: a.links.map(achievementLink),
    }));

  const credentials: Credential[] = [
    ...vault.education.map((e) => ({
      id: e.slug,
      type: 'education',
      title: e.honors ? `${e.degree} (${e.honors})` : e.degree,
      institution: e.school,
      date: range(e.period, fullDate),
      description: e.description,
    })),
    ...[...vault.certifications]
      .sort((a, b) => newestFirst(a.date, b.date))
      .map((c) => ({
        id: c.slug,
        type: 'certification',
        title: c.title,
        institution: c.issuer,
        date: monthYear(c.date),
        description: c.description,
        image: coverImage(c.images)?.src,
        imageCaption: coverImage(c.images)?.caption,
        credentialUrl: c.credential_url,
      })),
  ];

  const languages: Language[] = vault.languages.map((l) => ({ title: l.name, proficiency: l.proficiency, level: l.level }));

  return { profile, projects, experience, tech, achievements, credentials, languages };
}

const data: PortfolioData = adaptVault(rawVault as unknown as VaultExport);

export const dataService = {
  getProfile: (): Profile => data.profile,

  getProjects: (): Project[] => data.projects,

  getProjectById: (id: string): Project | undefined => {
    const key = LEGACY_PROJECT_IDS[id] ?? id;
    return data.projects.find((p) => p.id === key || p.title.toLowerCase().replace(/\s+/g, '-') === key.toLowerCase());
  },

  getTopProjects: (count: number = 5): Project[] => {
    return data.projects.slice(0, count);
  },

  getExperience: (): Experience[] => data.experience,

  getTechStack: (): TechStackMap => data.tech,

  getAchievements: (): Achievement[] => data.achievements,

  getCredentials: (): Credential[] => data.credentials,

  getLanguages: (): Language[] => data.languages,
};

export default dataService;
