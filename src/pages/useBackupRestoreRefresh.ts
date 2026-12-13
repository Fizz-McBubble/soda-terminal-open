import { useCallback, useEffect, useRef, useState } from 'react'
import { translate } from '../i18n'
import { loadAssetAccountIdentity, loadAssetData } from './assetCenterData'

export const backupRestoreRefreshFailure = '备份已恢复。当前账户资料暂未更新，请重试读取。'
export const backupRestoreRefreshSuccess = '备份已恢复，当前账户资料已重新读取。'
export const backupRestoreRefreshAccountChanged =
  '备份已恢复。当前账户已切换，请在当前账户重新分析。'

type BackupRestoreReadRequest = { accountId: string }

/** Confirm the committed local facts independently of any calculation run. */
export function useBackupRestoreRefresh(report: (message: string, transient?: boolean) => void) {
  const [request, setRequest] = useState<BackupRestoreReadRequest | null>(null)
  const latestRequest = useRef<typeof request>(null)
  const queueRead = useCallback((target: BackupRestoreReadRequest | null) => {
    const next = target ? { ...target } : null
    latestRequest.current = next
    setRequest(next)
  }, [])

  useEffect(() => {
    if (!request) return
    let active = true
    const isCurrent = () => active && latestRequest.current === request
    void (async () => {
      try {
        const assets = await loadAssetData().catch(() => null)
        if (!isCurrent()) return
        const accountId = await loadAssetAccountIdentity()
        if (!isCurrent()) return
        if (accountId !== request.accountId)
          report(translate('account.restore.refreshAccountChanged'))
        else if (assets?.account?.id === accountId)
          report(translate('account.restore.refreshComplete'), true)
        else report(translate('account.restore.refreshFailed'))
      } catch {
        if (isCurrent()) report(translate('account.restore.refreshFailed'))
      }
    })()
    return () => {
      active = false
    }
  }, [request, report])

  return queueRead
}
