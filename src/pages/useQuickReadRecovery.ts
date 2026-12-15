import { useEffect } from 'react'
import { readLatestAssetQuickReadRecovery } from '../assetQuickRead/accountImport'
import { useAppLocale } from '../i18n/translate'
export function useQuickReadRecovery(
  targetAccountId: string | null | undefined,
  enabled: boolean,
  setRecoveryKey: (v: string) => void,
  setRecoveryAvailable: (v: boolean) => void,
  setRecoveryNotice: (v: string) => void,
) {
  const locale = useAppLocale(),
    isEn = locale === 'en'
  useEffect(() => {
    if (!targetAccountId || !enabled) return
    let cancelled = false
    void readLatestAssetQuickReadRecovery(targetAccountId)
      .then((saved) => {
        if (cancelled) return
        setRecoveryKey(saved?.recoveryKey ?? '')
        setRecoveryAvailable(saved?.canRestore ?? false)
        setRecoveryNotice(
          saved
            ? (saved.unavailableReason ??
                (isEn
                  ? `Quick Read recovery copy saved on ${new Date(saved.createdAt).toLocaleString(locale)}.`
                  : `已保存 ${new Date(saved.createdAt).toLocaleString(locale)} 的资产快读导入恢复副本。`))
            : '',
        )
      })
      .catch(() => {
        if (!cancelled)
          setRecoveryNotice(
            isEn
              ? 'The recovery copy could not be read. Reopen this page to retry. Your account is unchanged.'
              : '暂时无法读取资产快读恢复副本，请重新进入本页再试；账户未修改。',
          )
      })
    return () => {
      cancelled = true
    }
  }, [
    targetAccountId,
    enabled,
    setRecoveryKey,
    setRecoveryAvailable,
    setRecoveryNotice,
    locale,
    isEn,
  ])
}
