import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { shownProjects } from './src/services/projectSelection';
import { rotatingTitles } from './src/services/profileTitles';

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
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface HeadProfile {
  name: string;
  display_name?: string;
  headline: string;
  titles?: string[];
  location?: string;
  philosophy?: string;
  contact: { github?: string; linkedin?: string };
  images: { src: string; alt?: string; cover?: boolean }[];
}

/**
 * <title>, description, Open Graph, Twitter and JSON-LD tags for index.html, generated from the vault profile:
 * title = "<display_name> | <headline>", description = philosophy, image = the profile's cover image
 * (else its first). Replaces the <!-- vault-head --> marker; the build fails if the marker or profile is missing.
 */
function headHtml(): string {
  const vault = readVault();
  const p: HeadProfile | null = vault.profile;
  if (!p) throw new Error('vault-head: src/data/vault.json has no public profile');
  const titles = rotatingTitles(p);
  const title = `${p.display_name ?? p.name} | ${p.headline}`;
  const socialTitle = `${p.name} | ${p.headline}`;
  const description = p.philosophy ?? p.headline;
  const img = p.images.find((i) => i.cover) ?? p.images[0];
  const image = img ? `${SITE_URL}${img.src}` : undefined;
  const imageType = img && /\.(webp|png|jpe?g|gif)$/i.exec(img.src)?.[1].toLowerCase().replace('jpg', 'jpeg');
  const keywords = [p.name, p.headline, ...titles.filter((t) => t !== p.headline), p.location].filter(Boolean);
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: p.name,
    jobTitle: p.headline,
    description,
    url: SITE_URL,
    ...(image ? { image } : {}),
    ...(p.location ? { homeLocation: { '@type': 'Place', name: p.location } } : {}),
    sameAs: [p.contact.github, p.contact.linkedin].filter(Boolean),
    knowsAbout: (vault.skills as { name: string }[]).map((c) => c.name),
  };
  const meta = (attr: 'name' | 'property', key: string, value?: string) =>
    value ? `  <meta ${attr}="${key}" content="${esc(value)}" />` : '';
  return [
    `<title>${esc(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'author', p.name),
    meta('name', 'keywords', keywords.join(', ')),
    `  <link rel="canonical" href="${SITE_URL}" />`,
    '',
    '  <!-- Open Graph / Twitter -->',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', p.display_name ?? p.name),
    meta('property', 'og:title', socialTitle),
    meta('property', 'og:description', description),
    meta('property', 'og:url', SITE_URL),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', imageType ? `image/${imageType}` : undefined),
    meta('property', 'og:image:alt', image ? img.alt ?? p.name : undefined),
    // a portrait headshot: the small square card, not the 2:1 large image that would crop it
    meta('name', 'twitter:card', 'summary'),
    meta('name', 'twitter:title', socialTitle),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    '',
    '  <script type="application/ld+json">',
    // "<" escaped so no vault text can close the script tag
    '  ' + JSON.stringify(person, null, 2).replace(/</g, '\\u003c').split('\n').join('\n  '),
    '  </script>',
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n');
}

function vaultHead(): Plugin {
  return {
    name: 'vault-head',
    // build and dev: fill the marker in index.html
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes(HEAD_MARKER)) throw new Error(`vault-head: index.html has no ${HEAD_MARKER} marker`);
        return html.replace(HEAD_MARKER, headHtml());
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
