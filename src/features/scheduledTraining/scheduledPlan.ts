import { previewPrefix } from './previewKey'

import { z } from 'zod'
import {
  customMainStatsSchema,
  discSetSelectionSchema,
  secondarySetIdsSchema,
} from '../../accounts/developmentComparisonParametersSchema'
import { discSetTarget } from '../../accounts/discSetTarget'
import { getScopedId } from '../../accounts/types'
import { activeAccountKey } from '../../accounts/accountSelectionDiagnostic'
import { saveAccountPreference } from '../../accounts/accountPreferenceRepository'
import { database, type SodaDatabase } from '../../db/databaseCore'
import { stableContentHash } from '../../domain/stableContentHash'
import { candidateDiscFactKey } from '../../optimizer/candidateSearchFacts'
import type { DriveDisc } from '../../domain/schemas'
import { getTrainingSource, shortfall, materialLabels } from './trainingBudget'
import type { ScheduledAgent } from './scheduledAgents'

const agentId = z.string().regex(/^agent-[a-z0-9-]{1,80}$/)
const key = z.string().min(1).max(512)
const preference = z
  .object({
    sets: discSetSelectionSchema.optional(),
    secondarySetIds: secondarySetIdsSchema.optional(),
    mainStats: customMainStatsSchema.optional(),
  })
  .strict()
  .refine((v) => (v.sets ? !!discSetTarget(v.sets, v.secondarySetIds) : !v.secondarySetIds))
const member = z
  .object({
    agentId: z.union([agentId, z.literal('')]),
    preference: preference.optional(),
    engine: z.object({ copyId: key, engineId: key }).strict().optional(),
  })
  .strict()
  .refine((m) => !!m.agentId || (!m.engine && !m.preference))
const skill = z.number().int().min(1).max(12)
const placement = z
  .object({
    agentId,
    slot: z.number().int().min(1).max(6),
    id: key,
    facts: key,
    level: z.number().int().min(0).max(15),
    wearer: key.optional(),
  })
  .strict()
const planSchema = z
  .object({
    targets: z
      .object({
        cap: z.number().int().min(10).max(60).multipleOf(10),
        core: z.number().int().min(0).max(6),
        skills: z
          .object({ basic: skill, dodge: skill, assist: skill, special: skill, chain: skill })
          .strict(),
      })
      .strict(),
    stock: z.record(
      z.string().refine((id) => id === 'xp' || Object.hasOwn(materialLabels, id)),
      z
        .string()
        .max(15)
        .refine((n) => shortfall(0, n) !== 'invalid'),
    ),
    team: z
      .object({ members: z.tuple([member, member, member]), idleOnly: z.boolean() })
      .strict()
      .refine(({ members }) => {
        const agents = members.flatMap((m) => (m.agentId ? [m.agentId] : []))
        const copies = members.flatMap((m) => (m.engine ? [m.engine.copyId] : []))
        return agents.length === new Set(agents).size && copies.length === new Set(copies).size
      }),
  })
  .strict()
export type ScheduledPlan = z.infer<typeof planSchema>
export type TrialChoices = ScheduledPlan['team']
export type TrialPlacement = z.infer<typeof placement>
const stored = z
  .object({
    schema: z.literal(1),
    agentId,
    version: key,
    phase: key,
    source: key,
    plan: planSchema,
    placements: z.array(placement).max(18),
    revision: z.number().int().positive().safe(),
  })
  .strict()
  .refine((row) => {
    const ids = row.plan.team.members.map((m) => m.agentId)
    return (
      row.agentId === ids[0] &&
      (!row.placements.length ||
        (row.placements.length === 18 &&
          new Set(row.placements.map((item) => item.id)).size === 18 &&
          ids.every(
            (id) =>
              id &&
              new Set(row.placements.filter((item) => item.agentId === id).map((item) => item.slot))
                .size === 6,
          )))
    )
  })
export type SavedPreview = z.infer<typeof stored>
export function blankPlan(agent: ScheduledAgent): ScheduledPlan {
  return {
    targets: { cap: 60, core: 6, skills: { basic: 1, dodge: 1, assist: 1, special: 1, chain: 1 } },
    stock: {},
    team: {
      idleOnly: false,
      members: [{ agentId: agent.stableId }, { agentId: '' }, { agentId: '' }],
    },
  }
}

export const previewKey = (agent: ScheduledAgent) =>
  previewPrefix + [agent.version, agent.phase, agent.stableId].join(':')
export function previewRevision(agent: ScheduledAgent) {
  const source = getTrainingSource(agent)
  return source ? stableContentHash(source) : null
}
export function discRevision(disc: DriveDisc) {
  return stableContentHash(candidateDiscFactKey(disc))
}
export type PreviewRecord = { key: string; value: unknown }
export function readPreview(
  agent: ScheduledAgent,
  rows: readonly PreviewRecord[],
): SavedPreview | null | 'invalid' {
  const entries = rows.filter((row) => row.key === previewKey(agent))
  if (!entries.length) return null
  const parsed = stored.safeParse(entries[0]?.value)
  if (entries.length !== 1 || !parsed.success) return 'invalid'
  const value = parsed.data
  return value.agentId === agent.stableId &&
    value.version === agent.version &&
    value.phase === agent.phase
    ? value
    : 'invalid'
}
export async function loadPreview(
  accountId: string,
  agent: ScheduledAgent,
  db: SodaDatabase = database,
) {
  const row = await db.accountPreferences.get(getScopedId(accountId, previewKey(agent)))
  if (!row) return null
  if (row.accountId !== accountId || row.key !== previewKey(agent)) return 'invalid' as const
  return readPreview(agent, [row])
}
// No formal draft, live equipment, or protection references. Backup restores
// change the enclosing preference scope without rewriting a single physical id.
export function savePreview(
  accountId: string,
  agent: ScheduledAgent,
  previous: SavedPreview | null,
  plan: ScheduledPlan,
  placements: TrialPlacement[],
  db: SodaDatabase = database,
) {
  return db.transaction('rw', db.accounts, db.settings, db.accountPreferences, async () => {
    const active = await db.settings.get(activeAccountKey)
    if (active?.value !== accountId || (await db.accounts.get(accountId))?.status !== 'active')
      throw new Error('preview_account_changed')
    const latest = await loadPreview(accountId, agent, db)
    if (latest === 'invalid' || JSON.stringify(latest) !== JSON.stringify(previous))
      throw new Error('preview_changed')
    const source = previewRevision(agent)
    if (!source) throw new Error('preview_not_available')
    const row = stored.parse({
      schema: 1,
      agentId: agent.stableId,
      version: agent.version,
      phase: agent.phase,
      source,
      plan,
      placements,
      revision: (previous?.revision ?? 0) + 1,
    })
    await saveAccountPreference(accountId, previewKey(agent), row, db)
    return row
  })
}
