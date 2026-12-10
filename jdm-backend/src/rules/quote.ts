// Prices a motor quote from the rules that are switched on.
//
// Each rule's table can return any of these outputs:
//   baseRate     – share of the sum insured (0.03 = 3%); the last rule to give one wins
//   extraCharge  – added on top (0.25 = +25%); all matching charges add up
//   action       – accept / refer / decline; the strictest one wins
//
// premium = sumInsured × baseRate × (1 + total extra charges)
import { type ActionValue, actionLabel, isAction, stricter } from './actions.ts'
import { runTable } from './engine.ts'
import { listRules } from './store.ts'

export type QuoteRequest = {
  product: string
  vehicleType: string
  carAge: number
  driverAge: number
  sumInsured: number
}

type Step = {
  ruleId: string
  name: string
  outcome: string
  rows?: Record<string, unknown>[]
  error?: string
}

export async function priceQuote(req: QuoteRequest) {
  const rules = (await listRules()).filter((r) => r.product === req.product)
  const steps: Step[] = []
  const reasons: string[] = []
  let action: ActionValue = 'accept'
  let baseRate: number | undefined
  let extra = 0

  for (const rule of rules) {
    if (rule.status !== 'active') {
      if (rule.whenOff === 'refer') {
        action = stricter(action, 'refer')
        reasons.push(`"${rule.name}" is switched off, so an underwriter must check this quote`)
        steps.push({ ruleId: rule.id, name: rule.name, outcome: 'off – referred' })
      } else {
        steps.push({ ruleId: rule.id, name: rule.name, outcome: 'off – skipped' })
      }
      continue
    }

    try {
      const rows = await runTable(rule.table, req, rule.disabledRows)
      const off = rule.disabledRows?.length ?? 0
      steps.push({ ruleId: rule.id, name: rule.name, outcome: off ? `ran (${off} row${off > 1 ? 's' : ''} off)` : 'ran', rows })
      for (const row of rows) {
        if (typeof row.baseRate === 'number') baseRate = row.baseRate
        if (typeof row.extraCharge === 'number') extra += row.extraCharge
        if (isAction(row.action)) {
          if (row.action !== 'accept') reasons.push(`"${rule.name}" says ${actionLabel(row.action)}`)
          action = stricter(action, row.action)
        }
      }
    } catch (e) {
      // A broken rule must never silently produce a price
      action = stricter(action, 'refer')
      const error = e instanceof Error ? e.message : String(e)
      reasons.push(`"${rule.name}" failed to run, so an underwriter must check this quote`)
      steps.push({ ruleId: rule.id, name: rule.name, outcome: 'error', error })
    }
  }

  if (rules.length === 0) reasons.push(`No rules exist for ${req.product}`)
  if (baseRate === undefined) {
    action = stricter(action, 'refer')
    reasons.push('No base rate was found, so there is no price')
  }

  const premium =
    baseRate === undefined || action === 'decline' ? null : Math.round(req.sumInsured * baseRate * (1 + extra))

  return {
    premium,
    baseRate: baseRate ?? null,
    extraCharge: extra,
    action,
    actionLabel: actionLabel(action),
    reasons: [...new Set(reasons)],
    steps,
  }
}

/** Checks a quote request body; returns an error message or the typed request. */
export function parseQuoteRequest(body: unknown): QuoteRequest | string {
  if (!body || typeof body !== 'object') return 'Body must be a JSON object'
  const b = body as Record<string, unknown>
  if (typeof b.product !== 'string' || !b.product) return '"product" is required'
  if (typeof b.vehicleType !== 'string' || !b.vehicleType) return '"vehicleType" is required'
  for (const k of ['carAge', 'driverAge', 'sumInsured'] as const) {
    if (typeof b[k] !== 'number' || !Number.isFinite(b[k]) || (b[k] as number) < 0) return `"${k}" must be a number ≥ 0`
  }
  return b as unknown as QuoteRequest
}
