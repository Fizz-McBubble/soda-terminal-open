import type { InstallerFeedbackReport } from '../assetQuickRead/installerFeedback'
import type { AppLocale } from '../i18n/locale'

type Localized = readonly [zh: string, en: string]
type Guidance = readonly [problem: Localized, nextAction: Localized]

export const installerFeedbackCopy = {
  pageLabel: ['安装反馈', 'Installer feedback'],
  emptyTitle: ['安装问题反馈', 'Installation feedback'],
  emptyState: ['状态说明', 'How to open this page'],
  emptyInstructions: [
    '请从安装器中的“反馈安装问题”打开本页。',
    'Open this page using the feedback action in the installer.',
  ],
  blankPrivacy: ['未传输任何系统或个人信息。', 'No system or personal information was sent.'],
  issue: ['遇到的问题', 'What happened'],
  next: ['可以这样做', 'What to try'],
  version: ['安装器版本', 'Installer version'],
  summary: ['本次诊断概况', 'Diagnostic summary'],
  stage: ['阶段', 'Stage'],
  reportedStage: ['记录阶段', 'Reported stage'],
  failedOperation: ['失败操作', 'Failed operation'],
  nativeErrorCode: ['系统返回码', 'System error code'],
  code: ['代码', 'Code'],
  errorDetails: ['查看错误代码', 'View error code'],
  duration: ['耗时', 'Duration'],
  attempts: ['诊断记录', 'Diagnostic entries'],
  attemptDetails: ['查看下载诊断记录', 'View download attempts'],
  downloadDetails: ['查看浏览器下载诊断', 'View browser download details'],
  downloadPhase: ['下载阶段', 'Download stage'],
  downloaded: ['已接收', 'Received'],
  downloadAttempts: ['请求次数', 'Requests'],
  waitReason: ['等待原因', 'Wait reason'],
  item: ['项目', 'Item'],
  receipt: ['反馈已成功接收', 'Feedback received'],
  receiptId: ['回执编号', 'Receipt ID'],
  receivedAt: ['接收时间', 'Received at'],
  send: ['发送反馈', 'Send feedback'],
  sending: ['发送中…', 'Sending…'],
  sent: ['已发送', 'Sent'],
  copy: ['复制诊断', 'Copy diagnostics'],
  download: ['下载诊断', 'Download diagnostics'],
  sendingStatus: ['正在发送…', 'Sending feedback…'],
  sentStatus: ['已收到反馈。', 'Feedback received.'],
  sendFailed: ['反馈发送未完成，请重试。', 'Feedback could not be sent. Please try again.'],
  copied: ['已复制诊断。', 'Diagnostics copied.'],
  copyFailed: [
    '复制未完成，可下载诊断。',
    'Could not copy diagnostics. You can download them instead.',
  ],
  downloadFailed: [
    '下载未完成，可重试或复制诊断。',
    'Could not download diagnostics. Try again or copy them instead.',
  ],
  privacy: [
    '仅在点击时发送安装问题信息，保留 30 天。不含进程标识、文件路径、系统凭据与个人数据。',
    'Installation details are sent only when you choose Send feedback and kept for 30 days. The report excludes process IDs, file paths, credentials, and personal data.',
  ],
} as const satisfies Record<string, Localized>

const STAGES: Record<string, Localized> = {
  prepare: ['准备环境', 'Prepare environment'],
  payload_verify: ['校验安装包', 'Verify installer'],
  copy: ['写入文件', 'Write files'],
  protocol: ['下载工具所需资料', 'Download required files'],
  verify: ['校验安装完整性', 'Verify installation integrity'],
  register: ['添加快捷入口', 'Add shortcut'],
  extract: ['准备组件', 'Prepare components'],
  commit: ['完成安装登记', 'Finish registration'],
  start: ['启动工具', 'Launch tool'],
  service_start: ['启动连接服务', 'Start connection service'],
  uninstall: ['卸载工具', 'Uninstall tool'],
  failed: ['安装失败', 'Installation failed'],
}

