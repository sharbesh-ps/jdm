// JDM backend: runs decision graphs with @gorules/zen-engine.
//
//   GET  /api/health     → { status: "ok" }
//   POST /api/simulate   → { graph, context } in, engine result (with trace) out
//
// Env: PORT (default 3100), CORS_ORIGIN (optional, e.g. https://jdm.example.com;
// not needed in development because jdm-app's Vite server proxies /api here).
import { createServer } from 'node:http'
import { sendJson } from './http.ts'
import { disposeEngine, handleSimulate } from './simulate.ts'

const PORT = Number(process.env.PORT ?? 3100)
const CORS_ORIGIN = process.env.CORS_ORIGIN

const server = createServer(async (req, res) => {
  const path = (req.url ?? '/').split('?')[0]

  if (CORS_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', CORS_ORIGIN)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    res.setHeader('Vary', 'Origin')
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      return res.end()
    }
  }

  try {
    if (path === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, { status: 'ok' })
    } else if (path === '/api/simulate' && req.method === 'POST') {
      await handleSimulate(req, res)
    } else {
      sendJson(res, 404, { message: `No route for ${req.method} ${path}` })
    }
  } catch (e) {
    console.error(e)
    if (!res.headersSent) sendJson(res, 500, { message: 'Internal server error' })
    else res.end()
  }
})

server.on('error', (e: NodeJS.ErrnoException) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use by another program. Start with a different port, e.g. PORT=3200 npm run dev`)
    console.error(`(then start jdm-app with BACKEND_URL=http://localhost:3200 so it forwards /api there)`)
    process.exit(1)
  }
  throw e
})

server.listen(PORT, () => {
  console.log(`jdm-backend listening on http://localhost:${PORT}`)
})

function shutdown() {
  server.close(() => {
    disposeEngine()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
