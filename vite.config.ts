import { defineConfig, loadEnv, type Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleCoach, type CoachEnv } from './server/coach'

function localCoach(env: CoachEnv): Plugin {
  async function route(req: IncomingMessage, res: ServerResponse, next: () => void) {
    if (req.url !== '/api/coach') {
      next()
      return
    }
    try {
      const chunks: Buffer[] = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 9000) {
          res.writeHead(413).end()
          return
        }
        chunks.push(Buffer.from(chunk))
      }
      const origin = req.headers.origin
      const request = new Request('http://' + req.headers.host + '/api/coach', {
        method: req.method,
        headers: origin ? { origin, cookie: req.headers.cookie ?? '' } : {},
        body: req.method === 'POST' ? Buffer.concat(chunks).toString() : undefined,
      })
      const reply = await handleCoach(request, env)
      res.writeHead(reply.status, Object.fromEntries(reply.headers))
      res.end(await reply.text())
    } catch {
      res.writeHead(500).end('Coach unavailable')
    }
  }
  return {
    name: 'local-science-coach',
    configureServer(server) {
      server.middlewares.use(route)
    },
    configurePreviewServer(server) {
      server.middlewares.use(route)
    },
  }
}
export default defineConfig(({ mode }) => ({
  plugins: [localCoach({ ...loadEnv(mode, process.cwd(), 'COACH_'), ...process.env } as CoachEnv)],
  // Playwright reports can include HTML and Markdown while another test is running.
  server: { watch: { ignored: ['**/test-results/**', '**/playwright-report/**'] } },
  build: { outDir: 'dist/client', chunkSizeWarningLimit: 2000 },
}))