const OPERATIONS: Record<string, Localized> = {
  prepare: ['准备安装', 'Prepare installation'],
  payload_path: ['定位安装组件', 'Find installer components'],
  payload_extract: ['准备安装组件', 'Prepare installer components'],
  payload_wait: ['等待安装组件', 'Wait for installer components'],
  payload_verify: ['校验安装组件', 'Verify installer components'],
  copy: STAGES.copy,
  protocol: ['准备工具所需资料', 'Prepare required files'],
  verify: ['校验文件', 'Verify files'],
  repair_switch: ['切换现有版本目录', 'Switch the existing version folder'],
  register: ['添加工具入口', 'Add tool entry'],
  service_start: STAGES.service_start,
  uninstall: STAGES.uninstall,
  delete_preflight: ['卸载前文件检查', 'Check files before uninstalling'],
  delete_files: ['移除程序文件', 'Remove program files'],
  delete_uninstaller: ['移除卸载程序', 'Remove uninstaller'],
  remove_protocol: ['移除启动入口', 'Remove launch entry'],
  remove_registration: ['移除卸载登记', 'Remove uninstall registration'],
  remove_directories: ['移除空目录', 'Remove empty folders'],
}

const SOURCES: Record<string, Localized> = {
  github_raw: ['GitHub 直连', 'Direct GitHub download'],
  github_contents: ['GitHub 内容接口', 'GitHub contents API'],
  github_archive: ['GitHub 归档', 'GitHub archive'],
  verified_local: ['已验证的本地文件', 'Verified local file'],
}

const DOWNLOAD_PHASES: Record<string, Localized> = {
  manifest: ['检查安装包版本', 'Check installer version'],
  range: ['下载文件分段', 'Download file segments'],
  verify: ['校验文件', 'Verify file'],
  storage: ['暂存文件', 'Store temporary file'],
  save: ['保存文件', 'Save file'],
}

const WAIT_REASONS: Record<string, Localized> = {
  none: ['无', 'None'],
  rate_limit: ['下载频率受限', 'Rate limited'],
  server_busy: ['下载服务繁忙', 'Download server busy'],
  network: ['网络连接中断', 'Network interrupted'],
  timeout: ['等待响应超时', 'Response timed out'],
}

const RETRY: Localized = [
  '请检查安装器详情后重试；若持续失败可提交本诊断协助定位。',
  'Check the installer details and try again. If the issue persists, send this report for support.',
]
const OFFICIAL_DOWNLOAD: Localized = [
  '请从官网重新下载安装包后重试。',
  'Download the installer again from the official site and retry.',
]
const NETWORK_RETRY: Localized = [
  '请检查网络连接后在安装器中点击重试。',
  'Check your network connection, then select Retry in the installer.',
]
const BROWSER_RETRY: Localized = ['返回下载页重试。', 'Return to the download page and try again.']
const REPAIR_RETRY: Localized = [
  '先完成或取消读取，退出已确认的资产快读后在安装器中重试；原目录与读取结果保留。',
  'Finish or cancel the read, close Asset Quick Read, and retry in the installer. The original folder and read results are retained.',
]

