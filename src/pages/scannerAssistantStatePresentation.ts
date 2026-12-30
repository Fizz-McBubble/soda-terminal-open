import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import type { AppLocale } from '../i18n'
import { scannerDiagnosticGuidance } from './scannerDiagnosticGuidance'
import { scannerGameViewSize } from './scannerDiagnosticCopy'
import { englishScannerPlayerMessage } from './scannerAssistantEnglishCopy'

export const discardedScannerResultHandleKey = 'soda.scanner.discardedResultHandle'
export const completedScannerImportKey = 'soda.scanner.completedImport'

export function scannerInstallerVersion(snapshot: ScannerAssistantSnapshot) {
  return (
    snapshot.connectedVersions?.installer ??
    snapshot.lastInstallerVersion ??
    (snapshot.diagnostics?.stage === 'connection'
      ? snapshot.diagnostics.versions.installer
      : undefined)
  )
}

export function scannerEscapeHint(isEn: boolean) {
  return isEn
    ? ' To stop, press Esc in the game once. This may also close the inventory.'
    : '要停止扫描，在游戏中按 Esc 一次。仓库可能同时关闭。'
}

export function isScannerPreparationState(state: ScannerAssistantSnapshot['state']) {
  return [
    'unchecked',
    'connecting',
    'checking',
    'awaiting_elevation',
    'connection_failed',
    'ready',
  ].includes(state)
}

export function getScannerWorkbenchVisualState(
  state: ScannerAssistantSnapshot['state'],
  preparing: boolean,
  completedBindingIssue: boolean,
  canReview: boolean,
) {
  if (state === 'connection_failed') return state
  if (preparing) return 'ready'
  if (state !== 'completed') return state
  if (completedBindingIssue) return 'review_required'
  return canReview ? 'import_ready' : 'completed'
}

export function shouldResetScannerResultHandoff(
  previous: ScannerAssistantSnapshot,
  snapshot: ScannerAssistantSnapshot,
  startingScan: boolean,
) {
  const changedAttempt = Boolean(
    snapshot.diagnostics?.reportId &&
    previous.diagnostics?.reportId &&
    snapshot.diagnostics.reportId !== previous.diagnostics.reportId,
  )
  const changedResult = Boolean(
    snapshot.summary?.resultFileHandle &&
    previous.summary?.resultFileHandle &&
    snapshot.summary.resultFileHandle !== previous.summary.resultFileHandle,
  )
  const beganScanning = snapshot.state === 'scanning' && previous.state !== 'scanning'
  const acceptedStart =
    startingScan &&
    ['checking', 'awaiting_elevation', 'scanning', 'paused'].includes(snapshot.state)
  // A connection replay is not a new scan. Browser diagnostic IDs cannot
  // promote a previous terminal result into the current workspace.
  return (
    acceptedStart ||
    beganScanning ||
    changedResult ||
    (changedAttempt && ['scanning', 'paused'].includes(snapshot.state))
  )
}

export function getScannerPreparationBody(
  snapshot: ScannerAssistantSnapshot,
  hasScannerTask: boolean,
  fallbackBody: string,
  locale: AppLocale = 'zh-CN',
) {
  if (locale === 'en') {
    if (hasScannerTask && snapshot.state === 'connection_failed')
      return 'The scan did not finish. See its status and recovery actions below.'
    if (snapshot.error) return scannerSnapshotErrorGuidance(snapshot, locale).problem
    if (!snapshot.readiness.helperConnected)
      return 'First install Screen Scan, then connect it here.'
    switch (snapshot.distribution?.state) {
      case 'ready':
        return 'Select Start Scan to check the game window and start reading Drive Discs.'
      case 'update_available':
        return 'A verified Screen Scan update is available.'
      case 'repair_required':
        return 'Repair Screen Scan and reconnect.'
      case 'downloading':
        return 'Downloading Screen Scan…'
      case 'verifying':
        return 'Verifying Screen Scan…'
      case 'installing':
        return 'Installing Screen Scan…'
      case 'not_installed':
        return 'Download and install Screen Scan to continue.'
      case 'blocked':
        return 'Screen Scan is not available at the moment.'
      default:
        return englishScannerPlayerMessage(fallbackBody)
    }
  }
  if (hasScannerTask && snapshot.state === 'connection_failed') {
    return '本次扫描未完成，处理情况与恢复操作见下方任务。'
  }
  if (snapshot.error) return scannerSnapshotErrorGuidance(snapshot, locale).problem
  if (!snapshot.readiness.helperConnected) return '首次使用先下载并安装画面扫描，再连接。'
  switch (snapshot.distribution?.state) {
    case 'ready':
      return '点击开始扫描，自动检查游戏画面后读取驱动盘。'
    case 'update_available':
      return '画面扫描有新版本可用。'
    case 'repair_required':
      return '请修复画面扫描后重新连接。'
    case 'downloading':
      return '正在下载画面扫描…'
    case 'verifying':
      return '正在检查画面扫描安装包…'
    case 'installing':
      return '正在安装画面扫描…'
    case 'not_installed':
      return '请先下载并安装画面扫描。'
    case 'blocked':
      return '画面扫描暂时无法使用。'
    default:
      return fallbackBody
  }
}

