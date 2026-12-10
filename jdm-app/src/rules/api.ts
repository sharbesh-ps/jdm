import type { DecisionTableType } from '@gorules/jdm-editor';

export type Action = { value: string; label: string; meaning: string };

export type Rule = {
  id: string;
  name: string;
  product: string;
  status: 'active' | 'inactive';
  whenOff: 'skip' | 'refer';
  order: number;
  updatedBy: string;
  updatedAt: string;
  table: DecisionTableType;
  /** Row ids switched off; removed before the table runs */
  disabledRows?: string[];
};

export type QuoteRequest = {
  product: string;
  vehicleType: string;
  carAge: number;
  driverAge: number;
  sumInsured: number;
};

export type QuoteResult = {
  premium: number | null;
  baseRate: number | null;
  extraCharge: number;
  action: string;
  actionLabel: string;
  reasons: string[];
  steps: { ruleId: string; name: string; outcome: string; rows?: Record<string, unknown>[]; error?: string }[];
};

/** Who is making changes. A prototype stand-in for PG's login. */
export function getUser(): string {
  try {
    return localStorage.getItem('rules.user') ?? '';
  } catch {
    return '';
  }
}
export function setUser(name: string) {
  try {
    localStorage.setItem('rules.user', name);
  } catch {
    // storage unavailable (private window); the name just won't be remembered
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'X-User': getUser(), ...init?.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? `${res.status} ${res.statusText}`);
  return data as T;
}

export const api = {
  actions: () => call<Action[]>('/actions'),
  rules: () => call<Rule[]>('/rules'),
  rule: (id: string) => call<Rule>(`/rules/${id}`),
  saveTable: (id: string, table: DecisionTableType, disabledRows: string[]) =>
    call<Rule>(`/rules/${id}`, { method: 'PUT', body: JSON.stringify({ table, disabledRows }) }),
  setStatus: (id: string, status: Rule['status']) =>
    call<Rule>(`/rules/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  quote: (req: QuoteRequest) => call<QuoteResult>('/quote', { method: 'POST', body: JSON.stringify(req) }),
};

export function formatUpdated(rule: Rule): string {
  const d = new Date(rule.updatedAt);
  return `${rule.updatedBy}, ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}
