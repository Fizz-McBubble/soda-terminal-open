import { BuildGoalSwitch } from '../components/BuildGoalSwitch'
import { useI18n } from '../i18n'
import { teamAttackSupportMessage, teamPlanStatsMessage } from './teamExecutionPlayerText'
import { useTeamPanelGoal } from './useTeamPanelGoal'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { TeamExecutionGraduationReference } from './TeamExecutionGraduationReference'
import { TeamExecutionAttributeTable } from './TeamExecutionAttributeTable'
import { visibleTeamAttributeRows } from './teamExecutionAttributeRows'
import type { TeamExecutionAttributePanel } from './teamExecutionAttributePanel'

/** Reuses the local field identities while preserving public projection boundaries. */
export function PublicTeamAttributeInspector({
  agentName,
  agentId,
  accountId,
  panel: originalPanel,
  matchedAttributeKeys,
  selectedAttributeKey,
  matchedSlots,
  onSelectAttribute,
  onDeselectAttribute,
}: {
  agentName: string
  agentId?: string
  accountId?: string
  panel: TeamExecutionAttributePanel | null
  matchedAttributeKeys?: ReadonlySet<string>
  selectedAttributeKey?: string | null
  matchedSlots?: readonly number[]
  onSelectAttribute?: (keyOrLabel: string) => void
  onDeselectAttribute?: () => void
}) {
  const copy = useSecondarySurfaceCopy()
  const { t } = useI18n()
  const { panel: panel, canSwitch, ready } = useTeamPanelGoal(originalPanel, agentId)
  if (!panel) {
    return (
      <aside className="team-execution__inspector" aria-label={t('teamExec.inspectorAria')}>
        <h3>{t('teamExec.inspectorTitle')}</h3>
        <p role="status">{copy('属性资料尚未就绪，请重新匹配后查看。')}</p>
      </aside>
    )
  }
  const rows = visibleTeamAttributeRows(panel.rows)
  const accountLabel =
    panel.source.outOfCombat.status === 'baseline'
      ? t('teamExec.referenceStats')
      : t('teamExec.currentStats')
  const proposedLabel =
    panel.source.current.status === 'exact'
      ? t('teamExec.colAfterPlan')
      : t('teamExec.colDiscContrib')
  return (
    <aside className="team-execution__inspector" aria-label={t('teamExec.inspectorAria')}>
      <header className="team-execution__attribute-heading">
        <div>
          <p className="team-execution__panel-kicker">{agentName}</p>
          <h3>{t('teamExec.inspectorTitle')}</h3>
        </div>
        <div className="team-execution__attribute-actions">
          {canSwitch && agentId ? <BuildGoalSwitch agentId={agentId} /> : null}
          <TeamExecutionGraduationReference
            ready={ready}
            panel={panel}
            agentId={agentId}
            identity={`${accountId ?? ''}:${agentId ?? agentName}`}
          />
        </div>
      </header>
      {panel.source.current.status === 'missing' && panel.copy.current ? (
        <p className="team-execution__attribute-notes">
          {t(teamPlanStatsMessage(panel.source.current))}
        </p>
      ) : null}
      {panel.attackSupport ? (
        <p className="team-execution__attribute-notes">
          {copy('入场攻击支援：')}
          {panel.attackSupport.suggested.status === 'supported'
            ? copy('全队 +{0} 攻击力（不计入初始面板）', [
                Math.round(panel.attackSupport.suggested.value!),
              ])
            : t(teamAttackSupportMessage(panel.attackSupport.suggested))}
        </p>
      ) : null}
      <TeamExecutionAttributeTable
        rows={rows}
        label={t('teamExec.inspectorTableAria', { name: agentName })}
        accountLabel={accountLabel}
        proposedLabel={proposedLabel}
        hasFinalPanel={panel.source.current.status === 'exact'}
        matchedKeys={matchedAttributeKeys}
        selectedKey={selectedAttributeKey}
        matchedSlots={matchedSlots}
        onSelectRow={onSelectAttribute}
        onDeselect={onDeselectAttribute}
      />
      {!panel.rows.some((row) => row.targetStatus !== 'missing') ? (
        <p className="team-execution__attribute-notes">{copy('暂无可量化的毕业推荐。')}</p>
      ) : null}
    </aside>
  )
}
