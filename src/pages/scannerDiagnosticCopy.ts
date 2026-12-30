import type { AppLocale } from '../i18n'
import type { ScanDiagnosticReport } from '../scanner/diagnostics'
import contract from '../scanner/scanFeedback.contract.json'

const chinese = {
  title: '扫描诊断',
  compact: '查看诊断',
  full: '查看诊断信息',
  empty: '暂无扫描问题记录。',
  scanning: '扫描进行中，暂无问题记录。',
  emptyAction: '遇到问题时，可在此查看诊断并反馈。',
  statusAction: '若界面无反应，可反馈当前状态。',
  received: '反馈已收到，谢谢。',
  sending: '正在发送反馈…',
  unavailable: '反馈暂时无法发送，请稍后再试。',
  releaseChanged: '这份反馈已更新，请重新尝试。',
  failed: '反馈发送未完成，请重试。',
  unconfirmed: '暂未收到反馈回执。可手动重发或下载诊断，无需重新扫描。',
  resend: '重新发送反馈',
  copied: '诊断已复制。',
  copyError: '复制未完成，可下载诊断。',
  downloaded: '已开始下载诊断。',
  downloadError: '下载未完成，可复制诊断或重试。',
  sendPending: '发送中…',
  sent: '已反馈',
  sendStatus: '反馈当前状态',
  sendProblem: '反馈此问题',
  overlap: '同一张盘可能需要核对多项，分类数量不相加。',
  summary: '本次扫描概况',
  copy: '复制诊断',
  download: '下载诊断',
  sentStatus: '本次反馈已发送。',
  feedback: '扫描问题反馈',
  privacy: '不含账户和驱动盘资料，也不发送截图。',
  reviewReasons: '未通过检查的原因',
  correctAndImport: '校准后确认导入',
}

const english: typeof chinese = {
  title: 'Scanner Diagnostics',
  compact: 'Diagnostics',
  full: 'View Diagnostics',
  empty: 'No scan issue recorded yet.',
  scanning: 'The scan is in progress. No issues have been recorded.',
  emptyAction: 'If an issue occurs, review the diagnostics and submit feedback here.',
  statusAction: 'Report the current status if the interface stops responding.',
  received: 'Feedback received. Thank you.',
  sending: 'Sending feedback…',
  unavailable: 'Feedback is temporarily unavailable. Try again later.',
  releaseChanged: 'This report was updated. Try submitting it again.',
  failed: 'Feedback could not be sent. Try again.',
  unconfirmed:
    'No receipt yet. Resend the report or download the diagnostics without scanning again.',
  resend: 'Resend feedback',
  copied: 'Diagnostics copied.',
  copyError: 'Could not copy diagnostics. You can download them instead.',
  downloaded: 'Diagnostics download started.',
  downloadError: 'Could not download diagnostics. Copy them or try again.',
  sendPending: 'Sending…',
  sent: 'Reported',
  sendStatus: 'Report current status',
  sendProblem: 'Report this issue',
  overlap:
    'A disc can appear in more than one category, so these counts should not be added together.',
  summary: 'Scan summary',
  copy: 'Copy diagnostics',
  download: 'Download diagnostics',
  sentStatus: 'Feedback sent.',
  feedback: 'Scan issue feedback',
  privacy: 'No screenshots, account data or Drive Disc details are included.',
  reviewReasons: 'Reasons for import review',
  correctAndImport: 'Correct details and confirm import',
}

const englishReviewLabels: Record<string, string> = {
  unresolvedSet: 'Set name not verified',
  unresolvedMainStat: 'Main stat details are missing',
  unresolvedSubStat: 'Substat details are missing',
  invalidValue: 'Check the stat or level',
  otherReview: 'Other details to check',
}

const stageLabels: Record<string, readonly [string, string]> = {
  connection: ['连接画面扫描', 'Connection'],
  permission: ['确认权限', 'Permissions'],
  preflight: ['扫描前检查', 'Pre-scan checks'],
  capture: ['读取游戏画面', 'Screen capture'],
  scroll: ['翻动驱动仓库', 'Inventory navigation'],
  ocr: ['识别盘面文字', 'Text recognition'],
  result: ['读取扫描结果', 'Scan result'],
  import: ['导入驱动盘', 'Import'],
}

export function scannerDiagnosticCopy(locale: AppLocale) {
  return locale === 'en' ? english : chinese
}

export function scannerReviewCount(
  locale: AppLocale,
  category: { key: string; label: string; count: number },
) {
  const { key, label, count } = category
  return locale === 'en'
    ? `${englishReviewLabels[key] ?? englishReviewLabels.otherReview}: ${count}`
    : `${label}：${count} 张`
}

export function scannerStageLabel(stage: string, locale: AppLocale) {
  return stageLabels[stage]?.[locale === 'en' ? 1 : 0]
}

const windowModes = {
  windowed: ['窗口模式', 'Windowed'],
  maximized: ['最大化窗口', 'Maximized'],
  borderless_fullscreen: ['无边框铺满屏幕', 'Borderless (fills screen)'],
  borderless_windowed: ['无边框窗口', 'Borderless window'],
  unknown: ['显示模式未确认', 'Display mode unconfirmed'],
} as const

export function scannerGameViewSize(environment: ScanDiagnosticReport['environment'] | undefined) {
  const { width, height } = environment ?? {}
  const pixels = (value: unknown, max: number) =>
    typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= max
  return pixels(width, contract.environmentLimits.width) &&
    pixels(height, contract.environmentLimits.height)
    ? `${width} × ${height}`
    : ''
}

export function scannerWindowSummary(
  diagnostic: Pick<ScanDiagnosticReport, 'evidence' | 'environment'> | undefined,
  locale: AppLocale,
) {
  const mode = diagnostic?.evidence?.windowMode
  // Legacy reports can have a client size without a verified display mode.
  if (typeof mode !== 'string' || !Object.hasOwn(windowModes, mode)) return ''
  const en = locale === 'en'
  const kind = diagnostic?.evidence?.clientKind
  const client =
    kind === 'local'
      ? en
        ? 'Local PC'
        : '本地版'
      : kind === 'cloud'
        ? en
          ? 'Cloud ZZZ'
          : '云绝'
        : ''
  const dimensions = scannerGameViewSize(diagnostic?.environment)
  const size = dimensions ? `${en ? 'Game view' : '画面'} ${dimensions}` : ''
  return [client, windowModes[mode as keyof typeof windowModes][en ? 1 : 0], size]
    .filter(Boolean)
    .join(' · ')
}
