import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { useRef, useState } from 'react'
import type { TargetTeamWarehouseFitQueryResult } from '../application/calculationQueryContract'
import type {
  TargetTeamStandardReferenceRequest32,
  TargetTeamStandardReferenceResult32,
} from '../application/targetTeamStandardReference32'
import { planningEventDisplayLabel32 } from '../application/planningEventDisplay32'
import { getAgentName, formatDevelopmentEntityText } from '../i18n/localizedRosterNames'
import { PlayerSelect } from '../components/PlayerSelect'
import { PlanningDialog } from './TeamSolverWorkspaceParts'
import {
  StandardReferenceCultivation32,
  StandardReferenceRecipe32,
} from './StandardTeamReferenceReferenceView32'
import {
  compileStandardReferenceEventDraft32,
  conditionDraftKey32,
  emptyStandardReferenceEventDraft32,
  eventDraftKey32,
  restoreStandardReferenceEventDraft32,
  isRetainedObservationCondition32,
  type StandardReferenceEventDraft32,
} from './standardReferenceEventDraft32'
import './standard-team-reference.css'

const validationMessages = [
  [/^请选择第(\d+)个比较动作。$/u, '请选择第{0}个比较动作。'],
  [/^请填写动作(\d+)的“(.+)”。$/u, '请填写动作{0}的“{1}”。'],
  [/^请重新选择“(.+)”。$/u, '请重新选择“{0}”。'],
  [/^请选择动作(\d+)的风蚀状态。$/u, '请选择动作{0}的风蚀状态。'],
  [/^请确认动作(\d+)的区间内条件保持不变。$/u, '请确认动作{0}的区间内条件保持不变。'],
  [/^动作(\d+)的发生时间$/u, '动作{0}的发生时间'],
  [/^请填写(.+)。$/u, '请填写{0}。'],
] as const

function formatValidationMessage(
  message: string,
  copy: ReturnType<typeof useSecondarySurfaceCopy>,
): string {
  for (const [pattern, template] of validationMessages) {
    const match = pattern.exec(message)
    if (match)
      return copy(
        template,
        match.slice(1).map((value) => formatValidationMessage(value, copy)),
      )
  }
  return copy(message)
}

export function StandardTeamReferenceControl32({
  fit,
  disabled,
  onChange,
  savedReference,
  savedRequest,
}: {
  fit?: TargetTeamWarehouseFitQueryResult
  disabled: boolean
  onChange?: (request: TargetTeamStandardReferenceRequest32) => Promise<void>
  savedReference?: TargetTeamStandardReferenceResult32
  savedRequest?: TargetTeamStandardReferenceRequest32
}) {
  const copy = useSecondarySurfaceCopy()
  const [open, setOpen] = useState(false)
  const reference = savedReference ?? fit?.standardReference32
  return (
    <>
      <button
        className="button button--secondary"
        type="button"
        disabled={!reference || (disabled && !savedReference)}
        onClick={() => setOpen(true)}
      >
        {savedReference ? copy('保存时的标准参考') : copy('高级比较')}
      </button>
      {open && reference ? (
        <PlanningDialog
          title={copy('高级配装比较')}
          description={copy(
            '自定义动作与条件，比较标准培养下的参考配装。日常配装可直接查看并保存当前方案。',
          )}
          onCancel={() => setOpen(false)}
        >
          {savedReference ? (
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
                                event.ownerAgentId === row.ownerAgentId &&
                                event.eventId === row.eventId,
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
                <button type="button" onClick={() => setOpen(false)}>
                  {copy('返回配装')}
                </button>
              </div>
            </div>
          ) : (
            <StandardReferenceForm
              key={reference.preparedIdentity ?? 'unavailable'}
              result={reference}
              request={savedRequest ?? fit?.standardReferenceRequest32}
              disabled={disabled || Boolean(savedReference)}
              onChange={onChange}
              onClose={() => setOpen(false)}
            />
          )}
        </PlanningDialog>
      ) : null}
    </>
  )
}