export function scannerSnapshotErrorGuidance(
  snapshot: ScannerAssistantSnapshot,
  locale: AppLocale,
) {
  const diagnostic = snapshot.diagnostics
  const code =
    [snapshot.error?.diagnosticCode, diagnostic?.code].find(
      (candidate) =>
        candidate && !['none', 'unknown', 'scanner_failure', 'scanner_exit'].includes(candidate),
    ) ??
    diagnostic?.code ??
    snapshot.error?.diagnosticCode ??
    (snapshot.readiness.helperConnected ? 'scanner_failure' : 'helper_unavailable')
  const guidance = scannerDiagnosticGuidance(
    {
      code,
      outcome: diagnostic?.outcome ?? 'failed',
      evidence: diagnostic?.evidence ?? {},
    },
    locale,
  )
  const size = scannerGameViewSize(diagnostic?.environment)
  if (!size) return guidance
  return {
    ...guidance,
    problem:
      locale === 'en'
        ? `${guidance.problem} Game view: ${size}.`
        : `${guidance.problem}本次画面 ${size}。`,
  }
}

export function playerResultMessage(message: string, locale: AppLocale = 'zh-CN') {
  if (locale === 'en') return englishScannerPlayerMessage(message)
  if (message.includes('不完整的同源识别结果'))
    return '上次保存的扫描结果不完整。可以重新读取本次结果，账户仓库尚未更新。'
  if (message.includes('不完整扫描草稿包含已导入记录'))
    return '这份扫描结果已有导入记录，不能清除。请恢复结果状态后继续，账户仓库不会被重复更新。'
  if (message.startsWith('只允许清除唯一的不完整扫描草稿'))
    return '无法确定要清除的是哪份扫描结果，已保存的结果未改动。'
  if (message.startsWith('只允许修复唯一的已完成扫描批次'))
    return '无法确定要恢复的是哪次扫描。请先核对「导入记录」。'
  if (message === '本次扫描尚未锁定目标账户。') return '请先选择本次扫描要更新的账户。'
  if (message === '无法安全清除不完整扫描草稿。')
    return '未能清除不完整的扫描结果，请核对已保存的结果后重试。'
  if (message === '无法确认本次扫描结果归属。') return '无法确认目标账户，请重新选择。'
  if (message === '无法锁定扫描目标账户。') return '无法确认目标账户，请重新选择。'
  if (message === '当前账户已切换，本次扫描不会转交导入；请返回扫描页重新确认。')
    return '当前账户已切换，扫描结果尚未导入。请返回扫描页重新确认账户。'
  if (message === '扫描目标账户资料校验失败，请返回扫描页重新确认。')
    return '无法确认扫描时选择的账户，请返回扫描页重新确认。'
  return message
}

export type CompletedScannerImport = {
  count: number
  accountId: string
  attemptReportId?: string
  resultFileHandle?: string
}

export function readCompletedScannerImport(): CompletedScannerImport | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(completedScannerImportKey) ?? 'null')
    if (
      value &&
      typeof value.count === 'number' &&
      Number.isFinite(value.count) &&
      value.count >= 0 &&
      typeof value.accountId === 'string'
    )
      return value
  } catch {
    // A malformed local flag should never block a fresh scanner journey.
  }
  return null
}

