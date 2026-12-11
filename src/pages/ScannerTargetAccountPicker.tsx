import { PlayerSelect } from '../components/PlayerSelect'
import { useI18n } from '../i18n'

export type TargetAccountOption = {
  id: string
  displayName: string
  discCount: number
}

export function ScannerTargetAccountPicker({
  accounts,
  selectedAccountId,
  onSelect,
  label,
  disabled = false,
  showCount = true,
}: {
  accounts: TargetAccountOption[]
  selectedAccountId: string
  onSelect: (accountId: string) => void
  label?: string
  disabled?: boolean
  showCount?: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const resolvedLabel = label ?? (isEn ? 'Save scan to' : '本次扫描保存到')
  const selectedAccount = accounts.find((account) => account.id === selectedAccountId)

  return (
    <div className="scanner-account-picker">
      <span className="scanner-account-picker__label">{resolvedLabel}</span>
      <PlayerSelect
        className="scanner-account-picker__control"
        aria-label={resolvedLabel}
        disabled={disabled || accounts.length === 0}
        value={selectedAccount?.id ?? ''}
        onChange={onSelect}
      >
        {!selectedAccount && (
          <option value="">
            {accounts.length
              ? isEn
                ? 'Select account'
                : '请选择账户'
              : isEn
                ? 'No account yet'
                : '请先创建账户'}
          </option>
        )}
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.displayName}
            {showCount &&
              (isEn ? ` · ${account.discCount} discs` : ` · ${account.discCount} 张驱动盘`)}
          </option>
        ))}
      </PlayerSelect>
    </div>
  )
}
