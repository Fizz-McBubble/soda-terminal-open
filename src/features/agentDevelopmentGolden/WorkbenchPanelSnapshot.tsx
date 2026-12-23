import { BuildGoalSwitch } from '../../components/BuildGoalSwitch'
import { useBuildGoal, readinessReason } from '../../components/useBuildGoal'
import { readinessValue } from '../../application/buildReadiness'
import { assessTrainingDiscs, prioritizedGoalGaps } from '../../application/trainingDiscSupply'
import { useMemo, useRef, type ReactNode } from 'react'
import type { GoldenWorkbenchData } from './types'
import {
  workbenchPanelPresentation,
  workbenchTargetPresentation,
} from './workbenchPanelPresentation'
import { getCharacterPanelDisplayContract } from '../../application/characterPanelMenuPresentation'
import { DecisionConditions } from '../../components/DecisionConditions'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { useChangedValueHighlight } from '../../motion/useChangedValueHighlight'
import { computeTargetBulletMeter } from './targetProgressMeter'
import './WorkbenchPanelSnapshot.css'
import { getCandidateSetLabels, getPublicStatLabel } from '../../application/publicCandidateLabels'
import { trainingAdvice } from './trainingAdvice'
import { useEntityLocalization, useI18n } from '../../i18n'
import {
  localizeTargetConditionEn,
  localizeTargetDisplayValueEn,
} from '../../i18n/targetPanelConditionsEn'

// Old projections stored a Chinese reason. Localize it here even when switching
// languages on a saved plan that has not been recalculated.
function englishPanelStatus(summary: string) {
  if (!/[\u3400-\u9fff]/.test(summary)) return summary
  if (summary.startsWith('当前音擎未记录')) return 'Add the equipped W-Engine to calculate stats.'
  if (summary.startsWith('当前音擎等级')) return 'Enter the equipped W-Engine level.'
  if (summary.startsWith('当前音擎')) return 'Check W-Engine level, ascension and refinement.'
  if (summary.startsWith('已保存方案')) return 'Check the W-Engine and discs in this saved plan.'
  if (summary.includes('60级')) return 'Stats require a Lv. 60 Agent and W-Engine.'
  if (summary.includes('核心技')) return 'Check the Core Skill, W-Engine and refinement.'
  if (summary.includes('更新') || summary.includes('计算中')) return 'Updating stats…'
  return 'Stats unavailable for this build.'
}

