import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
  resolve: {
    alias: [
      {
        find: /^@svgedit\/svgcanvas\/(.*)/,
        replacement: path.resolve(__dirname, 'svgedit-master/packages/svgcanvas/$1')
      },
      {
        find: '@svgedit/svgcanvas',
        replacement: path.resolve(__dirname, 'svgedit-master/packages/svgcanvas/svgcanvas.js')
      }
    ],
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json']
  },
  plugins: [
    {
      // Must run BEFORE Vite processes .html files so they are treated as raw string modules
      name: 'vite-plugin-raw-html-templates',
      enforce: 'pre',
      resolveId(source, importer) {
        // Only intercept relative .html imports from within svgedit-master
        if (
          source.endsWith('.html') &&
          importer &&
          (importer.includes('svgedit-master') || source.startsWith('.'))
        ) {
          // Resolve the absolute path
          const dir = path.dirname(importer)
          const resolved = path.resolve(dir, source)
          if (resolved.includes('svgedit-master') && !resolved.endsWith('index.html')) {
            return resolved + '?raw-html-string'
          }
        }
      },
      load(id) {
        if (id.endsWith('?raw-html-string')) {
          const filePath = id.replace('?raw-html-string', '')
          const rawContent = fs.readFileSync(filePath, 'utf-8')
          return `export default ${JSON.stringify(rawContent)};`
        }
      }
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Logo Creator Studio PRO',
        short_name: 'LogoPro',
        description: 'Professional Vector Logo Designer',
        theme_color: '#0a0a0c',
        background_color: '#0a0a0c',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml'
          }
        ]
      },
      workbox: {
        // index.html must be precached for the SPA navigation fallback
        globPatterns: ['index.html', '**/*.{js,css,ico,png,svg,webmanifest}'],
        globIgnores: ['**/extensions/**'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // <YEAR>
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
    ,
    {
      name: 'replicate-logo-dev',
      configureServer(server) {
        server.middlewares.use('/.netlify/functions/replicate-logo', (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end();
            return;
          }
          const chunks: Buffer[] = [];
          req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
          req.on('end', () => {
            void (async () => {
              try {
                const { handleReplicateRequest } = await import('./src/core/brand/replicateProxy.ts');
                const body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
                const result = await handleReplicateRequest(body, env.REPLICATE_API_TOKEN || process.env.REPLICATE_API_TOKEN);
                res.statusCode = result.status;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(result.body));
              } catch (error) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Error local' }));
              }
            })();
          });
        });
        server.middlewares.use('/api/realesrgan', (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end();
            return;
          }
          const scale = new URL(req.url || '', 'http://localhost').searchParams.get('scale') === '2' ? 2 : 4;
          const chunks: Buffer[] = [];
          req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
          req.on('end', () => {
            void (async () => {
              try {
                const { restoreImage } = await import('./server/realesrganLocal.ts');
                const png = await restoreImage(Buffer.concat(chunks), scale);
                res.statusCode = 200;
                res.setHeader('Content-Type', 'image/png');
                res.end(png);
              } catch (error) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                res.end(error instanceof Error ? error.message : 'No se pudo mejorar la imagen');
              }
            })();
          });
        });
      },
    }
  ],
  server: {
    port: 5174,
    strictPort: true,
    watch: {
      ignored: ['**/entrega-creativecr/**', '**/tools/realesrgan/**']
    }
  }
  }
})
