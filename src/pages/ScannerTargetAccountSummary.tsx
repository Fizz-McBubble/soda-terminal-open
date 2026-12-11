import { useI18n } from '../i18n'

export function ScannerTargetAccountSummary({
  account,
  discCount,
}: {
  account: { displayName: string }
  discCount: number
}) {
  const { t } = useI18n()
  return (
    <p className="scanner-target-account__summary">
      <strong>
        {discCount === 0 ? t('scanner.target.createTitle') : t('scanner.target.updateTitle')}
      </strong>
      <span>
        {discCount === 0
          ? t('scanner.target.emptyDesc', { name: account.displayName })
          : t('scanner.target.existingDesc', { name: account.displayName, count: discCount })}
      </span>
    </p>
  )
}
