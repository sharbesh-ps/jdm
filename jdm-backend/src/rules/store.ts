// Stand-in for PG's database: all rules in one JSON file (data/rules.json).
// Writes go to a temp file first and are then renamed, so a crash can't leave half a file.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { SEED_RULES } from './seed.ts'
import type { Rule } from './types.ts'

const FILE = process.env.RULES_FILE ?? resolve(import.meta.dirname, '..', '..', 'data', 'rules.json')

let cache: Rule[] | null = null
let writing: Promise<void> = Promise.resolve()

async function load(): Promise<Rule[]> {
  if (cache) return cache
  try {
    cache = JSON.parse(await readFile(FILE, 'utf8')) as Rule[]
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
    cache = structuredClone(SEED_RULES)
    await persist(cache)
  }
  return cache
}

function persist(rules: Rule[]): Promise<void> {
  // Serialise writes so two saves can't interleave
  writing = writing.then(async () => {
    await mkdir(dirname(FILE), { recursive: true })
    const tmp = `${FILE}.${process.pid}.tmp`
    await writeFile(tmp, JSON.stringify(rules, null, 2))
    await rename(tmp, FILE)
  })
  return writing
}

export async function listRules(): Promise<Rule[]> {
  return [...(await load())].sort((a, b) => a.product.localeCompare(b.product) || a.order - b.order)
}

export async function getRule(id: string): Promise<Rule | undefined> {
  return (await load()).find((r) => r.id === id)
}

/** Applies `change` to a copy of the rule and saves it. Returns the saved rule. */
export async function updateRule(id: string, change: (rule: Rule) => void): Promise<Rule | undefined> {
  const rules = await load()
  const i = rules.findIndex((r) => r.id === id)
  if (i === -1) return undefined
  const next = structuredClone(rules[i])
  change(next)
  rules[i] = next
  await persist(rules)
  return next
}
