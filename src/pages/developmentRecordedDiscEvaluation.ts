import type { DriveDisc } from '../domain/schemas'
import { discFactFromChoice } from './agentDevelopmentWorkbenchModel'
import type { AccountDiscChoice } from '../optimizer/accountBuildAllocationTypes'
export {
  evaluateDevelopmentRecordedDiscs,
  type DevelopmentDiscScoreOptions,
} from '../application/developmentRecordedDiscEvaluation'
export { applyRecordedDevelopmentMetrics } from '../application/publicDevelopmentDiscScore'

export function developmentDiscFacts(
  agentId: string,
  discs: DriveDisc[],
  choices: AccountDiscChoice[],
) {
  return discs.map((disc) =>
    discFactFromChoice(
      agentId,
      choices.find((choice) => choice.disc.id === disc.id) ?? null,
      disc,
      '当前方案',
    ),
  )
}
