import { contentHash } from '../application/contentHash'
import { driveDiscFactIdentity } from '../domain/driveDiscFactIdentity'
import type { DriveDisc } from '../domain/schemas'
import type { AccountDiscChoice, AccountLoadout } from '../optimizer/accountBuildAllocationTypes'
import type { AccountPlanningDraft } from './types'
import type { CoreWarehouse } from './coreWarehouse'

/** Only the card inputs belong to the read-only view. Keep them out of the solver. */
export type TeamDiscDisplayLoadout = {
  agentId: string
  discs: readonly Pick<AccountDiscChoice, 'disc' | 'score' | 'effectiveStatKeys'>[]
}

function factHash(agentId: string, disc: DriveDisc) {
  return contentHash([agentId, disc.id, driveDiscFactIdentity(disc)])
}

export function captureTeamDiscScores(loadout: AccountLoadout) {
  return loadout.discs.map(({ disc, score, effectiveStatKeys }) => ({
    discId: disc.id,
    factHash: factHash(loadout.agentId, disc),
    score,
    ...(effectiveStatKeys === undefined ? {} : { effectiveStatKeys: [...effectiveStatKeys] }),
  }))
}

/** An older plan or a changed physical disc has no applicable saved score. */
export function readSavedTeamDiscScores(
  plan: Pick<AccountPlanningDraft, 'kind' | 'candidateWarehouse' | 'accountId'>,
  warehouse: Pick<CoreWarehouse, 'accountId' | 'discs'>,
): TeamDiscDisplayLoadout[] {
  const saved = plan.candidateWarehouse
  if (plan.kind !== 'team' || saved?.scope !== 'team' || warehouse.accountId !== plan.accountId)
    return []
  const byId = new Map(warehouse.discs.map((disc) => [disc.id, disc]))
  if (byId.size !== warehouse.discs.length) return []
  return saved.loadouts.flatMap(({ agentId, discIds, discScores }) => {
    if (
      !discScores ||
      discScores.length !== discIds.length ||
      new Set(discScores.map((row) => row.discId)).size !== discIds.length ||
      !discScores.every((row) => discIds.includes(row.discId))
    )
      return []
    const discs = discScores.flatMap(({ discId, score, effectiveStatKeys, factHash: expected }) => {
      const disc = byId.get(discId)
      if (!disc || factHash(agentId, disc) !== expected) return []
      return [{ disc, score, effectiveStatKeys }]
    })
    return [{ agentId, discs }]
  })
}
