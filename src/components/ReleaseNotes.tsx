import { ScrollText } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../i18n/core'
import type { ReleaseNote } from '../releaseNotes/data'
import { latestRelease } from '../releaseNotes/latest'
import { ExplanationPopover } from './ExplanationPopover'
import './ReleaseNotes.css'

function ReleaseChanges({ changes }: { changes: readonly string[] }) {
  return (
    <ul>
      {changes.map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  )
}

function Note({ release, latest = false }: { release: ReleaseNote; latest?: boolean }) {
  const { locale, t } = useI18n()
  const text = locale === 'en' ? release.english : release
  return (
    <li className="release-notes__entry">
      <div className="release-notes__date">
        <time dateTime={release.date}>{release.date}</time>
        {latest ? <span>{t('releaseNotes.latest')}</span> : null}
      </div>
      <h2>{text.title}</h2>
      {'sections' in text ? (
        <>
          <p>{text.summary}</p>
          <div className="release-notes__sections">
            {text.sections.map((section) => (
              <section key={section.title}>
                <h3>{section.title}</h3>
                <ReleaseChanges changes={section.changes} />
              </section>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="release-notes__date">{t('releaseNotes.scope', { scope: text.scope })}</p>
          <ReleaseChanges changes={text.changes} />
        </>
      )}
    </li>
  )
}

export function ReleaseNotes({ currentPath }: { currentPath?: string }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [history, setHistory] = useState<readonly ReleaseNote[]>()
  const [status, setStatus] = useState<'idle' | 'pending' | 'error'>('idle')

  function toggleHistory() {
    if (expanded && status !== 'error') {
      setExpanded(false)
      return
    }
    setExpanded(true)
    if (history || status === 'pending') return
    setStatus('pending')
    void import('../releaseNotes/data').then(
      ({ releases }) => {
        setHistory(releases.slice(1))
        setStatus('idle')
      },
      () => setStatus('error'),
    )
  }

  return (
    <ExplanationPopover
      label={t('releaseNotes.label')}
      triggerAriaLabel={t('releaseNotes.label')}
      triggerIcon={<ScrollText className="release-notes__icon" size={16} aria-hidden="true" />}
      closeLabel={t('releaseNotes.close')}
      className="release-notes"
      focusCloseOnOpen
      closeSignal={currentPath}
      onOpenChange={(shown) => {
        setOpen(shown)
        if (!shown) setExpanded(false)
      }}
    >
      {open && (
        <>
          <ol className="release-notes__list">
            <Note release={latestRelease} latest />
          </ol>
          <button
            type="button"
            className="release-notes__history button button--quiet"
            aria-expanded={expanded}
            onClick={toggleHistory}
          >
            {t(
              !expanded
                ? 'releaseNotes.history'
                : status === 'error'
                  ? 'common.retry'
                  : 'releaseNotes.hideHistory',
            )}
          </button>
          {expanded &&
            (history ? (
              <ol className="release-notes__list" start={2}>
                {history.map((release) => (
                  <Note key={release.id} release={release} />
                ))}
              </ol>
            ) : (
              <p role="status">
                {t(status === 'error' ? 'releaseNotes.historyUnavailable' : 'common.loading')}
              </p>
            ))}
        </>
      )}
    </ExplanationPopover>
  )
}
