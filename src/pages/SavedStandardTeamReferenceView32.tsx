import type {
  TargetTeamStandardReferenceRequest32,
  TargetTeamStandardReferenceResult32,
} from '../application/targetTeamStandardReference32'
import { planningEventDisplayLabel32 } from '../application/planningEventDisplay32'
import { getAgentName } from '../i18n/localizedRosterNames'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { conditionDraftKey32 } from './standardReferenceEventDraft32'
import {
  StandardReferenceCultivation32,
  StandardReferenceRecipe32,
} from './StandardTeamReferenceReferenceView32'

export function SavedStandardTeamReferenceView32({
  savedReference,
  savedRequest,
  onClose,
}: {
  savedReference: TargetTeamStandardReferenceResult32
  savedRequest?: TargetTeamStandardReferenceRequest32
  onClose: () => void
}) {
  const copy = useSecondarySurfaceCopy()
  return (
    <div className="standard-reference-form">
      <StandardReferenceCultivation32 result={savedReference} />
      <StandardReferenceRecipe32 result={savedReference} />
      {savedReference.status !== 'selected' ? (
        <p>{copy('保存时尚未生成完整标准参考；账户配装记录保持独立。')}</p>
      ) : null}
      <details>
        <summary>{copy('保存时的比较动作与条件')}</summary>
        {savedRequest?.stage === 'select' && savedRequest.declarations ? (
          savedRequest.declarations.occurrences.map((row) => (
            <div key={row.occurrenceId}>
              <p>
                {getAgentName(row.ownerAgentId)} ·{' '}
                {planningEventDisplayLabel32(row.ownerAgentId, row.eventId) ??
                  copy('保存的动作名称')}{' '}
                · {row.atSeconds}
                {copy('秒')}
                {row.durationSeconds === undefined
                  ? ''
                  : copy('，持续{0}秒', [row.durationSeconds])}
              </p>
              <ul>
                {row.conditions.map((condition) => {
                  const def = savedReference.metadata?.events
                    .find(
                      (event) =>
                        event.ownerAgentId === row.ownerAgentId && event.eventId === row.eventId,
                    )
                    ?.conditions.find(
                      (def) =>
                        def.providerAgentId === condition.providerAgentId &&
                        def.referenceKey === condition.referenceKey,
                    )
                  return (
                    <li key={conditionDraftKey32(condition)}>
                      {getAgentName(condition.providerAgentId)} ·{' '}
                      {copy('{0}：', [copy(def?.label ?? '保存的触发条件')])}
                      {typeof condition.value === 'boolean'
                        ? condition.value
                          ? copy('已生效')
                          : copy('未生效')
                        : copy(
                            def?.options?.find((option) => option.value === condition.value)
                              ?.label ?? String(condition.value),
                          )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        ) : (
          <p>{copy('沿用保存时的固定参考目标。')}</p>
        )}
      </details>
      <div className="button-row">
        <button type="button" onClick={onClose}>
          {copy('返回配装')}
        </button>
      </div>
    </div>
  )
}
