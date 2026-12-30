import { type AssetQuickReadEntryProps } from './assetQuickReadEntryContract'
import type { PendingAction } from './quickReadActionErrors'
export function QuickReadAction({
  kind,
  onConnect,
  onCancelConnect,
  onDiscard,
  onExport,
  capability,
  renderParts,
  isEn,
  preparationBlocked,
  pendingAction,
  actionBlocked,
  busy,
  closeReview,
  runAction,
}: Pick<
  AssetQuickReadEntryProps,
  'onConnect' | 'onCancelConnect' | 'onDiscard' | 'onExport' | 'capability' | 'renderParts'
> & {
  kind: 'connect' | 'discard' | 'export'
  isEn: boolean
  preparationBlocked: boolean
  pendingAction: PendingAction | null
  actionBlocked: boolean
  busy: boolean
  closeReview: () => void
  runAction: (action: PendingAction, callback: () => void | Promise<void>) => Promise<void>
}) {
  const connectionButton = (
    <>
      <button
        className={
          renderParts && capability !== 'ready' ? 'button button--primary' : 'button button--quiet'
        }
        type="button"
        data-quick-read-action={capability !== 'ready' ? 'connect' : undefined}
        disabled={!onCancelConnect && (!onConnect || preparationBlocked)}
        onClick={() => {
          if (onCancelConnect) return onCancelConnect()
          if (onConnect && !preparationBlocked) {
            void runAction('connect', onConnect)
          }
        }}
      >
        {onCancelConnect
          ? isEn
            ? 'Cancel connection'
            : '取消连接'
          : pendingAction === 'connect'
            ? isEn
              ? 'Connecting…'
              : '正在连接资产快读'
            : capability === 'ready'
              ? isEn
                ? 'Reconnect Tool'
                : '重新连接资产快读'
              : isEn
                ? 'Connect Tool'
                : '连接资产快读'}
      </button>
    </>
  )
  const discardButton = (
    <>
      {onDiscard && (
        <button
          className="button button--quiet"
          type="button"
          disabled={actionBlocked}
          onClick={() => {
            if (actionBlocked) return
            closeReview()
            void runAction('discard', onDiscard)
          }}
        >
          {isEn ? 'Discard' : '放弃'}
        </button>
      )}
    </>
  )
  const exportButton = (
    <>
      <button
        className="button button--quiet"
        type="button"
        disabled={!onExport || busy}
        onClick={() => {
          if (onExport && !busy) void runAction('export', onExport)
        }}
      >
        {pendingAction === 'export' ? (isEn ? 'Exporting…' : '导出中…') : isEn ? 'Export' : '导出'}
      </button>
    </>
  )
  return kind === 'connect' ? connectionButton : kind === 'discard' ? discardButton : exportButton
}
