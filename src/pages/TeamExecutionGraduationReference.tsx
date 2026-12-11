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
}: {
  panel: TeamExecutionAttributePanel
  identity: string
}) {
  const copy = useSecondarySurfaceCopy()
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
      label={copy('毕业推荐')}
      variant="button"
      title={copy('毕业推荐适用条件')}
      className="team-execution__graduation-reference"
    >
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
