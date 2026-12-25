import { stableContentHash } from '../../domain/stableContentHash'
import { paidUpgradeCosts } from '../../calculation/paidUpgradeCosts'
import source from '../../gameDataPacks/data/scheduled-training.3.4.kafka.json'
import type { ScheduledAgent } from './scheduledAgents'

export const skillNames = {
  basic: ['普攻', 'Basic'],
  dodge: ['闪避', 'Dodge'],
  assist: ['支援', 'Assist'],
  special: ['特殊技', 'Special'],
  chain: ['连携技', 'Chain'],
}
export const coreNames = ['—', 'A', 'B', 'C', 'D', 'E', 'F']

export const moves = ['basic', 'dodge', 'assist', 'special', 'chain'] as const
export type TrainingTargets = {
  cap: number
  core: number
  skills: Record<(typeof moves)[number], number>
}
type Costs = Record<string, Record<string, number>>
type Cost = { itemId: string; quantity: number }
type TrainingSource = {
  agentId: string
  sourceSha256: string
  reviewedOn: string
  version: string
  phase: string
  xpByCap: Record<string, number>
  ascensionCosts: Costs
  coreCosts: Costs
  combatCosts: Costs
  discOptions: string[][]
  mainStats: Record<string, string[]>
}

// Preserve reviewed pre-release rows across promotion. An updated table for the
// same character cannot be used to explain what a previous save meant.
const reviewedPreviews = [source]
export function savedTrainingSource(record: {
  agentId: string
  version: string
  phase: string
  source: string
}): TrainingSource | undefined {
  return reviewedPreviews.find(
    (row) =>
      row.agentId === record.agentId &&
      row.version === record.version &&
      row.phase === record.phase &&
      stableContentHash(row) === record.source,
  )
}

export function getTrainingSource(agent: ScheduledAgent): TrainingSource | undefined {
  return reviewedPreviews.find(
    (row) =>
      agent.releaseState === 'scheduled' &&
      agent.stableId === row.agentId &&
      agent.version === row.version &&
      agent.phase === row.phase &&
      agent.rawSha256 === row.sourceSha256,
  )
}

export const materialLabels: Record<string, readonly [string, string]> = {
  '10': ['丁尼', 'Denny'],
  '100213': ['初阶异常认证章', 'Basic Anomaly Certification Seal'],
  '100223': ['高阶异常认证章', 'Advanced Anomaly Certification Seal'],
  '100233': ['掌控者认证章', 'Controller Certification Seal'],
  '110511': ['高维数据·诡运毒锋', 'Higher Dimensional Data: Toxic Edge'],
  '110009': ['吮髓之棘', 'Marrow-Draining Thorn'],
  '100113': ['基础电击芯片', 'Basic Shock Chip'],
  '100123': ['进阶电击芯片', 'Advanced Shock Chip'],
  '100133': ['特化电击芯片', 'Specialized Shock Chip'],
  '100941': ['「仓鼠笼」访问器', 'Hamster Cage Pass'],
}

function stepCosts(row?: Record<string, number>): Cost[] | null {
  if (!row) return null
  const entries = Object.entries(row)
  if (
    !entries.length ||
    entries.some(
      ([key, n]) => !Object.hasOwn(materialLabels, key) || !Number.isSafeInteger(n) || n <= 0,
    )
  )
    return null
  return entries.map(([itemId, quantity]) => ({ itemId, quantity }))
}

/** From a new recruit. Skill targets exclude Cinema levels. Never mix this with a live budget. */
export function trainingBudget(data: TrainingSource, target: TrainingTargets) {
  const { cap, core, skills } = target
  const xp = data.xpByCap[cap]
  if (
    !Number.isInteger(cap / 10) ||
    cap < 10 ||
    cap > 60 ||
    !Number.isSafeInteger(xp) ||
    xp <= 0 ||
    !Number.isInteger(core) ||
    core < 0 ||
    core > 6 ||
    moves.some((key) => !Number.isInteger(skills[key]) || skills[key] < 1 || skills[key] > 12)
  )
    return null
  const parts = [
    paidUpgradeCosts(1, cap / 10, (level) => stepCosts(data.ascensionCosts[level * 10])),
    paidUpgradeCosts(1, core + 1, (level) => stepCosts(data.coreCosts[level])),
    ...moves.map((key) =>
      paidUpgradeCosts(1, skills[key], (level) => stepCosts(data.combatCosts[level])),
    ),
  ]
  const totals = paidUpgradeCosts(0, parts.length, (i) => parts[i] ?? null)
  return totals ? { xp, totals } : null
}

export function shortfall(required: number, value: string) {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const owned = Number(trimmed)
  return /^\d+$/u.test(trimmed) && Number.isSafeInteger(owned)
    ? Math.max(0, required - owned)
    : 'invalid'
}
