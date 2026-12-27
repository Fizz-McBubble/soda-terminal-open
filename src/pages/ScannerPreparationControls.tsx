import { useI18n } from '../i18n'

export function ScannerResumeAction({
  imported,
  onResume,
}: {
  imported: boolean
  onResume: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <button className="button button--quiet" type="button" onClick={onResume}>
      {!imported
        ? isEn
          ? 'Resume previous scan'
          : '继续上次扫描'
        : isEn
          ? 'View previous scan'
          : '查看上次扫描'}
    </button>
  )
}
