import { useEffect, useState } from 'react'
import { translate } from '../i18n'
import { loadAssetAccountIdentity, loadAssetData } from './assetCenterData'

/** Read committed account assets before reporting completion on the backup page. */
export function useBackupRestoreRefresh(report: (message: string) => void) {
  const [request, setRequest] = useState<{ accountId: string } | null>(null)

  useEffect(() => {
    if (!request) return
    let active = true
    void (async () => {
      try {
        const assets = await loadAssetData().catch(() => null)
        if (!active) return
        const accountId = await loadAssetAccountIdentity()
        if (!active) return
        if (accountId !== request.accountId)
          report(translate('account.restore.refreshAccountChanged'))
        else if (assets?.account?.id === accountId)
          report(translate('account.restore.refreshComplete'))
        else report(translate('account.restore.refreshFailed'))
      } catch {
        if (active) report(translate('account.restore.refreshFailed'))
      }
    })()
    return () => {
      active = false
    }
  }, [request, report])

  return setRequest
}
