import { earlyDecemberReleases } from './decemberEarly'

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
  ...earlyDecemberReleases,
] as const satisfies readonly ReleaseNote[]
