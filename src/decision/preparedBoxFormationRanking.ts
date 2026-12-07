import prepared from '../gameDataPacks/generated/box-default-formation-ranks.3.3.json'
import type { CurrentPlayRanking } from './teamGraduatedRankingProjection'

const positions = new Map(prepared.agentIds.map((id, index) => [id, index]))
const rows = new Map(prepared.formations.map((row) => [row[0], row]))
const templates = prepared.templates as unknown as readonly (CurrentPlayRanking | null)[]
const bangbooShortlists: readonly (readonly string[])[] | undefined =
  'bangbooShortlists' in prepared && Array.isArray(prepared.bangbooShortlists)
    ? (prepared.bangbooShortlists as readonly (readonly string[])[])
    : undefined
const agentCount = positions.size
const defaultPrimaries = new Map(
  'defaultPrimaries' in prepared && Array.isArray(prepared.defaultPrimaries)
    ? (prepared.defaultPrimaries as [number, number][])
    : [],
)

function freezeTemplate(value: unknown) {
  if (!value || typeof value !== 'object') return
  for (const child of Object.values(value)) freezeTemplate(child)
  Object.freeze(value)
}

templates.forEach(freezeTemplate)

function formationRowKey(memberIds: readonly string[]): number {
  if (memberIds.length !== 3) return -1
  let a = positions.get(memberIds[0]!) ?? -1
  let b = positions.get(memberIds[1]!) ?? -1
  let c = positions.get(memberIds[2]!) ?? -1
  if (a < 0 || b < 0 || c < 0) return -1
  if (a > b) [a, b] = [b, a]
  if (b > c) [b, c] = [c, b]
  if (a > b) [a, b] = [b, a]
  if (a === b || b === c) return -1
  return a * agentCount * agentCount + b * agentCount + c
}

export function preparedBoxDefaultPrimary(memberIds: readonly string[]) {
  const index = defaultPrimaries.get(formationRowKey(memberIds))
  return index === undefined ? undefined : prepared.agentIds[index]
}

export function preparedBoxDefaultSystem(memberIds: readonly string[]) {
  const formation = rows.get(formationRowKey(memberIds))
  return formation?.[1] == null ? undefined : templates[formation[1]]?.system
}

export type PreparedBoxDefaultFormationSummary = {
  memberIds: readonly [string, string, string]
  primary: string
  system: string
  score: number
  orderGroup: number
}

/** Enumerate all admitted default formations already packed in the startup index. */
export function listPreparedBoxDefaultFormations(): PreparedBoxDefaultFormationSummary[] {
  const result: PreparedBoxDefaultFormationSummary[] = []
  for (const row of prepared.formations) {
    const key = row[0]
    const templateIndex = row[1]
    if (templateIndex == null) continue
    const template = templates[templateIndex]
    const primaryIndex = defaultPrimaries.get(key)
    if (!template || !template.system || primaryIndex === undefined) continue
    const c = key % agentCount
    const rest = Math.floor(key / agentCount)
    const b = rest % agentCount
    const a = Math.floor(rest / agentCount)
    const idA = prepared.agentIds[a]
    const idB = prepared.agentIds[b]
    const idC = prepared.agentIds[c]
    const primary = prepared.agentIds[primaryIndex]
    if (!idA || !idB || !idC || !primary) continue
    const score = template.graduatedScore?.score ?? 0
    const orderGroup = template.graduatedScore?.orderGroup ?? Number.MAX_SAFE_INTEGER
    result.push({
      memberIds: [idA, idB, idC],
      primary,
      system: template.system,
      score,
      orderGroup,
    })
  }
  return result
}

/** O(1) lookup for precomputed activation-only Bangboo alternatives bound to the current catalog. */
export function preparedBoxBangbooAlternatives(
  memberIds: readonly string[],
  catalogHash: string | null,
): string[] | undefined {
  if (!bangbooShortlists || catalogHash !== prepared.catalog) return undefined
  const key = formationRowKey(memberIds)
  if (key < 0) return undefined
  const row = rows.get(key) as readonly (number | null)[] | undefined
  const index = row?.[3]
  if (typeof index !== 'number') return undefined
  const list = bangbooShortlists[index]
  return list ? [...list] : undefined
}

/** Undefined requests the canonical reader. Null is a recorded unavailable ranking. */
export function preparedBoxFormationRanking(
  memberIds: readonly string[],
  catalogHash: string | null,
) {
  const ranking = readSharedPreparedBoxFormationRanking(memberIds, catalogHash)
  return ranking && structuredClone(ranking)
}

/** Internal ranking projection may borrow frozen template fields. */
export function readSharedPreparedBoxFormationRanking(
  memberIds: readonly string[],
  catalogHash: string | null,
) {
  if (catalogHash !== prepared.catalog) return undefined
  const key = formationRowKey(memberIds)
  if (key < 0) return undefined
  const row = rows.get(key)
  if (!row || row[1] == null) return undefined
  const template = templates[row[1]]
  if (!template) return template
  if (template.genericOrder && row[2] != null) {
    return {
      ...template,
      genericOrder: { ...template.genericOrder, displayOrder: row[2] },
    }
  }
  return template
}
