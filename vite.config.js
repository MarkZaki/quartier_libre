import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import chatHandler from './api/chat.js';
import ttsHandler from './api/tts.js';

function attachJsonRoute(server, routePath, handler) {
  server.middlewares.use(routePath, async (req, res) => {
    const wrappedRes = {
      status(code) {
        res.statusCode = code;
        return this;
      },
      json(payload) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(payload));
        return this;
      },
    };

    if (req.method === 'GET') {
      await handler(req, wrappedRes);
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    let rawBody = '';
    req.on('data', (chunk) => {
      rawBody += chunk;
    });
    req.on('end', async () => {
      try {
        req.body = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        req.body = {};
      }
      await handler(req, wrappedRes);
    });
  });
}

function localApiProxyPlugin() {
  return {
    name: 'local-api-proxy',
    configureServer(server) {
      attachJsonRoute(server, '/api/chat', chatHandler);
      attachJsonRoute(server, '/api/tts', ttsHandler);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }
  if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
    process.env.GEMINI_MODEL = env.GEMINI_MODEL;
  }

  return {
    plugins: [react(), tailwindcss(), localApiProxyPlugin()],
    define: {
      __HAS_SERVER_GEMINI_KEY__: JSON.stringify(Boolean(env.GEMINI_API_KEY?.trim())),
    },
  };
});
