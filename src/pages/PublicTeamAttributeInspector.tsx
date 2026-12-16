import { BuildGoalSwitch } from '../components/BuildGoalSwitch'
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
  onSelectAttribute,
  onDeselectAttribute,
}: {
  agentName: string
  agentId?: string
  accountId?: string
  panel: TeamExecutionAttributePanel | null
  matchedAttributeKeys?: ReadonlySet<string>
  selectedAttributeKey?: string | null
  onSelectAttribute?: (keyOrLabel: string) => void
  onDeselectAttribute?: () => void
}) {
  const copy = useSecondarySurfaceCopy()
  const { panel: panel, canSwitch, ready } = useTeamPanelGoal(originalPanel, agentId)
  if (!panel) {
    return (
      <aside className="team-execution__inspector" aria-label={copy('角色详细属性')}>
        <h3>{copy('角色详细属性')}</h3>
        <p role="status">{copy('属性资料尚未就绪，请重新匹配后查看。')}</p>
      </aside>
    )
  }
  const rows = visibleTeamAttributeRows(panel.rows)
  const accountLabel =
    panel.source.outOfCombat.status === 'exact'
      ? '当前面板'
      : panel.source.outOfCombat.status === 'baseline'
        ? '参考面板'
        : '当前面板'
  const proposedLabel = panel.source.current.status === 'exact' ? '方案后' : '六盘贡献'
  return (
    <aside className="team-execution__inspector" aria-label={copy('角色详细属性')}>
      <header className="team-execution__attribute-heading">
        <div>
          <p className="team-execution__panel-kicker">{agentName}</p>
          <h3>{copy('角色详细属性')}</h3>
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
        <p className="team-execution__attribute-notes">{panel.copy.current}</p>
      ) : null}
      {panel.attackSupport ? (
        <p className="team-execution__attribute-notes">
          {copy('入场攻击支援：')}
          {panel.attackSupport.suggested.status === 'supported'
            ? copy('全队 +{0} 攻击力（不计入初始面板）', [
                Math.round(panel.attackSupport.suggested.value!),
              ])
            : panel.attackSupport.suggested.reason}
        </p>
      ) : null}
      <TeamExecutionAttributeTable
        rows={rows}
        label={copy('{0}角色详细属性', [agentName])}
        accountLabel={accountLabel}
        proposedLabel={proposedLabel}
        hasFinalPanel={panel.source.current.status === 'exact'}
        matchedKeys={matchedAttributeKeys}
        selectedKey={selectedAttributeKey}
        onSelectRow={onSelectAttribute}
        onDeselect={onDeselectAttribute}
      />
      {!panel.rows.some((row) => row.targetStatus !== 'missing') ? (
        <p className="team-execution__attribute-notes">{copy('暂无可量化的毕业推荐。')}</p>
      ) : null}
    </aside>
  )
}
