import type { DiscPreference } from '../../accounts/discPreference'
import { previewPrefix } from './previewKey'

import { z } from 'zod'
import {
  customMainStatsSchema,
  discSetSelectionSchema,
  secondarySetIdsSchema,
} from '../../accounts/developmentComparisonParametersSchema'
import { discSetTarget } from '../../accounts/discSetTarget'
import { shortfall, materialLabels, getTrainingSource, savedTrainingSource } from './trainingBudget'
import { scheduledAgents, type ScheduledAgent } from './scheduledAgents'

export function trialPresets(agent: ScheduledAgent): DiscPreference[] {
  return validatedPresets(getTrainingSource(agent))
}
function validatedPresets(source: ReturnType<typeof getTrainingSource>): DiscPreference[] {
  const stats = customMainStatsSchema.safeParse(source?.mainStats)
  if (!source || !stats.success) return []
  return source.discOptions.flatMap((option) => {
    const parsed = discSetSelectionSchema.safeParse(option)
    if (!parsed.success || !discSetTarget(parsed.data)) return []
    return [{ sets: parsed.data, mainStats: stats.data }]
  })
}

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
export const stored = z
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
// Older saves omitted the first agent's implicit set choice. Only restore it
// from the exact reviewed revision. An explicit empty choice means unrestricted.
export function resolvePreviewDefaults(row: SavedPreview): ScheduledPlan {
  const { plan } = row
  const [lead, second, third] = plan.team.members
  if (lead.preference !== undefined || !(second.agentId || third.agentId || lead.engine))
    return plan
  const preference = validatedPresets(savedTrainingSource(row))[0] ?? {}
  return { ...plan, team: { ...plan.team, members: [{ ...lead, preference }, second, third] } }
}

export const previewKey = (agent: { version: string; phase: string; stableId: string }) =>
  previewPrefix + [agent.version, agent.phase, agent.stableId].join(':')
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

// A catalog update can move a character out of the upcoming directory without
// changing the preference in a backup. Only accept complete, unique identities.
export function previousPreviews(rows: readonly PreviewRecord[]) {
  const active = new Set(scheduledAgents().map(previewKey))
  const candidates = new Map<string, PreviewRecord | null>()
  for (const row of rows) {
    if (!row.key.startsWith(previewPrefix) || active.has(row.key)) continue
    candidates.set(row.key, candidates.has(row.key) ? null : row)
  }
  const result: SavedPreview[] = []
  for (const [key, row] of candidates) {
    if (!row) continue
    const parsed = stored.safeParse(row.value)
    if (!parsed.success) continue
    const { version, phase, agentId } = parsed.data
    if (!/^\d{1,3}\.\d{1,3}$/u.test(version) || !/^phase_i{1,2}$/u.test(phase)) continue
    if (key === previewKey({ version, phase, stableId: agentId }))
      result.push(
        savedTrainingSource(parsed.data)
          ? { ...parsed.data, plan: resolvePreviewDefaults(parsed.data) }
          : parsed.data,
      )
  }
  return result.sort(
    (a, b) =>
      b.version.localeCompare(a.version, 'en', { numeric: true }) ||
      b.phase.localeCompare(a.phase) ||
      a.agentId.localeCompare(b.agentId),
  )
}
