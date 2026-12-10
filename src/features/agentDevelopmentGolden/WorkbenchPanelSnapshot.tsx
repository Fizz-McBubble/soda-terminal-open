import { useMemo, useRef, type ReactNode } from 'react'
import type { GoldenWorkbenchData } from './types'
import {
  workbenchPanelPresentation,
  workbenchTargetPresentation,
} from './workbenchPanelPresentation'
import { DecisionConditions } from '../../components/DecisionConditions'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { useChangedValueHighlight } from '../../motion/useChangedValueHighlight'
import { computeTargetBulletMeter } from './targetProgressMeter'
import './WorkbenchPanelSnapshot.css'
import { formatDevelopmentEntityText } from '../../application/publicRosterNames'

export function WorkbenchPanelSnapshot({
  subject,
  comparisonConditions,
  conditionalTarget,
}: {
  subject: GoldenWorkbenchData
  comparisonConditions?: ReactNode
  conditionalTarget?: { title: string; target: string }
}) {
  const showPanel = !conditionalTarget || subject.discSource === '当前已装备'
  const refreshState = subject.currentPanel.refreshState
  const facts = workbenchPanelPresentation(subject)
  const targetPresentation = workbenchTargetPresentation(subject)
  const targetStatKeys = new Set(
    targetPresentation.main.map((item) => item.key).filter((key): key is string => Boolean(key)),
  )
  const targetStatNames = new Set(
    targetPresentation.main.map((item) => item.name.replace(/（.*?）|\(.*?\)/g, '').trim()),
  )
  const available = subject.currentPanel.availability === 'available'
  const mainGridRef = useRef<HTMLDListElement>(null)
  const highlightedValues = useMemo(
    () =>
      Object.fromEntries(
        facts.main.map((fact) => [fact.key ?? fact.name, `${subject.agentId}:${fact.value}`]),
      ),
    [facts.main, subject.agentId],
  )
  useChangedValueHighlight({
    scope: mainGridRef,
    values: highlightedValues,
    enabled: available,
  })
  const contextKey = JSON.stringify([
    subject.panelScopeKey ?? subject.agentId,
    subject.discSource,
    subject.mode,
    available,
    refreshState,
    facts.full.map((fact) => [fact.key, fact.value]),
    subject.graduation.panel,
    subject.comparisonTarget,
  ])
  const usesInheritedConditions = Boolean(
    subject.comparisonTarget &&
    (!subject.comparisonTarget.wEngine ||
      (subject.supportsPotential && subject.comparisonTarget.potential === null)),
  )
  const renderFacts = (items: typeof subject.panelFacts) =>
    items.map((fact) => {
      const isFocused =
        available &&
        !conditionalTarget &&
        fact.value !== '—' &&
        (Boolean(fact.focus) ||
          Boolean(fact.key && targetStatKeys.has(fact.key)) ||
          targetStatNames.has(fact.name.replace(/（.*?）|\(.*?\)/g, '').trim()))
      return (
        <div
          className={isFocused ? 'focus' : undefined}
          data-motion-value-key={fact.key ?? fact.name}
          key={fact.key ?? fact.name}
        >
          <dt>{fact.name}</dt>
          <dd>{fact.value}</dd>
        </div>
      )
    })
  return (
    <section
      className="panel-snapshot panel-snapshot--menu current-overview__panel"
      aria-labelledby={showPanel ? 'panel-snapshot-title' : 'panel-target-title'}
      tabIndex={0}
      aria-busy={refreshState === 'updating'}
    >
      {showPanel && (
        <>
          <header className="panel-snapshot__heading">
            <div>
              <h2 id="panel-snapshot-title">
                {subject.mode === 'saved' || subject.discSource === '当前方案'
                  ? '方案面板'
                  : subject.discSource === '仓库候选'
                    ? '配装预览面板'
                    : '当前面板'}
              </h2>
            </div>
            <ExplanationPopover
              key={contextKey}
              className="panel-snapshot__complete"
              label="完整属性"
              title="完整属性"
              closeLabel="关闭完整属性"
              disabled={!available}
            >
              <dl className="panel-snapshot__full-grid">{renderFacts(facts.full)}</dl>
            </ExplanationPopover>
          </header>
          <div className="panel-snapshot__body">
            <dl className="stat-grid panel-snapshot__main-grid" ref={mainGridRef}>
              {renderFacts(facts.main)}
            </dl>
            <div className="panel-snapshot__status-slot">
              {refreshState ? (
                <span
                  className="panel-snapshot__refresh-status"
                  role={refreshState === 'failed' ? 'alert' : 'status'}
                >
                  {refreshState === 'failed'
                    ? available
                      ? '当前面板未更新，已保留上次结果，可重试。'
                      : '当前面板暂未更新，可重试。'
                    : subject.currentPanel.summary}
                </span>
              ) : !available ? (
                <span className="panel-snapshot__unavailable" title={subject.currentPanel.summary}>
                  {subject.currentPanel.summary ===
                  '关联完整6张驱动盘后可查看面板；上方等级、技能和音擎仍为当前记录。'
                    ? '关联完整6张驱动盘后可查看面板。'
                    : subject.currentPanel.summary}
                </span>
              ) : usesInheritedConditions &&
                (subject.mode === 'saved' || subject.discSource === '当前方案') ? (
                <small className="panel-snapshot__context">未记录条件按当前状态预览</small>
              ) : null}
            </div>
          </div>
        </>
      )}
      {conditionalTarget ? (
        <section className="panel-graduation-targets" aria-labelledby="panel-target-title">
          <header className="panel-graduation-targets__heading">
            <div className="panel-graduation-targets__title">
              <h3 id="panel-target-title">培养目标</h3>
              <small className="panel-graduation-targets__kind">{conditionalTarget.title}</small>
            </div>
          </header>
          <div className="panel-graduation-targets__direction">{conditionalTarget.target}</div>
        </section>
      ) : (
        <WorkbenchGraduationTargets
          subject={subject}
          contextKey={contextKey}
          comparisonConditions={comparisonConditions}
        />
      )}
    </section>
  )
}

