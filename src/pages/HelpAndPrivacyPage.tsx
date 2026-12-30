import { browserRelease } from '../offline/browserRelease'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { prefersReducedMotion } from '../motion/motionPreference'
import { useRouteViewTransition } from '../motion/viewTransition'
import { PlayerSelect } from '../components/PlayerSelect'
import { feedbackAvailable } from '../scanner/automaticFeedback'
import { readLastScanDiagnostic } from '../scanner/scanFeedback'
import { readAssetDiagnostic } from '../assetQuickRead/feedback'
import { AutomaticFeedbackPreference } from './AutomaticFeedbackPreference'
import { AssetQuickReadFeedback } from './AssetQuickReadFeedback'
import { ScannerDiagnosticFeedback } from './ScannerDiagnosticFeedback'
import { ScannerGuide } from './ScannerGuide'
import { ScannerWindowModeGuidance } from './ScannerPrepareChecklist.guidance'
import { UsageStatisticsPreference } from '../usageStatistics/UsageStatistics'
import { useAppHealth } from '../appHealthContext'
import { getCalculationProcessingDisclosure } from '../application/calculationProcessingDisclosure'
import { refreshOfflineAppShell } from '../application/offlineShellRefresh'
import { useI18n, type MessageKey } from '../i18n'
import { discordInviteUrl } from '../releaseInfo'
import './help-and-privacy.css'

const configuredFeedbackUrl = import.meta.env.VITE_SODA_FEEDBACK_URL?.trim()
const defaultFeedbackUrl =
  'https://github.com/Fizz-McBubble/soda-terminal-feedback/issues/new/choose'
const feedbackUrl = configuredFeedbackUrl?.startsWith('https://')
  ? configuredFeedbackUrl
  : defaultFeedbackUrl
const currentEntryUrl = window.location.origin

type DiagnosticStageCode = 'startup' | 'calculation' | 'image' | 'scanner' | 'backup'

const stageKeys = (
  online: boolean,
): readonly (readonly [DiagnosticStageCode, MessageKey, MessageKey])[] => [
  ['startup', 'help.diag.stage.startup', 'help.diag.hint.startup'],
  [
    'calculation',
    online ? 'help.diag.stage.onlineCalc' : 'help.diag.stage.localCalc',
    online ? 'help.diag.hint.onlineCalc' : 'help.diag.hint.localCalc',
  ],
  ['image', 'help.diag.stage.image', 'help.diag.hint.image'],
  ['scanner', 'help.diag.stage.scanner', 'help.diag.hint.scanner'],
  ['backup', 'help.diag.stage.backup', 'help.diag.hint.backup'],
]

