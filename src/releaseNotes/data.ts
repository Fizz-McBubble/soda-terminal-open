import { releaseHistory } from './history'

type ReleaseNoteContent = {
  readonly title: string
} & (
  | { readonly scope: string; readonly changes: readonly string[] }
  | {
      readonly summary: string
      readonly sections: readonly { readonly title: string; readonly changes: readonly string[] }[]
    }
)

export type ReleaseNote = {
  readonly id: string
  readonly date: string
  readonly english: ReleaseNoteContent
} & ReleaseNoteContent

// Record player-visible changes at their public release date, newest first.
export const releases = [
  {
    id: '20261212-native-feedback-languages',
    date: '2026-12-12',
    title: '国际版操作、双语安装器与支持者致谢',
    scope: '配队建议、扫描与导入、账户恢复、养成、赞助',
    changes: [
      '导入记录、撤销、备份、资产、养成与配装的常用浮层和确认随界面语言切换，过去的更新日志也有英文版本。',
      '画面扫描安装器 1.3.4 和资产快读安装器 1.2.5 增加英文安装、升级、卸载及诊断向导。国际服资产可继续用 ZOD 文件导入。',
      '安装反馈保留当前界面语言。失败时可查看下载阶段、重试等待和接收回执。',
      '画面扫描和资产快读的诊断详情、结果检查、校准与恢复操作使用所选语言。复制和下载保留原诊断字段。',
      '英文界面补齐损坏恢复副本、养成目标等级和失效方案的提示。',
      '当版及沿用的打法要点可用英文阅读。克拉蕾、洛克茜与知更鸟的固定轮转已校正，叶瞬光、橘福福与照的说明已修正虎啸的暴击伤害效果。',
      '中英文共用感谢页。三款致谢闪卡支持署名和双面导出，公开预览不发号，已有卡保留原编号。',
    ],
    english: {
      title: 'Localized controls, bilingual installers, and thank-you cards',
      scope: 'Teams, Scan & Import, account recovery, Agent Builds, and support',
      changes: [
        'Import History, undo, backups, assets, Agent Builds and Team Builds now localize their commonly used dialogs and confirmations. Past changelog entries are available in English.',
        'Screen Scan Setup 1.3.4 and Asset Quick Read Setup 1.2.5 offer English setup, upgrade, removal and diagnostics. Global accounts can still import ZOD files.',
        'Installation feedback keeps your selected language and shows the download stage, retry timing and receipt.',
        'Screen Scan and Quick Read diagnostics, result review, calibration and recovery now follow the selected language. Copied and downloaded diagnostics keep their original fields.',
        'Damaged recovery copies, target skill levels and missing saved builds now have English explanations.',
        'Read current and carried-forward rotations in English. The Claret, Roxy, and Robin rotation now follows its corrected timing. The Ye Shunguang, Ju Fufu, and Zhao notes describe the CRIT DMG buff from Tiger’s Roar.',
        'Both languages share an acknowledgements page. Personalize and save three thank-you card designs. Public previews are unnumbered, and existing cards retain their numbers.',
      ],
    },
  },
  {
    id: '20261211-locale-and-support-layout',
    date: '2026-12-11',
    title: '首页默认语言与赞助排版调整',
    scope: '语言、扫描与导入、项目赞助',
    changes: [
      '首次打开主网址时默认简体中文。手动切换语言后，刷新会保留选择。',
      '补齐英文快读指南、安装目录、故障排查和继续读取文案。国际服仍可通过 ZOD JSON 导入。',
      '调整首页和侧栏的赞助排版，Patreon 和国内支付入口更容易找到。',
    ],
    english: {
      title: 'Default language, Quick Read help, and support layout',
      scope: 'Language, Scan & Import, and sponsorship',
      changes: [
        'The site opens in Simplified Chinese on a first visit. Your language choice is remembered after you switch.',
        'Quick Read instructions, directory help, troubleshooting, and resume messages are now available in English. Global players can import ZOD JSON files.',
        'The home and sidebar support panels make Patreon and domestic payment options easier to find.',
      ],
    },
  },
  {
    id: '20261211-global-import-and-workspace',
    date: '2026-12-11',
    title: '国际服网页与导入、盘库和配装更新',
    scope: '扫描与导入、我的资产、代理人养成、队伍配装、项目赞助',
    changes: [
      '网页支持简体中文和英文。国际服可在扫描与导入页预览 ZOD 文件，确认后导入本机账户。',
      '备份导出后可继续切换资产页签。备份有损坏记录或账户冲突时，导入预检会指出原因。',
      '桌面宽屏盘库每行显示 12 张。配装选中样式统一，正常驱动盘图标去掉底纹，切换配装时减少重复加载。',
      '队伍站位随打法开场与所选玩法更新，补充七支挽昼队的参考轮转。技能培养建议可查看升到目标等级所需材料。',
      '可从现有赞助入口查看本区的支持方式与支持者通行证。',
    ],
    english: {
      title: 'Global web and import support, inventory and build updates',
      scope: 'Import, inventory, agent development, team builds and sponsorship',
      changes: [
        'Switch the site between English and Simplified Chinese. Global players can preview a ZOD file on the import page and confirm the import into a local account.',
        'Switch inventory tabs after exporting a backup. Import checks explain damaged records and account conflicts before you restore.',
        'Wide desktop inventories show 12 drive discs per row. Build selections are consistent, disc art is clearer, and switching builds avoids duplicate loading.',
        'Team slots follow the selected opening and playstyle. Seven more Sunbringer teams have reference rotations. Skill recommendations show the total materials needed for the target level.',
        'Open the existing support panel to view regional sponsorship options and the Supporter Pass.',
      ],
    },
  },
  {
    id: '20261210-development-route-workbench',
    date: '2026-12-10',
    title: '切换养成路线可继续搭配和保存',
    scope: '代理人养成、队伍配装与界面',
    changes: [
      '切换养成路线后仍可查看当前面板、推荐音擎和配队建议，也可按路线生成六盘、比较和保存。',
      '资产里的驱动盘会用头像标出当前装备角色，盘卡和详情都能看见。',
      '调整驱动盘卡片间距、页面切换和侧栏的帮助与隐私入口。',
    ],
    english: {
      title: 'Keep building and saving when you switch build routes',
      scope: 'Agent Builds, Team Builds, and interface',
      changes: [
        'The current stats, recommended W-Engines and team guidance stay visible when you switch routes. You can generate six discs for the selected route, compare builds and save.',
        'Drive Disc cards and details in My Assets show the portrait of the Agent who currently has the disc equipped.',
        'Adjusted disc card spacing, page transitions and the Help & Privacy link in the sidebar.',
      ],
    },
  },
  {
    id: '20261210-comparison-disc-owners',
    date: '2026-12-10',
    title: '方案比较显示驱动盘装备人',
    scope: '代理人养成、队伍配装与驱动盘说明',
    changes: [
      '比较配装时，盘卡显示当前装备人的头像。悬停或聚焦可查看姓名，其他养成方案的引用通过数量标记查看。',
      '补充法厄同之歌四件套的说明。异常精通和队友触发的以太增伤均持续 8 秒，各自刷新。',
      '挽昼、知更鸟、洛克茜队的邦布说明采用 180 秒战斗倒计时模拟，可查看梦游布、「帕姆」和扑击布在两场的表现。',
    ],
    english: {
      title: 'Build comparisons show who has each disc equipped',
      scope: 'Agent Builds, Team Builds, and Drive Disc guidance',
      changes: [
        'Disc cards show the current wearer. Hover or focus to see their name. A count badge shows references from other saved builds.',
        'Clarified the Phaethon’s Melody 4-pc bonus. Anomaly Proficiency and the Ether DMG bonus triggered by a teammate each last 8 seconds and refresh independently.',
        'The Bangboo guidance for Sunbringer, Robin and Roxy uses a 180-second combat countdown. Compare Sleepwalkerboo, Pom-Pom and Brawlerboo in both scenarios.',
      ],
    },
  },
  {
    id: '20261210-conditional-build-matching',
    date: '2026-12-10',
    title: '条件配装与仓库搭配对齐',
    scope: '代理人养成、队伍配装',
    changes: [
      '穿透等条件配装会按所选阵容和套装去搭配，六张驱动盘、比较与保存均沿该队伍方案。',
      '套装和适用条件更紧凑，条件配装音擎与当前音擎分开显示。',
    ],
    english: {
      title: 'Team-specific builds carry through to inventory fitting',
      scope: 'Agent Builds and Team Builds',
      changes: [
        'Builds with conditions, including PEN builds, use the selected lineup and sets for all six discs, comparisons and saved results.',
        'Set bonuses and their conditions take less space. The recommended W-Engine for the team is shown separately from the equipped one.',
      ],
    },
  },
  {
    id: '20261210-build-direction-layout',
    date: '2026-12-10',
    title: '配装方向切换和页面布局优化',
    scope: '代理人养成、队伍配装与驱动盘分析',
    changes: [
      '养成页可原位切换普适配装和有队伍条件的配装，同步查看套装、主词条和培养目标。',
      '配队建议更容易对照，驱动盘列表更紧凑，窄屏也能完整查看资料版本。',
    ],
    english: {
      title: 'Easier build switching and more compact pages',
      scope: 'Agent Builds, Team Builds, and Drive Disc Analysis',
      changes: [
        'Switch between general and team-specific builds in place. Disc sets, main stats and development targets update with the selected build.',
        'Team recommendations are easier to compare, disc lists are denser, and the game data version is readable on narrow screens.',
      ],
    },
  },
  {
    id: '20261209-workspace-loading',
    date: '2026-12-09',
    title: '页面加载和配装浏览优化',
    scope: '养成、配装与页面导航',
    changes: [
      '切换页面时保留当前内容，等待稍长会显示打开提示。页面打不开时可重新加载。',
      '选择代理人后提前准备养成工作台。技能和 4+2 套装图标可完整查看。',
    ],
    english: {
      title: 'Smoother page loading and build browsing',
      scope: 'Agent Builds, Team Builds, and navigation',
      changes: [
        'The current page remains visible while the next page loads. If the wait is longer, a loading indicator appears. You can retry when a page fails to open.',
        'The build workspace starts preparing after you select an Agent. Skill icons and both sets in a 4+2 build remain visible.',
      ],
    },
  },
  {
    id: '20261209-phaethons-melody',
    date: '2026-12-09',
    title: '法厄同之歌纳入配装比较',
    scope: '驱动盘与动作比较',
    changes: [
      '队伍施放强化特殊技后，穿戴法厄同之歌四件套的角色获得 45 点异常精通，持续 8 秒。由队友施放且触发条件满足时，穿戴者另获得 25% 以太伤害加成。',
    ],
    english: {
      title: 'Phaethon’s Melody in build comparisons',
      scope: 'Drive Discs and action comparisons',
      changes: [
        'After the squad uses an EX Special Attack, the Agent wearing 4-pc Phaethon’s Melody gains 45 Anomaly Proficiency for 8 seconds. If a teammate used the attack and the conditions are met, the wearer also gains 25% Ether DMG.',
      ],
    },
  },
  {
    id: '20261209-drive-disc-conditions',
    date: '2026-12-09',
    title: '星之碑和赤翼夜曲纳入配装比较',
    scope: '队伍配装与动作比较',
    changes: [
      '星之碑四件套只在穿戴者造成火属性锐化伤害时计入 20% 无视防御。',
      '赤翼夜曲由暴击率达到 50% 的击破角色施放强化特殊技或连携技后生效。全队锐化伤害提升 8%，持续 25 秒，重复触发刷新时间。',
    ],
    english: {
      title: 'Monument of the Star and Bloodwing Nocturne in build comparisons',
      scope: 'Team Builds and action comparisons',
      changes: [
        'Monument of the Star’s 4-pc bonus counts 20% DEF Ignore only when the wearer deals Fire Sheer DMG.',
        'Bloodwing Nocturne triggers when a Stun Agent with at least 50% CRIT Rate uses an EX Special Attack or Chain Attack. The squad gains 8% Sheer DMG for 25 seconds. Triggering it again refreshes the duration.',
      ],
    },
  },
  {
    id: '20261209-bangboo-build-guidance',
    date: '2026-12-09',
    title: '邦布推荐依据、个人配装与导入诊断',
    scope: '队伍配装、代理人养成与资产导入',
    changes: [
      '队伍配装的邦布建议标出依据。可区分当前队伍的模拟结果、类似阵容的参考结果和邦布单次招式伤害。',
      '挽昼和知更鸟补齐个人配装目标。试算页标出当前对比基线，赤翼夜曲的仓库留盘判断计入暴击率门槛。',
      '养成和代理人资产列表首行的选中框完整显示，窄屏下也能阅读画面扫描和资产快读的诊断信息。',
    ],
    english: {
      title: 'Bangboo evidence, personal builds, and import diagnostics',
      scope: 'Team Builds, Agent Builds, and asset imports',
      changes: [
        'Bangboo suggestions label the evidence so you can distinguish simulations for that exact team, results from similar teams, and damage from a single Bangboo action.',
        'Sunbringer and Robin have additional personal build targets. The comparison page identifies its baseline, and Bloodwing Nocturne disc retention accounts for its CRIT Rate threshold.',
        'The first row’s selection outline is fully visible in Agent Builds and My Assets. Screen Scan and Quick Read diagnostics are easier to read on narrow screens.',
      ],
    },
  },
  {
    id: '20261208-sigrid-specialized-builds',
    date: '2026-12-08',
    title: '六支替位队评级校准与专门玩法配装',
    scope: '队伍配装与代理人养成',
    changes: [
      '希格莉德／诺姆／柚叶按一影精一对照调整为 A+ 86，希格莉德／洛克茜／柚叶调整为 A 78。同投入两场均由千夏领跑，洛克茜队的耀嘉音也领先柚叶。',
      '新增四支柚叶替位队的同投入对照。佩洛伊斯／诺姆 A 74，朱鸢／诺姆 A 72，挽昼／诺姆 A+ 81，挽昼／琉音 A 72。打法要点同步显示各队影画和适用条件。',
      '朱鸢新增「一影站场配装」，伊芙琳新增「双支援站场配装」，希希芙新增「二影主输出配装」。养成页可查看音擎、驱动盘和培养目标，再带着所选方案进入队伍试配并保存。',
      '养成总览区分关键影画与可选提升，按当前影画提示下一目标。挽昼、知更鸟、菲欧妮、希格莉德、希希芙和蕾米埃尔·丹可展开查看带来源的影画与专武投入顺序。',
    ],
    english: {
      title: 'Six substitute teams recalibrated and new specialized builds',
      scope: 'Team Builds and Agent Builds',
      changes: [
        'With the same M1 and R1 support investment, Sigrid de la Sur / Norma / Yuzuha moves to A+ 86, and Sigrid de la Sur / Roxy / Yuzuha to A 78. Sunna leads both scenarios. Astra Yao also beats Yuzuha in the Roxy team.',
        'Added four matched Yuzuha comparisons. Pyrois / Norma is A 74, Zhu Yuan / Norma A 72, Sunbringer / Norma A+ 81, and Sunbringer / Dialyn A 72. Team Play Tips show the Mindscapes and conditions used.',
        'Zhu Yuan has an M1 on-field build, Evelyn an on-field build with two supports, and Cissia an M2 main DPS build. Review the recommended W-Engines, discs and targets, then try and save the selected build with the team.',
        'Agent overviews separate key Mindscapes from optional upgrades and suggest the next milestone from your current Mindscape. Source-backed Mindscape and signature W-Engine priorities are available for Sunbringer, Robin, Phoenix, Sigrid de la Sur, Cissia and Remielle Dan.',
      ],
    },
  },
  {
    id: '20261208-sunbringer-matched-ratings',
    date: '2026-12-08',
    title: '校准挽昼与赛维里安的四支替换队',
    scope: '队伍配装',
    changes: [
      '按一影精一辅助对照，丽娜穿透队评级调整为 A+ 86，柚叶队调整为 A+ 85。丽娜穿透队在高防御场领先更明显。可在所选队伍的打法要点查看配装、影画和操作条件。',
      '赛维里安的两支柚叶队按一影柚叶复算。琉音队调整为 S 92，诺姆队调整为 S 90，并同步打法要点。',
    ],
    english: {
      title: 'Four Sunbringer and Severian variants recalibrated',
      scope: 'Team Builds',
      changes: [
        'With matched M1 and R1 supports, Sunbringer’s Rina PEN team is A+ 86 and the Yuzuha team A+ 85. Rina leads by more against high DEF. See the builds, Mindscapes and execution conditions under the selected team’s Play Tips.',
        'Recomputed both Severian variations with M1 Yuzuha. The Dialyn team is S 92 and the Norma team S 90. Their Play Tips were updated.',
      ],
    },
  },
  {
    id: '20261208-cultivation-team-disc',
    date: '2026-12-08',
    title: '挽昼穿透配装、推荐队伍与驱动盘分析优化',
    scope: '代理人养成、队伍配装与驱动盘分析',
    changes: [
      '挽昼养成可展开「穿透配装」，查看知更鸟与丽娜队的驱动盘、音擎和培养目标，并进入对应队伍配装。挽昼与知更鸟图鉴补上关键影画，桌面养成将代理人信息移至立绘右上角。',
      '推荐列表用「展开 N 种」显示可切换阵容。补齐同核心替位，保留菲欧妮和星见雅作为主输出的独立打法。队伍总评级统一对齐，每种阵容仍显示自己的评级和配装。',
      '同一张驱动盘在仓库记录重复时，留存分析提示核对并暂停评分，已有保护标记继续生效。',
    ],
    english: {
      title: 'Sunbringer PEN builds, team recommendations, and disc analysis',
      scope: 'Agent Builds, Team Builds, and Drive Disc Analysis',
      changes: [
        'Expand Sunbringer’s PEN build to see the discs, W-Engines and targets for the Robin and Rina lineup, then open its team build. Sunbringer and Robin’s catalogs show key Mindscapes. On desktop, Agent information sits at the top right of the portrait.',
        'Cards show how many lineups you can expand and switch between. Same-core substitutions are grouped, with separate main DPS playstyles for Phoenix and Hoshimi Miyabi. Each lineup keeps its own rating and build.',
        'When an inventory contains duplicate records for the same disc, retention analysis pauses scoring and asks you to review the records. Existing protection marks remain in effect.',
      ],
    },
  },
  {
    id: '20261207-box-visibility-disc-analysis',
    date: '2026-12-07',
    title: '更容易浏览推荐队伍和驱动盘',
    scope: '队伍配装与驱动盘分析',
    changes: [
      '同核心搭配标出固定成员和可换第三位。推荐页显示实际队数、分组数及页码，仅共享主输出的队伍各自成卡。工具栏与滚动条留出间距。',
      '打法要点使用游戏中文技能名和段数。挽昼／知更鸟／洛克茜的赤翼夜曲攻略支持猩红渴望试配，可保存并重开。',
      '驱动盘分析的列表、主词条筛选及同类对比统一使用 S 级盘。切换号位时会清除该号位无法使用的旧筛选条件。',
    ],
    english: {
      title: 'Easier browsing for team recommendations and Drive Discs',
      scope: 'Team Builds and Drive Disc Analysis',
      changes: [
        'Same-core groups show fixed members and the interchangeable third slot. Recommendations show the actual team count, group count and page number. Teams that share only a main DPS have separate cards. The toolbar leaves room for the scrollbar.',
        'Play Tips show skill names and sequence counts. The Bloodwing Nocturne guide for Sunbringer / Robin / Roxy supports trying, saving and reopening a Crimson Thirst build.',
        'Disc lists, main-stat filters and comparisons use S-rank discs. Switching slots clears filters that do not apply to the new slot.',
      ],
    },
  },
  {
    id: '20261207-cultivation-narrow-layout',
    date: '2026-12-07',
    title: '修复养成页手机宽度下的属性溢出',
    scope: '代理人养成',
    changes: ['当前面板和培养目标适应窄屏，挽昼的长属性名称和配装参考数值可完整阅读。'],
    english: {
      title: 'Fixed stat overflow in Agent Builds on small screens',
      scope: 'Agent Builds',
      changes: [
        'Current stats and development targets fit narrow screens, including Sunbringer’s longer stat names and reference values.',
      ],
    },
  },
  {
    id: '20261207-development-box-potential',
    date: '2026-12-07',
    title: '养成页优化与队伍评级校准',
    scope: '代理人养成与队伍配装',
    changes: [
      '养成页优先展示通用配装与培养目标数值，适用条件可展开查看。独立玩法保留专属配装，配队建议展示前三支。展开建议时，桌面立绘随页面调整位置。',
      '指定阵容的评级实装和攻略配装可在队伍配装内选择，并带入仓库试配与方案保存。',
      '重排零号·安比／扳机／奥菲丝的追击轴，评级由 B 53 调整为 A 79。更新星见雅／莱卡恩／苍角的展旗交接，评级调整为 B+ 63。',
      '补齐 10 支满潜薇薇安队和 1 支满潜橘福福队的独立打法与双场评级。仪玄／琉音／满潜橘福福调整为 S 90。',
    ],
    english: {
      title: 'Agent Builds improvements and team rating calibration',
      scope: 'Agent Builds and Team Builds',
      changes: [
        'General builds and numeric development targets appear first. Expand the conditions as needed. Specialized playstyles keep their own builds. Team recommendations show the top three, and the desktop portrait moves with the expanded list.',
        'In Team Builds, select the gear used for the rating reference or the gear from a guide, then try it using your inventory and save the result.',
        'Reworked the Aftershock rotation for Soldier 0 - Anby / Trigger / Orphie & Magus, moving its rating from B 53 to A 79. Updated the flag handoff for Hoshimi Miyabi / Von Lycaon / Soukaku, now B+ 63.',
        'Added separate rotations and two-scenario ratings for 10 teams with fully unlocked Vivian Potential and one with fully unlocked Ju Fufu Potential. Yixuan / Dialyn / fully unlocked Ju Fufu is now S 90.',
      ],
    },
  },
  {
    id: '20261207-box-aggregation-rating-calibration',
    date: '2026-12-07',
    title: '合并同主输出搭配，优化多队规划，补齐挽昼阵容',
    scope: '队伍配装',
    changes: [
      '同一主输出、同体系的多套阵容可在同一卡片切换。各队保留独立评级、配装、打法和邦布建议。只有一名固定成员时，卡片会同时显示两名队友。切换后按所选三人阵容进入配装。',
      '多队规划支持优先保住最弱一队的评分，或优先提高总分。两种方式都按各队评级分求解，排名靠后的队伍同样可用来补足互不冲突的阵容。',
      '挽昼新增 14 支可比较的队伍，包含有知更鸟和无知更鸟的搭配。挽昼／赛维里安／克拉蕾顶配为 S+，星见雅、叶瞬光提升至 S，仪玄提升至 A+ 89。',
      '精简队伍配装、代理人养成与导入体验：打法要点直接展示全部步骤并移除多余标注，精简推荐说明与邦布标签；代理人养成「通用配装」与「配队建议」统一按 Soda 设计语言重构，移除进入养成页时的冗余过渡页、2 件套复读弹窗与内部来源术语；统一驱动盘与队伍配装入口命名，简化扫码/快读说明并在启动导入后自动收起对比表；资产页邦布保持纯图鉴预览。',
    ],
    english: {
      title:
        'Grouped same-DPS teams, improved multi-team planning, and expanded Sunbringer’s lineup',
      scope: 'Team Builds',
      changes: [
        'Lineups with the same main DPS and damage archetype can be switched on one card. Each keeps its own rating, build, rotation and Bangboo suggestions. When only one member is fixed, the card shows both teammates. Fitting uses the selected trio.',
        'Multi-team planning can prioritize the weakest team’s score or maximize total score. Both settings use team ratings and can include lower-ranked lineups to fill non-overlapping rosters.',
        'Added 14 comparable Sunbringer teams with and without Robin. A fully geared Sunbringer / Severian / Claret rates S+. Hoshimi Miyabi and Ye Shunguang rise to S, and Yixuan to A+ 89.',
        'Play Tips show the relevant steps in place, with shorter team and Bangboo labels. General builds and team recommendations use the same layout. Removed redundant build transitions and set popups, aligned disc and team labels, and collapsed the scan comparison after you begin importing. Bangboo in My Assets remain a catalog preview.',
      ],
    },
  },
  {
    id: '20261206-box-p6-bangboo-expansion',
    date: '2026-12-07',
    title: '满潜长尾评级、全邦布阵营体系排序与全角色技能推荐校准',
    scope: '队伍配装与养成',
    changes: [
      '新增满潜薇薇安和满潜橘福福的队伍评级，仍可切换到原有未激发玩法。',
      '邦布双场对照扩至 44 队／98 组，43 只邦布的推荐考虑本队阵营、专属代理人与技能效果。同体系参考的收益区间使用相同星级和体系的实算样本。',
      '赛维里安／琉音和菲欧妮／维琳娜的同核心替位合并显示，各队保留自己的评级、配装和打法。替位接管主输出时按实际队伍展示。',
      '补充星见雅／莱卡恩／苍角与零号·安比／扳机／奥菲丝的攻略打法。',
      '全量校准 64 名代理人技能推荐：修正挽昼（普攻与特殊／终结同步优先）及朱鸢、艾莲、零号·安比、赛维里安、克拉蕾等主 C 的核心技能分组；消除简、凯撒、柳、赛斯的排序与等级倒挂；纯核心拐辅助与传统击破（妮可、丽娜、苍角、潘引壶、知更鸟等）不再默认推荐耗仓鼠笼的 12 级。',
    ],
    english: {
      title: 'More Potential ratings, Bangboo comparisons, and updated skill recommendations',
      scope: 'Team Builds and Agent Builds',
      changes: [
        'Added ratings for teams with fully unlocked Vivian and Ju Fufu Potential. Their original unawakened playstyles are still available.',
        'Bangboo comparisons now cover 44 teams and 98 scenario pairs. Recommendations for all 43 Bangboo consider faction, required Agents and skill effects. Ranges for similar teams use calculated samples at the same star level and archetype.',
        'Substitutions for Severian / Dialyn and Phoenix / Velina are grouped. Each keeps its rating, build and rotation. When a substitute takes over as main DPS, the card reflects that lineup.',
        'Added guide rotations for Hoshimi Miyabi / Von Lycaon / Soukaku and Soldier 0 - Anby / Trigger / Orphie & Magus.',
        'Recalibrated skill recommendations for all 64 Agents. Sunbringer’s Basic Attack, Special Attack and Ultimate should progress together. Corrected skill groups for damage dealers including Zhu Yuan, Ellen, Soldier 0 - Anby, Severian and Claret, and fixed inconsistent priorities for Jane Doe, Caesar, Tsukishiro Yanagi and Seth. The default recommendations no longer spend a Living Drive on Lv. 12 for core-focused supports and conventional Stun Agents such as Nicole, Rina, Soukaku, Pan Yinhu and Robin.',
      ],
    },
  },
  {
    id: '20261206-box-severian-yuzuha-handoff',
    date: '2026-12-06',
    title: '修正赛维里安柚叶队的首轮交接',
    scope: '队伍配装',
    changes: [
      '琉音／赛维里安／柚叶的固定轴补明「送客！」升级终结的条件，以及首轮终结接「苍风影猎」后柚叶回场续「狸之愿」的顺序。',
    ],
    english: {
      title: 'Clarified the opening handoff in Severian’s Yuzuha team',
      scope: 'Team Builds',
      changes: [
        'The Dialyn / Severian / Yuzuha rotation now explains when Dialyn’s upgraded Chain Attack can hand off to an Ultimate, and when Yuzuha returns to renew her buff after Severian’s first Ultimate and follow-up attack.',
      ],
    },
  },
  {
    id: '20261206-box-severian-fixed-axes',
    date: '2026-12-06',
    title: '补齐三支赛维里安队的固定轴',
    scope: '队伍配装',
    changes: [
      '新增耀嘉音／琉音／赛维里安、琉音／赛维里安／柚叶、耀嘉音／诺姆／赛维里安的固定轴。三队沿用 S90、S91、A+88。',
      '诺姆队的评级轴采用炮台、快速支援和常规失衡连携。',
    ],
    english: {
      title: 'Added fixed rotations for three Severian teams',
      scope: 'Team Builds',
      changes: [
        'Added fixed rotations for Astra Yao / Dialyn / Severian, Dialyn / Severian / Yuzuha, and Astra Yao / Norma / Severian. The ratings remain S 90, S 91 and A+ 88.',
        'The rated Norma rotation uses the turret, Quick Assist and regular Chain Attacks during Stun.',
      ],
    },
  },
  {
    id: '20261206-box-mainstay-guidance',
    date: '2026-12-06',
    title: '补齐爱芮／耀嘉音／维琳娜的固定轴',
    scope: '队伍配装',
    changes: [
      '选中爱芮／耀嘉音／维琳娜后，可查看耀嘉音起手、维琳娜快速支援交接和爱芮蓄力爆发的完整打法。评级沿用 A72。',
    ],
    english: {
      title: 'Added a fixed rotation for Aria, Astra Yao and Velina',
      scope: 'Team Builds',
      changes: [
        'The selected team’s guide covers Astra Yao’s opener, Velina’s Quick Assist handoff and Aria’s charged burst. Its rating remains A 72.',
      ],
    },
  },
  {
    id: '20261206-box-playbook-p6',
    date: '2026-12-06',
    title: '队伍打法分层，新增满潜薇薇安评级',
    scope: '队伍配装',
    changes: [
      '选中队伍后在「打法要点」查看关键前提和操作。主流队直接显示开场、交接与爆发，常规队先看简明要点，较长的循环可展开。',
      '补上琉音／赛维里安／柚叶、诺姆／赛维里安／柚叶和琉音／洛克茜／赛维里安的操作要点。',
      '维琳娜／满潜薇薇安／柚叶新增独立固定轴，双场评级为 S93，未激发打法仍为 A+88。',
    ],
    english: {
      title: 'More detailed team rotations and a fully unlocked Vivian reference',
      scope: 'Team Builds',
      changes: [
        'Play Tips show the prerequisites and the rotation for the selected team. Popular teams show their opening, handoff and burst directly. Other teams show the essentials, with an expandable long rotation where available.',
        'Added play tips for Dialyn / Severian / Yuzuha, Norma / Severian / Yuzuha, and Dialyn / Roxy / Severian.',
        'Velina / fully unlocked Vivian / Yuzuha has a separate fixed rotation rated S 93 across two scenarios. The unawakened playstyle remains A+ 88.',
      ],
    },
  },
  {
    id: '20261206-box-mainstream-operations',
    date: '2026-12-06',
    title: '补齐 21 支主流队伍的手法',
    scope: '队伍配装',
    changes: [
      '新增 14 支队伍的固定轴手法和 7 支队伍的攻略参考，可在选中对应打法后查看使用条件、开场、交接和爆发。',
      '包括赛维里安／琉音／千夏、赛维里安／诺姆／千夏、仪玄／卢西娅／扳机等队。沿用各队现有评级。',
    ],
    english: {
      title: 'Added play tips for 21 popular teams',
      scope: 'Team Builds',
      changes: [
        'Added fixed rotations for 14 teams and guide references for seven. The selected playstyle shows its conditions, opener, handoff and burst.',
        'Teams include Severian / Dialyn / Sunna, Severian / Norma / Sunna, and Yixuan / Lucia / Trigger. Their ratings are unchanged.',
      ],
    },
  },
  {
    id: '20261206-box-selected-play',
    date: '2026-12-06',
    title: '合并队伍手法和使用条件，补齐核心替位',
    scope: '队伍推荐、阵营判定与代理人养成',
    changes: [
      '挽昼／知更鸟的六支替位归到同一核心卡。每支队保留独立评级、配装和打法。其他有阵容来源的同核心搭配也补做了归组。',
      '切换打法时，使用条件和手法一起更新。星见雅／南宫羽／柚叶补充攻略参考，仪玄／橘福福／卢西娅复算满潜固定轴，评级仍为 A78。',
      '修正罗斯凯利法阵营的追加能力判定。补齐挽昼、知更鸟、菲欧妮、赛维里安和蕾米埃尔的养成字段。',
    ],
    english: {
      title: 'Team rotation conditions and same-core substitutions',
      scope: 'Team recommendations, faction conditions, and Agent Builds',
      changes: [
        'Six Sunbringer / Robin substitutions share a core card. Each retains its own rating, build and play tips. Other lineups with evidence for the same core are grouped too.',
        'Switching playstyles updates the conditions and rotation together. Hoshimi Miyabi / Nangong Yu / Yuzuha has a guide reference. Yixuan / Ju Fufu / Lucia was recalculated with fully unlocked Potential and remains A 78.',
        'Corrected the Roscaelifer faction requirement for Additional Abilities. Filled development fields for Sunbringer, Robin, Phoenix, Severian and Remielle Dan.',
      ],
    },
  },
  {
    id: '20261206-phoenix-chain-bangboo',
    date: '2026-12-06',
    title: '复核菲欧妮队连携手法的邦布排序',
    scope: '队伍邦布推荐与适配说明',
    changes: [
      '菲欧妮／蕾米埃尔／维琳娜采用失衡接菲欧妮连携的手法时，1 星超极杰克在两种防御设定均领先 1 星艾瑞儿，进入推荐首位。',
      '适配说明并列展示连携与无连携结果，两种手法的首选不同。比较使用同一配装与星级。',
    ],
    english: {
      title: 'Bangboo ranking reviewed for Phoenix’s Chain Attack',
      scope: 'Team Bangboo recommendations and compatibility notes',
      changes: [
        'When Phoenix / Remielle Dan / Velina uses Phoenix’s Chain Attack after Stun, 1-star Ultra Jake leads 1-star Ariel in both DEF scenarios and becomes the first recommendation.',
        'Compatibility notes show the results with and without the Chain Attack. The two rotations have different leaders, at the same build and star level.',
      ],
    },
  },
  {
    id: '20261206-matched-bangboo-outcomes',
    date: '2026-12-06',
    title: '补充高频队伍邦布整队对照',
    scope: '队伍邦布推荐与适配说明',
    changes: [
      '挽昼／知更鸟／扳机、蕾米埃尔／维琳娜／满潜薇薇安、菲欧妮／蕾米埃尔／维琳娜，新增对应星级的邦布整队双场对照。',
      '罗宾在蕾米埃尔／维琳娜／满潜薇薇安队的同条件对照中领先艾瑞儿，已接入推荐顺序。各队可在邦布「适配说明」查看比较条件和收益。',
    ],
    english: {
      title: 'More full-team Bangboo comparisons for popular lineups',
      scope: 'Team Bangboo recommendations and compatibility notes',
      changes: [
        'Added comparisons at the relevant star levels for Sunbringer / Robin / Trigger, Remielle Dan / Velina / fully unlocked Vivian, and Phoenix / Remielle Dan / Velina across two scenarios.',
        'Robin ranks ahead of Ariel with matched conditions in the Remielle Dan / Velina / fully unlocked Vivian team. Open a Bangboo’s compatibility notes to see the conditions and impact.',
      ],
    },
  },
  {
    id: '20261205-full-potential-and-encounter-review',
    date: '2026-12-05',
    title: '补充满潜评级与挽昼危局实战对照',
    scope: '队伍评级、实战对照与快读说明',
    changes: [
      '补充 14 支薇薇安队和 3 支橘福福队的满潜默认评级、配装与手法。原未激发打法仍可选择。',
      '挽昼与知更鸟的四支击破替位队可查看异构·库萨里库的实战通关分。固定轴伤害对照也可在同一处查看。',
      '更新国服 3.4 快读说明，补上已核对的范围。正式网页升级路由依赖。',
    ],
    english: {
      title: 'More fully unlocked Potential ratings and Sunbringer encounter references',
      scope: 'Team ratings, encounter references, and Quick Read guidance',
      changes: [
        'Added default ratings, builds and rotations for 14 fully unlocked Vivian teams and three fully unlocked Ju Fufu teams. The unawakened playstyles are still available.',
        'Four Stun substitutions for Sunbringer and Robin now show actual clear scores for the Kusrikku encounter alongside fixed-rotation damage comparisons.',
        'Updated the verified scope of Quick Read for the Chinese 3.4 client and upgraded the website’s routing dependency.',
      ],
    },
  },
  {
    id: '20261205-recovery-and-team-build-choices',
    date: '2026-12-05',
    title: '修复快读撤销，区分评级实装与攻略配装',
    scope: '账户备份、阵容配装与版本数据',
    changes: [
      '从账户备份恢复后，可撤销仍与备份资产匹配的快读导入。缺少撤销校验信息的旧备份可以导出导入前资产，恢复成独立账户。',
      '南宫羽的四支阵容可分别选择评级实装和攻略配装。所选方案会带入仓库配装，保存后再打开仍可查看。',
      '版本采集保留待实装角色的排期状态，开放后再进入可拥有目录。',
    ],
    english: {
      title: 'Fixed Quick Read undo and separated rating builds from guide builds',
      scope: 'Backups, Team Builds, and game data',
      changes: [
        'After restoring a backup, you can undo a Quick Read import that still matches its recorded assets. For old backups lacking undo verification, export the pre-import assets and restore them to a separate account.',
        'Four Nangong Yu teams offer a choice between the rating build and the guide build. The selected build is used for inventory fitting and is retained when you reopen a save.',
        'Upcoming Agents retain their scheduled status and enter the ownable catalog only when released.',
      ],
    },
  },
  {
    id: '20261205-quick-assist-and-full-potential',
    date: '2026-12-05',
    title: '补齐南宫羽快支配装与薇薇安满潜评级',
    scope: '队伍评级、手法与阵容配装',
    changes: [
      '耀嘉音／南宫羽／普罗米娅以开场快支打法更新为 B59。南宫羽接到耀嘉音的快速支援时，可用静听嘉音 4 件＋法厄同之歌 2 件。',
      '蕾米埃尔·丹／维琳娜／薇薇安新增满潜默认打法 S+95。原未激发潜能的 S92 打法仍可查看。',
      '挽昼／知更鸟搭配洛克茜、扳机已在同等投入下完成空邦布位与同带 1 星梦游布的双场对照，两队继续为 A+83、A+87。',
    ],
    english: {
      title: 'Nangong Yu Quick Assist builds and a fully unlocked Vivian rating',
      scope: 'Team ratings, rotations, and Team Builds',
      changes: [
        'Astra Yao / Nangong Yu / Promeia moves to B 59 with a Quick Assist opener. If Nangong Yu takes Astra Yao’s Quick Assist, use 4-pc Shining Aria and 2-pc Phaethon’s Melody.',
        'Remielle Dan / Velina / Vivian has a new fully unlocked default at S+ 95. The unawakened S 92 playstyle is still visible.',
        'Sunbringer / Robin with Roxy or Trigger was compared in two scenarios both without a Bangboo and with the same 1-star Sleepwalkerboo. The ratings remain A+ 83 and A+ 87.',
      ],
    },
  },
  {
    id: '20261205-team-loadout-continuity',
    date: '2026-12-05',
    title: '按阵容看配装与音擎，优化邦布推荐',
    scope: '养成、仓库配装与队伍评级',
    changes: [
      '养成页选择三人阵容后，可查看该队驱动盘和音擎建议，并直接按阵容用仓库配装。保存后仍可恢复所选配装方向。',
      '逐条复核 29 条旧配装绑定，28 条完整沿用。耀嘉音／南宫羽／普罗米娅保留已核实的耀嘉音套装，南宫羽的静听嘉音按快支条件显示。',
      '挽昼／知更鸟／洛克茜和扳机两队的赤翼夜曲方案分别更新为 A+83、A+87。丽娜穿透方案可按战斗条件比较。',
      '寻宝布、扑击布加入固定配装的双场对照。对应阵容的邦布建议同时参考已验证的整队伤害、触发条件和星级。',
    ],
    english: {
      title: 'Lineup-specific discs and W-Engines, with better Bangboo suggestions',
      scope: 'Agent Builds, inventory fitting, and team ratings',
      changes: [
        'Select a trio in Agent Builds to see its discs and W-Engines and to fit it from your inventory. Reopening a save restores the selected build direction.',
        'Reviewed 29 previous build references and carried 28 forward in full. Astra Yao / Nangong Yu / Promeia retains Astra Yao’s verified set. Nangong Yu’s Shining Aria recommendation is shown with the Quick Assist condition.',
        'The Bloodwing Nocturne builds for Sunbringer / Robin with Roxy or Trigger are now A+ 83 and A+ 87. The Rina PEN build can be compared under different combat conditions.',
        'Exploreboo and Brawlerboo have two-scenario comparisons using fixed builds. Recommendations account for verified team damage, activation conditions and star level.',
      ],
    },
  },
  {
    id: '20261204-remielle-and-potential-ratings',
    date: '2026-12-04',
    title: '修正蕾米埃尔队伍评级，补齐两支满潜打法',
    scope: '队伍评级与手法',
    changes: [
      '按强化特殊技的实际能量消耗复算 116 条蕾米埃尔·丹相关玩法，并同步对应的输出手法。星见雅／爱芮／蕾米埃尔·丹默认打法更新为 A+86。',
      '星见雅／薇薇安／柚叶新增满潜默认打法 A77。伊芙琳／橘福福／莱特新增满潜默认打法 B+61。原打法与评级仍可查看。',
      '邦布建议补充梦游布 1 星、帕姆 5 星在挽昼／知更鸟不同替换队中的触发条件与双场对照结果。',
    ],
    english: {
      title: 'Corrected Remielle Dan ratings and added two fully unlocked rotations',
      scope: 'Team ratings and rotations',
      changes: [
        'Recomputed 116 Remielle Dan playstyles using the actual Energy cost of EX Special Attacks and updated their rotations. Hoshimi Miyabi / Aria / Remielle Dan now defaults to A+ 86.',
        'Hoshimi Miyabi / Vivian / Yuzuha adds a fully unlocked default at A 77. Evelyn / Ju Fufu / Lighter adds one at B+ 61. The original ratings and rotations remain available.',
        'Bangboo suggestions describe activation and two-scenario results for 1-star Sleepwalkerboo and 5-star Pom-Pom across Sunbringer / Robin variants.',
      ],
    },
  },
  {
    id: '20261204-lineup-builds-and-bangboo',
    date: '2026-12-04',
    title: '补齐挽昼替换队评级，按阵容查看配装',
    summary:
      '补齐挽昼与知更鸟的四支替换队评级。养成可按阵容切换驱动盘建议，邦布推荐会显示适配条件与技能参考。',
    sections: [
      {
        title: '队伍评级',
        changes: [
          '挽昼／知更鸟搭配扳机为 A+86、洛克茜为 A+82、丽娜为 A+81、珂蕾妲为 A76。四队均采用常规毕业配装，完成两场 180 秒结算。',
          '简／薇薇安／柚叶新增满潜打法，评级为 A74。可继续查看原先的打法与评级。',
        ],
      },
      {
        title: '代理人养成',
        changes: [
          '挽昼可在星之碑通用方案与知更鸟／丽娜队的穿透方案之间切换。洛克茜搭配挽昼／知更鸟时可查看赤翼夜曲方案。',
          '星之碑和赤翼夜曲的套装效果已同步到养成和仓库的驱动盘资料。',
          '修复养成列表首行选中描边被挡住的问题。',
          '恢复仍适用的技能养成顺序，补齐队伍属性面板的条件说明。',
        ],
      },
      {
        title: '邦布与账户',
        changes: [
          '补齐梦游布和「帕姆」的额外能力、受益代理人与技能倍率。资产中心可保存自己拥有的邦布星级。',
          '改善账户备份恢复。长名称可直接生成恢复副本，校验通过的待处理快读结果可在副本中继续核对导入。',
        ],
      },
    ],
    english: {
      title: 'Rated four Sunbringer variants and added lineup-specific builds',
      summary:
        'Added ratings for four Sunbringer / Robin variants. Switch disc recommendations by lineup, and see activation conditions and skill references for suggested Bangboo.',
      sections: [
        {
          title: 'Team ratings',
          changes: [
            'Sunbringer / Robin with Trigger is A+ 86, with Roxy A+ 82, with Rina A+ 81, and with Koleda A 76. All four use standard endgame builds and two 180-second scenarios.',
            'Added a fully unlocked playstyle for Jane Doe / Vivian / Yuzuha at A 74. The original playstyle and rating remain available.',
          ],
        },
        {
          title: 'Agent Builds',
          changes: [
            'Switch Sunbringer between the general Monument of the Star build and the PEN build with Robin and Rina. Roxy can view the Bloodwing Nocturne build with Sunbringer and Robin.',
            'Monument of the Star and Bloodwing Nocturne set effects are visible in Agent Builds and the disc catalog.',
            'Fixed a clipped selection outline in the first Agent Builds row.',
            'Restored applicable skill priorities and added conditions for team stats.',
          ],
        },
        {
          title: 'Bangboo and accounts',
          changes: [
            'Added Additional Abilities, eligible Agents and skill multipliers for Sleepwalkerboo and Pom-Pom. Save the stars of Bangboo you own in My Assets.',
            'Improved backup recovery. Long names can be used for recovery copies, and verified pending Quick Read results can be reviewed and imported from the copy.',
          ],
        },
      ],
    },
  },
  {
    id: '20261203-asset-quick-read-124',
    date: '2026-12-03',
    title: '资产快读 1.2.4 支持国服 3.4',
    scope: '扫描与导入',
    changes: [
      '资产快读更新至 1.2.4（Bridge 1.1.2），适配国服 3.4 协议，恢复扫描与导入页的实时一键读取与下载入口。',
      '支持读取国服 3.4 的新代理人、新驱动盘星之碑和赤翼夜曲，以及代理人等级、晋阶与装备归属。',
      '已安装 1.2.0 至 1.2.3 的用户可直接运行新安装器升级；未读到的潜能字段仍保留原值。',
    ],
    english: {
      title: 'Quick Read 1.2.4 supports the Chinese 3.4 client',
      scope: 'Scan & Import',
      changes: [
        'Quick Read 1.2.4 with Bridge 1.1.2 supports the Chinese 3.4 protocol and restores the live Quick Read action and download.',
        'Reads new Agents and the Monument of the Star and Bloodwing Nocturne sets, plus Agent levels, promotions and equipment assignments.',
        'Upgrade directly from 1.2.0 through 1.2.3. Existing Potential is kept if the read does not include it.',
      ],
    },
  },
  {
    id: '20261203-team-rating-astra-calibration',
    date: '2026-12-03',
    title: '3.4 队伍评级与手法校准',
    scope: '队伍配装',
    changes: [
      '潜能角色的新评级默认按满潜计算。橘福福搭配伊芙琳／耀嘉音为 B+65，搭配诺姆／琉音为 B56，搭配赛维里安／千夏为 A+87。',
      '输出手法补充耀嘉音终结后的两次支援转连携。伊芙琳接第一段，橘福福接第二段。',
      '星见雅／蕾米埃尔·丹／维琳娜按属性异常更新至 A+89。仪玄／琉音／卢西娅更新至 A+84。两队补充实算配装和输出手法。',
      '国服 3.4 资产快读适配完成前，扫描与导入页暂隐藏旧版实时读取与下载入口；已有快读文件导入与画面扫描 1.3.3 照常可用。',
    ],
    english: {
      title: 'Version 3.4 team rating and rotation updates',
      scope: 'Team Builds',
      changes: [
        'New ratings default to fully unlocked Potential for Agents who have it. Ju Fufu with Evelyn / Astra Yao rates B+ 65, with Norma / Dialyn B 56, and with Severian / Sunna A+ 87.',
        'Added Astra Yao’s two Assist-to-Chain handoffs after her Ultimate. Evelyn takes the first and Ju Fufu takes the second.',
        'Hoshimi Miyabi / Remielle Dan / Velina moves to A+ 89 in Anomaly. Yixuan / Dialyn / Lucia moves to A+ 84. Both show the builds and rotations used.',
        'While Quick Read was being adapted for the Chinese 3.4 client, the old live read and download were hidden. Existing Quick Read files and Screen Scan 1.3.3 still worked.',
      ],
    },
  },
  {
    id: '20261203-development-and-potential-34',
    date: '2026-12-03',
    title: '3.4 养成、锋御配队与满潜手法',
    summary: '复核全部 64 名已实装代理人的养成建议，并更新部分锋御队和满潜队的实算评级与手法。',
    sections: [
      {
        title: '代理人养成',
        changes: [
          '补齐挽昼的锐能面板、满锐暴条件和音擎、盘位备选。补回赛维里安、菲欧妮和蕾米埃尔·丹的毕业参考。',
          '橘福福、薇薇安采用国服当前技能优先级。已开放潜能的 13 名代理人都可按实际潜能查看养成建议。',
        ],
      },
      {
        title: '队伍配装',
        changes: [
          '挽昼／知更鸟／诺姆 S94，克拉蕾／知更鸟／洛克茜 S93，挽昼／知更鸟／橘福福 S92。挽昼与知更鸟搭配珂蕾妲、丽娜、扳机或洛克茜时可查看各自手法。',
          '同配装下，伊芙琳／橘福福／诺姆从潜能 0 的 B+62 到满潜 B+64，普罗米娅／薇薇安／柚叶从 A77 到 A+82。选择对应打法可查看实算条件与手法。',
        ],
      },
    ],
    english: {
      title: 'Version 3.4 build guidance, Stun teams, and Potential rotations',
      summary:
        'Reviewed build guidance for all 64 released Agents and updated calculated ratings and rotations for selected Stun and fully unlocked Potential teams.',
      sections: [
        {
          title: 'Agent Builds',
          changes: [
            'Added Sunbringer’s Sheer Force stats, conditions for maximum Sheer CRIT, and alternative W-Engines and disc slots. Restored endgame references for Severian, Phoenix and Remielle Dan.',
            'Ju Fufu and Vivian use the Chinese client’s current skill priorities. All 13 Agents with unlocked Potential have guidance for their actual Potential level.',
          ],
        },
        {
          title: 'Team Builds',
          changes: [
            'Sunbringer / Robin / Norma is S 94, Claret / Robin / Roxy S 93, and Sunbringer / Robin / Ju Fufu S 92. Sunbringer and Robin with Koleda, Rina, Trigger or Roxy show their own rotations.',
            'With unchanged builds, Evelyn / Ju Fufu / Norma goes from B+ 62 at Potential 0 to B+ 64 fully unlocked, and Promeia / Vivian / Yuzuha from A 77 to A+ 82. Select the playstyle to see the conditions and rotation.',
          ],
        },
      ],
    },
  },
  {
    id: '20261202-game-data-34-phase1',
    date: '2026-12-02',
    title: '更新 3.4 图鉴与养成',
    scope: '图鉴、养成与队伍配装',
    changes: [
      '挽昼、知更鸟及一期新装备、邦布已加入目录。养成页可查看新角色配装与队伍建议。',
      '队伍榜单按 3.4 的实际机制增量复核，更新叶瞬光与琉音的三人配队评级和顺序，并补充近期代理人的社区配队与替位。',
      '国服 3.4 的资产快读仍在适配，导入旧快读结果与画面扫描仍可使用。',
    ],
    english: {
      title: 'Updated the catalog and Agent Builds for 3.4',
      scope: 'Catalog, Agent Builds, and Team Builds',
      changes: [
        'Sunbringer, Robin and first-half equipment and Bangboo have joined the catalog. See the new Agents’ builds and team recommendations in Agent Builds.',
        'Reviewed 3.4 mechanical changes, updated Ye Shunguang and Dialyn trio ratings and ordering, and added community team suggestions and substitutions for recent Agents.',
        'Quick Read adaptation for the Chinese 3.4 client was in progress. Importing previous Quick Read results and Screen Scan remained available.',
      ],
    },
  },
  {
    id: '20261202-scanner-133',
    date: '2026-12-02',
    title: '画面扫描 1.3.3 支持两套新驱动盘',
    scope: '扫描与导入',
    changes: ['更新星之碑与赤翼夜曲的识别词典。可从 1.3.2 直接升级。'],
    english: {
      title: 'Screen Scan 1.3.3 recognizes two new Drive Disc sets',
      scope: 'Scan & Import',
      changes: [
        'Updated recognition for Monument of the Star and Bloodwing Nocturne. You can upgrade directly from 1.3.2.',
      ],
    },
  },
  {
    id: '20261202-box-team-families',
    date: '2026-12-02',
    title: '合并同核心队伍，修正队伍体系',
    scope: '队伍配装',
    changes: [
      '叶瞬光、琉音队的照、千夏和耀嘉音方案可在同一张卡里切换。每种搭配显示自己的评级。',
      '同分打法按队伍机制确定默认体系。星见雅、蕾米埃尔·丹、维琳娜编队归入属性异常。',
    ],
    english: {
      title: 'Grouped same-core teams and corrected damage archetypes',
      scope: 'Team Builds',
      changes: [
        'Switch between Zhao, Sunna and Astra Yao on the same Ye Shunguang and Dialyn team card. Each lineup shows its own rating.',
        'Tied playstyles are assigned to the archetype that fits their mechanics. Hoshimi Miyabi / Remielle Dan / Velina is listed under Anomaly.',
      ],
    },
  },
  ...releaseHistory,
] as const satisfies readonly ReleaseNote[]