const PROBLEMS = {
  access: [
    ['安装目录访问被拒绝。', 'Access to the installation folder was denied.'],
    [
      '请检查当前账户目录权限或安全软件拦截提示后重试。',
      'Check the folder permissions for your Windows account and any security software warnings, then retry.',
    ],
  ],
  source: [
    [
      '无法确认安装资料的来源。',
      'The installer could not verify the source of the required files.',
    ],
    [
      '请访问官网重新获取官方最新安装程序。',
      'Get the current official installer from the website.',
    ],
  ],
  protocolTimeout: [
    ['工具所需资料下载超时。', 'The required files took too long to download.'],
    NETWORK_RETRY,
  ],
  protocolConnection: [
    ['未能连接到数据下载服务器。', 'Could not connect to the download server.'],
    [
      '请检查网络连接后在安装器中点击重试。',
      'Check your internet connection, then select Retry in the installer.',
    ],
  ],
  protocolFailed: [
    ['工具所需资料未能下载完成。', 'The required files did not finish downloading.'],
    NETWORK_RETRY,
  ],
  protocolIntegrity: [
    ['工具所需资料不完整或已损坏。', 'The required files are incomplete or damaged.'],
    NETWORK_RETRY,
  ],
  fileIntegrity: [
    ['安装文件完整性校验失败。', 'The installation files failed integrity verification.'],
    [
      '安装文件可能在下载过程中损坏，请重新下载官方安装程序。',
      'The files may have been damaged during download. Download the official installer again.',
    ],
  ],
  manifest: [
    ['安装包内的文件与当前版本不符。', 'The installer files do not match this version.'],
    ['请重新下载官方最新版本安装程序。', 'Download the current official installer again.'],
  ],
  componentIntegrity: [
    ['安装组件完整性校验失败。', 'An installer component failed integrity verification.'],
    OFFICIAL_DOWNLOAD,
  ],
  componentPreparation: [
    ['安装组件准备未完成。', 'The installer could not finish preparing its components.'],
    [
      '请在安装器中重试；若持续失败，可提交本诊断协助定位。',
      'Try again in the installer. If the issue persists, send this report for support.',
    ],
  ],
  scannerReadiness: [
    [
      '安装后未能确认画面扫描是否可用。',
      'The installer could not confirm that Screen Scan is ready.',
    ],
    [
      '请关闭画面扫描后重试，并保留诊断回执以便排查。',
      'Close Screen Scan and retry. Keep the diagnostic receipt for troubleshooting.',
    ],
  ],
  scannerRunning: [
    ['画面扫描仍在运行。', 'Screen Scan is still running.'],
    [
      '请结束当前扫描并关闭工具，再返回安装器重试。',
      'Finish the current scan and close the tool, then return to the installer and retry.',
    ],
  ],
  anotherInstaller: [
    ['已有安装程序正在运行。', 'Another installer is already running.'],
    ['请关闭其他正在进行的安装后重试。', 'Close the other installer before retrying.'],
  ],
  offline: [
    ['离线安装包不可用。', 'The offline installer package is unavailable.'],
    [
      '请确认安装包完整解压后重试。',
      'Make sure the entire installer package has been extracted, then retry.',
    ],
  ],
  local: [['本机安装操作未完成。', 'A local installation operation did not finish.'], RETRY],
  localService: [
    ['本机连接服务未能就绪。', 'The local connection service did not become ready.'],
    RETRY,
  ],
  port: [
    ['本机连接服务所需端口已被占用。', 'The port required by the local service is already in use.'],
    RETRY,
  ],
  uninstallFiles: [
    ['卸载时有程序文件正在被使用。', 'Program files were in use during uninstall.'],
    [
      '请先关闭要卸载的工具，再回到卸载程序重试。',
      'Close the affected tool, then retry from the uninstaller.',
    ],
  ],
  uninstallService: [
    [
      '卸载时无法停止本机连接服务。',
      'The local connection service could not be stopped during uninstall.',
    ],
    RETRY,
  ],
  cancelled: [
    ['安装已取消。', 'Installation was cancelled.'],
    ['需要安装时可重新打开安装器。', 'Reopen the installer if you still want to install the tool.'],
  ],
  location: [['安装路径未通过校验。', 'The installation path did not pass validation.'], RETRY],
  existing: [
    ['现有版本与本次安装发生冲突。', 'The existing version conflicts with this installation.'],
    RETRY,
  ],
  browserUnavailable: [
    ['当前版本的安装包暂时无法下载。', 'The current installer is temporarily unavailable.'],
    BROWSER_RETRY,
  ],
  browserFailed: [['安装包下载中断。', 'The installer download was interrupted.'], BROWSER_RETRY],
  browserRateLimit: [
    ['安装包下载请求过于频繁。', 'Too many installer download requests.'],
    ['稍等片刻后再返回下载页重试。', 'Wait a moment before trying again on the download page.'],
  ],
  browserTimeout: [['安装包下载超时。', 'The installer download timed out.'], BROWSER_RETRY],
  browserIntegrity: [
    ['浏览器下载的安装包未通过完整性校验。', 'The browser download failed integrity verification.'],
    BROWSER_RETRY,
  ],
  browserStorage: [
    ['浏览器未能暂存安装包。', 'The browser could not store the installer temporarily.'],
    [
      '检查浏览器可用存储空间后返回下载页重试。',
      'Check your browser’s available storage, then try again on the download page.',
    ],
  ],
  browserSave: [
    ['浏览器未能保存安装包。', 'The browser could not save the installer.'],
    [
      '检查浏览器下载设置或保存位置的访问权限后重试。',
      'Check your browser download settings and access to the save location, then retry.',
    ],
  ],
  browserRelease: [
    ['下载期间安装包已更新。', 'The installer was updated during the download.'],
    ['返回下载页获取当前版本。', 'Return to the download page for the current version.'],
  ],
} as const satisfies Record<string, Guidance>

