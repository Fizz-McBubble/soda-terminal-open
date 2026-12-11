type ReleaseSection = {
  readonly title: string
  readonly changes: readonly string[]
}

type ReleaseNoteContent = {
  readonly title: string
} & (
  | { readonly scope: string; readonly changes: readonly string[] }
  | { readonly summary: string; readonly sections: readonly ReleaseSection[] }
)

export type ReleaseNote = {
  readonly id: string
  readonly date: string
  readonly english: ReleaseNoteContent
} & ReleaseNoteContent

// Use the release date and describe what players can now do. Keep older entries in order.
export const releases: readonly ReleaseNote[] = [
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
  {
    id: '20261130-import-tools',
    date: '2026-11-30',
    title: '更新画面扫描 1.3.2 与资产快读 1.2.3',
    scope: '扫描与导入',
    changes: [
      '画面扫描默认完整扫描。一次完整扫描实测约 125 张/分钟，实际速度可在本次结果中查看。',
      '已安装资产快读 1.2.0 至 1.2.2 的用户可以直接升级。',
      '宽屏下两个导入工作区等大并排，窄屏下上下排列。',
      '导入完成提示突出驱动盘数量，较长的账户名称也能完整查看。',
    ],
  },
  {
    id: '20261130-development-comparison',
    date: '2026-11-30',
    title: '加快仓库搭配，按同条件比较方案',
    scope: '代理人养成',
    changes: [
      '从仓库搭配等待缩短。方案按适用条件和功能目标分组，同组按对应指标排序。',
      '近似输出缺少适用条件时，选中方案可查看具体原因。',
      '当前技能改用图标，修正星见雅和伊芙琳的技能培养目标。',
    ],
  },
  {
    id: '20261129-box-first-screen',
    date: '2026-11-29',
    title: 'BOX 推荐更快出现，更新雨果队评级和手法',
    scope: '队伍配装',
    changes: [
      '首次打开队伍配装更快显示可组队伍，选中队伍后再读取详情和十八盘配装。',
      '琉音、雨果、诺姆队从第 269 名升到第 183 名，评分从 70 分升到 73 分（A 档）。',
      '该队手法补充雨果接连携的时机，以及喧响蓄满后终结技与强化特殊技的衔接。',
    ],
  },
  {
    id: '20261128-offline-preparation-priority',
    date: '2026-11-28',
    title: '加快弱网开仓，恢复保存时的队伍玩法',
    summary:
      '首次打开配装或仓库时会先准备当前页面；重开已保存的队伍时，可以继续按当时选定的玩法核对十八盘。',
    sections: [
      {
        title: '队伍配装',
        changes: [
          '同核心换人后再保存，重开会显示新阵容、对应玩法和十八张盘。旧方案未记载玩法时，保留原有配装记录。',
          '保存第一队后可排除已占用的成员和驱动盘，再组一队。删除方案后，即使推荐刷新失败也能看到删除结果。',
        ],
      },
      {
        title: '驱动盘分析',
        changes: [
          '大仓先显示已有盘面，再完成全仓分析。低分回能盘有明确用途时可直接查看保留理由。',
          '同一角色的多种用途可分别核对；资料不全的用途会标明待核对。替代盘在当前仓库缺失时会提示缺少几张。',
        ],
      },
      {
        title: '代理人养成',
        changes: [
          '后台读取失败时保留仍有效的面板和当前位置。',
          '克拉蕾的暴击率面板保留猩红渴望的专武参考。换下音擎后，旧配装的数值不会算进当前毕业目标。',
        ],
      },
      {
        title: '首页与离线资料',
        changes: [
          '优先显示首页分析结果，离线资料随后准备。',
          '首次资源加载超时可重试。已有代理人不足三名且尚未保存队伍时，首页会引导补录。',
        ],
      },
    ],
  },
  {
    id: '20261128-reviewed-disc-assignment',
    date: '2026-11-28',
    title: '赛维里安配装备选贯通养成、队伍和仓库',
    summary: '拂晓生花 4 件加呼啸沙龙 2 件已纳入赛维里安的套装推荐。',
    sections: [
      {
        title: '队伍配装',
        changes: [
          '搭配装备时，可用仓库里的实体盘比较这套备选。保存重开后，继续显示当时选定的驱动盘。',
        ],
      },
      {
        title: '驱动盘分析',
        changes: ['分析呼啸沙龙时，会考虑这套搭配的用途和当前条件。'],
      },
    ],
  },
  {
    id: '20261127-box-warehouse-first-open',
    date: '2026-11-27',
    title: '加快队伍推荐和全仓驱动盘分析',
    summary: '首次打开队伍配装时，推荐列表更快出现。',
    sections: [
      {
        title: '驱动盘分析',
        changes: ['大仓库全量分析等待缩短，仍可从单盘查看适用条件和关联方案。'],
      },
    ],
  },
  {
    id: '20261127-quick-read-verified-resume',
    date: '2026-11-27',
    title: '恢复上次快读结果，统一两种导入工具的操作区',
    summary: '点击「继续上次读取」，能够自动核对的旧结果会直接打开导入预检。',
    sections: [
      {
        title: '资产快读',
        changes: [
          '需要手动核对时，点「核对原文件」并选择同次读取导出的原始 JSON。重复盘和无法识别的资产会显示具体原因。',
          '导入后可在「导入记录」查看是否仍可撤销，也可在「我的资产」导出账户备份。',
        ],
      },
      {
        title: '扫描与导入',
        changes: [
          '画面扫描和资产快读统一了准备、结果和操作区的布局，结果与操作按钮都在各自的工具卡内。',
        ],
      },
    ],
  },
  {
    id: '20261127-box-rotation-and-workspace',
    date: '2026-11-27',
    title: '校准队伍评级与手法，更新邦布、养成搜索和仓库',
    summary: '3.3 下半队伍继续按统一毕业投入比较。队伍详情、养成与仓库同步采用本轮复核结果。',
    sections: [
      {
        title: '队伍配装与邦布',
        changes: [
          '校准直伤、异常、命破和追加等体系的毕业轮转。评分基于同一套十八盘和两场固定条件，换人后会显示对应打法的评分和手法。',
          '更新 A 档及以上的开场、交接、循环和爆发说明。三只邦布推荐按当前阵容重新生成，替换成员后随实际阵容切换。',
        ],
      },
      {
        title: '资产、养成与驱动盘',
        changes: [
          '资产、养成与 BOX 支持用常见别名和英文名搜索。星见雅在图鉴和养成显示烈霜，冰属性筛选仍能找到她。',
          '纠正烛光诡计的稀有度。仓库压缩计算结果的传输体积，保留逐盘建议与依据。',
        ],
      },
      {
        title: '阅读与导入',
        changes: [
          '调整工作区靛紫色、首页主图环形背景与日志按钮对比度，保留顶部波形位置。',
          '画面扫描继续默认完整扫描，准备区去掉重复卡片和旧版固定测速。资产快读把游戏目录、连接状态和一键读取排在同一卡片内。',
          '修复部分零级 A/B 驱动盘导致整批资产快读结果无法导入的问题。导入后可从我的资产导出完整账户备份。',
        ],
      },
    ],
  },
  {
    id: '20261125-box-workbench-guidance',
    date: '2026-11-25',
    title: '同核心换人移到推荐卡右侧，更新各工作台说明',
    scope: '队伍配装、资产、养成、驱动盘分析和扫描导入',
    changes: [
      '在推荐卡右侧直接换人，较多候选可在卡内展开。换人后同步查看对应评分、邦布、手法和搭配理由。',
      '推荐说明区分毕业评分、参考档位与账户实装，首次打开 BOX 和切回推荐榜的等待缩短。',
      '保存方案可回看三名成员和原来分配的十八张盘。局外属性目标达成度会标明各成员计入的属性、适用条件和未计入的目标。',
      '从侧栏切换资产、养成、配装和仓库时优先显示目标页，加载较慢时再提示。',
      '技能说明区分建议投入等级与升级顺序。赛维里安的毕业参考按追加能力和专武实际精炼显示对应条件。',
      '资产备份说明列明养成、驱动盘、鉴定和已保存方案。盘库说明补充同类盘、强化候选以及装备者和关联方案的查看方式。',
      '画面扫描完成后，存在识别或校验问题时会说明原因，仍可返回、导出或查看诊断。',
      '资产快读重开后恢复原导入范围，两种导入的说明列出各自支持的驱动盘等级和撤销条件。',
    ],
  },
  {
    id: '20261125-box-and-workspace-review',
    date: '2026-11-25',
    title: '更新挽昼主图，重整扫描与导入工作台',
    scope: '首页、扫描与导入、BOX、代理人养成和队伍配装',
    changes: [
      '首页换用挽昼透明主图并直接读取官源。通过侧栏切页时，顶栏波形保持在同一位置。',
      '画面扫描和资产快读采用新版工作台。目标账户、风险说明与导入入口独立成区，两套工具各自展示准备、连接、进度与结果。',
      '进入已准入队伍时直接读取三只邦布的参考建议，并按当前队友提示激活条件。',
      '窄窗下，三名成员的配装页签和面板标题可换行，养成卡片为角色与装备名称留出更多空间。',
    ],
  },
  {
    id: '20261125-catalog-image-loading',
    date: '2026-11-25',
    title: '优先显示当前页面的图鉴图片',
    scope: '我的资产、代理人养成、队伍配装和驱动盘分析',
    changes: [
      '进入页面时优先取回当前可见的代理人、音擎、邦布和盘套图片。每张图校验通过后立即显示，后台继续补齐常用图片和其余图鉴。',
      '重复打开网页直接使用已有的图片。资料更新时只补新增、变更或缺失的图片，已缓存的图片也可离线查看。',
    ],
  },
  {
    id: '20261124-reviewed-team-operations',
    date: '2026-11-24',
    title: '补充 A 档及以上队伍手法，优化 BOX 搜索与多队组合',
    scope: 'BOX、队伍手法与配装',
    changes: [
      '补充 223 种 A 档及以上打法的开场、交接、循环与爆发，覆盖不同打法的实际换人顺序、支援动作与核心招式。',
      'A、A+、S、S+ 合计 329 种打法均有完整说明，原有手法可继续查看。整榜共 354 种已准入打法有四段手法。',
      '搜索优先使用已准入队伍的数据。无匹配时直接给出结果，需要补充队伍时再加载完整索引。',
      '多队组队提前排除成员重复的组合，减少反复检查同一队的装备。评分、配装条件和保存重开沿用原规则。',
    ],
  },
  {
    id: '20261124-box-grades-and-workspace',
    date: '2026-11-24',
    title: '3.3 下半重整队伍推荐、养成配装与仓库',
    summary: '从队伍推荐进入毕业目标和十八盘配装，可直接回查账户原盘和关联方案。',
    sections: [
      {
        title: '队伍推荐',
        changes: [
          '统一校准 1,321 支准入队、1,986 种打法的毕业档位。相同阵容的不同打法各有评级和配装目标。',
          '移除「更多配队」。可从主推荐或角色搜索找队，手动组队、补位和旧方案入口继续可用。',
          '新增 96 条开场、交接、循环和爆发手法。',
        ],
      },
      {
        title: '养成与配装',
        changes: [
          '按账户投入和成型情况排列当前培养顺位。队伍详情可比较当前装备和毕业目标，分配十八张盘，再按保存时的阵容和说明重开。',
        ],
      },
      {
        title: '驱动盘分析',
        changes: [
          '配装盘卡可回查原盘与方案引用。仓库结合实装状态、保存方案和适用角色提供保留与强化建议。',
        ],
      },
      {
        title: '扫描与导入',
        changes: [
          '资产快读 1.2.1 支持国服 3.3，画面扫描 1.3.1 可继续恢复已保存的扫描结果和账户备份。',
          '两款工具优先从国内镜像下载，镜像不可用时会切换下载源。',
        ],
      },
    ],
  },
  {
    id: '20261123-version33-workspace-highlights',
    date: '2026-11-23',
    title: '3.3 下半｜从自己的 BOX 配队，配齐三人的十八盘',
    summary:
      '这版重新梳理了从看资产、定养成目标到选队配盘的流程。选好打法后，可以对照三人的毕业面板，保存方案，再回仓库核对每张盘的去向。',
    sections: [
      {
        title: 'BOX 配队 · 同一阵容按打法看评级',
        changes: [
          '默认推荐从 1,321 支准入队中匹配你已拥有的代理人。1,986 个已评分打法按各自的玩法给出参考评级，同一阵容可以有多种打法。',
          '星见雅的直伤和属性异常分别看失衡窗口、交接和配装目标。队伍详情展示已核准的首发、站位、快速支援、循环与爆发说明。',
          '每支准入队有 3 个邦布参考，可结合队友和激活条件选择。队伍强度与当前账号的培养顺位分别呈现，方便决定先练谁。',
        ],
      },
      {
        title: '队伍配装 · 一次分齐十八盘，换人后按新阵容配',
        changes: [
          '三个人一起分配驱动盘，同一张实体盘只用一次。逐人对照当前装备、候选配装和该打法的毕业目标，可以看到具体差在哪项属性、哪个盘位。',
          '同核心换人也会重新核对配装。在同一份实测仓库中，星见雅与蕾米埃尔·丹的异常队把维琳娜换成柳后，雅有 5 个盘位发生变化。',
          '保存时记录阵容、站位、十八盘和当时的配装说明。从总览重开会打开选中的方案，盘卡可回查仓库里的原盘。',
        ],
      },
      {
        title: '我的资产 · 实装和保存的方案都能查清',
        changes: [
          '在资产页核对代理人、当前音擎和驱动盘。编辑当前装备后，养成和配装会使用更新后的账户装备，已保存方案保留原记录。',
          '驱动盘库存可以查到这张盘当前给谁穿、被哪些方案引用。备份恢复后，角色、装备和方案继续对应同一张实体盘。',
          '补齐代理人、音擎、驱动盘和邦布图鉴，统一技能效果中的数值单位，并修正部分邦布的暴击成长数据。',
        ],
      },
      {
        title: '代理人养成 · 从当前六盘看到毕业差距',
        changes: [
          '打开角色先显示实装六盘，再读取完整养成建议。技能顺序、音擎、四件套加两件套和主副词条可以一起查看。',
          '个人培养目标和队伍里的打法目标分开。结合角色影画、潜能和所选打法查看毕业属性，换音擎或驱动盘时可对照面板差值。',
          '升阶材料、核心技和技能建议共用当前版本资料。缺少来源的目标继续显示未知，方便区分已确认的培养缺口。',
        ],
      },
      {
        title: '驱动盘分析 · 按用途判断留盘和强化',
        changes: [
          '结合当前穿戴、已保存方案以及套装和主词条需求，给出保留、替代、强化或清理候选。当前被使用或已明确保留的盘会显示对应理由。',
          '同类盘比较可分别看当前属性、继续强化的空间和适用队伍。点盘卡可回查关联方案，分析本身不会更改库存。',
          '推荐和分析使用已确认的 S 级驱动盘。已录入的 A、B 级及品质未知记录仍可在资产中查看。',
        ],
      },
      {
        title: '资料与导入 · 3.3 下半角色、音擎和现行工具',
        changes: [
          '赛维里安与禁罪囚笼已纳入图鉴、培养材料和配装参考，保留 3.3 上半的菲欧妮与涅槃初翎。',
          '画面扫描 1.2.3 与资产快读 1.2.0 均可从网站下载，已有读取结果和备份可以继续导入。快读 1.2.0 支持国服 3.2 的直接读取，国服 3.3 需要后续兼容版本。',
        ],
      },
      {
        title: '网页体验 · 主图更早出现，大仓更快看到推荐',
        changes: [
          '40 名代理人、2,079 张驱动盘的同仓复测中，BOX 在线预览从点击到首行由 25.09 秒降至 12.43 秒，正式站复测为 9.83 秒。',
          '首页主图在读取账户时提前显示。鼠标扫过或用 Tab 浏览侧栏时，页面继续响应，选定入口后再加载对应页面。',
          '切页时顶栏波形固定在同一位置，主紫渐变贯穿工作区。资产选中、养成切人、队伍选盘和仓库换盘都有短反馈。',
        ],
      },
    ],
  },
  {
    id: '20261122-version33-phase2-and-loadouts',
    date: '2026-11-22',
    scope: '3.3 下半资料、BOX、养成与队伍配装',
    title: '采用 3.3 下半资料，更新配队与配装',
    changes: [
      '加入赛维里安和音擎禁罪囚笼，同步代理人图鉴、培养材料、构筑资料与队伍参考。',
      'BOX 从本期 1,321 支准入队伍中优先匹配你能组出的阵容。手选、补位和重开旧方案时再读取相应资料。',
      'BOX 分析会复用已加载的版本资料。队伍建议出现后，再加载所显示的代理人和邦布图标。',
      '同一阵容的不同打法分别显示参考评级与配装目标。队伍详情可查看已核准的打法条件、站位和交接说明。',
      '每支本期核准队伍提供 3 个邦布参考。更换队员或确认其他邦布后，按新阵容核对配装。',
      '十八盘方案保存时记录当时的阵容、出场顺序、配装参数和说明。重开方案可查看保存时的说明，并从盘卡核对仓库中的原盘。',
      '代理人资产、养成和队伍配装共同读取当前装备。对照可查看换装前后的属性，以及该打法下的毕业差距。',
    ],
  },
  {
    id: '20261122-workspace-navigation-and-recovery',
    date: '2026-11-22',
    scope: '网页体验、驱动盘分析与工具下载',
    title: '调整工作区动效，完善仓库重开与下载',
    changes: [
      '顶栏波形固定在页眉下沿，切换页面时位置保持一致。主紫渐变从页眉延伸到侧栏和工作区外缘。',
      '队伍配装与驱动盘分析旁的「说明」缩为轻量文字入口，支持键盘和触屏。资产选中、养成切人、队伍选盘和仓库换盘都有短反馈。',
      '首次打开驱动盘分析时，先计算账户，再分析库存。账户资料未变时，同一会话内返回仓库可直接复用结果。',
      '安装工具入口继续提供资产快读 1.2.0 和画面扫描 1.2.3，修复快读下载清单无法正确读取的问题。',
      '资产快读 1.2.0 暂未支持国服 3.3 读取。已有读取结果可继续查看或导入，也可从备份恢复账户、驱动盘和方案。',
    ],
  },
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
  },
  {
    id: '20261018-development-resources-diagnostics',
    date: '2026-10-18',
    scope: '养成、资源面板与工具诊断',
    title: '完善养成目标与资源展示，细化工具诊断',
    changes: [
      '目录与养成工作台统一使用技能培养建议，区分确定目标、推荐下限和未知状态；补录未知技能时不再遮住其余已知缺口。',
      '资源面板按角色实际资源展示，区分初始值、自动累积和消耗；未确认的自动回复、获得效率和上限仍显示为未知。',
      '资源到账声明的格式会在保存、备份恢复和分析前统一检查，异常输入会明确拒绝，不会写入半成品方案。',
      '资产快读诊断区分健康探测、连接交换和原生错误阶段，并针对 1450 等有限错误给出明确恢复建议。',
    ],
  },
  {
    id: '20261017-parallel-installer-download',
    date: '2026-10-17',
    scope: '画面扫描与资产快读',
    title: '改善国内安装器下载速度',
    changes: [
      '画面扫描与资产快读安装器改为最多八路分段并行下载，改善部分国内网络下单连接速度很低的问题。',
      '下载中断后仍可继续已保存的连续分段；全部文件到齐并通过完整性校验后才请求保存。',
      '网站脚本、样式与图片使用长期缓存，二次访问不再逐项校验全部资源；站点图标和赞助码按需加载。',
      '导入记录入口改为与文件选择一致的按钮，不再使用独立下划线文字。',
      '扫描与导入两侧的连接、下载和诊断操作统一使用共享按钮规格。',
    ],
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
  },
  {
    id: '20261013-quick-read-protocol-archive',
    date: '2026-10-13',
    scope: '资产快读安装与诊断',
    title: '安装下载备用源与旧版升级修复',
    changes: [
      '资产快读 1.0.10 可从 1.0.9 直接升级。',
      '常用下载源不可用时，尝试同版本备用安装包，验证完整性后再安装。',
      '诊断页支持区分备用源的成功和失败，仍需玩家核对后主动发送；取消或下载失败保留已有版本和读取结果。',
    ],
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
  },
  {
    id: '20261012-asset-progression',
    date: '2026-10-12',
    scope: '资产快读、配队、仓库与加载体验',
    title: '解析、配装与加载体验修复',
    changes: [
      '修复未升级音擎的零级与零阶默认字段解析，读取、保存、面板计算与备份恢复采用一致规则。',
      '代理人或音擎的个别养成字段异常时保留原值，完整驱动盘仍可导入；身份或盘数据异常继续提示核对。',
      '补充当前目录全部音擎、代理人及 S 级盘套装、号位和主词条的转换检查。',
      '恢复读取前检查新保存方案的用盘引用；调整受影响方案后再恢复，避免留下缺盘方案。',
      '完善自动组合的可行性搜索，减少优先队伍占用成员后遗漏可用组合的情况。',
      '修复推荐配装误用当前音擎养成的问题；未观测的队友条件保留未知，不虚构加成。',
      '仓库品质判断区分已有词条、可揭示词条与评分标尺的条件，避免升级后条件提示无故消失。',
      '首页分析状态复用原提示位置，停止后可以重试；切换账户时不会混入另一账户的待导入数量。',
      '配队分析支持停止和重新开始，取消后的旧结果不会覆盖新推荐。',
      '仓库分析完成时保持列表位置与键盘焦点，减少详情切换的重复动效。',
      '恢复导入的失败原因在确认窗口内显示；异步内容出现时保留用户正在操作的焦点。',
      '统一养成、队伍与驱动盘页面的空状态排版，去掉重复说明，保留资料边界、完成焦点和同行的紧凑操作。',
      '资产快读各步骤的操作对齐正文与诊断区，完成、重试按钮不再偏移；两种采集方式的优势在原说明中突出显示。',
      '账户管理支持重命名，保存后即时更新名称，保留原账户与全部资产。',
      '为匿名反馈与资源请求补充适度限流，正常分析和导入不受影响。',
    ],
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
  },
  {
    id: '20261010-asset-beta',
    scope: '资产快读与网页',
    date: '2026-10-10',
    title: '资产快读测试与导入体验修复',
    changes: [
      '新增资产快读测试功能，可读取代理人养成与 S 级驱动盘，提供独立安装包。',
      '代理人等级、影画与技能随快读导入自动更新，之后仍可手动修改；导入前保留恢复副本。',
      '新建账户与准备工具直接展示，指南按需展开，补全游戏目录指引并修复焦点边框与页面滚动。',
      '更新日志同步近期改动，固定高度内滚动查看。',
    ],
  },
  {
    id: '20261009-scan-feedback',
    scope: '画面扫描与反馈',
    date: '2026-10-09',
    title: '扫描提速与问题反馈优化',
    changes: [
      '通过 3000 容量机械遍历与 2566 张实仓扫描验证，重复词条的不同驱动盘可正常录入。',
      '优化大仓库翻行扫描，减少重复等待。',
      '结果旁显示本次平均扫描速度。',
      '修复 A/B 品级边界误判和全屏窗口恢复后无法启动扫描的问题。',
      '补全停止位置、窗口状态和失败环节，便于排查扫描问题。',
      '反馈提交后保留编号，重试、复制和下载使用一致的诊断信息。',
    ],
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
  },
  {
    id: '20261008-scan-window',
    scope: '画面扫描与网页',
    date: '2026-10-08',
    title: '扫描稳定性与窗口适配',
    changes: [
      '修复大仓库回顶、连续同款驱动盘选择和翻行时的异常中断。',
      '适配 16:9 游戏窗口，1080p 与 1600×900 已完成 2040 张实扫，无需固定桌面位置。',
      '资产与驱动盘分析默认按扫描时的游戏顺序展示。',
      '补全扫描失败诊断，统一反馈编号；旧助手连接后提示新版本，下载文件名带版本号。',
    ],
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
  },
]
