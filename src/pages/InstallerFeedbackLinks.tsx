import { useI18n } from '../i18n'
import {
  directMirrorDescription,
  directMirrorLabel,
  type VerifiedDirectMirror,
} from '../scanner/installerDirectMirrors'
export function InstallerFeedbackLinks({
  mirror,
  feedbackHref,
}: {
  mirror: VerifiedDirectMirror | null
  feedbackHref: string | null
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <>
      {mirror ? (
        <a
          className="scanner-installer__mirror is-emphasized"
          href={mirror.url}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
          title={directMirrorDescription(mirror, locale)}
        >
          {directMirrorLabel(mirror.provider, locale, true)}
        </a>
      ) : null}
      {feedbackHref ? (
        <a className="scanner-installer__fallback" href={feedbackHref}>
          {isEn ? 'Report a download issue' : '报告下载问题'}
        </a>
      ) : null}
    </>
  )
}