export function HelpAndPrivacyPage() {
  const { locale, t } = useI18n()
  const { hash } = useLocation()
  const viewTransition = useRouteViewTransition()
  useEffect(() => {
    const id = hash.replace(/^#/, '')
    if (!id) return
    const target = document.getElementById(id)
    target?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
      block: 'start',
    })
  }, [hash])
  const disclosure = getCalculationProcessingDisclosure(
    import.meta.env.VITE_SODA_PUBLIC_BUILD === 'true',
    locale,
  )
  const stages = stageKeys(disclosure.mode === 'online').map(
    ([code, labelKey, hintKey]) => [code, t(labelKey), t(hintKey)] as const,
  )
  const { currentVersion, dataStatus } = useAppHealth()
  const [stageCode, setStageCode] = useState<DiagnosticStageCode>('startup')
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'success' | 'error'>('idle')
  const [shellRefreshState, setShellRefreshState] = useState<'idle' | 'working' | 'error'>('idle')
  const diagnosticRevision = useRef(0)
  const [lastScanDiagnostic] = useState(readLastScanDiagnostic)
  const [lastAssetDiagnostic] = useState(readAssetDiagnostic)
  const versions: string[] = []
  if (currentVersion?.gameVersion)
    versions.push(
      t('help.diag.line.gameVersion', {
        version: currentVersion.gameVersion,
        errorSuffix: dataStatus === 'error' ? t('help.diag.line.gameVersionError') : '',
      }),
    )
  // These readers already validate the saved diagnostic schema. Copy only known version fields,
  // and label them as last observed rather than claiming the tools are currently connected.
  for (const [key, labelKey] of [
    ['installer', 'help.diag.tool.installer'],
    ['helper', 'help.diag.tool.helper'],
    ['scanner', 'help.diag.tool.scanner'],
    ['protocol', 'help.diag.tool.protocol'],
  ] as const) {
    const version = lastScanDiagnostic?.versions[key]
    if (version) versions.push(t('help.diag.line.scanToolVersion', { label: t(labelKey), version }))
  }
  if (lastAssetDiagnostic?.versions.bridge)
    versions.push(t('help.diag.line.assetBridge', { version: lastAssetDiagnostic.versions.bridge }))
  if (lastAssetDiagnostic?.versions.protocol)
    versions.push(
      t('help.diag.line.assetProtocol', { version: lastAssetDiagnostic.versions.protocol }),
    )
  const currentStage = stages.find(([code]) => code === stageCode) ?? stages[0]
  const diagnostic = [
    t('help.diag.line.version', { releaseId: browserRelease() || 'local-development' }),
    ...versions,
    t('help.diag.line.stage', { stage: currentStage[1] }),
    t('help.diag.line.retryHint', { hint: currentStage[2] }),
  ].join('\n')

  async function copyDiagnostic() {
    const revision = diagnosticRevision.current
    setCopyState('copying')
    let copied: 'success' | 'error' = 'success'
    try {
      await navigator.clipboard.writeText(diagnostic)
    } catch {
      copied = 'error'
    }
    setCopyState(revision === diagnosticRevision.current ? copied : 'idle')
  }

  return (
    <div className="help-privacy">
      <header className="help-privacy__header">
        <h1>{t('help.title')}</h1>
        <Link
          className="button button--secondary help-privacy__back"
          to="/"
          viewTransition={viewTransition}
        >
          {t('help.backHome')}
        </Link>
        <p>{t('help.subtitle')}</p>
        <nav aria-label={t('help.topicsAria')} className="help-privacy__topics">
          <a href="#data">{t('help.topic.data')}</a>
          <a href="#methodology">{t('help.topic.methodology')}</a>
          <a href="#help-scanner">{t('help.topic.scanner')}</a>
          <a href="#help-contact">{t('help.topic.contact')}</a>
        </nav>
      </header>
      <div className="help-privacy__sections">
        <section
          id="data"
          className="help-privacy__section"
          aria-labelledby="help-data-heading"
          tabIndex={-1}
        >
          <header className="help-privacy__section-heading">
            <h2 id="help-data-heading">{t('help.data.heading')}</h2>
          </header>
          <div className="help-privacy__content">
            <div className="help-privacy__action-row">
              <div className="help-privacy__copy">
                <h3>{t('help.data.cardTitle')}</h3>
                <p>{t('help.data.cardDesc')}</p>
              </div>
              <div className="help-privacy__actions">
                <Link
                  className="button button--primary"
                  to="/assets/account"
                  viewTransition={viewTransition}
                >
                  {t('help.data.openAccount')}
                </Link>
                <Link
                  className="button button--secondary"
                  to="/assets/account#restore-backup"
                  viewTransition={viewTransition}
                >
                  {t('help.data.restoreBackup')}
                </Link>
              </div>
            </div>
            <dl className="help-privacy__facts">
              <div>
                <dt>{t('help.data.storageLabel')}</dt>
                <dd>{disclosure.storage}</dd>
              </div>
              <div>
                <dt>
                  {disclosure.mode === 'online'
                    ? t('help.data.onlineCalcLabel')
                    : t('help.data.localCalcLabel')}
                </dt>
                <dd>{disclosure.processing}</dd>
              </div>
              {disclosure.retention ? (
                <div>
                  <dt>{t('help.data.retentionLabel')}</dt>
                  <dd>{disclosure.retention}</dd>
                </div>
              ) : null}
              <div>
                <dt>{t('help.data.entryUrlLabel')}</dt>
                <dd>
                  {t('help.data.entryUrlPrefix')}
                  <a href={currentEntryUrl}>{currentEntryUrl}</a>
                  {t('help.data.entryUrlSuffix')}
                </dd>
              </div>
            </dl>
            <p className="help-privacy__inline-warning">{t('help.data.inlineWarning')}</p>
            <UsageStatisticsPreference />
            <div className="help-privacy__action-row help-privacy__shell-refresh">
              <div className="help-privacy__copy">
                <h3>{t('help.shellRefresh.title')}</h3>
                <p>{t('help.shellRefresh.desc')}</p>
              </div>
              <button
                type="button"
                className="button button--secondary"
                disabled={shellRefreshState === 'working'}
                onClick={async () => {
                  setShellRefreshState('working')
                  try {
                    await refreshOfflineAppShell()
                  } catch {
                    setShellRefreshState('error')
                  }
                }}
              >
                {shellRefreshState === 'working'
                  ? t('help.shellRefresh.working')
                  : t('help.shellRefresh.action')}
              </button>
              {shellRefreshState === 'error' ? (
                <p className="help-privacy__shell-refresh-error" role="status">
                  {t('help.shellRefresh.failed')}
                </p>
              ) : null}
            </div>
          </div>
        </section>
        <section
          id="methodology"
          className="help-privacy__section"
          aria-labelledby="help-methodology-heading"
          tabIndex={-1}
        >
          <header className="help-privacy__section-heading">
            <h2 id="help-methodology-heading">{t('help.methodology.heading')}</h2>
          </header>
          <div className="help-privacy__content">
            <div
              className="help-privacy__methods help-privacy__methods--scoring"
              aria-label={t('help.methodology.cardsAria')}
            >
              <article>
                <h3>{t('help.methodology.teamTierTitle')}</h3>
                <p>{t('help.methodology.teamTierDesc')}</p>
              </article>
              <article>
                <h3>{t('help.methodology.loadoutScoreTitle')}</h3>
                <p>{t('help.methodology.loadoutScoreDesc')}</p>
              </article>
              <article>
                <h3>{t('help.methodology.discRetentionTitle')}</h3>
                <p>{t('help.methodology.discRetentionDesc')}</p>
              </article>
            </div>
            <dl className="help-privacy__facts">
              <div>
                <dt>{t('help.methodology.noSingleScoreLabel')}</dt>
                <dd>{t('help.methodology.noSingleScoreDesc')}</dd>
              </div>
              <div>
                <dt>{t('help.methodology.boundaryLabel')}</dt>
                <dd>
                  {disclosure.mode === 'online'
                    ? locale === 'en'
                      ? 'Account data stays in your browser; calculations run on demand without storing your account on servers.'
                      : '账户资料始终保存在本机浏览器；计算按需在线完成且服务端不留存账户数据。'
                    : t('help.methodology.boundaryDesc')}
                </dd>
              </div>
            </dl>
          </div>
        </section>
        <section
          id="help-scanner"
          className="help-privacy__section"
          aria-labelledby="help-scanner-heading"
          tabIndex={-1}
        >
          <header className="help-privacy__section-heading">
            <h2 id="help-scanner-heading">{t('help.scanner.heading')}</h2>
          </header>
          <div className="help-privacy__content">
            <div className="help-privacy__risk help-privacy__copy" role="note">
              <h3>{t('help.scanner.riskEyebrow')}</h3>
              <p>{t('help.scanner.riskTitle')}</p>
              <p>{t('help.scanner.riskDesc')}</p>
            </div>
            <div className="help-privacy__methods" aria-label={t('help.scanner.methodsAria')}>
              <article>
                <h3>{t('help.scanner.screenScanTitle')}</h3>
                <p>
                  {t('help.scanner.screenScanDesc')} <ScannerWindowModeGuidance />
                </p>
              </article>
              <article>
                <h3>{t('help.scanner.quickReadTitle')}</h3>
                <p>{t('help.scanner.quickReadDesc')}</p>
              </article>
            </div>
            <div className="help-privacy__action-row help-privacy__import">
              <div className="help-privacy__copy">
                <h3>{t('help.scanner.importTitle')}</h3>
                <p>{t('help.scanner.importDesc')}</p>
              </div>
              <ScannerGuide />
            </div>
            <AutomaticFeedbackPreference />
            {lastScanDiagnostic || lastAssetDiagnostic ? (
              <section
                className="help-privacy__diagnostics"
                aria-label={t('help.scanner.recentAria')}
              >
                <header>
                  <h3>{t('help.scanner.recentTitle')}</h3>
                  {!feedbackAvailable() && <span>{t('help.scanner.recentNote')}</span>}
                </header>
                {lastScanDiagnostic ? (
                  <ScannerDiagnosticFeedback report={lastScanDiagnostic} />
                ) : null}
                {lastAssetDiagnostic ? (
                  <AssetQuickReadFeedback report={lastAssetDiagnostic} previous />
                ) : null}
              </section>
            ) : null}
          </div>
        </section>
        <section
          id="help-contact"
          className="help-privacy__section"
          aria-labelledby="help-contact-heading"
          tabIndex={-1}
        >
          <header className="help-privacy__section-heading">
            <h2 id="help-contact-heading">{t('help.contact.heading')}</h2>
          </header>
          <div className="help-privacy__content">
            <div className="help-privacy__action-row">
              <div className="help-privacy__copy">
                <h3>{t('help.contact.eyebrow')}</h3>
                <p>{t('help.contact.title')}</p>
                <p>{t('help.contact.desc')}</p>
              </div>
              <div className="help-privacy__actions">
                <a
                  className="button button--primary"
                  href={feedbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('help.contact.button')}
                </a>
                {locale === 'en' && (
                  <a
                    className="button button--secondary"
                    href={discordInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Ask on Discord
                  </a>
                )}
              </div>
            </div>
            <details
              className="help-privacy__brief"
              aria-describedby="help-privacy-diagnostic-guidance"
            >
              <summary>{t('help.diag.summary')}</summary>
              <p id="help-privacy-diagnostic-guidance">{t('help.diag.guidance')}</p>
              <div className="help-privacy__diagnostic-controls">
                <label htmlFor="feedback-stage">{t('help.diag.stageLabel')}</label>
                <PlayerSelect
                  id="feedback-stage"
                  aria-label={t('help.diag.stageLabel')}
                  className="help-privacy__stage"
                  value={currentStage[1]}
                  onChange={(value) => {
                    const matched = stages.find(([, label]) => label === value)
                    if (!matched || matched[0] === stageCode) return
                    diagnosticRevision.current++
                    setStageCode(matched[0])
                    setCopyState((current) => (current === 'copying' ? current : 'idle'))
                  }}
                >
                  {stages.map(([code, label]) => (
                    <option key={code} value={label}>
                      {label}
                    </option>
                  ))}
                </PlayerSelect>
                <button
                  className="button button--primary"
                  type="button"
                  disabled={copyState === 'copying'}
                  onClick={() => void copyDiagnostic()}
                >
                  {copyState === 'copying' ? t('help.diag.copying') : t('help.diag.copy')}
                </button>
              </div>
              {copyState !== 'idle' && copyState !== 'copying' ? (
                <p
                  className="help-privacy__copy-feedback"
                  data-state={copyState}
                  role="status"
                  aria-live="polite"
                >
                  {copyState === 'success' ? t('help.diag.copied') : t('help.diag.copyFailed')}
                </p>
              ) : null}
              <pre tabIndex={0} aria-label={t('help.diag.contentAria')}>
                {diagnostic}
              </pre>
            </details>
          </div>
        </section>
      </div>
      <footer className="help-privacy__footer">
        <p>
          {t('help.footer.fanProject')}
          <a href="/third-party-notices.txt" target="_blank" rel="noopener noreferrer">
            {t('help.footer.thirdParty')}
          </a>
        </p>
        <p>{t('help.footer.free')}</p>
      </footer>
    </div>
  )
}