function WorkbenchGraduationTargets({
  subject,
  contextKey,
  comparisonConditions,
}: {
  subject: GoldenWorkbenchData
  contextKey: string
  comparisonConditions?: ReactNode
}) {
  const { main, reference, referenceOnly, optionalOnly } = workbenchTargetPresentation(subject)
  const hasPanelTargets = main.length > 0
  const conditions = subject.graduation.panelConditions ?? []
  const configurationNotes = conditions.filter((condition) => condition.startsWith('参考配置：'))
  const actionConditions = conditions.filter((condition) => !condition.startsWith('参考配置：'))
  const displayValue = (fact: (typeof main)[number]) =>
    fact.semantic?.requirement === 'optional' ? fact.value.replace(/（可选）$/, '') : fact.value
  return (
    <section className="panel-graduation-targets" aria-labelledby="panel-target-title">
      <header className="panel-graduation-targets__heading">
        <div className="panel-graduation-targets__title">
          <h3 id="panel-target-title">培养目标</h3>
          <small className="panel-graduation-targets__kind">
            {optionalOnly
              ? '可选参考'
              : referenceOnly
                ? '条件参考'
                : hasPanelTargets
                  ? '配装参考'
                  : '副词条方向'}
          </small>
        </div>
        {conditions.length ||
        reference.length ||
        subject.comparisonTarget ||
        comparisonConditions ? (
          <ExplanationPopover
            key={contextKey}
            className="panel-graduation-targets__conditions"
            label="适用条件"
            title="培养目标适用条件"
          >
            {subject.comparisonTarget ? (
              <section
                className="panel-graduation-targets__comparison-context"
                aria-label="方案培养条件"
              >
                <h4>
                  {subject.comparisonTarget.source === 'candidate'
                    ? '本次方案条件'
                    : '已保存方案条件'}
                </h4>
                <p>
                  目标音擎：
                  {subject.comparisonTarget.wEngine
                    ? `${formatDevelopmentEntityText(subject.comparisonTarget.wEngine.name)} · 等级 ${subject.comparisonTarget.wEngine.level} · 突破${subject.comparisonTarget.wEngine.ascension == null ? '未记录' : ` ${subject.comparisonTarget.wEngine.ascension}`} · 精炼 ${subject.comparisonTarget.wEngine.refinement}`
                    : '未记录'}
                </p>
                {subject.supportsPotential || subject.comparisonTarget.potential !== null ? (
                  <p>目标潜能：{subject.comparisonTarget.potential ?? '未记录'}</p>
                ) : null}
              </section>
            ) : null}
            {configurationNotes.map((note) => (
              <p className="panel-graduation-targets__reference-config" key={note}>
                {note}
              </p>
            ))}
            {reference.length ? (
              <dl className="panel-graduation-targets__references">
                {reference.map((fact) => (
                  <div key={fact.key ?? fact.name}>
                    <dt>
                      {fact.name}
                      {fact.semantic?.observation === 'in_combat' ? (
                        <small>战斗内</small>
                      ) : fact.semantic?.requirement === 'optional' ? (
                        <small>可选</small>
                      ) : fact.semantic?.observation === 'reference' ? (
                        <small>配装参考</small>
                      ) : null}
                    </dt>
                    <dd>{displayValue(fact)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <DecisionConditions
              className="panel-graduation-targets__condition-list"
              conditions={actionConditions}
              label="适用条件"
            />
            {comparisonConditions}
          </ExplanationPopover>
        ) : null}
      </header>
      <div className="panel-graduation-targets__items">
        {!hasPanelTargets ? (
          <span className="panel-graduation-targets__direction">
            {subject.graduation.panelDirection}
          </span>
        ) : null}
        {main.map((fact) => {
          const textValue = displayValue(fact)
          const meter = computeTargetBulletMeter({
            targetName: fact.name,
            targetKey: fact.key,
            targetValue: textValue,
            observation: fact.semantic?.observation,
            panelAvailable: subject.currentPanel.availability === 'available',
            panelFacts: subject.panelFacts,
          })
          return (
            <span
              className={`panel-graduation-targets__item${meter ? ' has-meter' : ''}`}
              data-meter-status={meter?.status}
              key={fact.name}
            >
              <small>
                {fact.name}
                {fact.semantic?.observation === 'in_combat' ? '（战斗内）' : ''}
              </small>
              <b>{textValue}</b>
              {meter ? (
                <span
                  className="panel-target-meter"
                  data-meter-status={meter.status}
                  aria-hidden="true"
                >
                  {meter.bandEndPercent !== undefined ? (
                    <span
                      className="panel-target-meter__band"
                      style={{
                        left: `${meter.targetTickPercent}%`,
                        width: `${Math.max(4, meter.bandEndPercent - meter.targetTickPercent)}%`,
                      }}
                    />
                  ) : null}
                  <span
                    className="panel-target-meter__fill"
                    style={{ width: `${meter.fillPercent}%` }}
                  />
                  <span
                    className="panel-target-meter__tick"
                    style={{ left: `${meter.targetTickPercent}%` }}
                  />
                </span>
              ) : null}
            </span>
          )
        })}
      </div>
    </section>
  )
}
