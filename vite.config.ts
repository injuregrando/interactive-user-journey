import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';

// Locally serve /api/generate-journey by loading the same handler Vercel runs.
// In production, Vercel routes /api/* to api/*.ts and this plugin is unused.
function apiHandlerPlugin(): Plugin {
  return {
    name: 'local-api-handler',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/generate-journey')) return next();
        try {
          const mod = await server.ssrLoadModule('/api/generate-journey.ts');
          const body = await readJsonBody(req);
          await mod.default(
            { method: req.method, body, headers: req.headers },
            wrapRes(res),
          );
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Local API error',
            }),
          );
        }
      });
    },
  };
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function wrapRes(res: ServerResponse) {
  return {
    status(code: number) {
      res.statusCode = code;
      return this;
    },
    json(data: unknown) {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(data));
    },
    setHeader(name: string, value: string) {
      res.setHeader(name, value);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), apiHandlerPlugin()],
  server: {
    port: 5173,
  },
});
