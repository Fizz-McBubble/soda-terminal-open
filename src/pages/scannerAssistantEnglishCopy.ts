import { partialScanWarning } from './scannerImportFailureCopy'

const exactScannerMessages: Readonly<Record<string, string>> = {
  [partialScanWarning['zh-CN']]: partialScanWarning.en,
  '正在启动画面扫描…': 'Starting Screen Scan…',
  '正在识别本机文件…': 'Reading the local file…',
  '账户切换未完成，请重试。': 'Could not switch accounts. Try again.',
  '无法锁定扫描目标账户。': 'Could not select the receiving account for this scan.',
  '无法创建账户。': 'Could not create the account.',
  '暂时无法返回准备步骤，请停止本次扫描后重试。':
    'Stop the current scan before returning to preparation.',
  '本次扫描尚未锁定目标账户。': 'Select a receiving account for this scan.',
  '请先选择本次扫描要更新的账户。': 'Select the local account to update before scanning.',
  '目标账户已不存在，请重新选择。': 'This account no longer exists. Select another account.',
  '无法读取本次扫描的目标账户。请允许网站存储后重新加载页面。':
    'Screen Scan could not read the selected account. Allow this site to store data, then reload the page.',
  '无法安全清除不完整扫描草稿。':
    'The incomplete result could not be cleared. Check the saved result before trying again.',
  '无法恢复这次扫描结果，请重新扫描。': 'This scan result could not be restored. Run a new scan.',
  '请先选择本次扫描结果归属的账户。': 'Select the local account for this scan result.',
  '无法确认本次扫描结果归属。':
    'Screen Scan could not confirm the account for this result. Select the account again.',
  '目标账户已变化，请重新确认。': 'The target account changed. Confirm the account again.',
  '当前账户与扫描目标不符，请重新选择':
    'You switched accounts. Select the account used for this scan.',
  '正在读取扫描结果。': 'Reading scan results…',
  '仓库已更新，请重新检查本次扫描结果。': 'Your inventory changed. Check the scan result again.',
  '扫描结果已经变化，请重新查看本次结果。':
    'The scan result changed. Open the latest result to continue.',
  '正在保存本次结果，尚未更新账户。': 'Saving the scan result. The account has not been updated.',
  '游戏资料尚未加载完成，请稍后重新查看扫描结果。':
    'Game data is still loading. Open the result again once it has loaded.',
  '扫描结果读取超时，请重试或选择扫描结果文件（JSON）。账户仓库尚未更新。':
    'Reading the scan result timed out. Try again or select the scan result JSON. Your inventory has not been updated.',
  '无法读取这份扫描结果文件，请选择有效的 JSON 文件。账户仓库尚未更新。':
    'Choose a valid JSON scan result. Your inventory has not been updated.',
  '暂时无法读取本次扫描结果。请重试；仍失败时重新连接画面扫描，或选择扫描结果文件（JSON）。账户仓库尚未更新。':
    'Could not read this scan result. Try again, reconnect Screen Scan, or choose a result JSON file. Your inventory has not been updated.',
  '暂时无法检查本次扫描结果，请重试。': 'Could not check this scan result. Try again.',
  '正在重新读取扫描结果。': 'Reading the scan result again…',
  '正在恢复扫描结果状态。': 'Restoring the scan result…',
  '正在确认接收账户。': 'Confirming the receiving account…',
  '本次扫描尚未选择目标账户，请返回扫描页重新确认。':
    'Return to Scan & Import to select the receiving account.',
  '扫描目标账户资料不完整，请返回扫描页重新确认。':
    'The selected account’s details are incomplete. Return to Scan & Import and confirm the account again.',
  '扫描目标账户资料校验失败，请返回扫描页重新确认。':
    'Screen Scan could not confirm the selected account. Return to Scan & Import and confirm the account again.',
  '扫描目标账户资料无法读取，请返回扫描页重新确认。':
    'Screen Scan could not read the selected account’s details. Return to Scan & Import and confirm the account again.',
  '扫描目标账户已不存在或不可用，请返回扫描页重新确认。':
    'The receiving account is no longer available. Return to Scan & Import and select the account again.',
  '扫描目标账户已不存在，请返回扫描页重新确认。':
    'The receiving account is missing. Return to Scan & Import and select an available account.',
  '扫描目标账户资料已变化，请返回扫描页重新确认。':
    'The receiving account details changed. Return to Scan & Import and confirm the account again.',
  '当前账户已切换，本次扫描不会转交导入；请返回扫描页重新确认。':
    'You switched accounts. Nothing was imported. Return to Scan & Import to check the target account again.',
  '目标账户的驱动盘仓库已变化，请返回扫描页重新确认后再扫描。':
    'The receiving account inventory changed. Return to Scan & Import, confirm the account, and scan again.',
  '这次扫描结果已不可用，请返回扫描页重新读取。':
    'This scan result is no longer available. Return to Scan & Import to read the result again.',
  '这份扫描结果来自旧版画面扫描，请返回扫描页重新扫描。':
    'This result came from an older Screen Scan release. Return to Scan & Import to run a new scan.',
  '这份扫描结果不完整，无法继续导入，请重新扫描。':
    'This result is incomplete. Run a new scan before importing.',
  '请选择 .json 格式的扫描结果。': 'Choose a scan result in .json format.',
  '无法载入这份扫描结果，请重新选择有效的 JSON 文件。':
    'Could not load this result. Choose a valid JSON file.',
  '无法载入识别结果。': 'Could not load the scan result.',
  '检查未通过，请返回准备步骤重新扫描；账户仓库尚未更新。':
    'The result failed the checks. Return to preparation and scan again. The inventory has not been updated.',
  '重新检查失败，请重试；账户仓库尚未更新。':
    'The scan result could not be checked. Try again. Your inventory is unchanged.',
  '重新检查失败。': 'Could not recheck the result.',
  '更新失败，请重试或返回准备步骤；账户仓库未改动。':
    'The update failed. Try again or return to preparation. The inventory has not changed.',
  '更新失败，账户仓库未改动，请重试。':
    'The update failed. The inventory has not changed. Try again.',
  '部分驱动盘未通过检查；尚未导入。请查看扫描结果并反馈问题。':
    'Some Drive Discs did not pass the checks. Review the result and report the issue if needed. No data has been imported.',
}

