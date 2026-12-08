// Vercel serverless function: POST /api/simulate
// Body: { graph, context } → engine result with trace (same contract as jdm-backend).
// Locally, `npm run dev` forwards /api to ../jdm-backend instead; keep the two in step.
import { ZenEngine } from '@gorules/zen-engine'

// Reused across requests while the function instance stays warm.
const engine = new ZenEngine()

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

export async function POST(request: Request): Promise<Response> {
  let graph: unknown
  let context: unknown
  try {
    ;({ graph, context } = (await request.json()) as { graph?: unknown; context?: unknown })
    if (!graph || typeof graph !== 'object') throw new Error('Body must include a "graph" object')
  } catch (e) {
    return Response.json(describeError(e), { status: 400 })
  }

  try {
    const result = await engine.createDecision(graph).evaluate(context ?? {}, { trace: true })
    return Response.json(result)
  } catch (e) {
    return Response.json(describeError(e), { status: 422 })
  }
}
