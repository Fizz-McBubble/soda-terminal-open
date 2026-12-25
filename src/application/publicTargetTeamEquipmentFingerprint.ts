import {
  teamDiscFitSchema,
  type TeamDiscFit,
} from '../accounts/developmentComparisonParametersSchema'
import {
  koledaFixedEventConditionsInputSchema32,
  type KoledaFixedEventConditionsInput32,
} from './publicKoledaFixedEventConditions32'
import { contentHash } from './contentHash'
import {
  resourceTimelineDeclarationSchema32,
  type ResourceTimelineDeclaration32,
} from '../calculation/resourceTimelineDeclarationContract32'
import {
  luminizeEquipmentComparisonOptionsSchema32,
  type LuminizeEquipmentComparisonOptions32,
} from './publicLuminizeComparison32'

export type TargetTeamEquipmentDisplayParameters = {
  wEngines: Array<{
    agentId: string
    engineId: string
    refinement: number
    level?: number
    ascension?: number
  }>
  discFit?: TeamDiscFit
  potentialByAgentId?: Record<string, number>
  koledaFixedEventConditions32?: KoledaFixedEventConditionsInput32
  luminizeComparison32?: LuminizeEquipmentComparisonOptions32
  resourceTimelineDeclaration32?: ResourceTimelineDeclaration32
  bangbooId: string
  bangbooStars: number
}

/** Stable identity for a player-confirmed equipment selection. */
export function normalizeTargetTeamEquipmentParameters<
  T extends TargetTeamEquipmentDisplayParameters,
>(parameters: T): TargetTeamEquipmentDisplayParameters {
  const fit = parameters.discFit && teamDiscFitSchema.parse(parameters.discFit)
  const entries = Object.entries(fit?.byAgent ?? {}).sort(([a], [b]) => a.localeCompare(b))
  const secondaryEntries = Object.entries(fit?.secondarySetIdsByAgent ?? {})
    .map(([id, ids]) => [id, [...ids].sort()] as const)
    .sort(([a], [b]) => a.localeCompare(b))
  const mainStatEntries = Object.entries(fit?.mainStatsByAgent ?? {})
    .map(
      ([id, stats]) =>
        [
          id,
          {
            ...(stats['4']?.length ? { '4': [...stats['4']].sort() } : {}),
            ...(stats['5']?.length ? { '5': [...stats['5']].sort() } : {}),
            ...(stats['6']?.length ? { '6': [...stats['6']].sort() } : {}),
          },
        ] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b))
  const hasDiscFit = Boolean(
    fit && (fit.idleOnly || entries.length || secondaryEntries.length || mainStatEntries.length),
  )
  const conditions =
    parameters.koledaFixedEventConditions32 === undefined
      ? undefined
      : koledaFixedEventConditionsInputSchema32.parse(parameters.koledaFixedEventConditions32)
  const luminize =
    parameters.luminizeComparison32 === undefined
      ? undefined
      : luminizeEquipmentComparisonOptionsSchema32.parse(parameters.luminizeComparison32)
  const resourceTimeline =
    parameters.resourceTimelineDeclaration32 === undefined
      ? undefined
      : resourceTimelineDeclarationSchema32.parse(parameters.resourceTimelineDeclaration32)
  return {
    ...(hasDiscFit
      ? {
          discFit: {
            idleOnly: fit!.idleOnly,
            byAgent: Object.fromEntries(entries),
            ...(secondaryEntries.length
              ? { secondarySetIdsByAgent: Object.fromEntries(secondaryEntries) }
              : {}),
            ...(mainStatEntries.length
              ? { mainStatsByAgent: Object.fromEntries(mainStatEntries) }
              : {}),
          },
        }
      : {}),
    wEngines: parameters.wEngines
      .map((item) => ({
        agentId: item.agentId,
        engineId: item.engineId,
        refinement: item.refinement,
        ...(item.level === undefined ? {} : { level: item.level }),
        ...(item.ascension === undefined ? {} : { ascension: item.ascension }),
      }))
      .sort((left, right) => left.agentId.localeCompare(right.agentId)),
    ...(parameters.potentialByAgentId === undefined
      ? {}
      : {
          potentialByAgentId: Object.fromEntries(
            Object.entries(parameters.potentialByAgentId).sort(([left], [right]) =>
              left.localeCompare(right),
            ),
          ),
        }),
    ...(conditions === undefined
      ? {}
      : {
          koledaFixedEventConditions32: {
            contract: conditions.contract,
            sourceFingerprint: conditions.sourceFingerprint,
            confirmedUniformConditions: conditions.confirmedUniformConditions,
            furnaceConsumptionBuffActive32: conditions.furnaceConsumptionBuffActive32,
            ...(conditions.furnaceConsumedStacks32 === undefined
              ? {}
              : {
                  furnaceConsumedStacks32: conditions.furnaceConsumedStacks32,
                }),
          },
        }),
    ...(luminize === undefined ? {} : { luminizeComparison32: luminize }),
    ...(resourceTimeline === undefined ? {} : { resourceTimelineDeclaration32: resourceTimeline }),
    bangbooId: parameters.bangbooId,
    bangbooStars: parameters.bangbooStars,
  }
}

export function targetTeamEquipmentParametersFingerprint(
  parameters: TargetTeamEquipmentDisplayParameters,
) {
  return contentHash(normalizeTargetTeamEquipmentParameters(parameters))
}