export function englishScannerPlayerMessage(message: string) {
  if (Object.hasOwn(exactScannerMessages, message)) return exactScannerMessages[message]
  if (message.includes('不完整的同源识别结果'))
    return 'The previous saved result is incomplete. You can read this result again. The inventory has not been updated.'
  if (message.includes('不完整扫描草稿包含已导入记录'))
    return 'Some records were already imported, so this result cannot be cleared. Restore the saved result to continue without importing it twice.'
  if (message.startsWith('只允许清除唯一的不完整扫描草稿'))
    return 'Screen Scan could not identify a single incomplete result to clear. Your saved results are unchanged.'
  if (message.startsWith('只允许修复唯一的已完成扫描批次'))
    return 'Screen Scan could not identify a single completed scan to restore. Check Import History before continuing.'
  const checking = /^正在检查 (\d+) 张驱动盘，尚未更新账户。$/u.exec(message)
  if (checking) return `Checking Drive Discs: ${checking[1]}. The account has not been updated.`
  const checked = /^已检查 (\d+) 张驱动盘，请确认更新账户。$/u.exec(message)
  if (checked) return `Drive Discs checked: ${checked[1]}. Confirm to update the account.`
  const review =
    /^已保留 (\d+) 条结果；请检查需确认的记录，可对照盘面手动校准，尚未更新账户。$/u.exec(message)
  if (review)
    return `Results saved: ${review[1]}. Check the flagged discs against the game and correct any errors. Your account is unchanged.`
  const staged = /^已载入 (\d+) 条扫描结果；尚未检查或导入。$/u.exec(message)
  if (staged) return 'Scan results loaded: ' + staged[1] + '. Review before importing.'
  const retained = /^本机账户已保存这次扫描的 (\d+) 条结果，原记录未覆盖。$/u.exec(message)
  if (retained)
    return 'Results already saved from this scan: ' + retained[1] + '. Existing records were kept.'
  const passed = /^重新检查通过：(\d+) 条可导入；尚未导入。$/u.exec(message)
  if (passed) return 'Recheck passed. Ready to import: ' + passed[1] + '.'
  const blocked = /^检查未通过：(\d+) 条待处理，暂不能更新仓库。$/u.exec(message)
  if (blocked)
    return (
      'Resolve the remaining records before updating the inventory. Still to review: ' +
      blocked[1] +
      '.'
    )
  const updated = /^已更新“(.+)”的 (\d+) 张驱动盘$/u.exec(message)
  if (updated) return 'Updated ' + updated[2] + ' Drive Discs in “' + updated[1] + '”.'
  const merged =
    /^已合并新增 (\d+) 张驱动盘至“(.+)”（跳过 (\d+) 张已存在，原有 (\d+) 张全部保留）$/u.exec(
      message,
    )
  if (merged)
    return (
      'Added ' +
      merged[1] +
      ' Drive Discs to “' +
      merged[2] +
      '”. Existing discs skipped: ' +
      merged[3] +
      '. Previous records kept: ' +
      merged[4] +
      '.'
    )
  const sample = /^已更新 (\d+) 张驱动盘$/u.exec(message)
  if (sample) return 'Drive Discs updated: ' + sample[1] + '.'
  return /\p{Script=Han}/u.test(message)
    ? 'Screen Scan could not complete this step. Check the current status and follow the recovery instructions.'
    : message
}
