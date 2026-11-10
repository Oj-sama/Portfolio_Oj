// Serves server-rendered pages in dev and writes them as static HTML on build.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export default function pages() {
  let config;
  return {
    name: 'portfolio-pages',
    configResolved(c) { config = c; },

    configureServer(server) {
      // Content lives outside the client graph, so reload the browser when it changes.
      server.watcher.on('change', (file) => {
        if (/[\\/]site[\\/]/.test(file)) server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url || '/').split('?')[0];
        const base = config.base;
        if (!url.startsWith(base)) return next();
        let path = '/' + url.slice(base.length);
        if (/^\/work\/[a-z0-9-]+$/.test(path) || path === '/about' || path === '/credits') {
          res.statusCode = 301; res.setHeader('Location', base + path.slice(1) + '/'); return res.end();
        }
        try {
          const mod = await server.ssrLoadModule('/site/render.js');
          let html = await mod.renderRoute(path, { base, assets: { js: `${base}src/main.js`, css: [] } });
          if (!html) return next();
          html = await server.transformIndexHtml(url, html);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
        } catch (e) {
          server.ssrFixStacktrace?.(e);
          console.error(e);
          res.statusCode = 500;
          res.end(`<pre>${String(e.stack || e).replace(/</g, '&lt;')}</pre>`);
        }
      });
    },

    // `npm run preview`: serve dist/<route>/index.html like a static host would.
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const base = config.base;
        let path = decodeURIComponent((req.url || '/').split('?')[0]);
        if (!path.startsWith(base)) return next();
        path = '/' + path.slice(base.length);
        if (/\.[a-z0-9]+$/i.test(path)) return next();
        if (!path.endsWith('/')) { res.statusCode = 301; res.setHeader('Location', base + path.slice(1) + '/'); return res.end(); }
        const out = join(config.root, config.build.outDir);
        try {
          const html = await readFile(join(out, path, 'index.html'));
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
        } catch {
          const nf = await readFile(join(out, '404.html')).catch(() => null);
          if (!nf) return next();
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(nf);
        }
      });
    },

    async closeBundle() {
      if (config.command !== 'build') return;
      const out = config.build.outDir;
      const manifest = JSON.parse(await readFile(join(out, '.vite', 'manifest.json'), 'utf8'));
      const entry = manifest['src/main.js'];
      const base = config.base;
      const css = new Set(entry.css || []);
      const preload = new Set();
      const walk = (k) => {
        const m = manifest[k];
        if (!m) return;
        (m.css || []).forEach((c) => css.add(c));
        (m.imports || []).forEach((i) => { preload.add(manifest[i].file); walk(i); });
      };
      walk('src/main.js');
      const assets = { js: base + entry.file, css: [...css].map((c) => base + c), preload: [...preload].map((p) => base + p) };
      const mod = await import(pathToFileURL(join(config.root, 'site', 'render.js')).href + `?t=${Date.now()}`);
      const all = await mod.routes();
      for (const route of [...all, '/404.html']) {
        const html = await mod.renderRoute(route, { base, assets });
        const file = route.endsWith('.html') ? join(out, route) : join(out, route, 'index.html');
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, html, 'utf8');
      }
      console.log(`portfolio-pages: wrote ${all.length + 1} pages`);
    },
  };
}
