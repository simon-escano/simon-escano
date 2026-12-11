import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { LEGACY_PROJECT_IDS, shownProjects } from './src/services/projectSelection';
import { pageTitle, rotatingTitles } from './src/services/profileTitles';

const SITE_URL = 'https://simon-escano.pages.dev';

const readVault = () => JSON.parse(fs.readFileSync(path.resolve(__dirname, 'src/data/vault.json'), 'utf8'));

/**
 * sitemap.xml, generated from the career-vault export (src/data/vault.json): the four top-level pages plus
 * /projects/<slug> for every project the site shows. Legacy /projects/solution-N URLs still resolve in the
 * app but are left out, so search engines only see the canonical slugs. No <lastmod>: the vault has no
 * per-page change date, and a build date would claim every page changed on every deploy.
 */
function sitemapXml(): string {
  const vault = readVault();
  const pages: [string, string][] = [
    ['/', '1.0'],
    ['/projects', '0.9'],
    ['/about', '0.8'],
    ['/contact', '0.8'],
    ...shownProjects<{ slug: string; rating?: number }>(vault.projects).map(
      (p): [string, string] => [`/projects/${encodeURIComponent(p.slug)}`, '0.7'],
    ),
  ];
  const urls = pages.map(
    ([p, priority]) =>
      `  <url>\n    <loc>${SITE_URL}${p}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

function vaultSitemap(): Plugin {
  return {
    name: 'vault-sitemap',
    // build: emit dist/sitemap.xml
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml() });
    },
    // dev: serve the same file at /sitemap.xml
    configureServer(server) {
      server.middlewares.use('/sitemap.xml', (_req, res) => {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.end(sitemapXml());
      });
    },
  };
}

// ── head tags ──────────────────────────────────────────────────

const HEAD_MARKER = '<!-- vault-head -->';
const HEAD_START = '<!-- vault-head:start -->';
const HEAD_END = '<!-- vault-head:end -->';
const DESCRIPTION_MAX = 160;
/** The link-preview card (a design asset kept in public/, not in the vault); the build fails if the file is missing. */
const SHARE_IMAGE = { path: '/og-image.jpg', type: 'image/jpeg', width: 1200, height: 630, alt: 'Simon Escaño, Backend & AI Engineer' };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface HeadProfile {
  name: string;
  display_name?: string;
  headline: string;
  titles?: string[];
  location?: string;
  philosophy?: string;
  seo_description?: string;
  contact: { github?: string; linkedin?: string };
  images: { src: string; alt?: string; cover?: boolean }[];
}

/** A page the build writes its own HTML for: its path, the canonical path it declares, and its description. */
interface HeadRoute {
  path: string;
  canonical: string;
  description: string;
  /** "Projects", "About", a project's title…; null for the home page */
  page: string | null;
}

/** Cuts at the last word boundary within `max` characters and adds "…" (only when it had to cut). */
function trimDescription(text: string, max = DESCRIPTION_MAX): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, '')}…`;
}

/**
 * Every page that gets its own head, each canonical to its own address:
 * /, /projects, /about, /contact (profile `seo_description`, else `philosophy`), /projects/<slug> for every shown
 * project (its `one_liner`, trimmed to ~160 characters), and the legacy /projects/solution-N URLs, whose
 * canonical points at their new slug.
 */
function headRoutes(): HeadRoute[] {
  const vault = readVault();
  const p: HeadProfile | null = vault.profile;
  const siteDescription = trimDescription(p?.seo_description ?? p?.philosophy ?? p?.headline ?? '');
  const page = (path: string, name: string | null): HeadRoute => ({ path, canonical: path, description: siteDescription, page: name });
  const projects = shownProjects<{ slug: string; title: string; rating?: number; one_liner?: string }>(vault.projects);
  const projectRoute = (path: string, pr: (typeof projects)[number]): HeadRoute => ({
    path,
    canonical: `/projects/${encodeURIComponent(pr.slug)}`,
    description: pr.one_liner ? trimDescription(pr.one_liner) : siteDescription,
    page: pr.title,
  });
  const bySlug = new Map(projects.map((pr) => [pr.slug, pr]));
  return [
    page('/', null),
    page('/projects', 'Projects'),
    page('/about', 'About'),
    page('/contact', 'Contact'),
    ...projects.map((pr) => projectRoute(`/projects/${encodeURIComponent(pr.slug)}`, pr)),
    ...Object.entries(LEGACY_PROJECT_IDS)
      .filter(([, slug]) => bySlug.has(slug))
      .map(([legacy, slug]) => projectRoute(`/projects/${legacy}`, bySlug.get(slug)!)),
  ];
}

/**
 * <title>, description, canonical, Open Graph, Twitter and JSON-LD tags for one page, from the vault profile:
 * title = "<page> | <display_name>" ("<display_name> | <headline>" on home; og:title on home is "<name> | <headline>"),
 * JSON-LD description = `seo_description` (else `philosophy`), og/twitter image = public/og-image.jpg (SHARE_IMAGE),
 * JSON-LD image = the profile's cover image (else its first),
 * canonical and og:url = the page's canonical address, description = the route's.
 */
function headHtml(route: HeadRoute): string {
  const vault = readVault();
  const p: HeadProfile | null = vault.profile;
  if (!p) throw new Error('vault-head: src/data/vault.json has no public profile');
  const titles = rotatingTitles(p);
  const handle = p.display_name ?? p.name;
  const title = pageTitle(route.page, handle, p.headline);
  // home keeps the full name for link previews; other pages share their page title
  const socialTitle = route.page ? title : `${p.name} | ${p.headline}`;
  const siteDescription = p.seo_description ?? p.philosophy ?? p.headline;
  const url = route.canonical === '/' ? SITE_URL : `${SITE_URL}${route.canonical}`;
  if (!fs.existsSync(path.resolve(__dirname, 'public', SHARE_IMAGE.path.slice(1)))) {
    throw new Error(`vault-head: share image public${SHARE_IMAGE.path} is missing`);
  }
  const shareImage = `${SITE_URL}${SHARE_IMAGE.path}`;
  // structured data keeps the vault profile photo: schema.org's Person image is a photo of the person
  const photo = p.images.find((i) => i.cover) ?? p.images[0];
  const image = photo ? `${SITE_URL}${photo.src}` : undefined;
  const keywords = [p.name, p.headline, ...titles.filter((t) => t !== p.headline), p.location].filter(Boolean);
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: p.name,
    jobTitle: p.headline,
    description: siteDescription,
    url: SITE_URL,
    ...(image ? { image } : {}),
    ...(p.location ? { homeLocation: { '@type': 'Place', name: p.location } } : {}),
    sameAs: [p.contact.github, p.contact.linkedin].filter(Boolean),
    knowsAbout: (vault.skills as { name: string }[]).map((c) => c.name),
  };
  const meta = (attr: 'name' | 'property', key: string, value?: string) =>
    value ? `  <meta ${attr}="${key}" content="${esc(value)}" />` : '';
  return [
    HEAD_START,
    `  <title>${esc(title)}</title>`,
    meta('name', 'description', route.description),
    meta('name', 'author', p.name),
    meta('name', 'keywords', keywords.join(', ')),
    `  <link rel="canonical" href="${esc(url)}" />`,
    '',
    '  <!-- Open Graph / Twitter -->',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', p.display_name ?? p.name),
    meta('property', 'og:title', socialTitle),
    meta('property', 'og:description', route.description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', shareImage),
    meta('property', 'og:image:type', SHARE_IMAGE.type),
    meta('property', 'og:image:width', String(SHARE_IMAGE.width)),
    meta('property', 'og:image:height', String(SHARE_IMAGE.height)),
    meta('property', 'og:image:alt', SHARE_IMAGE.alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', socialTitle),
    meta('name', 'twitter:description', route.description),
    meta('name', 'twitter:image', shareImage),
    meta('name', 'twitter:image:alt', SHARE_IMAGE.alt),
    '',
    '  <script type="application/ld+json">',
    // "<" escaped so no vault text can close the script tag
    '  ' + JSON.stringify(person, null, 2).replace(/</g, '\\u003c').split('\n').join('\n  '),
    '  </script>',
    `  ${HEAD_END}`,
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n');
}

/** "/projects/pixcell" → "projects/pixcell.html": Cloudflare Pages serves it at /projects/pixcell, no trailing slash. */
const routeFile = (routePath: string) => `${decodeURIComponent(routePath).slice(1)}.html`;

function vaultHead(): Plugin {
  return {
    name: 'vault-head',
    // build and dev: fill the marker in index.html with the head for the requested page (build: the home page)
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!html.includes(HEAD_MARKER)) throw new Error(`vault-head: index.html has no ${HEAD_MARKER} marker`);
        const routes = headRoutes();
        const requested = (ctx.originalUrl ?? '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
        const route = routes.find((r) => r.path === requested) ?? routes[0];
        return html.replace(HEAD_MARKER, headHtml(route));
      },
    },
    // build: one HTML file per page, the finished index.html with that page's head swapped in
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (!index || index.type !== 'asset') throw new Error('vault-head: no index.html in the bundle');
        const html = String(index.source);
        const start = html.indexOf(HEAD_START);
        const end = html.indexOf(HEAD_END);
        if (start < 0 || end < start) throw new Error('vault-head: generated head block not found in index.html');
        for (const route of headRoutes().slice(1)) {
          const source = html.slice(0, start) + headHtml(route).trimStart() + html.slice(end + HEAD_END.length);
          this.emitFile({ type: 'asset', fileName: routeFile(route.path), source });
        }
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), vaultSitemap(), vaultHead()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    open: false,
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['motion'],
          'vendor-gsap': ['gsap'],
          'vendor-ogl': ['ogl'],
          'vendor-icons': ['lucide-react'],
          'vendor-mermaid': ['mermaid'],
          'vendor-three': ['three'],
        },
      },
    },
  },
});
