import { ZenEngine } from '@gorules/zen-engine'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { HttpError, readBody, sendJson } from './http.ts'

// Engine errors arrive as a JSON string like {"nodeId": "...", "source": "..."}
function describeError(e: unknown): { message: string; nodeId?: string } {
  const raw = e instanceof Error ? e.message : String(e)
  try {
    const parsed = JSON.parse(raw)
    return { message: parsed.source ?? raw, nodeId: parsed.nodeId }
  } catch {
    return { message: raw }
  }
}

// One engine for the whole process; createDecision() is cheap per request.
const engine = new ZenEngine()

/** POST /api/simulate   body: { graph, context }   →   engine result with trace */
export async function handleSimulate(req: IncomingMessage, res: ServerResponse) {
  let graph: unknown
  let context: unknown
  try {
    ;({ graph, context } = JSON.parse(await readBody(req)))
    if (!graph || typeof graph !== 'object') throw new Error('Body must include a "graph" object')
  } catch (e) {
    return sendJson(res, e instanceof HttpError ? e.status : 400, describeError(e))
  }

  try {
    const result = await engine.createDecision(graph).evaluate(context ?? {}, { trace: true })
    sendJson(res, 200, result)
  } catch (e) {
    sendJson(res, 422, describeError(e))
  }
}

export function disposeEngine() {
  engine.dispose()
}
