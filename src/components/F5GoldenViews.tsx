import { SodaFoam } from './SodaFoam'
import { ArrowUpRight, Check } from 'lucide-react'
import { FilingLink } from './FilingLink'
import { useEffect, useRef, type ReactNode } from 'react'
import { notePublicOfflineForegroundResult } from '../offline/schedulePublicOfflineShell'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/core'
import { usePointerSpotlight } from '../motion/usePointerSpotlight'
import { useRouteViewTransition } from '../motion/viewTransition'
import { HomeGuide } from './HomeGuide'
import { SponsorSupport } from './SponsorSupport'
import { HomeHeroScene } from './HomeHeroScene'

export type F5JourneyState = 'ready' | 'current' | 'recovery' | 'upcoming'

export type F5HomeJourneyItem = {
  label: string
  description: string
  path: string
  state: F5JourneyState
}

const journeyNumber = (index: number) => String(index + 1).padStart(2, '0')

type F5HomeGoldenViewProps = {
  releaseIdle?: boolean
  statusLabel: string
  headline: readonly [string, string]
  headlineLabel: string
  supportingCopy: string
  primaryAction: { label: string; route: string }
  nextSignal: {
    label: string
    summary: string
    hidden?: boolean
    busy?: boolean
    alert?: boolean
    action?: { label: string; onClick: () => void }
  }
  recoveryAction?: { label: string; route: string }
  discArtUrls: string[]
  readiness: {
    stateLabel: string
    stateTitle: string
    accountName: string
    agentCount: number
    discCount: number
    assetLabel: string
    assetDetail: string
  }
  assetAction: { label: string; disabled: boolean; onClick: () => void }
  onManageImages: () => void
  assetTools?: ReactNode
  journey: F5HomeJourneyItem[]
}

