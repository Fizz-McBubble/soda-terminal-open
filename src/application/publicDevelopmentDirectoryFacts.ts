import type { DevelopmentWorkbenchFactsInput } from './publicDevelopmentWorkbenchFacts'
import type {
  DevelopmentCinemaGuidance,
  DevelopmentDirectoryDecision,
} from './publicDevelopmentDirectoryContract'
import { contentHash } from './contentHash'
import { rosterFingerprintFacts } from './publicRosterFingerprintFacts'
import { publicDevelopmentDirectoryCatalog } from './publicDevelopmentDirectoryCatalog'

export type DevelopmentDirectoryFactsRequest = { input: DevelopmentWorkbenchFactsInput }
export type DevelopmentDirectorySourceDecision = Pick<
  DevelopmentDirectoryDecision,
  'agentId' | 'cinema' | 'skillPriorityGroups' | 'skills'
>
export type DevelopmentDirectoryFacts = {
  contract: 'soda-development-directory-facts/v1'
  authority: 'not_evaluated'
  accountId: string
  inputFingerprint: string
  decisions: DevelopmentDirectorySourceDecision[]
}
export function developmentDirectoryFactsFingerprint({ input }: DevelopmentDirectoryFactsRequest) {
  const { warehouse, drafts, activePlanIds, developmentPriorityAgentIds } = input
  return contentHash({
    warehouse: { ...warehouse, roster: rosterFingerprintFacts(warehouse.roster) },
    drafts,
    activePlanIds,
    developmentPriorityAgentIds,
  })
}
const skillKeys = new Set(['basic', 'dodge', 'assist', 'special', 'chain', 'core'])
const level = (value: unknown) =>
  value === null ||
  (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 16)
const optionalLevel = (value: unknown) => value === undefined || level(value)
// Invalid observed levels can be reported as evidence in a blocked next-level result.
const observedLevel = (value: unknown) =>
  value === null || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
function validNextLevel(value: unknown) {
  if (value == null) return true
  if (typeof value !== 'object' || Array.isArray(value)) return false
  const row = value as Record<string, unknown>
  return (
    ['supported', 'partial', 'no_upgrade', 'unknown', 'unsupported'].includes(String(row.status)) &&
    ['title', 'gainText', 'materialsText', 'tooltip'].every(
      (key) => typeof row[key] === 'string',
    ) &&
    ['fromLevel', 'toLevel', 'fromBaseLevel', 'toBaseLevel'].every((key) =>
      observedLevel(row[key]),
    ) &&
    (row.reasonCode === undefined || typeof row.reasonCode === 'string') &&
    (row.nextAction === undefined || typeof row.nextAction === 'string') &&
    (row.missingInputs === undefined ||
      (Array.isArray(row.missingInputs) &&
        row.missingInputs.every((item) =>
          ['current_level', 'target_level', 'mindscape_bonus'].includes(item),
        )))
  )
}
function validSkill(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const row = value as Record<string, unknown>
  const derived = row.sodaDerived
  return (
    typeof row.key === 'string' &&
    skillKeys.has(row.key) &&
    typeof row.label === 'string' &&
    level(row.targetLevel) &&
    typeof row.priority === 'boolean' &&
    (row.recommended === undefined || typeof row.recommended === 'string') &&
    (row.targetType === undefined ||
      ['exact_integer', 'minimum_reference', 'soda_derived'].includes(String(row.targetType))) &&
    optionalLevel(row.exactTarget) &&
    optionalLevel(row.minimumReference) &&
    validNextLevel(row.nextLevel) &&
    (derived === null ||
      (typeof derived === 'object' &&
        !Array.isArray(derived) &&
        typeof (derived as Record<string, unknown>).band === 'string' &&
        typeof (derived as Record<string, unknown>).label === 'string' &&
        level((derived as Record<string, unknown>).targetLevel) &&
        (derived as Record<string, unknown>).targetLevel !== null &&
        optionalLevel((derived as Record<string, unknown>).baseTargetLevel)))
  )
}

function validCinema(value: DevelopmentCinemaGuidance | null | undefined) {
  if (value == null) return true
  if (
    !Array.isArray(value.key) ||
    !Array.isArray(value.optional) ||
    !Array.isArray(value.investment)
  ) {
    return false
  }
  const milestones = [...value.key, ...value.optional]
  return (
    milestones.every(
      (row) =>
        row &&
        Number.isInteger(row.level) &&
        row.level >= 1 &&
        row.level <= 6 &&
        (row.effect === undefined || typeof row.effect === 'string'),
    ) &&
    new Set(milestones.map((row) => row.level)).size === milestones.length &&
    value.investment.every(
      (row) =>
        row &&
        (row.condition === undefined || typeof row.condition === 'string') &&
        typeof row.sourceUrl === 'string' &&
        row.sourceUrl.startsWith('https://') &&
        Array.isArray(row.steps) &&
        row.steps.length > 1 &&
        row.steps.every((step: unknown) => typeof step === 'string' && /^[0-6]\+[0-5]$/.test(step)),
    )
  )
}
export function isCurrentDevelopmentDirectoryFacts(
  value: DevelopmentDirectoryFacts | null | undefined,
  request: DevelopmentDirectoryFactsRequest,
) {
  if (
    !value ||
    value.contract !== 'soda-development-directory-facts/v1' ||
    value.authority !== 'not_evaluated' ||
    !request.input.warehouse.accountId ||
    value.accountId !== request.input.warehouse.accountId ||
    value.inputFingerprint !== developmentDirectoryFactsFingerprint(request) ||
    !Array.isArray(value.decisions)
  )
    return false
  const eligible = new Set(
    publicDevelopmentDirectoryCatalog
      .filter((entry) => entry.releaseState === 'released' && entry.accountOwnable)
      .map((entry) => entry.stableId),
  )
  const ids = request.input.warehouse.roster.agents
    .filter((agent) => agent.owned && eligible.has(agent.agentId))
    .map((agent) => agent.agentId)
    .sort()
  return (
    value.decisions.every(
      (row) =>
        row &&
        typeof row === 'object' &&
        typeof row.agentId === 'string' &&
        Array.isArray(row.skills) &&
        row.skills.length === skillKeys.size &&
        new Set(row.skills.map((skill) => skill?.key)).size === skillKeys.size &&
        row.skills.every(validSkill) &&
        Array.isArray(row.skillPriorityGroups) &&
        row.skillPriorityGroups.every(
          (group) =>
            Array.isArray(group) &&
            group.every((key) => typeof key === 'string' && skillKeys.has(key)),
        ) &&
        validCinema(row.cinema),
    ) && contentHash(value.decisions.map((row) => row.agentId).sort()) === contentHash(ids)
  )
}
