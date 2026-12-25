import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261226-disc-preferences',
  date: '2026-12-26',
  title: '个人和队伍共用选盘条件',
  scope: '新手导览、养成、队伍、仓库与导入',
  changes: [
    '在养成或队伍配装中点「即将登场」，可提前算材料、试配整队，查看缺盘和借用情况。预载资料可能调整。电脑上点「保存预案」可留到实装后核对，不占用装备。',
    '首页优先加载当前操作需要的资料。资产和扫描页面会在你准备进入时加载。',
    '新手导览会按已有资料推荐下一步，可随时直达。扫描与导入页点「怎么选？」可逐项查看读取方式。资产和养成卡片用橙色 S、紫色 A 标识稀有度。',
    '手机上可以查看备份里的个人留盘和队伍选盘条件。查驱动盘时可输入 S、A 或 B，再选号位。切换分类保留筛选和列表位置。',
    '打开「选盘条件」可一次选好套装和 4、5、6 号位主词条。四件套之外可选多套两件套，满足其中一套即可。队伍可沿用个人留盘目标。',
    '国际服实时快读支持在确认前检查可同步移除的旧盘，导入国际服文件仍只合并。补标停止时会区分盘位不符与画面变化，无需删除账户。',
  ],
  english: {
    title: 'One set of Disc preferences for Agents and teams',
    scope: 'Quick tour, builds, teams, inventory and imports',
    changes: [
      'Open Upcoming in Agent Builds or Team Loadouts to plan materials and see which Discs a team needs to borrow or is missing. Preview data may change. Use Save plan on desktop to review it after release. Gear stays available.',
      'Home loads the resources you need first. My Assets and Scan & Import load as you approach those pages.',
      'Quick tour adapts to your inventory. Use “Which method?” in Scan & Import to explore your options. Orange S and purple A marks show rarity on asset and Agent cards.',
      'View saved Disc preferences on your phone. Search by rank and slot, then switch categories without losing your filters or place in the list.',
      'Choose sets and Slot 4–6 main stats together. A four-piece set can pair with any one of several selected two-piece sets. Teams can reuse a personal collection target.',
      'Review eligible removals before confirming a live Global Quick Read. Global files still merge only. Marking now distinguishes mismatched positions from a changed screen. Keep your account.',
    ],
  },
} as const satisfies ReleaseNote
