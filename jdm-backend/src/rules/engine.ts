import { ZenEngine, evaluateExpressionSync, evaluateUnaryExpressionSync } from '@gorules/zen-engine'
import type { DecisionTable } from './types.ts'

const engine = new ZenEngine()

/** Wraps one table in the smallest JDM graph the engine accepts: input → table → output. */
export function tableToGraph(table: DecisionTable) {
  return {
    nodes: [
      { id: 'input', type: 'inputNode', name: 'Request', position: { x: 0, y: 0 }, content: {} },
      { id: 'table', type: 'decisionTableNode', name: 'Rule', position: { x: 200, y: 0 }, content: table },
      { id: 'output', type: 'outputNode', name: 'Response', position: { x: 400, y: 0 }, content: {} },
    ],
    edges: [
      { id: 'e1', type: 'edge', sourceId: 'input', targetId: 'table' },
      { id: 'e2', type: 'edge', sourceId: 'table', targetId: 'output' },
    ],
  }
}

/** The table without the rows that are switched off (the engine has no notion of on/off rows). */
export function activeRowsOnly(table: DecisionTable, disabledRows: string[] = []): DecisionTable {
  if (!disabledRows.length) return table
  const off = new Set(disabledRows)
  return { ...table, rules: table.rules.filter((r) => !off.has(r._id)) }
}

/** Runs a table. 'first' tables give one row's outputs; 'collect' tables give every matching row's. */
export async function runTable(
  table: DecisionTable,
  input: object,
  disabledRows: string[] = [],
): Promise<Record<string, unknown>[]> {
  const { result } = await engine.createDecision(tableToGraph(activeRowsOnly(table, disabledRows))).evaluate(input)
  if (Array.isArray(result)) return result
  return result && Object.keys(result).length ? [result] : []
}

/**
 * Lists every cell that isn't a valid expression (e.g. "> (" or "foo bar").
 * Input cells are unary tests like "> 10"; output cells are plain expressions like 0.25.
 * Cells are compiled against empty data, so only syntax errors count: a runtime
 * error such as comparing null with 10 is expected here and ignored.
 */
export function findBadCells(table: DecisionTable): string[] {
  const bad: string[] = []
  const check = (cell: string, unary: boolean, where: string) => {
    if (!cell.trim()) return
    try {
      if (unary) evaluateUnaryExpressionSync(cell, { $: null })
      else evaluateExpressionSync(cell, {})
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      let type = ''
      try {
        type = JSON.parse(msg).type
      } catch {
        // not a JSON error; treat as a syntax problem
        type = 'parserError'
      }
      if (type !== 'vmError') bad.push(`${where}: "${cell}" is not a valid expression`)
    }
  }
  table.rules.forEach((row, i) => {
    for (const col of table.inputs) check(row[col.id] ?? '', true, `Row ${i + 1}, ${col.name}`)
    for (const col of table.outputs) check(row[col.id] ?? '', false, `Row ${i + 1}, ${col.name}`)
  })
  return bad
}

export function disposeRulesEngine() {
  engine.dispose()
}
