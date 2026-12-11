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
import { useEntityLocalization, useI18n } from '../../i18n'

export function WorkbenchPanelSnapshot({
  subject,
  comparisonConditions,
  conditionalTarget,
}: {
  subject: GoldenWorkbenchData
  comparisonConditions?: ReactNode
  conditionalTarget?: { title: string; target: string; note?: string }
}) {
  const { t } = useI18n()
  const { displayStatLabel } = useEntityLocalization()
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
          <dt>{displayStatLabel(fact.name, { statKey: fact.key })}</dt>
          <dd>{fact.value}</dd>
        </div>
      )
    })
  return (
    <section
      className="panel-snapshot panel-snapshot--menu current-overview__panel"
      aria-labelledby="panel-snapshot-title"
      tabIndex={0}
      aria-busy={refreshState === 'updating'}
    >
      <header className="panel-snapshot__heading">
        <div>
          <h2 id="panel-snapshot-title">
            {subject.mode === 'saved' || subject.discSource === '当前方案'
              ? t('dev.panel.savedTitle')
              : subject.discSource === '仓库候选'
                ? t('dev.panel.previewTitle')
                : t('dev.panel.currentTitle')}
          </h2>
        </div>
        <ExplanationPopover
          key={contextKey}
          className="panel-snapshot__complete"
          label={t('dev.panel.fullStats')}
          title={t('dev.panel.fullStats')}
          closeLabel={t('dev.panel.closeFullStats')}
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
                  ? t('dev.panel.refreshFailedKeep')
                  : t('dev.panel.refreshFailedEmpty')
                : subject.currentPanel.summary}
            </span>
          ) : !available ? (
            <span className="panel-snapshot__unavailable" title={subject.currentPanel.summary}>
              {subject.currentPanel.summary ===
              '关联完整6张驱动盘后可查看面板；上方等级、技能和音擎仍为当前记录。'
                ? t('dev.panel.needSixDiscs')
                : subject.currentPanel.summary}
            </span>
          ) : usesInheritedConditions &&
            (subject.mode === 'saved' || subject.discSource === '当前方案') ? (
            <small className="panel-snapshot__context">{t('dev.panel.inheritedContext')}</small>
          ) : null}
        </div>
      </div>
      {conditionalTarget ? (
        <section className="panel-graduation-targets" aria-labelledby="panel-target-title">
          <header className="panel-graduation-targets__heading">
            <div className="panel-graduation-targets__title">
              <h3 id="panel-target-title">培养目标</h3>
              <small className="panel-graduation-targets__kind">{conditionalTarget.title}</small>
            </div>
            {(conditionalTarget.note || comparisonConditions) && (
              <ExplanationPopover label="适用条件" title="培养目标适用条件">
                {conditionalTarget.note && <p>{conditionalTarget.note}</p>}
                {comparisonConditions}
              </ExplanationPopover>
            )}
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
  const { t } = useI18n()
  const { displayStatLabel, wEngineName } = useEntityLocalization()
  const targetEngine = subject.comparisonTarget?.wEngine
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
          <h3 id="panel-target-title">{t('dev.panel.targetsHeading')}</h3>
          <small className="panel-graduation-targets__kind">
            {optionalOnly
              ? t('dev.panel.kindOptional')
              : referenceOnly
                ? t('dev.panel.kindConditional')
                : hasPanelTargets
                  ? t('dev.panel.kindReference')
                  : t('dev.panel.kindSubstats')}
          </small>
        </div>
        {conditions.length ||
        reference.length ||
        subject.comparisonTarget ||
        comparisonConditions ? (
          <ExplanationPopover
            key={contextKey}
            className="panel-graduation-targets__conditions"
            label={t('dev.panel.conditionsLabel')}
            title={t('dev.panel.conditionsTitle')}
          >
            {subject.comparisonTarget ? (
              <section
                className="panel-graduation-targets__comparison-context"
                aria-label={t('dev.panel.comparisonAria')}
              >
                <h4>
                  {subject.comparisonTarget.source === 'candidate'
                    ? t('dev.panel.candidateConditions')
                    : t('dev.panel.savedConditions')}
                </h4>
                <p>
                  {t('dev.panel.targetEngine')}
                  {targetEngine
                    ? t('dev.panel.targetEngineDetails', {
                        name: wEngineName(targetEngine.engineId, targetEngine.name),
                        level: targetEngine.level,
                        ascension:
                          targetEngine.ascension == null
                            ? t('dev.panel.targetAscensionUnknown')
                            : t('dev.panel.targetAscension', { stage: targetEngine.ascension }),
                        refinement: targetEngine.refinement,
                      })
                    : t('dev.panel.unrecorded')}
                </p>
                {subject.supportsPotential || subject.comparisonTarget.potential !== null ? (
                  <p>
                    {t('dev.panel.targetPotential')}
                    {subject.comparisonTarget.potential ?? t('dev.panel.unrecorded')}
                  </p>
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
                      {displayStatLabel(fact.name, { statKey: fact.key })}
                      {fact.semantic?.observation === 'in_combat' ? (
                        <small>{t('dev.panel.tagInCombat')}</small>
                      ) : fact.semantic?.requirement === 'optional' ? (
                        <small>{t('dev.panel.tagOptional')}</small>
                      ) : fact.semantic?.observation === 'reference' ? (
                        <small>{t('dev.panel.tagReference')}</small>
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
              label={t('dev.panel.conditionsLabel')}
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
              key={displayStatLabel(fact.name, { statKey: fact.key })}
            >
              <small>
                {displayStatLabel(fact.name, { statKey: fact.key })}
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