const PROBLEM_GROUPS: Record<string, keyof typeof PROBLEMS> = {
  installer_access_denied: 'access',
  installer_local_operation_failed: 'local',
  uninstaller_service_stop_failed: 'uninstallService',
  uninstaller_files_in_use: 'uninstallFiles',
  local_service_bind_or_identity_unavailable: 'localService',
  local_service_identity_unavailable: 'localService',
  local_service_port_conflict: 'port',
  local_service_address_unavailable: 'localService',
  local_service_readiness_timeout: 'localService',
  local_service_start_failed: 'localService',
  protocol_source_rejected: 'source',
  protocol_download_timeout: 'protocolTimeout',
  protocol_download_connection_failed: 'protocolConnection',
  protocol_download_failed: 'protocolFailed',
  protocol_download_incomplete: 'protocolFailed',
  protocol_download_size_mismatch: 'protocolIntegrity',
  protocol_download_hash_mismatch: 'protocolIntegrity',
  payload_hash_mismatch: 'fileIntegrity',
  payload_file_hash_mismatch: 'fileIntegrity',
  payload_file_set_mismatch: 'fileIntegrity',
  payload_link_or_duplicate: 'fileIntegrity',
  installed_hash_mismatch: 'fileIntegrity',
  installed_file_set_mismatch: 'fileIntegrity',
  catalog_identity_rejected: 'manifest',
  payload_catalog_mismatch: 'manifest',
  setup_asset_size_mismatch: 'componentIntegrity',
  runtime_asset_identity_mismatch: 'componentIntegrity',
  runtime_file_identity_mismatch: 'componentIntegrity',
  uninstaller_invalid: 'componentIntegrity',
  setup_asset_parent_unavailable: 'componentPreparation',
  setup_asset_parent_invalid: 'componentPreparation',
  setup_asset_parent_exited: 'componentPreparation',
  setup_asset_apphost_unavailable: 'componentPreparation',
  setup_asset_apphost_invalid: 'componentPreparation',
  setup_asset_prepare_timeout: 'componentPreparation',
  setup_asset_extract_failed: 'componentPreparation',
  setup_asset_missing: 'componentPreparation',
  setup_asset_ready_invalid: 'componentPreparation',
  runtime_health_probe_failed: 'scannerReadiness',
  runtime_health_probe_timeout: 'scannerReadiness',
  scanner_still_running: 'scannerRunning',
  another_installer_is_running: 'anotherInstaller',
  offline_payload_unavailable: 'offline',
  installer_cancelled: 'cancelled',
  catalog_path_rejected: 'location',
  catalog_escape_rejected: 'location',
  linked_path_rejected: 'location',
  installed_repair_restore_conflict: 'existing',
  installed_version_path_conflict: 'existing',
  scanner_registration_conflict: 'existing',
  installer_download_unavailable: 'browserUnavailable',
  installer_download_request_failed: 'browserFailed',
  installer_download_rate_limited: 'browserRateLimit',
  installer_download_timeout: 'browserTimeout',
  installer_download_incomplete: 'browserFailed',
  installer_download_integrity_mismatch: 'browserIntegrity',
  installer_download_storage_failed: 'browserStorage',
  installer_download_save_failed: 'browserSave',
  installer_download_release_changed: 'browserRelease',
}