export function WorkbenchPanelSnapshot({
  subject,
  comparisonConditions,
  conditionalTarget,
}: {
  subject: GoldenWorkbenchData
  comparisonConditions?: ReactNode
  conditionalTarget?: { title: string; target: string; note?: string }
}) {
  const { t, locale } = useI18n()
  const ready = useBuildGoal(subject.agentId)
  const { displayStatLabel, driveDiscSetName } = useEntityLocalization()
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
  const progress = prioritizedGoalGaps(subject, targetPresentation.comparable, ready)
  const disc = assessTrainingDiscs(subject)
  const en = locale === 'en'
  const summary = subject.currentPanel.summary
  const needsDiscs =
    summary.startsWith('关联完整6张驱动盘') || summary.startsWith('所选配装需要六张')
  const summaryLabel = needsDiscs
    ? disc.missing.length && disc.missing.length < 6
      ? (en ? 'Missing Drive Disc slots ' : '待补驱动盘 ') + disc.missing.join(' / ')
      : t('dev.panel.needSixDiscs')
    : !en
      ? summary
      : englishPanelStatus(summary)
  const first = progress.first
  const scale = first?.goal.key ? getCharacterPanelDisplayContract(first.goal.key).scale : 1
  const deficit = first ? Math.ceil((first.missing! - 1e-9) * scale) / scale : 0
  const what = first ? displayStatLabel(first.goal.name, { statKey: first.goal.key }) : ''
  const gapText = first
    ? what + (en ? ' needs ' : '还差 ') + deficit + (first.goal.unit === 'percent' ? '%' : '')
    : null
  const advice = conditionalTarget
    ? null
    : trainingAdvice(subject, disc, progress, gapText, ready, en, {
        set: (id) => driveDiscSetName(id, getCandidateSetLabels([id])[0] ?? ''),
        stat: (key) =>
          displayStatLabel(getPublicStatLabel(key) ?? key, { statKey: key, compact: true }),
      })
  const hasCap = targetPresentation.main.some((item) => item.semantic?.boundary === 'cap')
  const progressLabel =
    progress.total && available
      ? (hasCap ? (en ? 'Minimums ' : '面板下限 ') : en ? 'Stats ' : '面板 ') +
        progress.done +
        '/' +
        progress.total
      : null
  const status = [
    progressLabel,
    advice ?? gapText ?? (progress.unknown ? (en ? 'Check records' : '有待确认项') : null),
  ].filter(Boolean)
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
                : summaryLabel}
            </span>
          ) : !available && !(needsDiscs && disc.missing.length && !disc.check.length && advice) ? (
            <span className="panel-snapshot__unavailable" title={summaryLabel}>
              {summaryLabel}
            </span>
          ) : usesInheritedConditions &&
            (subject.mode === 'saved' || subject.discSource === '当前方案') ? (
            <small className="panel-snapshot__context">{t('dev.panel.inheritedContext')}</small>
          ) : !conditionalTarget && status.length ? (
            <span
              aria-live="polite"
              className="build-panel-progress"
              data-advice-only={!progressLabel || undefined}
            >
              {status.map((item, i) => (
                <span key={i}>{item}</span>
              ))}
            </span>
          ) : null}
        </div>
      </div>
      {conditionalTarget ? (
        <section className="panel-graduation-targets" aria-labelledby="panel-target-title">
          <header className="panel-graduation-targets__heading">
            <div className="panel-graduation-targets__title">
              <h3 id="panel-target-title">{en ? 'Build goals' : '培养目标'}</h3>
              <small className="panel-graduation-targets__kind">{conditionalTarget.title}</small>
            </div>
            {(conditionalTarget.note || comparisonConditions) && (
              <ExplanationPopover
                label={en ? 'Conditions' : '适用条件'}
                title={en ? 'Build requirements' : '培养目标适用条件'}
              >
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
  const { t, locale } = useI18n()
  const ready = useBuildGoal(subject.agentId)
  const en = locale === 'en'
  const { displayStatLabel, wEngineName, driveDiscSetName } = useEntityLocalization()
  const targetEngine = subject.comparisonTarget?.wEngine
  const { main, reference, referenceOnly, optionalOnly } = workbenchTargetPresentation(subject)
  const hasPanelTargets = main.length > 0
  const point = subject.graduation.panel.find((item) => item.readiness)?.readiness
  const { missing, check, setStatus } = assessTrainingDiscs(subject)
  const common = main.some((item) => item.minimum !== undefined) && !point
  const exampleOnly = subject.agentId === 'agent-sunbringer' && !common && !point
  const hint = point
    ? readinessReason(point.basis, en, subject.agentId)
    : common
      ? en
        ? 'Both goals use the same stat targets. Ready focuses on core and priority skills.'
        : '两档共用面板目标。达标先练核心和优先技能。'
      : en
        ? 'Use the build conditions and priority skills for this route.'
        : '先核对配装条件和优先技能。'
  const slots = missing.length
    ? (en ? 'Missing slots ' : '待补盘位 ') + missing.join(' / ')
    : check.length
      ? (en ? 'Check main stats in slots ' : '对照当前推荐核对主词条，盘位 ') + check.join(' / ')
      : en
        ? 'All six discs recorded. Main stats match slots 4–6.'
        : '六个盘位齐全，4 至 6 号位主词条符合推荐。'
  const conditions = subject.graduation.panelConditions ?? []
  const configurationNotes = conditions.filter(
    (condition) => condition.startsWith('参考配置：') || condition.startsWith('Reference build:'),
  )
  const actionConditions = conditions.filter(
    (condition) => !condition.startsWith('参考配置：') && !condition.startsWith('Reference build:'),
  )
  const displayValue = (fact: (typeof main)[number]) => {
    const raw =
      ready && fact.readiness
        ? readinessValue(fact.readiness)
        : fact.semantic?.requirement === 'optional'
          ? fact.value.replace(/（可选）$| \(Optional\)$/u, '')
          : fact.value
    return en ? localizeTargetDisplayValueEn(raw) : raw
  }
  return (
    <section className="panel-graduation-targets" aria-labelledby="panel-target-title">
      <header className="panel-graduation-targets__heading">
        <div className="panel-graduation-targets__title">
          <h3 id="panel-target-title" className="sr-only">
            {t('dev.panel.targetsHeading')}
          </h3>
          <BuildGoalSwitch agentId={subject.agentId} />
          <small className="panel-graduation-targets__kind">
            {common
              ? en
                ? 'Same targets'
                : '面板共用'
              : point
                ? en
                  ? 'Stats'
                  : '面板目标'
                : exampleOnly
                  ? en
                    ? 'Max Core example'
                    : '满核心参考'
                  : optionalOnly
                    ? t('dev.panel.kindOptional')
                    : referenceOnly
                      ? t('dev.panel.kindConditional')
                      : hasPanelTargets
                        ? t('dev.panel.kindReference')
                        : t('dev.panel.kindSubstats')}
          </small>
        </div>
        {point ||
        common ||
        conditions.length ||
        reference.length ||
        subject.comparisonTarget ||
        comparisonConditions ? (
          <ExplanationPopover
            key={contextKey}
            className="panel-graduation-targets__conditions"
            label={t('dev.panel.conditionsLabel')}
            title={t('dev.panel.conditionsTitle')}
          >
            <p>{hint}</p>
            <p>{slots}</p>
            {subject.trainingSupply?.action === 'farm' &&
            subject.trainingSupply.pairedSetId &&
            !subject.currentPanel.refreshState ? (
              <p>
                {en ? 'Same stage also drops ' : '同一巡防关卡还掉落'}
                {driveDiscSetName(
                  subject.trainingSupply.pairedSetId,
                  getCandidateSetLabels([subject.trainingSupply.pairedSetId])[0] ?? '',
                )}
              </p>
            ) : null}
            {setStatus === 'match' ? (
              <p>
                {subject.warehouseFit?.sets
                  ? en
                    ? 'Matches your selected sets.'
                    : '套装件数符合自选搭配。'
                  : en
                    ? 'Matched a recommended set combination.'
                    : '套装件数符合推荐搭配。'}
              </p>
            ) : setStatus === 'review' ? (
              <p>
                {en ? 'Check the set combination for this build.' : '再核对这套配装的套装组合。'}
              </p>
            ) : null}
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
                {en ? localizeTargetConditionEn(note) : note}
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
      <div
        className="panel-graduation-targets__items"
        data-compact-trio={
          (main.length === 3 &&
            main.every(
              (fact) =>
                fact.key &&
                ['atk', 'hp', 'def', 'critRate', 'critDamage', 'impact'].includes(fact.key) &&
                fact.semantic?.observation === 'out_of_combat' &&
                displayValue(fact).length <= 11,
            )) ||
          undefined
        }
      >
        {!hasPanelTargets ? (
          <span className="panel-graduation-targets__direction">
            {en && subject.graduation.panelDirection
              ? subject.graduation.panelDirection
                  .split(/\s*\/\s*/u)
                  .map((part) => displayStatLabel(part))
                  .join(' / ')
              : subject.graduation.panelDirection}
          </span>
        ) : null}
        {main.map((fact) => {
          const textValue = displayValue(fact)
          const meter =
            referenceOnly ||
            fact.semantic?.boundary === 'cap' ||
            fact.semantic?.requirement === 'optional' ||
            fact.semantic?.observation === 'reference'
              ? null
              : computeTargetBulletMeter({
                  targetName: fact.name,
                  targetKey: fact.key,
                  targetValue: textValue,
                  observation: fact.semantic?.observation,
                  panelAvailable:
                    subject.currentPanel.availability === 'available' &&
                    !subject.currentPanel.refreshState,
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
                {fact.semantic?.observation === 'in_combat'
                  ? en
                    ? ' (in combat)'
                    : '（战斗内）'
                  : ''}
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
