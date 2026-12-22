import type { ReleaseNote } from './data'

export const december17To21Releases = [
  {
    id: '20261221-team-sets-scan146',
    date: '2026-12-21',
    title: '单人和队伍都能自选套装',
    scope: '代理人养成、队伍配装、我的资产、画面扫描 1.4.6',
    changes: [
      '个人和队伍配装都能选自动、4+2 或 2+2+2。仓库凑不齐时会保留原方案。',
      '「再组一队」自动避开勾选方案的成员和驱动盘。想保留其他角色的装备，可在套装选择里勾选「全队只用闲置盘」。',
      '资产编辑框对齐了，滚动时头像和音擎图标会跟随内容移动。',
      '扫描和补标回到仓库顶部时会检查滚动进度，避免卡住后反复滚动。',
    ],
    english: {
      title: 'Choose Drive Disc sets for one Agent or the whole squad',
      scope: 'Agent builds, team loadouts, assets and Screen Scan 1.4.6',
      changes: [
        'Choose Auto, 4+2 or 2+2+2 for personal and team builds. If you lack the discs for a set, your existing build stays in place.',
        'Building another squad excludes the Agents and discs in the plans you select. To leave other Agents’ gear untouched, choose unequipped discs only in the set picker.',
        'Asset fields now line up, and portraits and W-Engine icons scroll with their rows.',
        'Screen Scan and marking check for progress when returning to the top of the inventory to avoid repeating a stalled scroll.',
      ],
    },
  },
  {
    id: '20261221-warehouse-fit-scan145',
    date: '2026-12-21',
    title: '按指定套装配盘，扫描翻行更稳',
    scope: '代理人养成、画面扫描 1.4.5、资产快读 1.2.8',
    changes: [
      '仓库搭配可以只用未装备的驱动盘，也可以自己选定四件套和两件套。凑不齐会提示，不会换掉你选的套装。',
      '重新匹配时按所选的达标线或毕业线比较面板。达到目标后，继续比较角色需要的词条和已有收益。',
      '扫描和补标会等待翻行画面稳定。Windows 云绝可在驱动仓库补标，位置不明时会停下，不会拆解驱动盘。',
      '快读导入受阻时会提示怎样处理，两个安装器也修正了按钮显示。',
    ],
    english: {
      title: 'Pick your Drive Disc sets and scan rows more reliably',
      scope: 'Agent builds, Screen Scan 1.4.5 and Quick Read 1.2.8',
      changes: [
        'Use only unequipped discs or choose your own 4-piece and 2-piece sets. If a combination is unavailable, you’ll see a message instead of a different set.',
        'Rematching uses your Ready or Endgame targets. Once those are met, builds are compared by relevant stats and benefits.',
        'Screen Scan and disc marking now wait for rows to settle. Marking supports the Windows cloud client. It stops if the position is unclear and never dismantles discs.',
        'Quick Read explains blocked imports. Both Windows installers have clearer buttons.',
      ],
    },
  },
  {
    id: '20261220-scanner143-disc-priorities',
    date: '2026-12-20',
    title: '扫描翻行更稳，配装跟随实际面板',
    scope: '画面扫描 1.4.3、资产导入与驱动盘配装',
    changes: [
      '更新画面扫描到 1.4.3，改善仓库回顶和首次翻行判断。若停在第 27 张，可从诊断查看原因和重试方法。',
      '本地客户端的补标支持更多 16∶9 画面尺寸。位置不确定时会停止，收到进度后可返回核对已选盘。云游戏仅支持扫描。',
      '快读短暂断连时会再查一次进度。导入前提示可能的装备冲突。',
      '挽昼可选炎狱重金属两件套，搭配会考虑换套后的暴击率。三名异常代理人组队时，蕾米埃尔初始攻击达到 4,000 后优先补异常精通。',
      '同一仓库比较特殊配装时保留手动选择，减少不同方案重复占用驱动盘。',
    ],
    english: {
      title: 'Smoother scanning and builds that reflect your stats',
      scope: 'Screen Scan 1.4.3, imports and Drive Disc builds',
      changes: [
        'Update Screen Scan to 1.4.3 for better detection of the top row and the first scroll. If scanning stops at Disc 27, open Diagnostics for retry steps.',
        'Disc marking supports more 16:9 sizes on the local client. It stops when a position is uncertain. Review your selection after a progress report. Cloud play supports scanning only.',
        'Quick Read checks progress again after a brief disconnect. Review equipment conflicts before importing.',
        'Sunbringer can use two pieces of Inferno Metal. Builds account for CRIT Rate after a swap. In a team of three Anomaly Agents, Remielle prioritizes Anomaly Proficiency after reaching 4,000 initial ATK.',
        'Compare alternate builds in the same inventory while keeping manual choices and reducing Disc conflicts across plans.',
      ],
    },
  },
  {
    id: '20261220-disc-marks-and-loadouts',
    date: '2026-12-20',
    title: '补标核对更稳，队伍配装少走一步',
    scope: '画面扫描 1.4.1、驱动盘与队伍配装',
    changes: [
      '画面扫描安装包缩小至约 128 MB。本地游戏和 Windows 云绝共用内置识别，云绝遇到画面延迟会多等一会儿。',
      '在本地客户端补标前会核对目标盘。已有标记和已装备盘会跳过，无法确认时停下并保留进度。请先更新画面扫描。',
      '从已保存的队伍直接重新搭配。符合条件的特殊配装会用同一仓库试配，手动选择优先。',
      '减少进站和编辑方案时的闪动，改善页面切换和小图标显示。',
    ],
    english: {
      title: 'More reliable Disc marking and faster loadout comparisons',
      scope: 'Screen Scan 1.4.1, Drive Discs and Team Loadouts',
      changes: [
        'The installer is now about 128 MB. Local and Windows cloud clients use the same on-device recognition engine. Cloud scans allow more time for delayed frames.',
        'Update Screen Scan to mark Discs on a local client. It checks each target, skips equipped or marked Discs, and saves progress if a match is uncertain.',
        'Rematch a saved team directly. Eligible alternate builds use the same inventory for comparison. Your manual selections take priority.',
        'Reduced flicker on entry and when editing plans. Page transitions and small icons are clearer.',
      ],
    },
  },
  {
    id: '20261219-inventory-and-agent-guide',
    date: '2026-12-19',
    title: '图鉴加载提速，养成和配装更好对照',
    scope: '图鉴、养成、资产导入与更新',
    changes: [
      '图鉴优先加载可见角色的缩略图，查看详情仍用原图。网站更新后，已打开的页面也能继续切换。',
      '在挽昼和知更鸟的养成页，可以按队友和敌人防御对照下一影的队伍收益。琉音队列出了不同紊乱算法下的变化范围。',
      '优化代理人的技能培养与影画、音擎投入顺序，补充特殊玩法在同一仓库下的配装对照。',
      '改进资产导入、备份恢复与驱动盘补标，保留已有标记，减少重复操作。',
    ],
    english: {
      title: 'Faster Agent gallery and clearer upgrade comparisons',
      scope: 'Gallery, builds, inventory and site updates',
      changes: [
        'Visible cards load as smaller previews. Details still use full artwork. Open tabs can keep navigating during site updates.',
        'Compare the next Mindscape by teammate and enemy DEF for Sunbringer and Robin. Dialyn teams include a range for different Genesis Flare Disorder assumptions.',
        'Updated skill and investment priorities and compared more playstyles using the same Drive Disc inventory.',
        'Improved imports, backup recovery and Drive Disc marking. Existing marks stay in place.',
      ],
    },
  },
  {
    id: '20261219-discord-community',
    date: '2026-12-19',
    title: '英文站新增 Discord 入口',
    scope: '配队交流与使用反馈',
    changes: [
      '在英文站侧栏、帮助页或双队案例页加入 Discord，可以晒配队，也可以告诉我哪一步卡住了。原有的 GitHub 问题反馈入口保留。',
    ],
    english: {
      title: 'Join the Soda Terminal Discord',
      scope: 'Team advice and support',
      changes: [
        'Open Discord from the sidebar, Help & Privacy or the two-team example. Share your lineup in #team-lab or ask a question in #help. You can still report bugs on GitHub.',
      ],
    },
  },
  {
    id: '20261218-team-auto-best-panel-ux-and-zero-freeze',
    date: '2026-12-18',
    title: '队伍标准配装自动择优、菲欧妮/挽昼毕业面板补全、全站交互与切流防卡死',
    scope: '队伍自动择优、毕业面板补全、全站 UI/文案类级修复、零卡死更新与 CI 提速',
    changes: [
      '明确区分「本队标准配装」与「特殊玩法」：知更鸟·洛克茜·挽昼与知更鸟·挽昼·扳机（赤翼夜曲，无条件整队 +7.2% 且不改毕业面板）作为「本队标准」进队自动套用，缺盘时静默回退并提示；需要更换全套驱动盘与毕业条件的丽娜·知更鸟·挽昼（32 穿荆棘玫瑰 + 河豚电音，需丽娜一影加专武）、星见雅异常流、朱鸢一影站场、伊芙琳双支援站场、希希芙二影单核等统一归类为「特殊玩法」，默认不强行覆盖高词条常规套装，手动切换时保留原配装不闪白、缺盘温和提示不炸页。',
      '补全菲欧妮毕业面板展示（在异常掌控 255 机制门槛旁补齐 3.3 已验证的攻击力 2400–2600+ 与异常精通 330–420+，达标/毕业切换可正常区分），并让挽昼毕业面板按当前是否装备专武自动区分 128% / 148% 局外暴击率参考。',
      '全站类级 UI 与交互精修：为所有 F5 状态/提示卡片补齐统一内边距、间距与加载流光条；消除「我的资产」保存闪白、「队伍配装」切换方案/保存时的额外跳转与页头错位换行；修复仓库清理建议口径、驱动盘分析移动端溢出与搭配比较页响应式错位；统一中英文品牌副标题、扫描补扫名称、禁用按钮悬停提示与帮助页隐私口径。',
      '新增前端版本切流自动同步保护（捕获旧版资源分片失效并防循环单次平滑刷新），避免站点发版切换时已打开页面卡死；同时将公开仓 CI 扩展为 8 分片并行以缩短后续更新等待时间。',
    ],
    english: {
      title:
        'Auto team-standard loadouts, Phoenix/Sunbringer panels, site-wide UX & seamless updates',
      scope:
        'Auto team loadouts, graduation panels, class-level UI/i18n fixes & zero-freeze updates',
      changes: [
        'Distinguished Team Standard loadouts from opt-in Special Playstyles: Roxy–Robin–Sunbringer and Trigger–Robin–Sunbringer (Bloodwing Nocturne, +7.2% team gain without changing graduation targets) now auto-apply as Team Standard with graceful fallback; Sunbringer–Robin–Rina (32% PEN Thorned Rose + Puffer), Miyabi Anomaly, Zhu Yuan M1, Evelyn dual-support and Cissia M2 are labeled as opt-in Special Playstyles so they never override higher-substat standard builds automatically, and switching keeps the workspace mounted without blank flashes or dead-end errors.',
        'Completed Phoenix graduation targets by restoring her verified ATK (2400–2600+) and Anomaly Proficiency (330–420+) targets alongside the 255 Anomaly Mastery cap (enabling Ready vs Endgame switching), and made Sunbringer out-of-combat CRIT Rate reference switch between 128% (signature) and 148% (non-signature).',
        'Site-wide class-level UI & copy sweep: added unified F5 padding, spacing and loading shimmer to all status/empty cards; eliminated My Assets blank flash on save, Team Loadout switch/save jumps and wrapped headers; fixed Warehouse cleanup labels, narrow-viewport overflow and comparison mobile grid; localized remaining shell/team/scanner strings and added tooltips to disabled actions.',
        'Added bounded stale-chunk auto-sync protection on production cutovers so open tabs recover smoothly instead of stalling during deployments, and expanded public CI tests to 8 parallel shards.',
      ],
    },
  },
  {
    id: '20261218-soda-craft-radio-aggregation-mobile',
    date: '2026-12-18',
    title: '汽水格栅控件、透窗角色卡、Soda FM 柔和缓入与多端精修',
    scope: '界面质感、流畅加载、智能国内镜像、电台体验、核心归组与移动端适配',
    changes: [
      '主/次按钮升级为汽水易拉罐微格栅与碳酸微泡反馈；「我的资产」64 位代理人卡片升级为透窗展示卡（加深底幕保证浅色立绘文字清晰、斜向玻璃反光与微弱呼吸动态）；「代理人养成」列表补齐 6 格专属色影画 LED 刻度条，右侧详情卡恢复顺畅滚动、精简冗余口径框并左对齐技能行。',
      '顶栏板块胶囊改用纯 GPU 合成过渡消除切页卡顿；收敛首屏后台预热并延后全量图鉴同步减少带宽争抢；Ctrl+K 面板改按代理人官方上线顺序排列；将 CNB 国内高速镜像合并进单一下载按钮，主通道卡顿或慢速时自动无缝切换。',
      'Soda FM 电台默认进站音量下调至舒适背景声压（48% 感知曲线）并加入 1.6 秒柔和渐入，展开面板新增可记忆的独立音量滑块，同时修复新设备首次访问时的首击起播竞态。',
      '将「知更鸟 · 卢西娅 · 挽昼」与「赛维里安 · 琉音 · 妮可」归入对应核心分组（评分零变化）；完成首页与侧栏双赞助卡多分辨率像素对齐、侧栏「说明 / Guide」微胶囊居中修复，以及移动端抽屉、顶栏、电台与扫描区同步适配。',
    ],
    english: {
      title: 'Soda grille controls, display-window cards, gentle Soda FM fade-in and mobile sync',
      scope:
        'UI craft, smoother loads, smart mirror fallback, Soda FM, team grouping and mobile polish',
      changes: [
        'Upgraded primary/secondary buttons with matte soda-can micro-grille and subtle fizz feedback; redesigned all 64 My Assets agent cards into display-window showcases with higher-contrast scrims, glass sheen and gentle breathing motion; added 6-segment signature-color Mindscape LED bars in Development and restored smooth scrolling and alignment in the right detail card.',
        'Switched the topbar section pill to GPU-only transitions for stutter-free route changes; trimmed idle preloads and deferred full background catalog sync to keep first clicks fast; sorted Ctrl+K agents by official release order and merged the verified CNB mirror fallback directly into the single installer download buttons.',
        'Lowered default Soda FM entry loudness to a comfortable ambient curve (48% perceptual slider) with a smooth 1.6s fade-in, added a persisted volume slider in the radio panel and fixed a first-visit gesture race on new devices.',
        'Grouped Lucia into the Sunbringer-Robin core and Nicole into the Severian-Dialyn core with zero score changes; pixel-aligned the Home and sidebar sponsor cards, optically centered the sidebar Guide micro-pills and synced mobile breakpoints across the drawer, topbar, radio panel and scanner actions.',
      ],
    },
  },
  {
    id: '20261217-recap-cmdk-and-tactile-craft',
    date: '2026-12-17',
    title: '导入增量复盘、Ctrl+K 全局速达、影画轨迹与全站交互微雕',
    scope: '导入增量复盘、全局速达、影画参考、离线自愈与全站质感升级',
    changes: [
      '资产快读与画面扫描导入完成后新增「本次导入增量复盘」轻卡片，基于本机前后快照自动汇总新增 S 盘、新晋 +15 满级 S 盘与代理人养成提升，并提供直达驱动盘仓库与队伍配装的快捷入口（不改写既有方案）。',
      '新增懒加载 Ctrl+K / ⌘K 全局命令面板（侧栏底部附可点击的「速达 Ctrl K」键帽入口），支持中英文名称与常用别称一键直达 64 位代理人与 6 大功能板块。',
      '升级代理人影画参考为 6 节点视觉进度轨迹与等宽投入顺序胶囊，并在「帮助与隐私」新增「刷新离线缓存」一键自愈按钮（仅清理旧版离线壳，零触碰本地账户数据）。',
      '全站落地按钮三层微光分级、精致滚动条与双环焦点、驱动盘副词条 +1/+2/+3/+4 金属色阶、64 人官方专属色卡片悬停边光、首页 3 层微视差、分享图弹窗 3D 倾角扫光预览、养成加载骨架条与电台硬件细节微雕。',
    ],
    english: {
      title: 'Import incremental recap, Ctrl+K quick jump, Mindscape track and UI craft',
      scope: 'Import recap, quick jump, Mindscape track, offline self-heal and tactile UI polish',
      changes: [
        'Added a local before/after Import Incremental Recap card after Quick Read and Screen Scan imports summarizing new S-Rank discs, newly +15 discs, and Agent progression upgrades with one-click jumps to Warehouse and Team Loadouts.',
        'Added a lazy-loaded Ctrl+K / ⌘K Global Command Palette with a clickable sidebar keycap trigger to jump directly to any of the 64 Agents or 6 sections by English/Chinese name or nickname.',
        'Upgraded Agent Mindscape references with a 6-node visual progression track and monospace investment pills, and added a one-click Offline Shell Refresh button in Help & Privacy (clears cached app shells only; local account data stays untouched).',
        'Refined tactile polish site-wide: 3-tier button lighting, slim accessible scrollbars and dual-ring focus, metallic substat roll tiers (+1/+2/+3/+4), 64-Agent signature-color card rims, 3-layer Home hero parallax, 3D tilt Share Card preview, shimmer loading skeletons and Soda FM hardware touches.',
      ],
    },
  },
  {
    id: '20261217-cnb-mirror-methodology-and-seo',
    date: '2026-12-17',
    title: '国内高速镜像直下、评分口径说明与中文子路由 SEO',
    scope: '安装包国内直下、帮助与口径说明、分享卡与中文 SEO',
    changes: [
      '补齐画面扫描 1.3.9 与资产快读 1.2.7 的 CNB 国内高速镜像并逐字节核验 SHA-256，下载区新增经校验的「国内镜像直下（CNB）」入口并在弱网时突出引导。',
      '在「帮助与隐私」新增「评分与计算口径」说明专区，清晰拆解队伍参考评级、个人配装分与单盘留存候选各自的评估前提与本机离线边界。',
      '中文侧边栏补齐海外 Patreon 轻入口使双端赞助渠道一致；升级首页首访一句话定位，并为中文子路由补齐独立页面标题与搜索描述（根页保持逐字节不变）。',
      '强化分享卡片底部 SODA TERMINAL 品牌标识与复制直贴提示，已保存队伍删除成功提示改为 3.2 秒自动收口。',
    ],
    english: {
      title: 'Domestic CNB direct mirrors, methodology guide and Chinese SEO',
      scope: 'Installer mirrors, Help methodology, share cards and SEO',
      changes: [
        'Published SHA-256-verified CNB domestic mirrors for Screen Scan 1.3.9 and Asset Quick Read 1.2.7 with direct mirror fallback links.',
        'Added a Scoring & Methodology section to Help & Privacy explaining Team Reference Tiers, Personal Loadout Scores, Disc Retention candidates, and local-first boundaries.',
        'Aligned sidebar sponsor channels, clarified the first-visit home summary, and added per-route Chinese SEO titles and descriptions while keeping the root shell byte-identical.',
        'Highlighted the Soda Terminal brand badge on exported share cards with direct-paste copy feedback, and made saved-team delete notices auto-dismiss after 3.2 seconds.',
      ],
    },
  },
] as const satisfies readonly ReleaseNote[]
