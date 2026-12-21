import {
  bundledDecisionHashes,
  decisionModelPolicyFacts,
  savedTeamSolutionCalculationAuthorityFacts,
} from './accountDecisionStaticAuthority'
export { savedTeamSolutionCalculationAuthorityFacts } from './accountDecisionStaticAuthority'
import type { CoreWarehouse } from '../accounts/coreFlow'
import type { AgentDiscProfile } from '../assault/engine'
import { contentHash } from '../evaluation/contentHash'
import { rosterFingerprintFacts } from '../application/publicRosterFingerprintFacts'
import { getBoxDecisionWarehouseProfiles } from './boxDecisionWarehouseProfiles'
import { accountOptimizerInputHash } from '../optimizer/accountOptimizerInputHash'
import type { BuildAccountDecisionInput } from './accountDecisionService'

export const accountDecisionFingerprintContract = 'soda-account-decision-fingerprint/v4' as const

export function accountDecisionModelHashForEvidencePolicy(evidencePolicy: string) {
  return contentHash({ ...decisionModelPolicyFacts, valueBenchmarkEvidencePolicy: evidencePolicy })
}

export type AccountDecisionFingerprint = {
  contract: typeof accountDecisionFingerprintContract
  inputHash: string
  components: {
    dataAuthorityHash: string
    accountHash: string
    warehouseHash: string
    rosterHash: string
    planningHash: string
    preferenceHash: string
    profilesHash: string
    optimizerOptionsHash: string
    teamEnginePackHash: string
    planningEvaluationHash: string
    planningAuthorityHash: string
    decisionModelHash: string
  }
}

function sortedRecord(input: Readonly<Record<string, unknown>>) {
  return Object.fromEntries(
    Object.entries(input).sort(([left], [right]) => left.localeCompare(right)),
  )
}

export function resolveDecisionProfiles(
  warehouse: CoreWarehouse,
  suppliedProfiles: AgentDiscProfile[] | undefined,
) {
  const ownedAgentIds = warehouse.roster.agents
    .filter((agent) => agent.owned)
    .map((agent) => agent.agentId)
    .sort((left, right) => left.localeCompare(right))
  const profiles =
    suppliedProfiles ??
    getBoxDecisionWarehouseProfiles(ownedAgentIds, [
      ...new Set(warehouse.discs.map((disc) => disc.setId)),
    ])
  return { ownedAgentIds, profiles }
}

/** Stable read-only identity used by every production stale check for Account Decision inputs. */
export function buildAccountDecisionInputFingerprint({
  warehouse,
  profiles: suppliedProfiles,
  drafts,
  activePlanIds,
  developmentPriorityAgentIds = [],
  preference,
  optimizerOptions = {},
  planningDpsEvaluations = [],
  planningCandidateAuthorities = {},
}: BuildAccountDecisionInput): AccountDecisionFingerprint {
  if (!warehouse.accountId) throw new Error('决策指纹只接受具名活动账户，不能回退到旧表。')
  const { profiles } = resolveDecisionProfiles(warehouse, suppliedProfiles)
  const components = {
    dataAuthorityHash: bundledDecisionHashes.dataAuthorityHash,
    accountHash: contentHash({ accountId: warehouse.accountId }),
    warehouseHash: contentHash(
      [...warehouse.discs].sort((left, right) => left.id.localeCompare(right.id)),
    ),
    // Compatibility hydration adds missing directory rows in memory using the read time as
    // `syncedAt`. Those projection timestamps are not account facts and must not make a read-only
    // snapshot immediately stale. Explicit roster changes still alter their semantic fields.
    rosterHash: contentHash(rosterFingerprintFacts(warehouse.roster)),
    planningHash: contentHash({
      ...(warehouse.reservedWearerDiscIds?.length
        ? { reservedWearerDiscIds: [...warehouse.reservedWearerDiscIds].sort() }
        : {}),
      drafts: [...drafts].sort((left, right) => left.id.localeCompare(right.id)),
      activePlanIds: sortedRecord(activePlanIds),
      developmentPriorityAgentIds: [...developmentPriorityAgentIds].sort((left, right) =>
        left.localeCompare(right),
      ),
    }),
    preferenceHash: contentHash({
      teamCount: preference.teamCount,
      templateIds: [...preference.templateIds].sort(),
      fixedAgentIds: [...preference.fixedAgentIds].sort(),
      fixedBangbooIds: [...preference.fixedBangbooIds].sort(),
      planIdsByAgent: sortedRecord(preference.planIdsByAgent),
    }),
    profilesHash: contentHash(
      [...profiles].sort((left, right) => left.agentId.localeCompare(right.agentId)),
    ),
    optimizerOptionsHash: accountOptimizerInputHash(profiles, optimizerOptions),
    teamEnginePackHash: bundledDecisionHashes.teamEnginePackHash,
    planningEvaluationHash: contentHash(planningDpsEvaluations),
    planningAuthorityHash: contentHash(sortedRecord(planningCandidateAuthorities)),
    decisionModelHash: bundledDecisionHashes.decisionModelHash,
  }
  return {
    contract: accountDecisionFingerprintContract,
    inputHash: contentHash(components),
    components,
  }
}

export function buildSavedTeamSolutionInputComponents(input: BuildAccountDecisionInput) {
  const { components } = buildAccountDecisionInputFingerprint(input)
  return {
    calculationAuthorityHash: contentHash(savedTeamSolutionCalculationAuthorityFacts),
    accountHash: components.accountHash,
    warehouseHash: components.warehouseHash,
    rosterHash: components.rosterHash,
    preferenceHash: components.preferenceHash,
    profilesHash: components.profilesHash,
    optimizerOptionsHash: components.optimizerOptionsHash,
    planningEvaluationHash: components.planningEvaluationHash,
    planningAuthorityHash: components.planningAuthorityHash,
  }
}
