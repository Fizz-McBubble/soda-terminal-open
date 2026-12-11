import type { ReleaseNote } from './data'
import { earlyOctoberReleases } from './octoberEarly'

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
    ],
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
  ...earlyOctoberReleases,
] as const satisfies readonly ReleaseNote[]