export function saveCompletedScannerImport(value: CompletedScannerImport) {
  // The committed import and live UI remain authoritative when
  // optional browser storage is full or disabled.
  try {
    window.localStorage.setItem(completedScannerImportKey, JSON.stringify(value))
  } catch {
    // Formal import proof in IndexedDB can restore completion.
  }
}

export function getScannerStateCopy(
  snapshot: ScannerAssistantSnapshot,
  targetReady: boolean,
  prepareGateReady: boolean,
  locale: AppLocale = 'zh-CN',
) {
  const isEn = locale === 'en'
  switch (snapshot.state) {
    case 'connecting':
      return {
        eyebrow: isEn ? 'Connecting' : '正在连接',
        title: isEn ? 'Preparing Screen Scan' : '画面扫描正在准备',
        body: isEn
          ? 'Keep Screen Scan running. After it connects, select an account and choose Start Scan.'
          : '请保持画面扫描运行。连接完成后，选择账户并点击开始扫描。',
      }
    case 'unchecked':
      return {
        eyebrow: isEn ? 'Waiting for Screen Scan' : '等待画面扫描',
        title: isEn
          ? 'Connect Screen Scan and select an account'
          : '连接画面扫描，选择账户后开始扫描',
        body:
          window.location.protocol === 'https:'
            ? isEn
              ? 'After connecting, select an account and check the game to start scanning.'
              : '连接后选择账户，检查游戏并开始扫描。'
            : isEn
              ? 'Starting a scan switches to the game and runs readiness checks.'
              : '点击后会切换到游戏，并自动检查扫描准备情况。',
      }
    case 'connection_failed': {
      const { problem, nextAction } = scannerSnapshotErrorGuidance(snapshot, locale)
      return snapshot.readiness.helperConnected
        ? {
            eyebrow: isEn ? 'Scan recovery' : '扫描恢复',
            title: isEn ? 'The scan did not finish' : '本次扫描未完成',
            body: isEn
              ? `${problem}${snapshot.progress?.processed ? ` Discs read: ${snapshot.progress.processed}. Partial results cannot replace a full inventory.` : ''} Your account and previous result are unchanged. ${nextAction}`
              : `${problem}${snapshot.progress?.processed ? `本次已处理 ${snapshot.progress.processed} 张，部分结果不会作为完整仓库导入。` : ''}现有账户与上次结果未改动。${nextAction}`,
          }
        : {
            eyebrow: isEn ? 'Connection recovery' : '连接恢复',
            title: isEn ? 'Screen Scan has not connected' : '画面扫描尚未连接',
            body: isEn
              ? `${problem}${window.location.protocol === 'https:' ? ' Allow local device access in your browser, then select Reconnect. If access was previously denied, change the permission in your browser settings.' : ''}`
              : `${problem}${window.location.protocol === 'https:' ? ' 首次连接时，请允许浏览器访问本机设备。如果曾拒绝，请到此网站的浏览器权限设置中改为允许，再点击重新连接。' : ''}`,
          }
    }
    case 'ready':
      return {
        eyebrow: !targetReady
          ? isEn
            ? 'Waiting for an account'
            : '等待选择账户'
          : prepareGateReady
            ? isEn
              ? 'Pre-scan checks passed'
              : '准备检查已通过'
            : isEn
              ? 'Waiting for window checks'
              : '等待画面检查',
        title: targetReady
          ? isEn
            ? 'Switch to the game and start a local scan'
            : '切换到游戏，开始本地扫描'
          : isEn
            ? 'Select an account, then check the game'
            : '选择账户，再检查游戏',
        body: targetReady
          ? isEn
            ? 'An account is selected. Screen Scan reads the current game screen; review the results before confirming the import.'
            : '已选择要导入的本机账户。扫描只读取当前游戏画面，确认导入前仍会先让你检查结果。'
          : isEn
            ? 'Screen Scan is connected. Select the local account before checking the game and starting the scan.'
            : '画面扫描已连接。选择要导入的本机账户后，再检查游戏并开始扫描。',
      }
    case 'checking':
      return {
        eyebrow: isEn ? 'Checking readiness' : '正在核验',
        title: isEn ? 'Checking the game window and permissions' : '画面扫描正在检查游戏与权限',
        body: isEn
          ? `Scanning starts automatically once the checks pass.${snapshot.capabilities?.includes('scan_escape') ? scannerEscapeHint(true) : ''}`
          : `检查通过后会自动开始扫描。${snapshot.capabilities?.includes('scan_escape') ? scannerEscapeHint(false) : ''}`,
      }
    case 'awaiting_elevation':
      return {
        eyebrow: isEn ? 'Waiting for Windows permission' : '等待 Windows 权限',
        title: isEn ? 'Confirm the administrator prompt' : '请确认管理员权限提示',
        body: isEn
          ? 'Allow the Windows administrator prompt if it appears. This scan requests permission once.'
          : 'Windows 可能要求管理员权限。请按系统提示确认；本次只会为扫描请求一次权限。',
      }
    case 'scanning':
      return {
        eyebrow: isEn ? 'Processing locally' : '正在本机处理',
        title: isEn ? 'Reading Drive Discs from the game' : '正在读取游戏中的驱动盘',
        body: isEn
          ? 'Keep the game visible. Scan results are stored locally until you confirm the import.'
          : '保持游戏窗口可见。扫描结果会先保存在本机，确认导入前不会改动账户。',
      }
    case 'paused':
      return {
        eyebrow: isEn ? 'Scan paused' : '扫描已暂停',
        title: isEn ? 'The scan is paused' : '本次扫描已暂停',
        body: isEn ? 'Stop the current scan to start again.' : '可停止本次扫描后重新开始。',
      }
    case 'completed':
      return {
        eyebrow: isEn ? 'Scan complete' : '扫描已完成',
        title: isEn ? 'Results ready for review' : '结果已生成，先检查再导入',
        body: isEn
          ? 'Scan results are saved locally. Check the count and receiving account before confirming the import.'
          : '扫描结果已保存在本机。请核对数量与接收账户，再确认导入。',
      }
    default:
      return {
        eyebrow: isEn ? 'Checking the game window' : '正在检查游戏画面',
        title: isEn ? 'Screen Scan is checking the game window' : '画面扫描正在检查游戏画面',
        body: isEn
          ? 'Screen Scan checks the window, visibility, and permissions before it starts.'
          : '画面扫描会先检查游戏窗口、可见区域和所需权限；全部通过后才会开始。',
      }
  }
}

