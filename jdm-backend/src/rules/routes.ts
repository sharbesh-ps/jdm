// Pricing-rules API
//   GET  /api/actions             allowed actions for the Action column
//   GET  /api/rules               all rules (folder label + JDM table)
//   GET  /api/rules/:id           one rule
//   PUT  /api/rules/:id           save the table           body: { table, disabledRows? }
//   PUT  /api/rules/:id/status    switch on/off            body: { status }
//   POST /api/quote               price a quote from active rules
// The caller's name comes from the X-User header (prototype stand-in for login).
import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { HttpError, readBody, sendJson } from '../http.ts'
import { ACTIONS, ACTION_FIELD, parseActionCell } from './actions.ts'
import { findBadCells } from './engine.ts'
import { parseQuoteRequest, priceQuote } from './quote.ts'
import { getRule, listRules, updateRule } from './store.ts'
import type { DecisionTable } from './types.ts'

async function readJson(req: IncomingMessage): Promise<unknown> {
  try {
    return JSON.parse(await readBody(req))
  } catch (e) {
    if (e instanceof HttpError) throw e
    throw new HttpError(400, 'Body must be valid JSON')
  }
}

function userOf(req: IncomingMessage): string {
  const name = String(req.headers['x-user'] ?? '').trim().slice(0, 60)
  return name || 'Unknown'
}

/** Checks a table before saving; throws HttpError(422) listing every problem. */
function validateTable(t: unknown): DecisionTable {
  const table = t as DecisionTable
  if (!table || !Array.isArray(table.inputs) || !Array.isArray(table.outputs) || !Array.isArray(table.rules)) {
    throw new HttpError(422, 'Table must have inputs, outputs and rules lists')
  }
  if (table.hitPolicy !== 'first' && table.hitPolicy !== 'collect') {
    throw new HttpError(422, 'Hit policy must be "first" or "collect"')
  }

  // Every row needs a stable id so it can be switched on/off
  for (const row of table.rules) {
    if (typeof row._id !== 'string' || !row._id) row._id = randomUUID()
  }

  const problems: string[] = []
  const actionCols = table.outputs.filter((o) => o.field === ACTION_FIELD)
  table.rules.forEach((row, i) => {
    for (const col of actionCols) {
      if (parseActionCell(row[col.id]) === undefined) {
        problems.push(`Row ${i + 1}: "${row[col.id]}" is not an allowed action`)
      }
    }
  })
  problems.push(...findBadCells(table))
  if (problems.length) throw new HttpError(422, problems.join('; '))
  return table
}

/** Returns true if it handled the request. */
export async function handleRules(req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
  const m = /^\/api\/rules(?:\/([\w-]+)(\/status)?)?$/.exec(path)

  if (path === '/api/actions' && req.method === 'GET') {
    sendJson(res, 200, ACTIONS.map(({ value, label, meaning }) => ({ value, label, meaning })))
    return true
  }

  if (path === '/api/quote' && req.method === 'POST') {
    const parsed = parseQuoteRequest(await readJson(req))
    if (typeof parsed === 'string') throw new HttpError(400, parsed)
    sendJson(res, 200, await priceQuote(parsed))
    return true
  }

  if (!m) return false
  const [, id, status] = m

  if (!id && req.method === 'GET') {
    sendJson(res, 200, await listRules())
  } else if (id && !status && req.method === 'GET') {
    const rule = await getRule(id)
    if (!rule) throw new HttpError(404, `No rule "${id}"`)
    sendJson(res, 200, rule)
  } else if (id && !status && req.method === 'PUT') {
    const body = (await readJson(req)) as { table?: unknown; disabledRows?: unknown }
    const table = validateTable(body?.table)
    if (body.disabledRows !== undefined && !(Array.isArray(body.disabledRows) && body.disabledRows.every((x) => typeof x === 'string'))) {
      throw new HttpError(400, 'disabledRows must be a list of row ids')
    }
    const user = userOf(req)
    const saved = await updateRule(id, (r) => {
      r.table = table
      if (Array.isArray(body.disabledRows)) {
        // Keep only ids of rows that still exist
        const ids = new Set(table.rules.map((row) => row._id))
        r.disabledRows = (body.disabledRows as string[]).filter((x) => ids.has(x))
      }
      r.updatedBy = user
      r.updatedAt = new Date().toISOString()
    })
    if (!saved) throw new HttpError(404, `No rule "${id}"`)
    sendJson(res, 200, saved)
  } else if (id && status && req.method === 'PUT') {
    const body = (await readJson(req)) as { status?: unknown }
    if (body?.status !== 'active' && body?.status !== 'inactive') {
      throw new HttpError(400, 'status must be "active" or "inactive"')
    }
    const user = userOf(req)
    const saved = await updateRule(id, (r) => {
      r.status = body.status as 'active' | 'inactive'
      r.updatedBy = user
      r.updatedAt = new Date().toISOString()
    })
    if (!saved) throw new HttpError(404, `No rule "${id}"`)
    sendJson(res, 200, saved)
  } else {
    throw new HttpError(405, `${req.method} not allowed on ${path}`)
  }
  return true
}
