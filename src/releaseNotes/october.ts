import type { ReleaseNote } from './data'

export const octoberReleases = [
  {
    id: '20261021-version33-and-formed-teams',
    date: '2026-10-21',
    scope: '3.3上半资料与通用配队',
    title: '采用3.3上半资料，贯通成型队伍与库存配装',
    changes: [
      '加入菲欧妮与涅槃初翎，目录、培养材料、面板和构筑参考同步更新到3.3上半。',
      'BOX按已有角色匹配通用成型队伍参考，选队后再生成三人十八盘；影画、潜能和装备参考随方案保存。',
      '队伍强度统一显示参考评级，同档保留已确认的替换建议；配装适配与毕业完成度分别计算。',
      '修复版本更新后部分队伍的参考顺序丢失和配装用途过期，保留已有账户、实体盘与历史方案。',
    ],
    english: {
      title: 'First-half 3.3 data and builds from your inventory',
      scope: 'First-half 3.3 data and general team recommendations',
      changes: [
        'Added Phoenix and First Plumage of Nirvana and updated the catalog, materials, stats and build references to first-half 3.3.',
        'BOX matches your Agents against endgame team references and fits 18 discs after team selection. Saves include Mindscape, Potential and equipment references.',
        'Team strength uses reference ratings. Confirmed substitutions within each tier remain available, and build fit and endgame completion are calculated separately.',
        'Fixed missing team reference ordering and outdated build purposes after version updates. Existing accounts, physical discs and saved builds are preserved.',
      ],
    },
  },
  {
    id: '20261020-skill-targets-and-loading',
    date: '2026-10-20',
    scope: '技能目标与加载体验',
    title: '统一技能推荐数字，减轻分析等待',
    changes: [
      '技能推荐统一显示等级数字，并突出当时的优先技能。',
      '减少首次分析的重复计算与页面接收的数据量，队伍详情按需计算，保留原有推荐、配装与保存流程。',
    ],
    english: {
      title: 'Consistent skill targets and faster first analysis',
      scope: 'Skill targets and loading',
      changes: [
        'Skill recommendations show numeric levels and highlight the priority skills.',
        'Reduced repeated computation and data transfer during first analysis. Team details are calculated on demand. Recommendations, fitting and saves still follow the same flow.',
      ],
    },
  },
  {
    id: '20261020-build-context-and-warehouse',
    date: '2026-10-20',
    scope: 'BOX、配装与驱动盘',
    title: '完善构筑条件，修正配装比较与仓库建议',
    changes: [
      '按队伍、影画与构筑分支使用对应配装目标，比较、保存与重新打开保持相同条件。',
      '叶瞬光按实际生效条件计算暴击收益；菜单暴击略超参考线、但整套收益更好的方案仍可参与推荐。',
      '修正部分条件用途与品质权重未被正确采用的问题，保留用途尚未确认的驱动盘。',
      '暂时无法判断强弱的搭配继续展示，使用条件和参考评级分别呈现。',
      '修复保存后重算和相关构筑更新的失效判断，保留已有账户、资产与历史方案。',
    ],
    english: {
      title: 'More accurate build conditions, comparisons, and disc suggestions',
      scope: 'BOX, Team Builds, and Drive Discs',
      changes: [
        'Build targets follow the team, Mindscape and build variant. Comparing, saving and reopening use the same conditions.',
        'Ye Shunguang’s CRIT gains use their actual activation conditions. Builds with menu CRIT slightly above the reference can still rank if the full build performs better.',
        'Fixed some ignored conditions and rarity weights. Discs whose use has not been confirmed remain available.',
        'Lineups whose strength is not known remain visible, with usage conditions and reference ratings shown separately.',
        'Fixed when to refresh results after saving or updating a related build. Existing accounts, assets and historical builds are kept.',
      ],
    },
  },
  {
    id: '20261018-offline-native-closeout',
    date: '2026-10-18',
    scope: '访问与资产快读',
    title: '优化重复访问，补齐资产快读诊断',
    changes: [
      '重复访问优先复用本地资源。离线资料准备遇到临时网络错误时会重试。',
      '资产快读更新至 1.1.7，补齐原生读取问题反馈，并保留历史版本的一次卸载与结果保护。',
    ],
    english: {
      title: 'Faster return visits and better native Quick Read diagnostics',
      scope: 'Website access and Quick Read',
      changes: [
        'Return visits reuse local assets. Temporary network errors during offline preparation can be retried.',
        'Quick Read 1.1.7 adds native read feedback and preserves old-version uninstall handling and saved results.',
      ],
    },
  },
  {
    id: "20261018-development-resources-diagnostics",
    date: "2026-10-18",
    scope: "养成、资源面板与工具诊断",
    title: "完善养成目标与资源展示，细化工具诊断",
    changes: [
      "目录与养成工作台统一使用技能培养建议，区分确定目标、推荐下限和未知状态；补录未知技能时不再遮住其余已知缺口。",
      "资源面板按角色实际资源展示，区分初始值、自动累积和消耗；未确认的自动回复、获得效率和上限仍显示为未知。",
      "资源到账声明的格式会在保存、备份恢复和分析前统一检查，异常输入会明确拒绝，不会写入半成品方案。",
      "资产快读诊断区分健康探测、连接交换和原生错误阶段，并针对 1450 等有限错误给出明确恢复建议。",
    ],
    english: {
      title: "Updated development targets, resources, and diagnostics",
      scope: "Agent Builds, resource panels, and tool diagnostics",
      changes: [
        "The catalog and build workspace use the same skill guidance, distinguishing confirmed targets, recommended minimums and unknowns. Unknown skills no longer obscure other confirmed gaps.",
        "Resource panels use each Agent’s actual resources and distinguish starting values, automatic gain and spending. Unverified recovery, gain rates and caps remain unknown.",
        "Resource gain declarations are validated before saving, restoring backups and analysis. Invalid values are rejected with a reason before any partial build is saved.",
        "Asset Quick Read diagnostics distinguish service health checks, the connection handshake, and native errors, with specific recovery steps for supported codes such as 1450."
      ]
    },
  },
  {
    id: "20261017-parallel-installer-download",
    date: "2026-10-17",
    scope: "画面扫描与资产快读",
    title: "改善国内安装器下载速度",
    changes: [
      "画面扫描与资产快读安装器改为最多八路分段并行下载，改善部分国内网络下单连接速度很低的问题。",
      "下载中断后仍可继续已保存的连续分段；全部文件到齐并通过完整性校验后才请求保存。",
      "网站脚本、样式与图片使用长期缓存，二次访问不再逐项校验全部资源；站点图标和赞助码按需加载。",
      "导入记录入口改为与文件选择一致的按钮，不再使用独立下划线文字。",
      "扫描与导入两侧的连接、下载和诊断操作统一使用共享按钮规格。",
    ],
    english: {
      title: "Faster installer downloads in China",
      scope: "Screen Scan and Quick Read",
      changes: [
        "Screen Scan and Asset Quick Read installers download in up to eight parallel parts to improve speeds on Chinese networks where a single connection is slow.",
        "An interrupted download resumes from the saved contiguous parts. The save prompt appears after the complete file passes its integrity check.",
        "The site caches scripts, styles, and images for future visits, so returning visitors avoid rechecking each resource. Site icons and sponsor QR codes load when needed.",
        "Import History uses a button that matches the file picker.",
        "Connection, download, and diagnostic actions now use consistent buttons across both import tools."
      ]
    },
  },
  {
    id: '20261017-import-workspace-and-recovery',
    date: '2026-10-17',
    scope: '画面扫描与资产快读',
    title: '统一导入工作区，完善继续读取与撤销导入',
    changes: [
      '两种导入方式统一展示下载进度、完成结果和操作按钮。',
      '资产快读在工作区内确认一次即可开始；读取结果直接展示可导入状态与阻断原因，不再重复打开问题详情或变更详情浮窗。',
      '画面扫描与资产快读的诊断入口固定在各自工作区右下角，一个入口汇总当前诊断、问题、版本与反馈操作。',
      '资产快读结果尚未导入时，可在刷新后继续检查，无需重新连接和读取。',
      '账户旁新增导入记录；新扫描导入支持安全撤销，后续资产或方案已变化时会阻止覆盖。',
      '导入阻断原因直接展示，大量重复问题按类别汇总并保留逐项核对，复杂校准在独立界面完成。',
    ],
    english: {
      title: 'Consistent import workspace, resume, and undo',
      scope: 'Screen Scan and Quick Read',
      changes: [
        'Both import tools use the same layout for download progress, results and actions.',
        'Confirm once in the Quick Read workspace to begin. The result shows whether it can be imported and why it is blocked, without opening a second popover.',
        'Each tool’s diagnostics stay at the bottom right of its own workspace, with issues, versions and feedback in one place.',
        'Pending Quick Read results can be reviewed after refresh without reconnecting or reading again.',
        'Import History sits by the account. New Screen Scan imports can be undone safely. Undo stops if assets or builds changed after import.',
        'Import blockers appear inline. Repeated issues are grouped by category with individual review still available. Advanced calibration has its own screen.',
      ],
    },
  },
  {
    id: '20261017-installer-and-diagnostic-guidance',
    date: '2026-10-17',
    scope: '工具安装、诊断与工作区',
    title: '历史版本清理与扫描诊断指引优化',
    changes: [
      '画面扫描与资产快读安装器补齐历史旧版本的识别与卸载清理，保留已有资产与读取结果。',
      '恢复与诊断按钮紧凑同行展示，问题详情、回执与下一步操作在浮窗内按需查看。',
      '扫描诊断细化未确认回到顶部与等待期间未确认盘面变化时的具体指引，提供对应的手动操作与检查建议。',
    ],
    english: {
      title: 'Old installer cleanup and clearer Screen Scan diagnostics',
      scope: 'Installer lifecycle, diagnostics, and workspaces',
      changes: [
        'Both installers can identify and clean up more historical installs while preserving assets and read results.',
        'Recovery and diagnostic actions share one row. Open the popover for issues, receipts and next steps.',
        'Screen Scan provides specific steps when it cannot confirm a return to the top or detect that the disc panel changed in time.',
      ],
    },
  },
  {
    id: '20261016-player-experience',
    date: '2026-10-16',
    scope: '养成、配装与资产导入',
    title: '养成目标与导入体验更新',
    changes: [
      '资产快读安装器更新至1.1.6，修复共享驱动驻留时卸载中止的问题；读取结果和账户数据保留。',
      '修正照27000生命目标和部分支援角色的养成条件，改进配装比较与方案恢复。',
      '统一说明按钮与补强提示，改进页面切换和保存后的返回。',
      '扫描按本次结果更新仓库，快读保留未读取的资产；导出与恢复可在导入页使用。',
      '安装包下载中断可续传，页面加载失败可重新加载。',
    ],
    english: {
      title: 'Development targets and import usability',
      scope: 'Agent Builds, Team Builds, and asset imports',
      changes: [
        'Quick Read installer 1.1.6 fixes an uninstall that stopped when the shared driver remained loaded. Assets and results are preserved.',
        'Corrected Zhao’s 27,000 HP target and some support build conditions. Improved build comparison and recovery.',
        'Aligned help actions and upgrade guidance, and improved navigation and returning after save.',
        'Screen Scan updates the inventory from its current result. Quick Read preserves assets it did not read. Export and recovery are available on the import page.',
        'Interrupted installer downloads can resume. Reload pages that fail to open.',
      ],
    },
  },
  {
    id: '20261015-box-general-and-panel-integration',
    date: '2026-10-15',
    scope: 'BOX、养成面板、驱动盘与备份',
    title: '修正配队计分与培养排序，补齐补强推荐入口',
    changes: [
      '修正部分组合被重复计算异常通道的问题；当前培养优先级独立考虑准备度和投入，避免与长期强度排序混用。',
      '补强推荐支持已有两名成员时的替换方向；使用当前适用的搭配资料，条件不足时不伪造强度。',
      '优化筛选与组合备选，保留明确撤回和搜索预算边界；单队数值异常不会使其他合法队伍一并消失。',
      '养成面板按角色展示常用属性，个人比较在原表下展开补充项；工作台与队伍同步保留有效属性和未知资源，六盘展示保持一致。',
      '属性盘候选按已覆盖的同条件单次异常结算细化，保留功能属性及搜索预算限制；不把单次结算当作完整循环收益。',
      '导入前拒绝已知主副词条同属性冲突；旧库存保留原记录，搭配时排除冲突盘，固定选择时明确提示。',
      '统一 JSON 拖入入口，复用账户与备份的恢复确认；驱动盘评分、保留参考线及强化状态同行展示，同类盘合并为一个比较入口。',
      '修复历史核心技字母及归档装备引用的恢复校验，保留合法历史记录与其他账户。',
    ],
    english: {
      title: 'Corrected team scores and development priorities, with more upgrade suggestions',
      scope: 'BOX, Agent Builds, Drive Discs, and backups',
      changes: [
        'Fixed duplicate Anomaly contributions in some lineups. Development priority considers readiness and investment separately from long-term team strength.',
        'With two members owned, upgrade suggestions can show replacements from current lineup evidence. Strength is left unknown when conditions are missing.',
        'Improved filters and alternate lineups, keeping explicit cancellation and search limits. An invalid score in one team no longer hides valid teams.',
        'Agent panels show their usual stats, with additional metrics under comparisons. Workspaces and Team Builds retain known stats and unknown resources in a consistent six-disc layout.',
        'Refined stat candidates using covered, like-for-like single Anomaly events. Utility stats and search limits are retained. One event does not establish a full rotation result.',
        'Imports reject known main-stat and substat conflicts. The existing inventory is preserved, conflicting discs are excluded from fitting, and pinning one shows a reason.',
        'A common JSON drop area opens the existing backup or account restore confirmation. Disc scores, retention thresholds and upgrade status share a row. Similar discs have one comparison entry.',
        'Fixed restore validation for historical Core Skill letters and archived gear references. Valid records and other accounts are preserved.',
      ],
    },
  },
  {
    id: '20261015-scanner-position-and-import-diagnostics',
    date: '2026-10-15',
    scope: '画面扫描与导入诊断',
    title: '修复副词条位置错配，细化导入复核诊断',
    changes: [
      '画面扫描更新至 1.1.7，旧版可升级并保留已有扫描结果。',
      '修复副词条漏读一行后，后续词条与原始位置错配的问题；中间缺口继续提示核对，避免按完整结果导入。',
      '保留旧扫描结果的空尾兼容，减少升级后已有结果无故增加复核的问题。',
      '主动发送导入诊断时，可区分名称、数值、强化次数、行缺口和解析原因；只发送匿名计数，不上传盘面截图或账户信息。',
      '已有待导入批次可重新打开并发送新版诊断，无需为了反馈重新扫描；具体复核原因仍以该批次诊断为准。',
    ],
    english: {
      title: 'Fixed shifted substats and expanded import review diagnostics',
      scope: 'Screen Scan and import diagnostics',
      changes: [
        'Screen Scan 1.1.7 upgrades older installs while retaining their results.',
        'When one substat line is missed, the next line keeps its original position. Interior gaps require review before the result can be imported as complete.',
        'Existing results with empty trailing slots remain compatible so upgrading does not generate unnecessary review.',
        'Opt-in import diagnostics distinguish names, values, upgrade rolls, missing lines and parsing issues. They send anonymous counts without screenshots or account information.',
        'Reopen a pending batch to send updated diagnostics without rescanning. Use that batch’s report to review individual issues.',
      ],
    },
  },
  {
    id: '20261015-quick-read-connection-and-feedback',
    date: '2026-10-15',
    scope: '资产快读、画面扫描与问题反馈',
    title: '修复快读启动和旧版升级，完善诊断回执',
    changes: [
      '资产快读更新至 1.1.1，修复部分电脑因端口被占用而无法连接的问题。',
      '修复特定旧注册仍指向失效目录时无法升级的问题；核对原版文件身份后恢复注册，保留已有结果和账户数据。',
      '画面扫描撤销连接后及时停止排队或迟到配对；导入复核诊断显示具体类别，方便定位需要确认的结果。',
      '帮助页可找回上次快读诊断，安装问题反馈刷新后保留成功回执；发送失败显示可重试的原因。',
      '问题与建议反馈打开 GitHub 分类表单，可按需填写诊断编号。',
    ],
    english: {
      title: 'Quick Read connection, old upgrades, and diagnostic receipts',
      scope: 'Quick Read, Screen Scan, and feedback',
      changes: [
        'Quick Read 1.1.1 fixes connection failures caused by an occupied port on some computers.',
        'If an old registration points to an invalid location, the installer verifies the original files before repairing the registration. Results and account data are kept.',
        'Canceling a Screen Scan connection stops queued or late pairing. Import diagnostics identify the affected categories.',
        'Find the last Quick Read report in Help. A successful installer feedback receipt survives refresh. Failed sends show a retryable reason.',
        'Feedback opens the relevant GitHub form, where you can include a report number if needed.',
      ],
    },
  },
  {
    id: '20261015-box-and-development-closeout',
    date: '2026-10-15',
    scope: '配队、养成、驱动盘与资产快读',
    title: '修复 BOX 排序与方案恢复，补齐养成建议',
    changes: [
      '修复 BOX 跨等级排序和部分队伍评分过度集中；没有高评级方向时保留可用的 A 档队伍，方便继续配装。',
      '补齐 60 位代理人的下一技能等级与所需材料，统一影画附加等级、当前状态和养成目标。',
      '完善邦布技能与辅助效果的计算和推荐，精简卡片信息，保留合法邦布的手动选择。',
      '方案比较沿用六盘布局，增强替换盘与有效词条的区分，压缩重复说明；暂时移除收益不明确的场景切换入口。',
      '修复个人和队伍方案保存、刷新时丢失潜能或音擎参数的问题，同步仓库搭配、更多比较和驱动盘分析。',
    ],
    english: {
      title: 'Fixed BOX ordering and build restore, with more development guidance',
      scope: 'Team Builds, Agent Builds, Drive Discs, and Quick Read',
      changes: [
        'Corrected BOX sorting across tiers and scores that clustered too closely. Available A-tier teams remain visible if no higher-rated direction is available.',
        'Added next skill levels and material costs for 60 Agents, with consistent Mindscape bonus levels, current status and targets.',
        'Improved Bangboo skills, support effects and recommendations. Cards have less text and valid Bangboo can still be selected manually.',
        'The comparison keeps six discs and better distinguishes replacements and relevant substats. Removed a scenario switch until its impact is clear.',
        'Fixed lost Potential and W-Engine parameters during personal and team build saves and refreshes, including inventory fitting, extra comparisons and disc analysis.',
      ],
    },
  },
  {
    id: '20261014-recommendation-data-continuity',
    date: '2026-10-14',
    scope: '养成、配队、邦布与数据兼容',
    title: '潜能、邦布与配队推荐补全，修复更新兼容',
    changes: [
      '补齐已核实潜能与技能条件的实际计算；未读取到的潜能状态保留为未知，不再误当作已确认数值。',
      '完善邦布的基础辅助效果、额外能力和受益对象说明；短名单兼顾资料推荐及不同用途，不将普通能量当作命破闪能。',
      '更新多支援、多击破等组合的机制特征与默认推荐筛选，资料不足的组合保留说明，推荐指数不代表实战 DPS。',
      '修正中文名称和技能术语，保留旧名称导入兼容；养成比较只展示相关毕业参考，套装件数不再拆行。',
      '常规比较与声明失衡场景贯通养成、配队、保存和恢复；按固定动作比较，不代表完整实战轮转。',
      '修复更新后部分旧方案恢复、仓库参考和合法邦布选择的问题；保留已有资产、标签与方案，规则变化后重新核验计算结果。',
    ],
    english: {
      title: 'Potential, Bangboo, and team guidance with compatibility fixes',
      scope: 'Agent Builds, Team Builds, Bangboo, and data compatibility',
      changes: [
        'Added calculations for verified Potential and skill conditions. Unread Potential remains unknown.',
        'Expanded Bangboo support effects, Additional Abilities and beneficiaries. Shortlists account for different uses and do not treat ordinary Energy as a Rupture resource.',
        'Updated archetypes and default filters for multi-support and multi-Stun lineups. Teams with incomplete data retain an explanation. The recommendation index is not combat DPS.',
        'Corrected Chinese names and skill terms while retaining old import aliases. Comparisons show relevant endgame references and keep set counts together.',
        'Standard and declared-Stun comparisons carry through Agent Builds, Team Builds, saving and restore. They use fixed actions and do not model a complete live rotation.',
        'Fixed some old build restores, inventory references and valid Bangboo choices after updates. Assets, tags and builds are preserved. Calculations are rechecked when rules change.',
      ],
    },
  },
  {
    id: '20261013-automatic-image-cache',
    date: '2026-10-13',
    scope: '网页图片与加载体验',
    title: '图片首次自动加载与缓存恢复',
    changes: [
      '首次打开网页自动加载现有图库，无需先手动下载，也不必逐页访问才能补齐图片。',
      '加载分批进行，成功图片保留在本机浏览器；后续复用有效缓存，只补新增、变化或缺失图片。',
      '个别图片失败不阻断分析和导入，显示简洁进度并支持补齐；重试不重复下载已成功图片。',
    ],
    english: {
      title: 'Automatic first image load and cache recovery',
      scope: 'Site images and loading',
      changes: [
        'The site begins fetching current catalog images automatically on first open. No manual download or visit to every page is needed.',
        'Images load in batches and successful downloads stay cached in the browser. Later visits fetch only new, changed or missing images.',
        'Individual image failures do not block analysis or imports. Retry missing images without downloading the successful ones again.',
      ],
    },
  },
  {
    "id": "20261013-quick-read-protocol-archive",
    "date": "2026-10-13",
    "scope": "资产快读安装与诊断",
    "title": "安装下载备用源与旧版升级修复",
    "changes": [
      "资产快读 1.0.10 可从 1.0.9 直接升级。",
      "常用下载源不可用时，尝试同版本备用安装包，验证完整性后再安装。",
      "诊断页支持区分备用源的成功和失败，仍需玩家核对后主动发送；取消或下载失败保留已有版本和读取结果。"
    ]
    english: {
      title: "Installer fallback download and old-version upgrade repair",
      scope: "Quick Read installer and diagnostics",
      changes: [
        "Quick Read 1.0.10 upgrades directly from 1.0.9.",
        "If the primary source is unavailable, the setup tries another copy of the same version and verifies its integrity before installing it.",
        "Diagnostics distinguish fallback success and failure and are sent only after player review. Canceling or failing a download keeps the previous version and existing results."
      ]
    },
  },
  {
    id: '20261013-capture-connection-equipment',
    date: '2026-10-13',
    scope: '画面扫描与资产快读',
    title: '连接等待与当前装备同步修复',
    changes: [
      '两种工具连接时保留合理启动等待，避免工具尚未启动完成就报失败；等待仍有上限，并保留取消和重试。',
      '画面扫描运行组件兼容时，安装器版本较旧只提示更新，不再阻止开始扫描。',
      '资产快读同步可靠的空装备状态，修复驱动盘换人后导入冲突，以及卸下音擎后仍显示旧装备的问题。',
      '保存刷新与撤销导入保持一致；未读到的字段、较新手动修改、保存方案与既有库存继续保护。',
    ],
    english: {
      title: 'Better connection timing and equipped gear sync',
      scope: 'Screen Scan and Quick Read',
      changes: [
        'Both tools allow startup time before reporting a connection failure. Waiting is bounded, with cancel and retry available.',
        'Screen Scan shows an update hint instead of blocking when the installer is older but the runtime remains compatible.',
        'Quick Read syncs verified empty gear slots. It fixes import conflicts after moving discs and stale W-Engines after unequipping.',
        'Save, refresh and import undo remain consistent. Unread fields, newer manual edits, saved builds and existing inventory are protected.',
      ],
    },
  },
  {
    id: '20261012-installer-import-reliability',
    date: '2026-10-13',
    scope: '画面扫描、资产快读与工作区',
    title: '安装升级、S 盘导入与列表体验修复',
    changes: [
      '资产快读安装器升级至 1.0.9：修复慢速下载超时，优先复用已校验的本地数据；失败时可主动提交有限诊断并查看回执。',
      '安装升级可退回上一版，账户与读取结果保留。',
      '修复切换账户后个别驱动盘被误报为无法导入的问题。',
      '推荐列表优先显示已拥有的代理人。滚动驱动盘列表时，筛选和详情保持可见。',
      '画面扫描安装器升级至 1.1.6，两种安装器共用官网反馈页，支持主动发送、回执、复制与下载。',
      '修正资料更新后仓库建议与适用搭配的对应关系，S 盘评分与投入判断规则保持。',
    ],
    english: {
      title: 'Installer upgrades, S-rank imports, and list improvements',
      scope: 'Screen Scan, Quick Read, and workspaces',
      changes: [
        'Quick Read installer 1.0.9 addresses slow download timeouts and reuses verified local data first. After a failure, you can send limited diagnostics and view the receipt.',
        'Installer upgrades can roll back while preserving accounts and read results.',
        'Fixed import refusals for some discs after switching accounts.',
        'Recommendations prioritize owned Agents. Disc list filters and details remain visible while scrolling.',
        'Screen Scan installer 1.1.6 shares the website feedback page with Quick Read, including sending, receipts, copying and downloads.',
        'Updated inventory recommendations match the relevant builds after a data update. S-rank scoring and upgrade rules are unchanged.',
      ],
    },
  },
  {
    id: '20261012-warehouse-reference',
    date: '2026-10-12',
    scope: '驱动盘仓库',
    title: '角色用途说明修正',
    changes: [
      '参考角色的已拥有与储备标记按账户记录显示，不再受当前用途评分影响。',
      '区分评分参考角色与保留潜力角色，避免把两种用途列表混为一谈。',
      '副词条方向为空时按实际主词功能显示说明，仓库评分与保留规则不变。',
    ],
    english: {
      title: 'Corrected Agent roles in disc retention guidance',
      scope: 'Drive Disc inventory',
      changes: [
        'Owned and reserve markers use account records independently of the current purpose’s score.',
        'Scoring references and potential keep candidates are presented separately.',
        'When no substat direction is available, the explanation follows the disc’s actual main stat. Scoring and retention rules are unchanged.',
      ],
    },
  },
  {
    id: "20261012-asset-progression",
    date: "2026-10-12",
    scope: "资产快读、配队、仓库与加载体验",
    title: "解析、配装与加载体验修复",
    changes: [
      "修复未升级音擎的零级与零阶默认字段解析，读取、保存、面板计算与备份恢复采用一致规则。",
      "代理人或音擎的个别养成字段异常时保留原值，完整驱动盘仍可导入；身份或盘数据异常继续提示核对。",
      "补充当前目录全部音擎、代理人及 S 级盘套装、号位和主词条的转换检查。",
      "恢复读取前检查新保存方案的用盘引用；调整受影响方案后再恢复，避免留下缺盘方案。",
      "完善自动组合的可行性搜索，减少优先队伍占用成员后遗漏可用组合的情况。",
      "修复推荐配装误用当前音擎养成的问题；未观测的队友条件保留未知，不虚构加成。",
      "仓库品质判断区分已有词条、可揭示词条与评分标尺的条件，避免升级后条件提示无故消失。",
      "首页分析状态复用原提示位置，停止后可以重试；切换账户时不会混入另一账户的待导入数量。",
      "配队分析支持停止和重新开始，取消后的旧结果不会覆盖新推荐。",
      "仓库分析完成时保持列表位置与键盘焦点，减少详情切换的重复动效。",
      "恢复导入的失败原因在确认窗口内显示；异步内容出现时保留用户正在操作的焦点。",
      "统一养成、队伍与驱动盘页面的空状态排版，去掉重复说明，保留资料边界、完成焦点和同行的紧凑操作。",
      "资产快读各步骤的操作对齐正文与诊断区，完成、重试按钮不再偏移；两种采集方式的优势在原说明中突出显示。",
      "账户管理支持重命名，保存后即时更新名称，保留原账户与全部资产。",
      "为匿名反馈与资源请求补充适度限流，正常分析和导入不受影响。",
    ],
    english: {
      title: "Fixes for read parsing, fitting, and loading",
      scope: "Quick Read, Team Builds, Drive Disc Analysis, and loading",
      changes: [
        "Fixed defaults for unupgraded W-Engines at Lv. 0 and refinement 0. Reads, saves, stat calculations and backup restore use the same rules.",
        "For isolated invalid Agent or W-Engine development fields, the existing value is kept and complete discs can still import. Identity or disc data issues require review.",
        "Added conversion checks for all current W-Engines and Agents, and for S-rank Drive Disc sets, slots, and main stats.",
        "Before restoring a prior read, check disc references from newly saved builds. Adjust affected builds first to avoid leaving builds with missing discs.",
        "Improved feasibility search to find more valid combinations after preferred teams reserve some Agents.",
        "Fixed suggested builds using development from the equipped W-Engine. Unobserved teammate conditions remain unknown.",
        "Disc quality distinguishes current substats, stats that can still be revealed and scoring requirements, so upgrading does not incorrectly remove guidance.",
        "Home reuses its existing status area and supports retry after stopping. Switching accounts does not carry pending import counts from the previous account.",
        "Team analysis supports stop and restart. A canceled result cannot overwrite a newer recommendation.",
        "When inventory analysis completes, the list keeps its position and keyboard focus, with less repeated motion in the details.",
        "Restore errors appear in the confirmation dialog. Incoming asynchronous content does not take focus from the current action.",
        "Aligned empty states across Agent Builds, Team Builds and Drive Disc Analysis. Kept data limits, completion focus and compact inline actions.",
        "Quick Read step controls align with their content and diagnostics, including Done and Retry. Each import tool’s strengths are explained in its existing guide.",
        "Accounts can be renamed. The new name appears immediately without replacing the account or its assets.",
        "Added moderate rate limits for anonymous feedback and resource requests. Regular analyses and imports keep working as before."
      ]
    },
  },
  {
    id: '20261012-team-data',
    date: '2026-10-12',
    scope: '网页配队与配装',
    title: '配队评级与方案保存修复',
    changes: [
      '修复数据更新后部分队伍评级回退的问题，配队推荐使用一致的资料。',
      '修复已选队伍后，余下代理人与驱动盘的查看、返回和继续搭配。',
      '保存队伍时保留完整原始配装，避免将余下仓库的评分带入已保存方案。',
      '同步规划与养成数据的关联检查，减少更新后不同页面结果不一致的问题。',
    ],
    english: {
      title: 'Fixed team ratings after data updates and saved builds',
      scope: 'Team recommendations and Team Builds',
      changes: [
        'Fixed some ratings reverting after a data update. Team recommendations use consistent data.',
        'After choosing a team, you can review remaining Agents and discs, go back and continue fitting.',
        'Saved teams keep the entire original build so scoring from the remaining inventory cannot affect it.',
        'Planning and Agent Builds use aligned checks for related data to reduce post-update differences.',
      ],
    },
  },
  {
    id: '20261012-asset-workspace',
    date: '2026-10-12',
    scope: '资产快读与网页',
    title: '读取、导入与准备体验优化',
    changes: [
      '游戏目录填写一次后在当前浏览器复用，刷新、返回和切换账户无需重复填写。',
      '读取、返回和导入操作保持同行，准备说明按需展开，失败原因保留在诊断区。',
      '修复读取结果到达后，导入确认标题未及时获得焦点的问题。',
      '多张相同属性盘在数量一致且没有标记或引用歧义时保留原盘对应；有歧义仍暂停导入。',
      '导入继续保留恢复副本，连接或导入失败的诊断不再混入其他读取任务的信息。',
    ],
    english: {
      title: 'Quick Read setup, import, and pending results',
      scope: 'Quick Read and website',
      changes: [
        'The game directory is reused in the same browser. Refreshing, navigating back or switching accounts does not require entering it again.',
        'Read, Back and Import stay on one row. Setup help expands on request, and errors remain visible in diagnostics.',
        'The import confirmation title receives focus when a read result arrives.',
        'Identical discs keep their original identities when the counts match and tags or references are unambiguous. Ambiguous matches still need review.',
        'Imports keep a recovery copy. Connection or import diagnostics no longer include information from another read task.',
      ],
    },
  },
  {
    id: '20261012-asset-installer',
    date: '2026-10-12',
    scope: '资产快读安装器 1.0.8',
    title: '旧版升级、修复与卸载优化',
    changes: [
      '提供资产快读安装器 1.0.8，完善旧版直接升级与修复，无需先手工清理旧版。',
      '升级与修复会检查旧服务，需切换时明确提示；无法确认的安装位置继续阻止覆盖。',
      '安装窗口保留简短详情与卸载入口，启动失败可重试；完成后返回网页开始读取。',
      '此安装包仍未签名，浏览器可能继续提示下载不常见；本次更新不代表该提示已消除。',
    ],
    english: {
      title: 'Simpler old-version upgrade, repair, and uninstall',
      scope: 'Quick Read installer 1.0.8',
      changes: [
        'Quick Read installer 1.0.8 improves direct upgrade and repair for older versions without manual cleanup.',
        'Upgrade and repair check the previous service and show when switching is required. Unverified install paths cannot be overwritten.',
        'The installer keeps brief details and an uninstall action. Retry a failed launch, then return to the site to start reading.',
        'The installer is unsigned. Browsers may still show an uncommon-download warning.',
      ],
    },
  },
  {
    id: "20261010-asset-beta",
    scope: "资产快读与网页",
    date: "2026-10-10",
    title: "资产快读测试与导入体验修复",
    changes: [
      "新增资产快读测试功能，可读取代理人养成与 S 级驱动盘，提供独立安装包。",
      "代理人等级、影画与技能随快读导入自动更新，之后仍可手动修改；导入前保留恢复副本。",
      "新建账户与准备工具直接展示，指南按需展开，补全游戏目录指引并修复焦点边框与页面滚动。",
      "更新日志同步近期改动，固定高度内滚动查看。",
    ],
    english: {
      title: "Quick Read beta and import usability fixes",
      scope: "Quick Read and website",
      changes: [
        "The Quick Read beta can read Agent development and S-rank Drive Discs. It has its own installer.",
        "Quick Read imports update Agent level, Mindscape and skills. You can still edit them manually, and a recovery copy is saved before import.",
        "Account creation and tool setup are available directly, with optional guides. Added game directory help and fixed focus outlines and scrolling.",
        "The changelog includes recent changes and scrolls within its panel."
      ]
    },
  },
  {
    id: "20261009-scan-feedback",
    scope: "画面扫描与反馈",
    date: "2026-10-09",
    title: "扫描提速与问题反馈优化",
    changes: [
      "通过 3000 容量机械遍历与 2566 张实仓扫描验证，重复词条的不同驱动盘可正常录入。",
      "优化大仓库翻行扫描，减少重复等待。",
      "结果旁显示本次平均扫描速度。",
      "修复 A/B 品级边界误判和全屏窗口恢复后无法启动扫描的问题。",
      "补全停止位置、窗口状态和失败环节，便于排查扫描问题。",
      "反馈提交后保留编号，重试、复制和下载使用一致的诊断信息。",
    ],
    english: {
      title: "Faster Screen Scan and better feedback",
      scope: "Screen Scan and feedback",
      changes: [
        "Verified a 3,000-slot navigation pass and a scan of 2,566 Drive Discs in an actual inventory, including separate discs with identical stats.",
        "Improved row-by-row scanning in large inventories with less repeated waiting.",
        "Results show the average scan rate for that run.",
        "Fixed the A/B rank boundary and a launch failure after restoring a full-screen window.",
        "Added the stopping point, window state and failed stage to scan diagnostics.",
        "Submitted feedback retains its receipt number. Retry, copy and download use the same diagnostics."
      ]
    },
  },
  {
    id: '20261009-display-analysis',
    scope: '网页与驱动盘分析',
    date: '2026-10-09',
    title: '显示适配与驱动盘分析修正',
    changes: [
      '宽屏统一放大导航、文字、按钮和卡片，保持原有页面比例。',
      '主区域使用可用宽度，统一页头与内容边距；短窗口正常滚动。',
      '手机首页隐藏立绘，平板和桌面保留。',
      '修正固定攻击、生命、防御词条的品质换算，补全有依据的护盾用途判断。',
    ],
    english: {
      title: 'Display adjustments and Drive Disc Analysis fixes',
      scope: 'Website and Drive Disc Analysis',
      changes: [
        'Navigation, text, buttons and cards scale together on wide screens.',
        'Content uses the available width with aligned margins. Short windows remain scrollable.',
        'The Home illustration is hidden on phones and remains visible on tablets and desktops.',
        'Corrected quality conversion for flat ATK, HP and DEF and added verified shield use cases.',
      ],
    },
  },
  {
    id: '20261009-loadouts',
    scope: '网页配装',
    date: '2026-10-09',
    title: '单人和队伍选盘优化',
    changes: [
      '从仓库搭配时，结合当前养成、音擎和盘面比较完整配装。',
      '保留队伍需要的功能属性，完善单人和三人配装的推荐、保存与刷新回读。',
    ],
    english: {
      title: 'Improved single-Agent and team disc selection',
      scope: 'Team Builds',
      changes: [
        'Inventory fitting compares full builds using the current progression, W-Engine and discs.',
        'Preserved team utility stats and improved recommendations, saves and refresh recovery for single-Agent and three-Agent builds.',
      ],
    },
  },
  {
    id: '20261009-identical-discs',
    scope: '画面扫描',
    date: '2026-10-09',
    title: '相同属性盘与 2K 扫描修复',
    changes: [
      '修复多张驱动盘属性完全相同时提前停止的问题，保留每张盘。',
      '修复 2K 全屏回到顶部后重复滚动的问题，统一不同尺寸下的选中边缘检测。',
      '修复月光骑士颂识别后无法对应套装的问题。',
      '反馈保留具体中断原因与出错盘序号，便于定位问题。',
    ],
    english: {
      title: 'Fixes for duplicate-stat discs and 2K scanning',
      scope: 'Screen Scan',
      changes: [
        'Scanning keeps every disc when multiple items have identical stats.',
        'Fixed repeated scrolling after returning to the top at 2K full screen and aligned selection-edge detection across resolutions.',
        'Fixed mapping recognized Moonlight Lullaby discs to their set.',
        'Feedback records the exact interruption reason and affected disc number.',
      ],
    },
  },
  {
    id: "20261008-scan-window",
    scope: "画面扫描与网页",
    date: "2026-10-08",
    title: "扫描稳定性与窗口适配",
    changes: [
      "修复大仓库回顶、连续同款驱动盘选择和翻行时的异常中断。",
      "适配 16:9 游戏窗口，1080p 与 1600×900 已完成 2040 张实扫，无需固定桌面位置。",
      "资产与驱动盘分析默认按扫描时的游戏顺序展示。",
      "补全扫描失败诊断，统一反馈编号；旧助手连接后提示新版本，下载文件名带版本号。",
    ],
    english: {
      title: "More stable scanning and window support",
      scope: "Screen Scan and website",
      changes: [
        "Fixed interruptions when returning to the top of a large inventory, selecting identical discs in a row or advancing rows.",
        "Supports 16:9 game windows at different desktop positions. Verified 2,040 Drive Discs in actual scans at 1080p and 1600 × 900.",
        "My Assets and Drive Disc Analysis default to the game order captured by the scan.",
        "Expanded scan failure diagnostics and aligned feedback identifiers. Older Helpers prompt for an update, with the version in the download filename."
      ]
    },
  },
  {
    id: '20261008-large-warehouse',
    scope: '画面扫描',
    date: '2026-10-08',
    title: '大仓库扫描修复',
    changes: [
      '修复仓库翻动稍慢时提前中断扫描的问题。',
      '复用完全相同的词条识别结果，减少大仓库扫描时的重复运算。',
    ],
    english: {
      title: 'Large inventory scan fixes',
      scope: 'Screen Scan',
      changes: [
        'Fixed premature stops when a large inventory scrolls slowly.',
        'Reuses recognition results for identical stat text, reducing repeated work.',
      ],
    },
  },
  {
    id: '20261008-download-layout',
    scope: '工具下载与安装',
    date: '2026-10-08',
    title: '下载与安装体验调整',
    changes: [
      '下载进度收进原按钮，连接和下载按钮等宽对齐，手机端同步适配。',
      '精简重复提示，下载状态与操作指引放在按钮右侧，窄屏空间不足时换行。',
      '调整安装窗口和提示，减少打开后的等待，组件准备过程保持可见。',
    ],
    english: {
      title: 'Download and installation layout',
      scope: 'Tool downloads and setup',
      changes: [
        'Download progress appears inside the existing button. Connect and Download have equal widths, including on phones.',
        'Status and next steps sit to the right of the buttons and wrap on narrow screens.',
        'Installer prompts appear sooner and component preparation remains visible.',
      ],
    },
  },
  {
    id: '20261008-scanner-install',
    scope: '画面扫描安装器',
    date: '2026-10-08',
    title: '扫描助手下载与安装',
    changes: [
      '下载显示实际进度与已下载大小，支持取消和重试。',
      '首次打开安装包后自动安装并启动助手；已有安装保留修复和卸载入口。',
      '下载完成后显示下一步操作，返回网页时尝试连接助手。',
    ],
    english: {
      title: 'Screen Scan Helper download and setup',
      scope: 'Screen Scan installer',
      changes: [
        'The download shows progress and the amount received, with cancel and retry.',
        'On first launch, the package installs and starts the Helper. Existing installations can still be repaired or removed.',
        'When the download finishes, the site shows the next step and tries to connect on return.',
      ],
    },
  },
  {
    id: '20261007-stability',
    scope: '网页与画面扫描',
    date: '2026-10-07',
    title: '稳定性与体验优化',
    changes: [
      '改进助手连接、扫描进度恢复和超时提示，继续只扫描 S 级驱动盘。',
      '修复大批量导入时的等待与结果反馈，扫描不完整时明确提示。',
      '大仓库分批展示，筛选仍覆盖全部驱动盘；优化分析等待与失败重试。',
      '修复异常旧账户记录导致首页打不开的问题，保留原数据并给出恢复提示。',
      '统一无效链接页面和部分按钮、弹窗样式，精简重复说明。',
      '顶部新增更新日志，可随时查看每次修复与优化。',
    ],
    english: {
      title: 'Stability and usability updates',
      scope: 'Website and Screen Scan',
      changes: [
        'Improved Helper connections, progress recovery and timeout messages. Screen Scan still scans S-rank Drive Discs.',
        'Improved feedback during large imports and explains when a scan is incomplete.',
        'Large inventories are displayed in batches while filters still cover every disc. Analysis waits and retries are clearer.',
        'Fixed a Home loading failure caused by invalid old account records. Existing data is kept, with recovery instructions.',
        'Aligned invalid link pages, buttons and dialogs and shortened repeated help.',
        'The header’s Changelog lists fixes and improvements.',
      ],
    },
  },
  {
    id: '20261007-scanner-images',
    scope: '画面扫描与网页',
    date: '2026-10-07',
    title: '扫描助手与图片入口',
    changes: [
      '提供完整扫描助手安装包，支持安装、修复和卸载。',
      '扫描失败可在页面内反馈，诊断信息按需展开。',
      '首页可直接下载并加载图片，两个图片按钮统一尺寸和布局。',
    ],
    english: {
      title: 'Screen Scan Helper and image controls',
      scope: 'Screen Scan and website',
      changes: [
        'Added the full Screen Scan Helper installer with install, repair and uninstall.',
        'Report scan failures in the site and expand diagnostics as needed.',
        'Download and load images from Home. Both controls use the same size and layout.',
      ],
    },
  },
  {
    id: '20261005-loadouts',
    scope: '网页配装与仓库',
    date: '2026-10-05',
    title: '配装与仓库体验',
    changes: [
      '优化从仓库搭配的加载反馈，保留当前详情和浏览位置。',
      '完善配装候选与仓库建议的条件说明，修复相关计算边界。',
    ],
    english: {
      title: 'Builds and inventory improvements',
      scope: 'Team Builds and inventory',
      changes: [
        'Improved loading feedback while fitting from inventory, preserving the selected details and scroll position.',
        'Clarified conditions for build candidates and inventory suggestions and corrected related calculation edge cases.',
      ],
    },
  },
] as const satisfies readonly ReleaseNote[]