function reportGuidance({ code, failure }: InstallerFeedbackReport, tool: Localized): Guidance {
  if (
    failure?.operation === 'repair_switch' ||
    code === 'installed_repair_switch_unavailable' ||
    code === 'installed_repair_files_in_use'
  ) {
    if (failure?.nativeErrorCode === 5)
      return [
        [
          'Windows 拒绝了切换现有版本目录；文件占用也可能导致此错误。',
          'Windows denied switching the existing version folder. A file in use can also cause this error.',
        ],
        REPAIR_RETRY,
      ]
    if (code === 'installed_repair_files_in_use' || failure?.kind === 'sharing_violation')
      return [
        [
          '切换现有版本目录时，文件正在被使用。',
          'A file was in use while switching the existing version folder.',
        ],
        REPAIR_RETRY,
      ]
    return [
      [
        '现有版本目录未能切换为备份。',
        'The installer could not move the existing version folder to a backup.',
      ],
      REPAIR_RETRY,
    ]
  }
  if (
    code === 'installer_local_operation_failed' &&
    failure?.operation === 'verify' &&
    failure.kind === 'sharing_violation'
  )
    return [
      ['校验时安装文件被占用。', 'An installation file was in use during verification.'],
      [
        '稍后回到安装器点“重试”，无需重新下载安装包。',
        'Wait a moment and select Retry in the installer. You can use the same download.',
      ],
    ]
  if (code === 'offline_payload_unavailable' && failure?.operation === 'payload_wait')
    return [
      ['安装器未能完成本机解压。', 'The installer could not finish unpacking files on this PC.'],
      [
        '检查系统盘的可用空间，关闭安装窗口后重新打开原安装包。组件会自动解压。',
        'Check free space on your system drive, close setup and reopen the same installer. It unpacks the files automatically.',
      ],
    ]
  if (failure?.operation === 'delete_preflight' && failure.kind === 'read_only')
    return [
      [
        '卸载预检发现只读文件，操作已停止。',
        'Uninstall stopped after finding a read-only file during its preflight check.',
      ],
      [
        '请保留原文件并发送诊断，现有结果与账户保留。',
        'Keep the original files and send this report for support. Your existing results and account are retained.',
      ],
    ]
  if (code.startsWith('protocol_download_failed_http_')) return PROBLEMS.protocolFailed
  if (Object.hasOwn(PROBLEM_GROUPS, code)) return PROBLEMS[PROBLEM_GROUPS[code]]
  return [[tool[0] + '安装未完成。', tool[1] + ' installation did not finish.'], RETRY]
}

export function installerFeedbackLabels(locale: AppLocale) {
  const english = locale === 'en'
  const text = (value: Localized) => value[english ? 1 : 0]
  const label = (key: keyof typeof installerFeedbackCopy) => text(installerFeedbackCopy[key])
  const toolName = (report: InstallerFeedbackReport): Localized =>
    report.tool === 'screen_scanner_installer'
      ? ['画面扫描', 'Screen Scan']
      : ['资产快读', 'Asset Quick Read']
  return {
    label,
    title(report: InstallerFeedbackReport | null) {
      if (!report) return label('emptyTitle')
      const tool = text(toolName(report))
      return english ? tool + ' installation feedback' : tool + '安装问题反馈'
    },
    guidance(report: InstallerFeedbackReport) {
      const [problem, action] = reportGuidance(report, toolName(report))
      return { problem: text(problem), nextAction: text(action) }
    },
    stage: (key: string) => text(STAGES[key] ?? ['安装或卸载', 'Installation or removal']),
    operation: (key: string) =>
      text(OPERATIONS[key] ?? ['本机安装操作', 'Local installation operation']),
    source: (key: string) => text(SOURCES[key] ?? ['其他来源', 'Other source']),
    downloadPhase: (key: string) =>
      text(DOWNLOAD_PHASES[key] ?? ['下载安装包', 'Download installer']),
    waitReason: (key: string) => text(WAIT_REASONS[key] ?? ['暂时无法确定', 'Not yet known']),
    field(key: keyof typeof installerFeedbackCopy, value: string | number) {
      return label(key) + (english ? ': ' : '：') + value
    },
    duration: (milliseconds: number) => Math.round(milliseconds / 1000) + (english ? ' s' : ' 秒'),
    count: (value: number) => (english ? value : value + ' 条'),
  }
}
