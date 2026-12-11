import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { shownProjects } from './src/services/projectSelection';

const SITE_URL = 'https://simon-escano.pages.dev';

/**
 * sitemap.xml, generated from the career-vault export (src/data/vault.json): the four top-level pages plus
 * /projects/<slug> for every project the site shows. Legacy /projects/solution-N URLs still resolve in the
 * app but are left out, so search engines only see the canonical slugs. No <lastmod>: the vault has no
 * per-page change date, and a build date would claim every page changed on every deploy.
 */
function sitemapXml(): string {
  const vault = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'src/data/vault.json'), 'utf8'));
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

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), vaultSitemap()],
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
