import { ShareButton } from './ShareButton'
import type { TeamExecutionWorkspaceSurfaceProps } from '../../pages/teamExecutionWorkspaceTypes'
import type { TargetTeamEquipmentParameterSelection } from '../../application/calculationQueryContract'

type Props = Pick<TeamExecutionWorkspaceSurfaceProps, 'view' | 'execution' | 'bangbooId'> & {
  schemeSelection?: TargetTeamEquipmentParameterSelection | null
  bangbooLabel: string
  equipmentPending: boolean
}

export function SquadShareButton({
  view,
  execution,
  bangbooId,
  bangbooLabel,
  schemeSelection,
  equipmentPending,
}: Props) {
  return view.members.length === 3 ? (
    <ShareButton
      disabled={equipmentPending}
      source={{
        kind: 'squad',
        bangbooId: schemeSelection?.bangbooId ?? bangbooId,
        bangbooLabel,
        stars: schemeSelection?.bangbooStars ?? execution?.bangbooStar,
        members: () =>
          view.members.map((m) => {
            const choice = schemeSelection?.wEngines.find((w) => w.agentId === m.agentId)
            const engine = execution?.members.find((w) => w.agentId === m.agentId)?.suggested
              .wEngine
            return {
              agentId: m.agentId,
              agentName: m.agentName,
              engineId: choice?.engineId ?? m.suggestedWEngineId,
              engineName: m.suggestedWEngineLabel,
              refinement: choice?.refinement ?? engine?.refinement,
              discs: m.discFacts,
            }
          }),
      }}
    />
  ) : null
}
