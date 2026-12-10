/** A decision table, exactly as JDM stores it in a decisionTableNode's content. */
export type DecisionTable = {
  hitPolicy: 'first' | 'collect'
  inputs: { id: string; name: string; field?: string }[]
  outputs: { id: string; name: string; field?: string }[]
  rules: Record<string, string>[]
  [key: string]: unknown
}

/**
 * A pricing rule: PG's "folder" (the metadata JDM can't store) around the JDM table.
 * - status: only active rules run in a quote
 * - whenOff: what a quote does while this rule is off
 */
export type Rule = {
  id: string
  name: string
  product: string
  status: 'active' | 'inactive'
  whenOff: 'skip' | 'refer'
  order: number
  updatedBy: string
  updatedAt: string
  table: DecisionTable
  /** Row ids (_id) switched off. PG removes them before the table reaches the engine. */
  disabledRows?: string[]
}
