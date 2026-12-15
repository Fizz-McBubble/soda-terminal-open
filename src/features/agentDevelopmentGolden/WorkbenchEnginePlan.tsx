import { VisualEntityImage } from '../../components/VisualEntityImage'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { useI18n } from '../../i18n'
import { workbenchEnginePresentation } from './workbenchEnginePresentation'
import type { GoldenWorkbenchData } from './types'
import './WorkbenchEnginePlan.css'

export function WorkbenchEnginePlan({
  subject,
  conditional,
}: {
  subject: Pick<GoldenWorkbenchData, 'agentId' | 'engine' | 'graduation'>
  conditional?: { engine?: { entityId: string; name: string } }
}) {
  const { t, locale } = useI18n()
  const en = locale === 'en'
  const specific = en ? 'Build W-Engine' : '此配装音擎'
  const { current, visibleRecommendations, advice } = workbenchEnginePresentation(subject)
  const explanationKey = `${subject.agentId}:${current.id}:${current.level}:${current.refinement}`
  const icon = (visual: { entityId: string; name: string } | undefined) =>
    visual ? (
      <VisualEntityImage
        className="recommendation-item-icon"
        entityType="wengine"
        entityId={visual.entityId}
        name={visual.name}
        slotId="wengine.equipment-icon"
        consumer="agent-development.workbench"
      />
    ) : (
      <span className="engine__fallback" aria-hidden="true" />
    )
  return (
    <section className="current-engine-plan" aria-label={t('dev.engine.sectionAria')}>
      <header className="current-engine-plan__heading">
        <small>{t('dev.engine.currentHeading')}</small>
        <div>
          <small>{conditional?.engine ? specific : t('dev.engine.recommendedHeading')}</small>
          {advice.length ? (
            <ExplanationPopover
              key={explanationKey}
              className="current-engine-plan__notes"
              label={t('dev.engine.notesLabel')}
              title={t('dev.engine.notesTitle')}
            >
              {advice.map((group) => (
                <section className="engine-choice-note" key={group.engineId}>
                  <strong>{group.name}</strong>
                  {group.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </section>
              ))}
            </ExplanationPopover>
          ) : null}
        </div>
      </header>
      <div className="current-engine-plan__strip">
        <div className="current-engine-plan__actual">
          {icon(current.visual)}
          <b title={current.name}>{current.name}</b>
          <small className="current-engine-plan__detail" aria-label={current.parameterLabel}>
            {current.parameters}
          </small>
        </div>
        {conditional?.engine ? (
          <ol className="current-engine-plan__options" aria-label={specific}>
            <li>
              {icon(conditional.engine)}
              <b title={conditional.engine.name}>{conditional.engine.name}</b>
            </li>
            {visibleRecommendations
              .filter((engine) => engine.visual?.entityId !== conditional.engine?.entityId)
              .slice(0, 2)
              .map((engine) => (
                <li key={engine.visual?.entityId ?? engine.name}>
                  {icon(engine.visual)}
                  <small>{en ? 'Alt' : '通用备选'}</small>
                  <b title={engine.name}>{engine.name}</b>
                </li>
              ))}
          </ol>
        ) : (
          <ol
            className="current-engine-plan__options"
            aria-label={t('dev.engine.recommendedHeading')}
          >
            {visibleRecommendations.map((engine) => (
              <li key={engine.visual?.entityId ?? `${engine.tier}:${engine.name}`}>
                {icon(engine.visual)}
                <small>
                  {engine.isCurrent
                    ? t('dev.engine.currentTierPrefix', { tier: engine.tierLabel })
                    : engine.tierLabel}
                </small>
                <b title={engine.name}>{engine.name}</b>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
