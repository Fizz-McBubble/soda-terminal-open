export type PendingAction =
  | 'connect'
  | 'start'
  | 'import'
  | 'export'
  | 'inspect'
  | 'discard'
  | 'restart'
export function actionErrorCopy(isEn: boolean): Record<PendingAction | 'stop', string> {
  return {
    connect: isEn
      ? 'Quick Read could not connect. Check that the tool is running, allow local device access in your browser and retry.'
      : '未能连接资产快读。请确认工具已运行，并在浏览器的网站权限中允许本站访问本机设备后重试。',
    start: isEn
      ? 'The read could not start. Check Quick Read and retry.'
      : '未能开始读取，请检查资产快读状态后重试。',
    import: isEn
      ? 'The import did not finish. Review the result and target account before confirming again.'
      : '导入未完成。请检查结果和目标账户，再次确认后重试。',
    export: isEn ? 'Export did not finish. Try again.' : '导出未完成，请重试。',
    inspect: isEn ? 'The file check did not finish. Try again.' : '结果文件检查未完成，请重试。',
    discard: isEn
      ? 'The result review could not be closed. Try again. Your account is unchanged.'
      : '关闭结果检查未完成，请重试；账户未修改。',
    restart: isEn
      ? 'Could not return to read preparation. Try again. Imported assets are still saved.'
      : '未能返回读取准备，请重试；已导入的资产保留。',
    stop: isEn
      ? 'Quick Read could not stop. Check its status or try again.'
      : '未能停止读取，请检查资产快读状态后重试。',
  }
}
