import type { ReleaseNote } from './data'

export const earlyOctoberReleases = [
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