export function F5HomeGoldenView({
  releaseIdle,
  statusLabel,
  headline,
  headlineLabel,
  supportingCopy,
  primaryAction,
  nextSignal,
  recoveryAction,
  discArtUrls,
  readiness,
  assetAction,
  onManageImages,
  assetTools,
  journey,
}: F5HomeGoldenViewProps) {
  const { t, locale } = useI18n()
  const viewTransition = useRouteViewTransition()
  const signalState = nextSignal.alert ? 'alert' : nextSignal.busy ? 'busy' : 'idle'
  const currentIndex = journey.findIndex((step) => step.state === 'current')
  const stageIndex =
    currentIndex >= 0 ? currentIndex : journey.findIndex((step) => step.state === 'recovery')
  const journeyRef = useRef<HTMLOListElement>(null)
  const heroFocusRef = useRef<HTMLElement>(null)
  usePointerSpotlight(heroFocusRef)

  useEffect(() => {
    notePublicOfflineForegroundResult('home_action')
  }, [])
  const agentCountLabel = t('home.readiness.agentCount', { count: readiness.agentCount })
  const discCountLabel = t('home.readiness.discCount', { count: readiness.discCount })

  return (
    <div className="soda-home soda-home--golden" data-release-idle={releaseIdle}>
      <section
        ref={heroFocusRef}
        className="home-focus"
        aria-labelledby="home-next-action-title"
        data-signal-state={signalState}
      >
        {stageIndex >= 0 && (
          <span className="home-focus__index" aria-hidden="true">
            {journeyNumber(stageIndex)}
          </span>
        )}
        <div className="focus-copy">
          <SodaFoam />
          <div className="home-next-action__context">
            <span>{t('home.view.currentStage')}</span>
            <strong>{statusLabel}</strong>
          </div>
          <h1
            id="home-next-action-title"
            aria-label={headlineLabel}
            aria-describedby="home-next-action-copy"
          >
            <span>{headline[0]}</span>
            <br />
            <em>{headline[1]}</em>
          </h1>
          <p className="home-focus__lead" id="home-next-action-copy">
            {supportingCopy}
            {recoveryAction && locale === 'en' && (
              <>
                {' '}
                <a className="button button--secondary home-example-link" href="/en/two-teams/">
                  See two teams built from 36 Discs
                </a>
              </>
            )}
          </p>
          <div className="home-focus__actions">
            <Link
              className="home-primary-action"
              to={primaryAction.route}
              viewTransition={viewTransition}
            >
              {primaryAction.label}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            {recoveryAction ? (
              <Link
                className="home-secondary-action"
                to={recoveryAction.route}
                viewTransition={viewTransition}
              >
                {recoveryAction.label}
              </Link>
            ) : null}
          </div>
          {!nextSignal.hidden ? (
            <div
              className={`home-next-signal is-${signalState}`}
              aria-label={t('home.view.nextAria')}
              role={
                nextSignal.alert
                  ? 'alert'
                  : nextSignal.busy || nextSignal.action
                    ? 'status'
                    : undefined
              }
              aria-busy={nextSignal.busy || undefined}
            >
              <span>
                {nextSignal.alert || nextSignal.busy
                  ? t('home.view.signalStatus')
                  : t('home.view.signalOther')}
              </span>
              <div>
                <strong>{nextSignal.label}</strong>{' '}
                {nextSignal.action ? (
                  <button
                    className="button button--quiet home-secondary-action"
                    type="button"
                    onClick={nextSignal.action.onClick}
                  >
                    {nextSignal.action.label}
                  </button>
                ) : null}
                <p>{nextSignal.summary}</p>
              </div>
            </div>
          ) : null}
        </div>

        <HomeHeroScene />

        <section
          className="home-readiness"
          id="home-local-readiness"
          aria-labelledby="home-local-status-title"
        >
          <div className="home-readiness__heading">
            <strong id="home-local-status-title">{t('home.readiness.heading')}</strong>
            {readiness.stateLabel ? (
              <b title={readiness.stateTitle}>{readiness.stateLabel}</b>
            ) : null}
          </div>
          <dl className="case-rows">
            <div>
              <dt>{t('home.readiness.accountLabel')}</dt>
              <dd title={readiness.accountName}>{readiness.accountName}</dd>
            </div>
            <div>
              <dt>{t('home.readiness.ownedAgentsLabel')}</dt>
              <dd title={agentCountLabel}>{agentCountLabel}</dd>
            </div>
            <div>
              <dt>{t('home.readiness.recordedDiscsLabel')}</dt>
              <dd title={discCountLabel}>{discCountLabel}</dd>
            </div>
          </dl>
          <div className="home-catalog-cache" title={readiness.assetLabel}>
            {discArtUrls.slice(0, 2).map((url) => (
              <img alt="" aria-hidden="true" key={url} src={url} />
            ))}
            <span role="status">
              <strong>{readiness.assetLabel}</strong>
              <small>{readiness.assetDetail}</small>
            </span>
            <div className="home-catalog-cache__actions">
              <button
                className="home-catalog-cache__action home-catalog-cache__action--download"
                type="button"
                disabled={assetAction.disabled}
                onClick={assetAction.onClick}
              >
                {assetAction.label}
              </button>
              <button
                className="home-catalog-cache__action"
                type="button"
                aria-haspopup="dialog"
                aria-controls="home-asset-dialog"
                onClick={onManageImages}
              >
                {t('home.assets.manageButton')}
              </button>
            </div>
          </div>
          {assetTools}
        </section>
        <SponsorSupport />
      </section>

      <section className="home-journey" aria-labelledby="journey-title">
        <header className="home-section-heading">
          <div>
            <h2 id="journey-title">{t('home.view.journeyTitle')}</h2>
          </div>
          <HomeGuide
            list={journeyRef}
            steps={journey}
            primary={primaryAction}
            agentCount={readiness.agentCount}
            discCount={readiness.discCount}
          />
        </header>
        <ol className="journey-list--five" ref={journeyRef}>
          {journey.map((step, index) => (
            <li
              className={`journey-item is-${index === stageIndex ? 'current' : step.state === 'ready' ? 'complete' : step.state}`}
              key={step.label}
            >
              <Link
                aria-current={index === stageIndex ? 'step' : undefined}
                to={step.path}
                viewTransition={viewTransition}
              >
                <span className="home-journey__number">
                  <span>{journeyNumber(index)}</span>
                  {step.state === 'ready' && <Check size={13} aria-hidden="true" />}
                </span>
                <span className="home-journey__copy">
                  <strong>{step.label}</strong>
                  <small>{step.description}</small>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <footer className="home-filing" lang="zh-CN">
        <FilingLink />
      </footer>
    </div>
  )
}

type F5ScannerGoldenViewProps = {
  runtimeState: string
  visualState: string
  route?: ReactNode
  task: ReactNode
  dialog?: ReactNode
}

export function F5ScannerGoldenView({
  runtimeState,
  visualState,
  route,
  task,
  dialog,
}: F5ScannerGoldenViewProps) {
  return (
    <div
      className={`scanner-golden scanner-golden--${visualState}${route ? '' : ' scanner-golden--without-route'}`}
      data-layout="flex"
      data-scanner-state={runtimeState}
      data-scanner-visual-state={visualState}
    >
      <div className="scanner-golden__workbench">
        {route}
        {task}
      </div>
      {dialog}
    </div>
  )
}
