import type { AppLocale } from '../i18n'
import { type ScannerAssistantSnapshot } from '../scanner/runtime'
import { type PrepareCheck, type PrepareCheckStatus } from './scannerAssistantPresentation'

function checkStatus(
  snapshot: ScannerAssistantSnapshot,
  ready: boolean,
  requiresPrepareEvidence = true,
): PrepareCheckStatus {
  if (snapshot.state === 'unchecked') return 'unchecked'
  if (
    snapshot.state === 'connecting' ||
    snapshot.state === 'checking' ||
    snapshot.state === 'awaiting_elevation'
  )
    return 'checking'
  if (requiresPrepareEvidence && !snapshot.prepare && snapshot.state === 'ready') return 'unchecked'
  return ready ? 'ready' : 'blocked'
}

export function createPrepareChecks(
  snapshot: ScannerAssistantSnapshot,
  locale: AppLocale = 'zh-CN',
): PrepareCheck[] {
  const isEn = locale === 'en'
  const errors = snapshot.prepare?.errors ?? []
  const clientWidth = snapshot.prepare?.geometry?.client?.width
  const clientHeight = snapshot.prepare?.geometry?.client?.height
  const observedTotal = snapshot.prepare?.observedTotal
  const playerChecks = snapshot.prepare?.playerChecks
  const distributionReady = snapshot.distribution?.state === 'ready'
  const gameFound =
    Boolean(snapshot.prepare) &&
    !errors.includes('game_window_not_found') &&
    snapshot.readiness.helperConnected
  const foregroundReady =
    gameFound &&
    !errors.includes('game_window_not_foreground') &&
    !errors.includes('game_window_not_visible') &&
    !errors.includes('window_geometry_changed')
  // Mirror the native local-client geometry gate; a size alone cannot override its rejection.
  const clientReady =
    typeof clientWidth === 'number' &&
    typeof clientHeight === 'number' &&
    clientWidth >= 1280 &&
    clientWidth <= 3840 &&
    clientHeight >= 720 &&
    clientHeight <= 2161 &&
    Math.abs(clientHeight - (clientWidth * 9) / 16) <= 1 &&
    !errors.includes('client_size_changed') &&
    !errors.includes('ppocrv6_detail_geometry_incompatible')
  const warehouseReady =
    Boolean(snapshot.prepare) &&
    observedTotal !== null &&
    observedTotal !== undefined &&
    !errors.includes('warehouse_page_not_recognized')
  const warehouseCountReadable =
    observedTotal !== null &&
    observedTotal !== undefined &&
    observedTotal >= 0 &&
    playerChecks?.inventoryCapacity === 3000
  const warehouseTaskReady =
    foregroundReady && clientReady && warehouseReady && warehouseCountReadable
  const warehouseTaskResult = !foregroundReady
    ? isEn
      ? 'No usable Drive Disc Storage screen was detected'
      : '还没有找到可用的驱动仓库画面'
    : !clientReady
      ? clientWidth && clientHeight
        ? isEn
          ? `Game window: ${clientWidth} × ${clientHeight}`
          : `当前画面为 ${clientWidth} × ${clientHeight}`
        : isEn
          ? 'Game window size could not be read'
          : '还没有读到游戏画面尺寸'
      : !warehouseReady
        ? isEn
          ? 'The full Drive Disc Storage list is not visible'
          : '当前没有显示驱动仓库完整列表'
        : !warehouseCountReadable
          ? isEn
            ? 'The inventory count could not be read'
            : '还没有读到当前仓库数量'
          : isEn
            ? `Drive Disc Storage open · ${observedTotal} / 3000`
            : `驱动仓库已打开 · ${observedTotal} / 3000`

  return [
    {
      id: 'warehouse-ready',
      label: isEn ? 'Open Zenless Zone Zero' : '启动绝区零',
      status: checkStatus(snapshot, warehouseTaskReady),
      instruction: isEn ? 'Open the full Drive Disc Storage list' : '打开“驱动仓库”完整列表',
      feedback: warehouseTaskResult,
    },
    {
      id: 'filters',
      label: isEn ? 'Clear filters' : '清除筛选',
      status: checkStatus(snapshot, playerChecks?.filtersClear === true),
      instruction: isEn ? 'Show all Drive Discs in storage' : '让仓库显示全部驱动盘',
      feedback:
        playerChecks?.filtersClear === true
          ? isEn
            ? 'No filters detected'
            : '已确认没有筛选条件'
          : playerChecks?.filtersClear === false
            ? isEn
              ? 'Filters are still active'
              : '仍有筛选条件'
            : isEn
              ? 'Filter status has not been verified'
              : '还没有确认筛选是否清除',
    },
    {
      id: 'overlay',
      label: isEn ? 'Clear obstructions' : '关闭遮挡',
      status: checkStatus(snapshot, playerChecks?.overlayClear === true),
      instruction: isEn
        ? 'Close pop-ups, the filter panel, and anything blocking the list'
        : '关闭弹窗、筛选面板和其他遮挡',
      feedback:
        playerChecks?.overlayClear === true
          ? isEn
            ? 'The full list is visible'
            : '已确认列表完整可见'
          : playerChecks?.overlayClear === false
            ? isEn
              ? 'A pop-up or panel is blocking the list'
              : '还有弹窗或面板挡住列表'
            : isEn
              ? 'List visibility has not been verified'
              : '还没有确认列表是否被遮挡',
    },
    {
      id: 'local-scanner',
      label: isEn ? 'Prepare local Screen Scan' : '准备本机扫描',
      status: checkStatus(snapshot, snapshot.readiness.helperConnected && distributionReady, false),
      instruction: snapshot.readiness.helperConnected
        ? distributionReady
          ? isEn
            ? 'Screen Scan connected'
            : '画面扫描已连接'
          : snapshot.distribution?.state === 'update_available'
            ? isEn
              ? 'Update Screen Scan before scanning'
              : '请更新画面扫描后再扫描'
            : isEn
              ? 'Repair Screen Scan and reconnect'
              : '扫描组件未就绪，修复后重新连接'
        : isEn
          ? 'Screen Scan is not ready. Reconnect to continue'
          : '画面扫描未就绪，可重新连接',
      feedback:
        snapshot.readiness.helperConnected && distributionReady
          ? isEn
            ? 'Scan components are ready'
            : '扫描组件已准备好'
          : snapshot.readiness.helperConnected
            ? snapshot.distribution?.state === 'update_available'
              ? isEn
                ? 'Screen Scan requires an update'
                : '画面扫描需要更新'
              : isEn
                ? 'Scan components did not pass the checks'
                : '扫描组件未通过检查'
            : isEn
              ? 'Screen Scan has not connected'
              : '尚未连接画面扫描',
    },
  ]
}
