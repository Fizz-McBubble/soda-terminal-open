import {
  stored,
  resolvePreviewDefaults,
  previewKey,
  readPreview,
  type SavedPreview,
  type ScheduledPlan,
  type TrialPlacement,
} from './previewValues'
export {
  previewKey,
  readPreview,
  type SavedPreview,
  type ScheduledPlan,
  type TrialPlacement,
  type TrialChoices,
  type PreviewRecord,
} from './previewValues'
import { getScopedId } from '../../accounts/types'
import { activeAccountKey } from '../../accounts/accountSelectionDiagnostic'
import { saveAccountPreference } from '../../accounts/accountPreferenceRepository'
import { database, type SodaDatabase } from '../../db/databaseCore'
import { stableContentHash } from '../../domain/stableContentHash'
import { candidateDiscFactKey } from '../../optimizer/candidateSearchFacts'
import type { DriveDisc } from '../../domain/schemas'
import { getTrainingSource } from './trainingBudget'
import type { ScheduledAgent } from './scheduledAgents'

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

export function previewRevision(agent: ScheduledAgent) {
  const source = getTrainingSource(agent)
  return source ? stableContentHash(source) : null
}
export function discRevision(disc: DriveDisc) {
  return stableContentHash(candidateDiscFactKey(disc))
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
    const proposed: SavedPreview = {
      schema: 1,
      agentId: agent.stableId,
      version: agent.version,
      phase: agent.phase,
      source,
      plan,
      placements,
      revision: (previous?.revision ?? 0) + 1,
    }
    const row = stored.parse({ ...proposed, plan: resolvePreviewDefaults(proposed) })
    await saveAccountPreference(accountId, previewKey(agent), row, db)
    return row
  })
}
