// The only actions a rule may return. The UI loads this list from GET /api/actions
// and never invents its own choices; saves are checked against it again here.
export const ACTIONS = [
  { value: 'accept', label: 'Accept', severity: 0, meaning: 'Show the price to the customer straight away' },
  { value: 'refer', label: 'Refer to underwriter', severity: 1, meaning: "Put the quote in the underwriter's queue" },
  { value: 'allow', label: 'issue', severity: 2, meaning: 'Tell the customer we can cover this car' },
  { value: 'decline', label: 'Decline', severity: 3, meaning: 'Tell the customer we cannot cover this car' },
  
] as const

export type ActionValue = (typeof ACTIONS)[number]['value']

/** The output column that holds an action, in every rule table. */
export const ACTION_FIELD = 'action'

export function isAction(v: unknown): v is ActionValue {
  return ACTIONS.some((a) => a.value === v)
}

export function actionLabel(v: ActionValue): string {
  return ACTIONS.find((a) => a.value === v)!.label
}

/** The stricter of two actions wins: decline > refer > accept. */
export function stricter(a: ActionValue, b: ActionValue): ActionValue {
  const sev = (x: ActionValue) => ACTIONS.find((a) => a.value === x)!.severity
  return sev(b) > sev(a) ? b : a
}

/**
 * Table cells hold expressions, so an action is stored as a quoted string: 'refer'.
 * Returns the action, null for an empty cell, or undefined if the cell isn't a valid action.
 */
export function parseActionCell(cell: string | undefined): ActionValue | null | undefined {
  const s = (cell ?? '').trim()
  if (s === '') return null
  const m = /^(['"])(.*)\1$/.exec(s)
  return m && isAction(m[2]) ? m[2] : undefined
}
