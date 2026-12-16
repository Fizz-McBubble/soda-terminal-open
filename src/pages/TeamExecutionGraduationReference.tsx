import { readinessReason } from '../components/useBuildGoal'
import { useI18n } from '../i18n'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { EffectDescription } from '../components/EffectDescription'
import { ExplanationPopover } from '../components/ExplanationPopover'
import { playerConditionLines } from '../application/playerDecisionPresentation'
import type { TeamExecutionAttributePanel } from './teamExecutionAttributePanel'
import { resolveDisplayStatLabel } from '../i18n/entityDictionary'

/** Keep sourced targets and skill conditions intact, outside the numeric comparison. */
export function TeamExecutionGraduationReference({
  panel,
  identity,
  agentId,
  ready = false,
}: {
  panel: TeamExecutionAttributePanel
  identity: string
  agentId?: string
  ready?: boolean
}) {
  const copy = useSecondarySurfaceCopy()
  const en = useI18n().locale === 'en'
  const checkpoint = panel.rows.find((row) => row.readiness)?.readiness
  const targets = panel.rows.filter((row) => row.targetStatus !== 'missing')
  const detailedTargets = targets.filter((row) => !row.targetInline)
  if (!targets.length && !panel.source.target.conditions?.length) return null
  const notes = playerConditionLines(
    targets.length
      ? [panel.copy.target]
      : [panel.copy.target, ...(panel.source.target.conditions ?? [])],
  )
  return (
    <ExplanationPopover
      key={identity}
      label={ready ? (en ? 'Details' : '条件说明') : copy('毕业推荐')}
      variant="button"
      title={ready ? (en ? 'Ready conditions' : '达标适用条件') : copy('毕业推荐适用条件')}
      className="team-execution__graduation-reference"
    >
      {checkpoint ? <p>{readinessReason(checkpoint.basis, en, agentId)}</p> : null}
      {notes.map(({ text }) => (
        <p key={text}>
          <EffectDescription text={copy(text)} />
        </p>
      ))}
      {detailedTargets.length ? (
        <dl className="team-execution__graduation-targets">
          {detailedTargets.map((row) => (
            <div key={row.key ?? row.label}>
              <dt>{resolveDisplayStatLabel(row.label)}</dt>
              <dd>
                <EffectDescription text={copy(row.target)} />
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </ExplanationPopover>
  )
}
