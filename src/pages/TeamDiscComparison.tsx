import { ExplanationPopover } from '../components/ExplanationPopover'
import type { TeamExecution } from '../decision/teamExecutionProjection'
import { useI18n } from '../i18n'
import { getAgentName } from '../i18n/localizedRosterNames'
import type { TeamExecutionMemberPresentation } from './teamExecutionPresentation'
import { teamDiscChangeLabel } from './teamDiscChangeLabel'
import './team-disc-comparison.css'

/** Only compare a complete equipped set. A known owner still matters without that baseline. */
function changedSlots(member: TeamExecutionMemberPresentation) {
  if (
    member.currentDiscIds.length !== 6 ||
    new Set(member.currentDiscIds).size !== 6 ||
    member.discFacts.length !== 6 ||
    member.discFacts.some(
      (disc) =>
        disc.state === 'recorded' ||
        (disc.state === 'keep') !== member.currentDiscIds.includes(disc.id),
    )
  )
    return null
  return member.discFacts
    .filter((disc) => disc.state === 'change' || disc.state === 'borrow')
    .map((disc) => disc.slot)
    .sort((a, b) => a - b)
}

export function TeamDiscComparison({
  members,
  execution,
  snapshot = false,
}: {
  members: readonly TeamExecutionMemberPresentation[]
  execution?: TeamExecution
  snapshot?: boolean
}) {
  const i18n = useI18n()
  const { locale, t } = i18n
  const comparisons = members.map((member) => ({
    name: member.agentName,
    slots: changedSlots(member),
  }))
  const baseline = snapshot ? t('teamExec.compareSnapshot') : t('teamExec.compareCurrent')
  function summary() {
    if (comparisons.every(({ slots }) => !slots))
      return snapshot ? t('teamExec.snapshotUnavailable') : t('teamExec.currentUnavailable')
    if (comparisons.every(({ slots }) => slots?.length === 0))
      return [baseline, t('teamExec.noDiscChanges')].join(' · ')
    const changes = comparisons.map(({ name, slots }) => {
      const label = !slots
        ? t('teamExec.incompleteRecord')
        : !slots.length
          ? t('teamExec.noDiscChanges')
          : teamDiscChangeLabel(slots, i18n)
      return members.length > 1 ? [name, label].join(locale === 'en' ? ' – ' : ' ') : label
    })
    return [baseline, ...changes].join(' · ')
  }
  const sharedGroups = members.map((member) => {
    const impacts = execution?.members?.find((row) => row.agentId === member.agentId)?.impacts
    return member.discFacts
      .flatMap((disc) => {
        const uses = new Map<string, string>()
        for (const [index, impact] of (impacts ?? []).entries()) {
          if (
            impact.equipment !== 'drive_disc' ||
            impact.agentId === member.agentId ||
            !impact.assetIds.includes(disc.id)
          )
            continue
          const owner = impact.agentId ? getAgentName(impact.agentId) : null
          if (impact.kind === 'current_equipment') {
            if (owner) uses.set('owner:' + impact.agentId, t('teamExec.wornBy', { name: owner }))
            continue
          }
          // The same plan can be both active and saved. Titles need not be unique.
          const key = impact.planId ? 'plan:' + impact.planId : 'unknown:' + index
          if (uses.has(key) && impact.kind !== 'active_plan') continue
          const label =
            impact.kind === 'active_plan'
              ? t('teamExec.activeReference')
              : t('teamExec.savedReference')
          const title =
            impact.planName === '当前方案' && impact.kind === 'active_plan' ? null : impact.planName
          uses.set(key, [label, title, owner].filter(Boolean).join(' · '))
        }
        if (!uses.size) return []
        return [{ id: disc.id, name: member.agentName, slot: disc.slot, uses }]
      })
      .sort((a, b) => a.slot - b.slot)
  })
  const sharedCount = sharedGroups.reduce((total, group) => total + group.length, 0)
  const rows = sharedGroups.flatMap((group) => {
    const first = group[0]
    // Only collapse a whole set with exactly the same owner and plan references.
    const all =
      first &&
      group.length === 6 &&
      group.every(
        ({ slot, uses }, i) =>
          slot === i + 1 &&
          uses.size === first.uses.size &&
          Array.from(uses).every(([key, label]) => first.uses.get(key) === label),
      )
    return (all ? [first] : group).map(({ id, name, slot, uses }) => ({
      id,
      uses,
      label: all
        ? t('teamExec.impactAllSlots', { name })
        : t('teamExec.impactSlot', { name, slot }),
    }))
  })
  return (
    <div className="team-disc-comparison">
      <span>{summary()}</span>
      {sharedCount > 0 && (
        <ExplanationPopover
          label={t('teamExec.impactCount', { count: sharedCount })}
          title={snapshot ? t('teamExec.snapshotImpactTitle') : t('teamExec.impactTitle')}
          align="start"
          closeSignal={members.map((member) => member.agentId).join('|')}
        >
          {rows.map(({ id, label, uses }) => (
            <div key={id}>
              <strong>{label}</strong>
              {Array.from(uses, ([key, use]) => (
                <div key={key}>{use}</div>
              ))}
            </div>
          ))}
        </ExplanationPopover>
      )}
    </div>
  )
}
