import { visualMessages } from './visualMessages'
export const accountAndHelpMessagesZhCn = {
  'account.error.fileTooLarge': '请选择不超过 32 MiB 的 JSON 文件。',
  'account.error.inspectBackup': '无法检查这份备份。',
  'account.error.invalidBackupJson': '备份文件不是有效的 JSON，请重新导出完整备份后再选择。',
  'account.restore.refreshFailed': '备份已恢复。当前账户资料暂未更新，请重试读取。',
  'account.restore.refreshComplete': '备份已恢复，当前账户资料已重新读取。',
  'account.restore.refreshAccountChanged': '备份已恢复。当前账户已切换，请在当前账户重新分析。',
  'account.restore.refreshPending': '备份已恢复，正在读取当前账户资料。',
  'account.restore.refreshIdentityChanged':
    '账户身份已变化，请重新选择备份、核对恢复目标后再次确认。本地账户数据未改动。',
  'account.restore.roster': '代理人/音擎/邦布',
  'account.restore.noRoster': '无养成资料',
  'account.restore.replaceTargetNotice': '确认后将完整替换这个本机账户的数据。',
  'account.restore.scopeDetails':
    '{roster} · {driveDiscs} 张驱动盘 · {discEvaluations} 条评价 · {scanBatches} 个扫描批次 / {scanItems} 条暂存 · {optimizationResults} 个配装结果 · {planningDrafts} 份规划草稿 · {preferences} 项偏好',
  'account.error.renameEmpty': '账户名称不能为空。',
  'account.error.renameFailed': '无法重命名账户，请重试。',
  'account.error.switchFailed': '无法切换当前账户。',
  'account.error.exportFailed': '无法导出当前账户备份。',
  'account.error.restoreStale': '本次恢复已失效，请重新选择备份。',
  'account.error.restoreFailed': '无法恢复这份备份。',
  'account.error.deleteRetry': '删除失败，请重试。',
  'account.error.deleteUnchanged': '删除失败，账户资料保持不变。',

  'account.header.kicker': '当前账户',
  'account.header.sourceLabel': '资料来源',
  'account.header.sourceLocal': '本机账户',
  'account.header.noAccountHint': '先建立本机账户，再记录代理人。音擎与邦布可先浏览图鉴。',

  'account.sidebar.aria': '本机账户',
  'account.switcher.title': '切换当前账户',
  'account.switcher.label': '当前查看账户',
  'account.management.title': '账户管理',
  'account.management.create': '新建账户',
  'account.management.listAria': '本机账户列表',
  'account.management.currentBadge': '当前账户',
  'account.management.localBadge': '本机账户',
  'account.management.rename': '重命名',
  'account.management.delete': '删除账户',
  'account.management.empty': '当前没有本机账户。',

  'account.range.title': '账户记录概览',
  'account.range.ownedAgents': '已拥有代理人',
  'account.range.ownedAgentsCount': '{count} 名',
  'account.range.recordedDiscs': '已记录驱动盘',
  'account.range.recordedDiscsCount': '{count} 张',

  'account.backup.kicker': '创建备份',
  'account.backup.title': '保存当前资料',
  'account.backup.desc':
    '将当前账户的养成资料、驱动盘、鉴定和已保存方案一起导出。恢复时先核对备份里的账户。',
  'account.backup.exporting': '正在准备备份…',
  'account.backup.export': '导出备份文件',
  'account.backup.success': '备份文件已生成，请检查浏览器下载列表。',

  'account.restore.dropAria': '选择或拖入 JSON 文件',
  'account.restore.kicker': '恢复资料',
  'account.restore.title': '导入 JSON 或恢复备份',
  'account.restore.dialogKicker': '恢复确认',
  'account.restore.dialogTitle': '用所选备份恢复账户？',
  'account.restore.restoring': '正在恢复…',
  'account.restore.confirmIndependent': '作为独立账号恢复',
  'account.restore.confirmReplace': '恢复这份备份',
  'account.restore.sameNameNotice':
    '同名账户身份不同，将作为独立账户恢复，现有同名账户不会被合并或覆盖。',
  'account.restore.newSummary':
    '将从 {exportedAt} 的备份创建本机账户“{accountName}”。已有账户不受影响。',
  'account.restore.existingSummary':
    '将用“{accountName}”在 {exportedAt} 的备份完整替换下方账户。替换前会自动保存恢复副本，可在“账户与备份”下载。其他账户不受影响。',
  'account.restore.replaceSummary':
    '将恢复“{accountName}”在 {exportedAt} 导出的资料。若备份对应的账户已存在，其资料将被完整替换；其他账户不受影响。替换前会自动保存完整恢复副本，可在账户与备份下载。',
  'account.restore.archivedNotice': '此账户保持归档，不会设为当前账户。',
  'account.restore.displayNameLabel': '恢复后的本地显示名称',
  'account.restore.targetAccount': '目标账户',
  'account.restore.file': '文件',
  'account.restore.scope': '备份内容',

  'account.acceptance.kicker': '产品验收',
  'account.acceptance.title': '恢复隔离的完整验收账户',
  'account.acceptance.desc':
    '显式重建 57 名代理人、当前音擎目录、41 名邦布与 400 张测试驱动盘；不会覆盖其他账户或已保存方案。',
  'account.acceptance.button': '恢复 N2 验收账户',

  'account.rename.title': '重命名账户',
  'account.rename.guidance': '只更改本机显示名称，不改变账户 ID 或账户资料。',
  'account.rename.nameLabel': '账户名称',
  'account.rename.saving': '正在保存…',

  'account.delete.kicker': '永久删除',
  'account.delete.title': '删除“{name}”？',
  'account.delete.consequence':
    '该账户的代理人、音擎、邦布、驱动盘、扫描记录、偏好与已保存方案都会永久删除。',
  'account.delete.recovery': '页面内不能撤销；只有此前导出的备份可以恢复。',
  'account.delete.deleting': '正在删除…',
  'account.delete.confirm': '永久删除账户',

  'help.title': '帮助与隐私',
  'help.subtitle': '资料保存在本机浏览器；扫描有账号风险；反馈与诊断由你决定是否发送。',
  'help.topicsAria': '帮助主题',
  'help.topic.data': '资料保存',
  'help.topic.methodology': '评分与口径',
  'help.topic.scanner': '扫描与风险',
  'help.topic.contact': '问题与反馈',
  'help.backHome': '返回首页',

  'help.data.heading': '资料保存与备份',
  'help.data.eyebrow': '建议先做',
  'help.data.cardTitle': '更换浏览器或网址前，先导出备份',
  'help.data.cardDesc':
    '清除站点数据或切换浏览器前，请先导出备份并妥善保管；恢复时须选择文件并确认。',
  'help.data.openAccount': '我的资产 · 账户',
  'help.data.restoreBackup': '恢复已有备份',
  'help.data.storageLabel': '保存位置',
  'help.data.onlineCalcLabel': '在线计算',
  'help.data.localCalcLabel': '本机计算',
  'help.data.retentionLabel': '服务端保留',
  'help.data.entryUrlLabel': '访问地址',
  'help.data.entryUrlPrefix': '当前为 ',
  'help.data.entryUrlSuffix':
    '。浏览器按网址分别保存资料，更换地址不会自动迁移；若旧地址仍能打开，请先在那里导出备份。',
  'help.data.inlineWarning': '旧地址无法打开时，请保留原浏览器的站点数据，避免清除后失去恢复机会。',

  'help.usage.desc':
    '匿名使用统计发送至 Cloudflare，仅含页面类别、操作结果与耗时，不含账户、资产或方案内容。',
  'help.usage.allow': '允许匿名使用统计',
  'help.usage.privacyBlocked': '已遵循浏览器的禁止跟踪设置。',
  'help.shellRefresh.title': '清理页面缓存并刷新',
  'help.shellRefresh.desc':
    '遇到页面停留在旧版本或静态资源加载异常时，可清理离线缓存并重新载入（绝不删除本地账户、驱动盘或已保存方案）。',
  'help.shellRefresh.action': '清理缓存并刷新',
  'help.shellRefresh.working': '正在刷新…',
  'help.shellRefresh.failed': '未能清理离线缓存，请直接刷新浏览器页面重试。',

  'help.methodology.heading': '评分与计算口径',
  'help.methodology.cardsAria': '三类核心评估口径',
  'help.methodology.teamTierTitle': '队伍参考评级（S+ ～ C）',
  'help.methodology.teamTierDesc':
    '基于统一标准毕业基线与机制条件横向参考队伍体系，用来判断阵容方向，不等于你当前手头练度的实际伤害。',
  'help.methodology.loadoutScoreTitle': '个人配装分与换盘对比',
  'help.methodology.loadoutScoreDesc':
    '锁定同一代理人、音擎与培养路线，按你本机记录的真实面板与驱动盘副词条，比较不同 6 盘或 18 盘搭配的相对收益。',
  'help.methodology.discRetentionTitle': '单盘留存与清理候选',
  'help.methodology.discRetentionDesc':
    '对照全代理人套装需求、有效词条期望与已装备／已保存方案保护状态区分保留与观察；“可清理”永远仅作候选，绝不自动删盘。',
  'help.methodology.noSingleScoreLabel': '为什么不合成单一总分',
  'help.methodology.noSingleScoreDesc':
    '机制成立、标准毕业上限、当前账户最优与单盘未来潜力回答的是不同问题；分开呈现能避免强行合分误导养成与拆盘。',
  'help.methodology.boundaryLabel': '精确对比与方向参考',
  'help.methodology.boundaryDesc':
    '条件与资料完备时给出同条件精确对比，缺少完整循环或前提时明确标示为方向参考；全部账户分析均在本机浏览器离线完成。',

  'help.scanner.heading': '扫描与风险',
  'help.scanner.riskEyebrow': '账号风险',
  'help.scanner.riskTitle': '两种采集方式都使用非官方工具',
  'help.scanner.riskDesc': '存在账号处罚风险，且没有官方书面授权。',
  'help.scanner.methodsAria': '扫描方式',
  'help.scanner.screenScanTitle': '画面扫描',
  'help.scanner.screenScanDesc':
    '只需 S 级驱动盘、无需重新登录。支持 Windows 本地游戏与官方 Windows 版云·绝区零，不支持网页云游戏。',
  'help.scanner.quickReadTitle': '资产快读',
  'help.scanner.quickReadDesc':
    '在本机游戏登录时读取代理人养成、已装备的音擎和驱动盘，以及盘库。支持国服和国际服 Windows 客户端。',
  'help.scanner.importTitle': '结果先检查，再由你确认导入',
  'help.scanner.importDesc':
    '先选择要更新的 Soda 账户，核对结果后再确认导入。需要回退时，打开“导入记录”查看可撤销的上次导入。',
  'help.scanner.recentAria': '最近诊断',
  'help.scanner.recentTitle': '最近记录',
  'help.scanner.recentNote': '发送目标：Cloudflare；安全诊断保留 30 天。',

  'help.toolBlock.officialDownload': '当前官方下载：{tool} {version}',
  'help.toolBlock.downloadUnavailable': '{tool} {version} 尚未提供下载',
  'help.toolBlock.browserWarningTitle': 'Chrome“不常被下载”或 SmartScreen“无法识别”：',
  'help.toolBlock.browserWarningBody':
    '先核对下载来源、文件名与版本。此类提示与安全软件检出不同；仅凭提示无法判断文件安全。仍有疑虑时，保留提示截图并通过问题反馈核查。',
  'help.toolBlock.securityDetectionTitle': '安全软件检出或隔离：',
  'help.toolBlock.securityDetectionBody':
    '在 Windows 安全中心的“保护历史记录”或安全软件日志中，查看检测名称和被拦截文件。反馈软件名称、检测名称与工具版本；先保留隔离状态，不要直接关闭防护或添加整个目录为排除项。',
  'help.toolBlock.installOrLaunchTitle': '安装或启动失败：',
  'help.toolBlock.installOrLaunchBody':
    '先看安装器提示。文件被占用时稍后重试。解压未完成时检查磁盘空间，再打开原安装包。完整性校验失败时重新下载官方安装包。访问被拒绝时核对目录权限与文件占用。打不开时先核对拦截记录，可在反馈页复制或下载诊断。',
  'help.toolBlock.connectionTitle': '工具已启动但网页连接失败：',
  'help.toolBlock.connectionBody':
    '返回准备区查看连接状态和诊断，确认工具正在运行；若使用代理，可核对本地地址是否被代理。连接失败不等于文件被隔离，先反馈诊断，避免反复重装或删除读取结果。',

  'help.contact.heading': '问题与反馈',
  'help.contact.eyebrow': '公开反馈',
  'help.contact.title': '描述现象、你做了什么，以及希望得到的结果',
  'help.contact.desc':
    'GitHub 公开讨论，提交前请检查内容；请勿公开上传账户备份、游戏 UID 或扫描截图。',
  'help.contact.button': '问题与建议反馈',

  'help.diag.summary': '简要诊断',
  'help.diag.guidance': '仅包含版本、所选阶段和重试提示，不读取账户，也不自动发送。',
  'help.diag.stageLabel': '错误阶段',
  'help.diag.copying': '正在复制…',
  'help.diag.copy': '复制简要诊断',
  'help.diag.copied': '已复制，请检查后自行粘贴到反馈页面。',
  'help.diag.copyFailed': '复制未完成，请手动选择下方文字。',
  'help.diag.contentAria': '简要诊断内容',
  'help.diag.stage.startup': '页面启动',
  'help.diag.stage.localCalc': '本机计算',
  'help.diag.stage.onlineCalc': '在线计算',
  'help.diag.stage.image': '图片加载',
  'help.diag.stage.scanner': '本机扫描连接',
  'help.diag.stage.backup': '备份导入或导出',
  'help.diag.hint.startup': '重新加载页面；请保留浏览器中的账户资料，不要清除站点数据。',
  'help.diag.hint.localCalc': '使用结果区域的重试或重新搭配按钮；尚未保存的编辑请先保留。',
  'help.diag.hint.onlineCalc':
    '检查网络连接，使用结果区域的重试按钮；账户与已保存方案仍保留在本机。',
  'help.diag.hint.image': '在首页打开“管理图片”查看缓存状态。仍有缺图时，点击“补齐图片”。',
  'help.diag.hint.scanner': '先启动画面扫描，允许本站连接本机，再点击重新连接。',
  'help.diag.hint.backup': '导出请检查浏览器下载列表；恢复失败时保留原文件并重新选择。',
  'help.diag.line.version': 'Soda Terminal 版本：{releaseId}',
  'help.diag.line.gameVersion': '游戏资料版本：{version}{errorSuffix}',
  'help.diag.line.gameVersionError': '（加载失败）',
  'help.diag.line.scanToolVersion': '上次画面扫描{label}版本：{version}',
  'help.diag.line.assetBridge': '上次资产快读 Bridge 版本：{version}',
  'help.diag.line.assetProtocol': '上次资产快读协议版本：{version}',
  'help.diag.line.stage': '错误阶段：{stage}',
  'help.diag.line.retryHint': '可重试提示：{hint}',
  'help.diag.tool.installer': '安装包',
  'help.diag.tool.helper': 'Helper',
  'help.diag.tool.scanner': '扫描核心',
  'help.diag.tool.protocol': '协议',

  'help.footer.fanProject': '玩家制作项目，与《绝区零》官方无关联。维护者 Fizz-McBubble · ',
  'help.footer.thirdParty': '第三方软件声明',
  'help.footer.free': '所有功能免费，可在首页自愿支持。',

  'consent.dialogAria': '在线计算说明',
  'consent.title': '首次使用在线计算',
  'consent.privacyLink': '查看数据与隐私说明',
  'consent.decline': '暂不使用，返回首页',
  'consent.allow': '了解并开始在线计算',

  'ui.jsonPicker.inputLabel': '选择本机文件（JSON）',
  'ui.jsonPicker.titleChecking': '正在检查，可重新选择一个 JSON 文件',
  'ui.jsonPicker.zod': '兼容 ZOD',
  'ui.jsonPicker.titleIdle':
    '支持 Soda 备份、画面扫描、资产快读和 Zenless Optimizer（ZOD）导出的 JSON。文件在本机识别，预览确认后才导入。',
  'ui.jsonPicker.checking': '正在检查…',
  'ui.jsonPicker.choose': '选择或拖入 JSON',
  'ui.jsonDrop.singleFileOnly': '请一次拖入一个 JSON 文件。',
  'ui.jsonDrop.jsonOnly': '请选择 JSON 文件；拖入后会先检查，不会直接写入账户。',

  'ui.back.default': '返回上一级',
  'ui.notFound.title': '页面不存在',
  'ui.notFound.desc':
    '这个链接无效，请检查地址是否完整。你也可以从首页继续，或直接打开扫描与导入。',
  'ui.notFound.backHome': '返回首页',
  'ui.notFound.openScanner': '扫描与导入',
  'ui.entry.reload': '重新加载',
  'ui.entry.backHome': '返回首页',
  'ui.entry.repairError': '恢复未完成。请重试；此操作不会清除账户、驱动盘或已保存方案。',
  'ui.entry.dbErrorTitle': '本地档案库未能安全打开',
  'ui.entry.dbErrorDesc':
    '请重新加载页面。若仍无法打开，请保留当前浏览器数据，勿清除或重置账户，并重试打开或联系支持恢复。',
  'ui.entry.retryDb': '重试打开档案库',
  'ui.entry.dataErrorTitle': '游戏数据未能安全加载',
  'ui.entry.dataErrorDesc': '请重新加载页面后再试。',
  'ui.entry.repairingData': '正在恢复应用自带资料…',
  'ui.entry.repairData': '恢复应用自带 {version} 资料',
  'ui.entry.readingLocal': '正在读取本地资料',
  'ui.entry.openingPage': '正在打开页面',
  'ui.entry.routeErrorTitle': '页面暂时无法打开',
  'ui.entry.routeErrorDesc': '请重新加载页面，或返回首页后再试。',
  ...visualMessages['zh-CN'],
  'ui.invalidPlan.savedTitle': '这份已保存方案不可用',
  'ui.invalidPlan.targetTitle': '需要先选择配装对象',
  'ui.invalidPlan.savedDesc': '请回到配装页，从当前账户的已保存方案中重新选择。',
  'ui.invalidPlan.targetDesc': '当前链接缺少可用的已拥有{label}，已保留当前账户范围。',
  'ui.invalidPlan.backSaved': '返回配装',
  'ui.invalidPlan.backTarget': '返回选择{label}',
} as const

export type AccountAndHelpMessageKey = keyof typeof accountAndHelpMessagesZhCn
