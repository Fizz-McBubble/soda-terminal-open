import { useI18n } from '../i18n'

export function InstallerFeedbackLinks({ feedbackHref }: { feedbackHref: string | null }) {
  const { locale } = useI18n()
  return feedbackHref ? (
    <a className="scanner-installer__fallback" href={feedbackHref}>
      {locale === 'en' ? 'Report a download issue' : '报告下载问题'}
    </a>
  ) : null
}
