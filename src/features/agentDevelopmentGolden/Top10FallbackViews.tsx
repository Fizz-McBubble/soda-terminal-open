import type { ReactNode } from 'react'
import { BackNavigation } from '../../components/BackNavigation'
import { useI18n } from '../../i18n'
import { ComparisonDiscResult } from './ComparisonDiscResult'
import { SetSummary } from './Top10CandidateNav'
import type { DiscFact, GoldenTop10Data } from './types'

export function Top10EmptyView({
  agentName,
  comparisonScenarioControl,
  reanalyzing,
  reanalyzeMessage,
  back,
  onReanalyze,
}: {
  agentName: string
  comparisonScenarioControl?: ReactNode
  reanalyzing: boolean
  reanalyzeMessage: string | null
  back: () => void
  onReanalyze?: () => void
}) {
  const { t } = useI18n()
  return (
    <section className="top10 top10-empty" aria-labelledby="top10-title">
      <header className="page-heading compact comparison-heading">
        <div className="comparison-heading__identity">
          <BackNavigation
            label={t('compare.backToDev')}
            className="back-navigation--heading"
            onClick={back}
          />
          <div className="comparison-heading__text">
            <h1 id="top10-title">{t('compare.emptyTitle')}</h1>
            <p>{t('compare.emptyDesc', { name: agentName })}</p>
          </div>
        </div>
        <div className="comparison-heading__actions">
          {comparisonScenarioControl}
          {onReanalyze ? (
            <button
              className="comparison-reanalyze"
              type="button"
              disabled={reanalyzing}
              onClick={onReanalyze}
            >
              {reanalyzing ? t('compare.matching') : t('compare.matchFromWarehouse')}
            </button>
          ) : null}
        </div>
      </header>
      {reanalyzeMessage ? (
        <p className="comparison-feedback" role="status" aria-live="polite">
          {reanalyzeMessage}
        </p>
      ) : null}
    </section>
  )
}

export function Top10BaselineOnlyView({
  baseline,
  baselineDisplay,
  baselineDiscs,
  comparisonScenarioControl,
  reanalyzing,
  reanalyzeMessage,
  back,
  onReanalyze,
}: {
  baseline: GoldenTop10Data['baseline']
  baselineDisplay: string
  baselineDiscs: DiscFact[]
  comparisonScenarioControl?: ReactNode
  reanalyzing: boolean
  reanalyzeMessage: string | null
  back: () => void
  onReanalyze?: () => void
}) {
  const { t } = useI18n()
  return (
    <section className="top10 top10-baseline-only" aria-labelledby="top10-title">
      <header className="page-heading compact comparison-heading">
        <div className="comparison-heading__identity">
          <BackNavigation
            label={t('compare.backToDev')}
            className="back-navigation--heading"
            onClick={back}
          />
          <div className="comparison-heading__text">
            <h1 id="top10-title">{baselineDisplay}</h1>
            <p>{t('compare.baselineOnlyDesc')}</p>
          </div>
        </div>
        <div className="comparison-heading__actions">
          {comparisonScenarioControl}
          {onReanalyze ? (
            <button
              className="comparison-reanalyze"
              type="button"
              disabled={reanalyzing}
              onClick={onReanalyze}
            >
              {reanalyzing ? t('compare.matching') : t('compare.rematch')}
            </button>
          ) : null}
        </div>
      </header>

      <div className="top10-layout comparison-workbench">
        <aside className="comparison-candidates" aria-label={baselineDisplay}>
          <div className="comparison-baseline">
            <span>{baselineDisplay}</span>
            <strong>
              <SetSummary text={baseline.sets} />
            </strong>
            {/^(?:\d+)(?:\.\d+)?$/.test(baseline.effective) ? (
              <small>{t('compare.effectiveCount', { value: baseline.effective })}</small>
            ) : null}
          </div>
          <p className="comparison-empty-candidates" role="status">
            {t('compare.baselineOnlyHint')}
          </p>
        </aside>

        <section className="comparison-detail" aria-label={t('compare.detailAria')}>
          <header className="comparison-detail__summary">
            <div className="comparison-summary-intro">
              <small>{baselineDisplay}</small>
              <h2 id="comparison-discs-title">
                {t('compare.sixDiscsHeading', { label: baseline.label })}
              </h2>
              <p>{baseline.sets}</p>
            </div>
            <dl>
              <div>
                <dt>{t('compare.swaps')}</dt>
                <dd>{baselineDisplay}</dd>
              </div>
              <div>
                <dt>{t('compare.candidatesLabel')}</dt>
                <dd>{t('compare.noneYet')}</dd>
              </div>
            </dl>
          </header>
          {reanalyzeMessage ? (
            <p className="comparison-feedback" role="status" aria-live="polite">
              {reanalyzeMessage}
            </p>
          ) : null}
          <section className="comparison-evidence" aria-labelledby="comparison-discs-title">
            <header>
              <strong>{baselineDiscs.length} / 6</strong>
            </header>
            <div className="comparison-disc-strip">
              {baselineDiscs.map((disc) => (
                <ComparisonDiscResult key={disc.id} disc={disc} baselineLabel={baselineDisplay} />
              ))}
            </div>
          </section>
        </section>
      </div>
    </section>
  )
}