export function getScannerPresentedStateCopy({
  restartingAfterCompletedResult,
  preparingNewScan,
  selectedAccount,
  completedImportCount,
  snapshotState,
  visualState,
  scanIdentityEvidenceValue,
  currentReceivingAccountName,
  stateCopy,
  locale = 'zh-CN',
}: {
  restartingAfterCompletedResult: boolean
  preparingNewScan: boolean
  selectedAccount: boolean
  completedImportCount: number | null
  snapshotState: string
  visualState: string
  scanIdentityEvidenceValue: string
  currentReceivingAccountName: string
  stateCopy: { eyebrow: string; title: string; body: string }
  locale?: AppLocale
}) {
  const isEn = locale === 'en'
  if (restartingAfterCompletedResult || preparingNewScan) {
    return {
      eyebrow: isEn ? 'New scan' : '开始新的扫描',
      title: selectedAccount
        ? isEn
          ? 'Confirm an account and start a local scan'
          : '确认账户，然后开始本地扫描'
        : isEn
          ? 'Create an account and start a local scan'
          : '创建账户，然后开始本地扫描',
      body: selectedAccount
        ? isEn
          ? 'Imported Drive Discs are kept. Review and confirm new results to update the account.'
          : '已导入的驱动盘会保留；新扫描结果需检查并确认后才会更新账户。'
        : isEn
          ? 'Existing Drive Discs are kept. Create a local account, then review and confirm the new results before updating it.'
          : '已有账户中的驱动盘会保留。先创建要导入的本机账户；新扫描结果需检查并确认后才会更新账户。',
    }
  }
  if (completedImportCount !== null) {
    return {
      eyebrow: isEn ? 'Drive Discs updated' : '驱动盘已更新',
      title: isEn ? 'Drive Discs imported into the current account' : '驱动盘已进入当前账户',
      body: isEn
        ? `Drive Discs updated: ${completedImportCount}. You can continue building teams or reviewing inventory recommendations.`
        : `已更新 ${completedImportCount} 张驱动盘。现在可以继续配队或检查仓库建议。`,
    }
  }
  if (snapshotState === 'completed' && !selectedAccount) {
    return {
      eyebrow: isEn ? 'Choose a receiving account' : '先确定导入账户',
      title: isEn ? 'Create an account to review the result' : '创建账户后检查本次结果',
      body: isEn
        ? 'Scan results are saved locally. Create a receiving account to review them. Creating an account does not import the result.'
        : '扫描结果已保存在本机。先创建要导入的本机账户，再检查结果；创建账户不会自动导入。',
    }
  }
  if (visualState === 'review_required') {
    return {
      eyebrow: isEn ? 'Confirm the receiving account' : '请确认导入账户',
      title: isEn ? 'Choose the local account for this result' : '确认这份结果要导入哪个本机账户',
      body: isEn
        ? `The scan was linked to “${scanIdentityEvidenceValue}”, and “${currentReceivingAccountName}” is selected. Verify the accounts before confirming the import.`
        : `本次扫描关联的账户是“${scanIdentityEvidenceValue}”，当前选择的是“${currentReceivingAccountName}”。请核对名称后继续；确认前不会导入。`,
    }
  }
  if (visualState === 'import_ready') {
    return {
      eyebrow: isEn ? 'Account confirmed' : '账户已确认',
      title: isEn ? 'Results ready for import review' : '结果已就绪，请检查导入条件',
      body: isEn
        ? 'The receiving account is confirmed. Check that the scan result is complete.'
        : '导入账户已确认，下一步检查扫描结果是否完整。',
    }
  }
  return stateCopy
}

