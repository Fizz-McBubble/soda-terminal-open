import { useState } from 'react'
import { useI18n } from '../i18n'
import { releases, type ReleaseNote } from '../releaseNotes/data'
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

export function ReleaseNotes() {
  const { locale, t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <ExplanationPopover
      label={t('releaseNotes.label')}
      closeLabel={t('releaseNotes.close')}
      className="release-notes"
      showIndicator={false}
      onOpenChange={setOpen}
      focusCloseOnOpen
    >
      {open && (
        <>
          {locale === 'en' ? (
            <p className="release-notes__date">{t('releaseNotes.enNotice')}</p>
          ) : null}
          <ol className="release-notes__list">
            {releases.map((release: ReleaseNote, index) => {
              const text = (locale === 'en' && release.english) || release
              return (
                <li key={release.id} className="release-notes__entry">
                  <div className="release-notes__date">
                    <time dateTime={release.date}>{release.date}</time>
                    {index === 0 ? <span>{t('releaseNotes.latest')}</span> : null}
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
                      <p className="release-notes__date">
                        {t('releaseNotes.scope', { scope: text.scope })}
                      </p>
                      <ReleaseChanges changes={text.changes} />
                    </>
                  )}
                </li>
              )
            })}
          </ol>
        </>
      )}
    </ExplanationPopover>
  )
}
