import admission from '../gameDataPacks/generated/default-team-admission.3.3.json'
import observedUse from '../gameDataPacks/data/reviewed-box-bangboo-use.3.3.json'
import reviewedTeamBangbooComparisons from '../gameDataPacks/data/reviewed-team-bangboo-comparisons.3.4.json'
import { currentReviewedTeamSourceDirections } from '../gameDataPacks/reviewedTeamSourceDirections'
import { getReviewedAgentAttackTypes32 } from '../gameDataPacks/reviewedAgentAttackTypes32'
import { getCurrentAgentNumericContract } from '../calculation/currentAgentNumericContracts'
import { getCurrentAgentEventContract } from '../calculation/currentAgentMechanicContracts'
import { definitionsByGameId } from '../calculation/currentBangbooMechanicDefinitions'
import {
  currentBangbooAgentCompositionKey,
  projectCurrentBangbooComposition32,
} from '../calculation/currentBangbooCompositionIdentity'
import { bangbooFactionCompositionKey } from './bangbooCompositionIdentity'
import { preparedBoxBangbooAlternatives } from './preparedBoxFormationRanking'
import { targetTeamBangbooOptions } from './targetTeamSourceBangbooOptions'

const agentSpecificBangbooKeys = new Set<string>()
for (const definition of Object.values(definitionsByGameId)) {
  for (const clause of [...(definition.allOf ?? []), ...(definition.anyOf ?? [])]) {
    if (clause.key.startsWith('agent:')) agentSpecificBangbooKeys.add(clause.key)
  }
}

let exactOverrideTrios: Set<string> | undefined
function getExactOverrideTrios() {
  if (exactOverrideTrios) return exactOverrideTrios
  const overrides = new Set<string>([
    ...Object.keys(observedUse.preferred),
    ...Object.keys(observedUse.observed),
    ...reviewedTeamBangbooComparisons.entries.map((entry) => entry.members),
  ])
  for (const direction of currentReviewedTeamSourceDirections()) {
    if (direction.sourceBangbooOptionIds?.length) {
      overrides.add([...direction.memberIds].sort().join('|'))
    }
  }
  exactOverrideTrios = overrides
  return overrides
}

const memberSignatureCache = new Map<string, string | null>()
function getMemberBangbooSignature(agentId: string): string | null {
  if (memberSignatureCache.has(agentId)) return memberSignatureCache.get(agentId)!
  if (agentSpecificBangbooKeys.has(currentBangbooAgentCompositionKey(agentId))) {
    memberSignatureCache.set(agentId, null)
    return null
  }
  const contract = getCurrentAgentNumericContract(agentId)
  // Provider identity cannot stand in for attributes, faction or energy use.
  // Share the activation projector's eligibility rules as new agents are reviewed.
  if (!projectCurrentBangbooComposition32([agentId])) {
    memberSignatureCache.set(agentId, null)
    return null
  }
  const eventIdentity = getCurrentAgentEventContract(agentId)?.identity
  const numericIdentity = contract?.identity
  const compIdentity = eventIdentity ?? numericIdentity
  const attackTypes = getReviewedAgentAttackTypes32(agentId)
  if (!compIdentity || !numericIdentity || !attackTypes?.length) {
    memberSignatureCache.set(agentId, null)
    return null
  }
  const sig = [
    compIdentity.attribute,
    compIdentity.specialty,
    bangbooFactionCompositionKey(compIdentity.faction),
    numericIdentity.attribute,
    numericIdentity.specialty,
    eventIdentity?.specialty ?? '',
    [...attackTypes].sort().join(','),
  ].join('/')
  memberSignatureCache.set(agentId, sig)
  return sig
}

const exactCache = new Map<string, readonly string[]>()
const compositionCache = new Map<string, readonly string[]>()

/** Live composition-cached evaluation used both as fallback and by offline reference generators. */
export function computeTeamBangbooActivationAlternatives(memberIds: readonly string[]) {
  if (memberIds.length !== 3 || new Set(memberIds).size !== 3) {
    return targetTeamBangbooOptions({ memberIds }).map((option) => option.bangbooId)
  }
  const trioKey = [...memberIds].sort().join('|')
  const cachedExact = exactCache.get(trioKey)
  if (cachedExact) return [...cachedExact]

  if (!getExactOverrideTrios().has(trioKey)) {
    const s0 = getMemberBangbooSignature(memberIds[0]!)
    const s1 = getMemberBangbooSignature(memberIds[1]!)
    const s2 = getMemberBangbooSignature(memberIds[2]!)
    if (s0 !== null && s1 !== null && s2 !== null) {
      const compKey = [s0, s1, s2].sort().join('|')
      const cachedComp = compositionCache.get(compKey)
      if (cachedComp) {
        exactCache.set(trioKey, cachedComp)
        return [...cachedComp]
      }
      const computed = targetTeamBangbooOptions({ memberIds }).map((option) => option.bangbooId)
      compositionCache.set(compKey, computed)
      exactCache.set(trioKey, computed)
      return [...computed]
    }
  }

  const computed = targetTeamBangbooOptions({ memberIds }).map((option) => option.bangbooId)
  exactCache.set(trioKey, computed)
  return [...computed]
}

/** Current reviewed/mechanic shortlist, without assuming account ownership. */
export function teamBangbooActivationAlternatives(memberIds: readonly string[]) {
  const prepared = preparedBoxBangbooAlternatives(memberIds, admission.catalog)
  if (prepared) return prepared
  return computeTeamBangbooActivationAlternatives(memberIds)
}
