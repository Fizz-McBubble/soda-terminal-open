import { recommendTeamDeployment, type TeamDeploymentOrder } from '../decision/teamDeployment'
import { preparedTeamDeployment } from '../application/preparedTeamDeployment'
import { isTeamDeploymentOrder } from '../application/publicTeamDeploymentOrder'
import { getAgentName } from '../i18n/localizedRosterNames'
import { ExplanationPopover } from '../components/ExplanationPopover'
import { useI18n } from '../i18n'

export function TeamDeploymentControl({
  memberIds,
  customOrder,
  playId,
  disabled,
  onChange,
}: {
  memberIds: string[]
  customOrder?: readonly string[]
  playId?: string
  disabled?: boolean
  onChange?: (order: TeamDeploymentOrder | undefined) => void
}) {
  const { t } = useI18n()
  if (memberIds.length !== 3 || new Set(memberIds).size !== 3) return null
  const prepared = preparedTeamDeployment(memberIds, playId)
  const recommended = recommendTeamDeployment({ memberIds })
  const explicitOrder = isTeamDeploymentOrder(customOrder, memberIds) ? customOrder : undefined
  const recommendedOrder = prepared?.order ?? recommended.orderedMemberIds
  const currentOrder = explicitOrder ?? recommendedOrder
  const [first, second, third] = currentOrder
  const hasRecommendation =
    Boolean(prepared) || !['unknown', 'conflict'].includes(recommended.status)
  const equivalentOrders = prepared ? [prepared.order] : recommended.equivalentOrders
  const followsRecommendation = equivalentOrders.some((order) =>
    order.every((id, index) => id === currentOrder[index]),
  )
  const prefix = explicitOrder
    ? t('teamDeploy.current')
    : hasRecommendation
      ? t('teamDeploy.recommended')
      : t('teamDeploy.default')
  const description = t('teamDeploy.summary', { prefix, lead: getAgentName(first) })
  const differsFromRecommendation = Boolean(
    explicitOrder && hasRecommendation && !followsRecommendation,
  )
  const handoffReasons = recommended.orderedMemberIds.every(
    (id, index) => id === recommendedOrder[index],
  )
    ? recommended.handoffReasons
    : []
  return (
    <div className="team-execution__deployment" aria-label={t('teamDeploy.aria')}>
      <span title={currentOrder.map(getAgentName).join(' → ')}>{description}</span>
      {handoffReasons.length || differsFromRecommendation ? (
        <ExplanationPopover label={t('teamDeploy.guideLabel')}>
          {differsFromRecommendation ? <p>{t('teamDeploy.customDiffNote')}</p> : null}
          {handoffReasons.map((reason) => (
            <p key={reason}>{reason}</p>
          ))}
        </ExplanationPopover>
      ) : null}
      {onChange ? (
        <div role="group" aria-label={t('teamDeploy.controlsAria')}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange([second, third, first])}
          >
            {t('teamDeploy.rotateLead')}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange([first, third, second])}
          >
            {t('teamDeploy.swap23')}
          </button>
          {explicitOrder && hasRecommendation ? (
            <button type="button" disabled={disabled} onClick={() => onChange(undefined)}>
              {t('teamDeploy.reset')}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
