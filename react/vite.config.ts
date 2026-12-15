import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin, UserConfig } from 'vite';

const appDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(appDirectory, '..');
const assetDirectory = path.join(projectDirectory, 'assets');

const mimeTypes: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function legacyDesignAssets(): Plugin {
  return {
    name: 'elvare-legacy-design-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        let pathname: string;
        try {
          pathname = decodeURIComponent(new URL(request.url || '/', 'http://localhost').pathname);
        } catch {
          next();
          return;
        }

        let filePath: string | undefined;
        if (pathname === '/styles.css' || pathname === '/script.js' || pathname === '/favicon.ico'
          || pathname === '/robots.txt' || pathname === '/sitemap.xml') {
          filePath = path.join(projectDirectory, pathname.slice(1));
        } else if (pathname.startsWith('/images/')) {
          const candidate = path.resolve(assetDirectory, pathname.slice('/images/'.length));
          if (!candidate.startsWith(assetDirectory + path.sep)) {
            next();
            return;
          }
          filePath = candidate;
        } else if (pathname.startsWith('/fonts/')) {
          const fontsDirectory = path.join(projectDirectory, 'fonts');
          const candidate = path.resolve(projectDirectory, pathname.slice(1));
          if (!candidate.startsWith(fontsDirectory + path.sep)) {
            next();
            return;
          }
          filePath = candidate;
        }

        if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          next();
          return;
        }

        response.setHeader('Content-Type', mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
        fs.createReadStream(filePath).pipe(response);
      });
    },
    generateBundle() {
      const rootFiles = ['styles.css', 'script.js', 'favicon.ico', 'robots.txt', 'sitemap.xml'];
      for (const file of rootFiles) {
        const source = path.join(projectDirectory, file);
        if (fs.existsSync(source)) {
          this.emitFile({ type: 'asset', fileName: file, source: fs.readFileSync(source) });
        }
      }

      for (const [sourceDirectory, outputDirectory] of [
        [assetDirectory, 'images'],
        [path.join(projectDirectory, 'fonts'), 'fonts'],
      ]) {
        for (const entry of fs.readdirSync(sourceDirectory, { withFileTypes: true })) {
          if (!entry.isFile() || entry.name === '.DS_Store' || entry.name === 'Thumbs.db') continue;
          if (outputDirectory === 'images' && path.extname(entry.name).toLowerCase() === '.woff2') continue;
          this.emitFile({
            type: 'asset',
            fileName: `${outputDirectory}/${entry.name}`,
            source: fs.readFileSync(path.join(sourceDirectory, entry.name)),
          });
        }
      }
    },
  };
}

const config: UserConfig = {
  root: appDirectory,
  envDir: projectDirectory,
  plugins: [legacyDesignAssets()],
  server: {
    fs: {
      allow: [projectDirectory],
    },
  },
  build: {
    outDir: path.join(projectDirectory, 'dist'),
    emptyOutDir: true,
  },
};

export default config;
