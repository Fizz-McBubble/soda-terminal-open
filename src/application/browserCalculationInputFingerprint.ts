import type { AccountDecisionQueryInput } from './calculationQueryContract'
import { contentHash } from './contentHash'
import { projectRemoteAccountDecisionInput } from './remoteCalculationInput'

type Observation = { serialized: string; digest: string }
const observed = new WeakMap<AccountDecisionQueryInput, Observation>()
// Worker capture and the final database reread create distinct objects. Share
// the most recent projection without keeping it alive after the inputs go away.
let latest: WeakRef<Observation> | undefined

/** A light, synchronous UI change detector. The Worker returns the authoritative core fingerprint. */
export function browserCalculationInputFingerprint(input: AccountDecisionQueryInput): string {
  const projected = projectRemoteAccountDecisionInput(input)
  const serialized = JSON.stringify(projected)
  const recent = latest?.deref()
  let entry = observed.get(input)
  // A caller can edit the same object in place. Both paths require exact equality.
  if (entry?.serialized !== serialized) {
    entry =
      recent?.serialized === serialized
        ? recent
        : { serialized, digest: digestProjection(projected) }
    observed.set(input, entry)
  }
  if (entry !== recent && typeof WeakRef === 'function') latest = new WeakRef(entry)
  return entry.digest
}

function digestProjection(projected: AccountDecisionQueryInput) {
  return contentHash({
    ...projected,
    // The core fingerprint treats this legacy display preference as non-calculating.
    preference: { ...projected.preference, favoriteAgentIds: [] },
    drafts: [...projected.drafts].sort((a, b) => a.id.localeCompare(b.id)),
    warehouse: {
      ...projected.warehouse,
      discs: [...projected.warehouse.discs].sort((a, b) => a.id.localeCompare(b.id)),
      roster: {
        ...projected.warehouse.roster,
        updatedAt: undefined,
        agents: [...projected.warehouse.roster.agents]
          .sort((a, b) => a.agentId.localeCompare(b.agentId))
          .map((agent) => ({ ...agent, syncedAt: undefined })),
      },
    },
  })
}
