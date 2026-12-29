import type { AppLocale } from '../i18n/locale'

const zh = {
  undoCurrent: '撤销本次导入',
  undoTitle: '撤销这次扫描导入？',
  historyTitle: '导入记录',
  close: '关闭',
  target: '目标账户：',
  intro:
    '这里显示每种方式最近一次导入。导入后如果账户资料有变动，或已保存的方案用到了受影响的驱动盘，可能无法撤销。',
  scanHistory: '画面扫描导入记录',
  screenScan: '画面扫描',
  readFailed: '暂时无法读取扫描导入记录，请重试。',
  retry: '重新读取记录',
  loading: '正在读取导入记录…',
  unclearReason: '这次扫描导入暂不能撤销，请核对当前账户和导入记录。',
  confirm:
    '撤销会恢复导入前的驱动盘仓库，不会重新扫描或改动代理人养成。如果资产已变化，或已保存的方案用到了受影响的驱动盘，撤销会停止。',
  cancel: '取消',
  undoing: '正在撤销…',
  confirmUndo: '确认撤销导入',
  undoLast: '撤销上次扫描导入',
  emptyScan: '暂无带完整恢复副本的扫描导入记录。',
  quickHistory: '资产快读导入记录',
  quickRead: '资产快读',
  emptyQuick: '暂无可撤销的资产快读导入记录。',
  success: '已撤销这次扫描导入，盘库已恢复到导入前。',
  failure: '撤销未完成，账户未修改，请重试。',
}
const en: typeof zh = {
  undoCurrent: 'Undo this import',
  undoTitle: 'Undo this scan import?',
  historyTitle: 'Import History',
  close: 'Close',
  target: 'Receiving account: ',
  intro:
    'Review the latest import from each method. Undo may be unavailable if your account changed or a saved plan uses an affected Drive Disc.',
  scanHistory: 'Screen Scan Import History',
  screenScan: 'Screen Scan',
  readFailed: 'Could not read the scan import history. Try again.',
  retry: 'Retry loading history',
  loading: 'Loading import history…',
  unclearReason:
    'This scan import cannot be undone right now. Review the current account and import record.',
  confirm:
    'Undo restores the previous Drive Disc inventory without rescanning or changing Agent progression. It stops if assets changed or saved plans use affected discs.',
  cancel: 'Cancel',
  undoing: 'Undoing…',
  confirmUndo: 'Confirm undo',
  undoLast: 'Undo last scan import',
  emptyScan: 'No Screen Scan import with a complete recovery copy is available.',
  quickHistory: 'Asset Quick Read Import History',
  quickRead: 'Asset Quick Read',
  emptyQuick: 'No Asset Quick Read import is available to undo.',
  success:
    'The scan import was undone. The Drive Disc inventory was restored to its pre-import state.',
  failure: 'Could not undo the scan import. Your account has not changed. Try again.',
}

export function scannerImportHistoryCopy(locale: AppLocale) {
  return locale === 'en' ? en : zh
}