export function getCompletedScannerImportCount(
  completedImport: CompletedScannerImport | null,
  importedThisVisit: boolean,
  snapshot: ScannerAssistantSnapshot,
  selectedAccountId: string | undefined,
) {
  return completedImport &&
    (importedThisVisit ||
      (snapshot.state === 'completed' &&
        Boolean(completedImport.resultFileHandle) &&
        completedImport.resultFileHandle === snapshot.summary?.resultFileHandle)) &&
    completedImport.accountId === selectedAccountId &&
    !['checking', 'awaiting_elevation', 'scanning', 'paused'].includes(snapshot.state) &&
    !(
      completedImport.attemptReportId &&
      snapshot.diagnostics?.reportId &&
      completedImport.attemptReportId !== snapshot.diagnostics.reportId
    ) &&
    !(
      completedImport.resultFileHandle &&
      snapshot.summary?.resultFileHandle &&
      completedImport.resultFileHandle !== snapshot.summary.resultFileHandle
    )
    ? completedImport.count
    : null
}

export function shouldPrepareAnotherScannerRun(snapshot: ScannerAssistantSnapshot) {
  return ![
    'completed',
    'checking',
    'awaiting_elevation',
    'scanning',
    'paused',
    'connection_failed',
  ].includes(snapshot.state)
}

export function scannerActionIssueCode(error: unknown, fallback: string) {
  return error instanceof Error && error.name === 'ScannerHelperCompatibilityError'
    ? 'helper_incompatible'
    : error instanceof Error && error.message === 'helper_pairing_denied'
      ? 'helper_pairing_denied'
      : fallback
}

export function scannerActionErrorMessage(error: unknown, locale: AppLocale = 'zh-CN') {
  const code = scannerActionIssueCode(error, 'helper_unavailable')
  if (code !== 'helper_unavailable') {
    const guidance = scannerDiagnosticGuidance({ code, outcome: 'failed', evidence: {} }, locale)
    return [guidance.problem, guidance.nextAction].join(locale === 'en' ? ' ' : '')
  }
  if (locale === 'en') {
    return window.location.protocol === 'https:'
      ? 'Could not connect to Screen Scan. Make sure it is running and allow this site to connect to local devices, then try again.'
      : 'Could not connect to Screen Scan. Make sure it is running and try again.'
  }
  return window.location.protocol === 'https:'
    ? '未能连接画面扫描。请确认画面扫描已运行，并允许本站连接本机设备后重试。'
    : '未能连接画面扫描，请确认画面扫描已运行后重试。'
}