function StandardReferenceForm({
  result,
  request,
  disabled,
  onChange,
  onClose,
}: {
  result: TargetTeamStandardReferenceResult32
  request?: TargetTeamStandardReferenceRequest32
  disabled: boolean
  onChange?: (request: TargetTeamStandardReferenceRequest32) => Promise<void>
  onClose: () => void
}) {
  const copy = useSecondarySurfaceCopy()
  const metadata = result.metadata
  const existing = request?.stage === 'select' ? request.declarations : undefined
  const [rows, setRows] = useState<StandardReferenceEventDraft32[]>(() =>
    metadata ? restoreStandardReferenceEventDraft32(metadata, existing) : [],
  )
  const [confirmed, setConfirmed] = useState(Boolean(existing?.confirmedDeclaredConditions))
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [edited, setEdited] = useState(false)
  const sequence = useRef(0)
  const busy = disabled || pending
  const update = (id: string, patch: Partial<StandardReferenceEventDraft32>) => {
    setRows((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    setConfirmed(false)
    setEdited(true)
    setError(null)
  }
  const submit = async (request: TargetTeamStandardReferenceRequest32) => {
    setPending(true)
    setError(null)
    try {
      if (!onChange) throw new Error('保存时的参考只读；请返回当前队伍生成新参考。')
      await onChange(request)
      setEdited(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : '参考方案未生成，请重试。')
    } finally {
      setPending(false)
    }
  }
  return (
    <div className="standard-reference-form">
      <StandardReferenceCultivation32 result={result} />
      {Object.entries(result.potentialByAgentId ?? {}).map(([id, value]) => (
        <label key={id}>
          <span>
            {getAgentName(id)} {[' ', copy('· 标准潜能'), ''].join('')}
          </span>
          <PlayerSelect
            aria-label={copy('{0}标准潜能', [getAgentName(id)])}
            value={String(value)}
            disabled={busy}
            onChange={(level) =>
              void submit({
                stage: 'prepare',
                potentialByAgentId: { ...result.potentialByAgentId, [id]: Number(level) },
              })
            }
          >
            <option value="0">{copy('P0 · 未激活分支')}</option>
            {[1, 2, 3, 4, 5].map((level) => (
              <option key={level} value={level}>{`P${level}`}</option>
            ))}
            <option value="6">{copy('P6 · 标准培养')}</option>
          </PlayerSelect>
        </label>
      ))}
      {result.status === 'unsupported' ? (
        <p role="status">
          {copy('当前参考暂不能生成：')}
          {result.gaps.map(formatDevelopmentEntityText).join('；')}
        </p>
      ) : null}
      {metadata ? (
        <>
          <p>
            {copy('选择用于比较的动作，填写0至')}
            {metadata.declaredDurationSeconds}
            {copy(
              '秒内的发生时间与当时条件。动作名称沿用当前锁定资料；动作倍率对应的数据行号会保留，不推断命中次数。',
            )}
          </p>
          {rows.map((row, index) => {
            const event = metadata.events.find((event) => eventDraftKey32(event) === row.eventKey)
            return (
              <fieldset key={row.id} disabled={busy} className="standard-reference-event">
                <legend>
                  {['', copy('动作'), ' '].join('')}
                  {index + 1}
                </legend>
                <label>
                  <span>{copy('比较动作')}</span>
                  <PlayerSelect
                    aria-label={copy('动作{0}名称', [index + 1])}
                    value={row.eventKey}
                    onChange={(eventKey) =>
                      update(row.id, {
                        eventKey,
                        conditions: {},
                        duration: '',
                        snapshot: '',
                        bloodwingCastAt: '',
                        bloodwingCritDelta: '',
                        constant: false,
                        windswept: '',
                      })
                    }
                  >
                    <option value="">{copy('选择动作')}</option>
                    {metadata.memberIds.map((id) => (
                      <optgroup key={id} label={getAgentName(id)}>
                        {metadata.events
                          .filter((event) => event.ownerAgentId === id)
                          .map((event) => {
                            const label = planningEventDisplayLabel32(id, event.eventId)
                            return (
                              <option
                                key={event.eventId}
                                value={eventDraftKey32(event)}
                                disabled={!label}
                              >
                                {label ?? copy('动作名称尚未匹配当前资料')}
                              </option>
                            )
                          })}
                      </optgroup>
                    ))}
                  </PlayerSelect>
                </label>
                <label>
                  <span>{copy('发生时间（秒）')}</span>
                  <input
                    aria-label={copy('动作{0}发生时间', [index + 1])}
                    type="number"
                    min="0"
                    max={metadata.declaredDurationSeconds}
                    step="any"
                    value={row.at}
                    onChange={(event) => update(row.id, { at: event.target.value })}
                  />
                </label>
                {event?.quantityUnit === 'seconds' ? (
                  <>
                    <label>
                      <span>{copy('持续时间（秒）')}</span>
                      <input
                        aria-label={copy('动作{0}持续时间', [index + 1])}
                        type="number"
                        min="0"
                        step="any"
                        value={row.duration}
                        onChange={(event) => update(row.id, { duration: event.target.value })}
                      />
                    </label>
                    <label className="standard-reference-check">
                      <input
                        type="checkbox"
                        checked={row.constant}
                        onChange={(event) => update(row.id, { constant: event.target.checked })}
                      />
                      {copy('区间内条件保持不变')}
                    </label>
                  </>
                ) : null}
                {event?.requiresWindsweptObservation ? (
                  <label>
                    <span>{copy('风蚀状态')}</span>
                    <PlayerSelect
                      aria-label={copy('动作{0}风蚀状态', [index + 1])}
                      value={row.windswept}
                      onChange={(windswept) => update(row.id, { windswept })}
                    >
                      <option value="">{copy('选择状态')}</option>
                      <option value="inactive">{copy('未触发风蚀')}</option>
                      <option value="active">{copy('风蚀已生效')}</option>
                    </PlayerSelect>
                  </label>
                ) : null}
                {event ? (
                  <details>
                    <summary>
                      {copy('动作条件（')}
                      {event.conditions.length}
                      {copy('项）')}
                    </summary>
                    <p>
                      {copy(
                        '分别填写动作及候选音擎、盘套的状态；每套配装只应用实际装备的条件，空白不视为未触发或零层。',
                      )}
                    </p>
                    {event.conditions.map((def) => {
                      const key = conditionDraftKey32(def)
                      const label = `${getAgentName(def.providerAgentId)} · ${copy(def.label)}`
                      if (
                        isRetainedObservationCondition32(row, def, existing) &&
                        !row.conditions[key]
                      )
                        return (
                          <p key={key}>
                            {label}
                            {copy('：沿用已保存的观察；修改事件或时间后须重新核对。')}
                          </p>
                        )
                      return (
                        <label key={key}>
                          <span>{label}</span>
                          {def.valueKind === 'number' ? (
                            <input
                              aria-label={copy('动作{0}：{1}', [index + 1, label])}
                              type="number"
                              min={def.minimum}
                              max={def.maximum}
                              step="any"
                              value={row.conditions[key] ?? ''}
                              onChange={(event) =>
                                update(row.id, {
                                  conditions: { ...row.conditions, [key]: event.target.value },
                                })
                              }
                            />
                          ) : (
                            <PlayerSelect
                              aria-label={copy('动作{0}：{1}', [index + 1, label])}
                              value={row.conditions[key] ?? ''}
                              onChange={(value) =>
                                update(row.id, { conditions: { ...row.conditions, [key]: value } })
                              }
                            >
                              <option value="">{copy('选择状态')}</option>
                              {def.valueKind === 'boolean' ? (
                                <>
                                  <option value="false">{copy('未生效')}</option>
                                  <option value="true">{copy('已生效')}</option>
                                </>
                              ) : (
                                def.options?.map((option, index) => (
                                  <option key={index} value={String(index)}>
                                    {copy(option.label)}
                                  </option>
                                ))
                              )}
                            </PlayerSelect>
                          )}
                        </label>
                      )
                    })}
                    {event.bloodwingCastEligible ? (
                      <>
                        <label>
                          <span>{copy('赤翼夜曲施放时间（秒，可选）')}</span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.bloodwingCastAt ?? ''}
                            onChange={(event) =>
                              update(row.id, { bloodwingCastAt: event.target.value })
                            }
                          />
                        </label>
                        <label>
                          <span>{copy('施放时比面板多出的暴击率（百分点）')}</span>
                          <input
                            type="number"
                            step="any"
                            value={row.bloodwingCritDelta ?? ''}
                            onChange={(event) =>
                              update(row.id, { bloodwingCritDelta: event.target.value })
                            }
                          />
                        </label>
                      </>
                    ) : null}
                    <label>
                      <span>{copy('历史快照时间（秒，可选）')}</span>
                      <input
                        aria-label={copy('动作{0}快照时间', [index + 1])}
                        type="number"
                        min="0"
                        step="any"
                        value={row.snapshot}
                        onChange={(event) => update(row.id, { snapshot: event.target.value })}
                      />
                    </label>
                  </details>
                ) : null}
                <button
                  type="button"
                  className="button button--quiet"
                  onClick={() => {
                    setRows((rows) => rows.filter((item) => item.id !== row.id))
                    setConfirmed(false)
                    setEdited(true)
                  }}
                >
                  {copy('移除此动作')}
                </button>
              </fieldset>
            )
          })}
          <button
            className="button button--secondary"
            type="button"
            disabled={busy}
            onClick={() => {
              setRows((rows) => [
                ...rows,
                emptyStandardReferenceEventDraft32(
                  `standard-ui-${Date.now()}-${++sequence.current}`,
                ),
              ])
              setConfirmed(false)
              setEdited(true)
            }}
          >
            {copy('添加比较动作')}
          </button>
          <label className="standard-reference-check">
            <input
              type="checkbox"
              disabled={busy}
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            {copy('我确认所列动作和条件用于本次有限比较')}
          </label>
          <div className="button-row">
            <button
              type="button"
              disabled={busy || !rows.length || !confirmed}
              className="primary"
              onClick={() => {
                try {
                  const declarations = compileStandardReferenceEventDraft32(
                    metadata,
                    rows,
                    confirmed,
                    existing,
                  )
                  if (!result.preparedIdentity || !result.sourceBindingFingerprint)
                    throw new Error(copy('资料已变化，请重新读取标准参考。'))
                  void submit({
                    stage: 'select',
                    preparedIdentity: result.preparedIdentity,
                    sourceBindingFingerprint: result.sourceBindingFingerprint,
                    potentialByAgentId: request?.potentialByAgentId,
                    declarations,
                  })
                } catch (error) {
                  setError(error instanceof Error ? error.message : '请检查动作和条件。')
                }
              }}
            >
              {busy ? copy('正在生成参考…') : copy('生成参考方案')}
            </button>
            <button type="button" onClick={onClose}>
              {copy('返回配装')}
            </button>
          </div>
        </>
      ) : (
        <div className="button-row">
          <button type="button" onClick={onClose}>
            {copy('返回配装')}
          </button>
        </div>
      )}
      {error ? <p role="alert">{formatValidationMessage(error, copy)}</p> : null}
      <StandardReferenceRecipe32 result={result} edited={edited} />
    </div>
  )
}
