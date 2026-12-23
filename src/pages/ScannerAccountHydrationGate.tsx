import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { globalSnapshotRegions } from '../assetQuickRead/gameRegion'
import { useDelayedFeedback } from '../components/useDelayedFeedback'
import { getPublicFormalImportActiveAccount } from '../application/publicFormalImportAccount'
import { PageHeader } from '../components/ui/PageHeader'
import { database } from '../db/databaseCore'
import { readEntryState } from '../application/entryReadState'
import { useI18n } from '../i18n'

async function loadScannerAccountState() {
  const [activeAccount, accounts] = await Promise.all([
    getPublicFormalImportActiveAccount(database),
    database.accounts.where('status').equals('active').sortBy('createdAt'),
  ])
  // This label belongs to a confirmed local account, never to a game installation.
  const [roster, counts] = await Promise.all([
    activeAccount ? database.accountRosters.get(activeAccount.id) : undefined,
    Promise.all(
      accounts.map(
        async (account) =>
          [
            account.id,
            await database.accountDriveDiscs.where('accountId').equals(account.id).count(),
          ] as const,
      ),
    ),
  ])
  const region = roster?.roster.quickReadRegion
  return {
    activeAccount,
    accounts,
    discCounts: new Map(counts),
    ...(region && globalSnapshotRegions.includes(region) ? { quickReadRegion: region } : {}),
  }
}

export type ScannerAccounts = Awaited<ReturnType<typeof loadScannerAccountState>>

function AccountReadStatus({ initial = false }: { initial?: boolean }) {
  const { locale } = useI18n()
  const visible = useDelayedFeedback(450)
  const isEn = locale === 'en'
  return (
    <div
      className={visible ? 'app-loading-status' : 'sr-only'}
      role="status"
      data-route-content-loading={initial || undefined}
    >
      {initial ? (
        <h2>{isEn ? 'Reading local accounts' : '正在读取本地账户'}</h2>
      ) : (
        <p>
          {isEn
            ? 'Checking local accounts. Existing tasks stay intact.'
            : '正在核对本地账户，原任务保留。'}
        </p>
      )}
    </div>
  )
}

export function ScannerAccountGate({
  children,
}: {
  children: (accountState: ScannerAccounts, refreshAccounts: () => void) => ReactNode
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [accountRevision, setAccountRevision] = useState(0)
  const [lastAccountState, setLastAccountState] = useState<ScannerAccounts>()
  const read = useLiveQuery(
    async () => ({
      revision: accountRevision,
      result: await readEntryState(
        loadScannerAccountState,
        '暂时无法读取本地账户，原资料与本次结果保留。',
      ),
    }),
    [accountRevision],
  )
  const result = read?.revision === accountRevision ? read.result : undefined
  const accountState = result?.status === 'ready' ? result.data : undefined
  if (accountState !== undefined && accountState !== lastAccountState) {
    setLastAccountState(accountState)
  }
  // A refresh must preserve the mounted task and its completion receipt.
  const displayedAccountState = accountState ?? lastAccountState
  if (!displayedAccountState && result?.status !== 'error') return <AccountReadStatus initial />
  const failure = result?.status === 'error' && (
    <section className="panel" role="alert">
      {!displayedAccountState && (
        <h2>{isEn ? 'Could not read local accounts' : '本地账户读取失败'}</h2>
      )}
      <p>
        {isEn
          ? 'Could not read local accounts. Your data and current results are unchanged.'
          : result.message}
      </p>
      <button
        className="button button--primary"
        type="button"
        onClick={() => setAccountRevision((value) => value + 1)}
      >
        {isEn ? 'Retry' : '重试读取'}
      </button>
    </section>
  )
  if (!displayedAccountState)
    return (
      <div className="sea-page scanner-web">
        <PageHeader
          title={isEn ? 'Scan & Import' : '扫描与导入'}
          description={
            isEn
              ? 'Read your assets, then import them into the active account.'
              : '读取游戏资产，再导入当前账户。'
          }
          scope={{
            kind: 'local',
            label: isEn
              ? 'Local only · Import requires confirmation'
              : '仅本机处理 · 不自动写入账户',
          }}
        />
        {failure}
      </div>
    )
  return (
    <>
      {failure}
      {!accountState && !failure && <AccountReadStatus />}
      <fieldset
        disabled={!accountState}
        aria-label={isEn ? 'Scan and import controls' : '扫描与导入操作'}
        style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}
      >
        {children(displayedAccountState, () => setAccountRevision((value) => value + 1))}
      </fieldset>
    </>
  )
}
