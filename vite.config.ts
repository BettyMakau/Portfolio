import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'node:path';

import { cloudflare } from "@cloudflare/vite-plugin";

// Change this to your real domain once you have it (used for SEO tags, sitemap and robots.txt).
const SITE_URL = process.env.SITE_URL || 'https://bettymakau.dev';

const seo = (): Plugin => ({
  name: 'seo',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL),
  generateBundle() {
    const today = new Date().toISOString().slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` });
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>
  <url><loc>${SITE_URL}/profile.html</loc><lastmod>${today}</lastmod><priority>0.9</priority></url>
</urlset>
`,
    });
  },
});

// `npm run build` makes the site for hosting. `npm run build:single` inlines everything into one HTML file for previews.
export default defineConfig(({ mode }) => ({
  plugins: [seo(), ...(mode === 'single' ? [viteSingleFile()] : []), cloudflare()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html'), profile: resolve(__dirname, 'profile.html') },
      ...(mode === 'single' ? {} : { output: { manualChunks: (id: string) => (id.includes('node_modules/three') ? 'three' : undefined) } }),
    },
  },
}));
