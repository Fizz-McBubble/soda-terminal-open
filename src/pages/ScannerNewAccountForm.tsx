import type { RefObject } from 'react'
import { useI18n } from '../i18n'

export function ScannerNewAccountForm({
  accountLocked,
  creatingAccount,
  creatingAccountRef,
  newAccountName,
  setCreatingAccount,
  setNewAccountName,
  createTargetAccount,
}: {
  accountLocked: boolean
  creatingAccount: boolean
  creatingAccountRef: RefObject<boolean>
  newAccountName: string
  setCreatingAccount: (value: boolean) => void
  setNewAccountName: (value: string) => void
  createTargetAccount: () => Promise<void>
}) {
  const { t } = useI18n()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (accountLocked || creatingAccountRef.current) return
        creatingAccountRef.current = true
        setCreatingAccount(true)
        void createTargetAccount().finally(() => {
          creatingAccountRef.current = false
          setCreatingAccount(false)
        })
      }}
    >
      <label>
        {t('scanner.workbench.newAccountLabel')}
        <input
          className="scanner-input"
          aria-label={t('scanner.workbench.newAccountLabel')}
          maxLength={40}
          disabled={accountLocked || creatingAccount}
          placeholder={t('scanner.workbench.newAccountPlaceholder')}
          value={newAccountName}
          onChange={(event) => setNewAccountName(event.target.value)}
        />
      </label>
      <button
        className="button button--quiet"
        type="submit"
        disabled={accountLocked || creatingAccount || !newAccountName.trim()}
      >
        {creatingAccount
          ? t('scanner.workbench.creatingAccount')
          : t('scanner.workbench.createAndSelect')}
      </button>
    </form>
  )
}
