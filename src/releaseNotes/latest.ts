import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261227-appearance-loadout',
  date: '2026-12-27',
  title: '浅深色切换、快读自动核数和补标复核',
  scope: '外观、养成与配装、扫描与导入、盘库、备份',
  changes: [
    '首次打开时跟随系统外观。点太阳或月亮即可切换主题。手机在「我的资产」顶部切换，电脑版在导航栏的 Soda 标志旁切换。选择保存在本机，切换页面后仍然生效。',
    '队伍配装用同色标出当前队员和盘位。宽屏展示立绘和转动的唱片，窄屏配装和个人比较也有动态提示。全队 18 槽仍可切换，配装规则和评分不变。',
    '调整了代理人卡片的头像、图标和养成立绘布局。即将登场的代理人也能从养成目录查看预估材料。',
    '席德的打法提示会按队内其他强攻角色说明如何维持「围杀」。队内没有其他强攻时，改为提示钢能连招。松开强化特殊技时的炮击不会积攒钢能。',
    '扫描与快读都支持国服和国际服。画面扫描要求游戏为简体中文或英文，只更新 S 级驱动盘。',
    '资产快读自动核对总盘数和 S、A、B 各级数量。按属性匹配的旧扫描盘会标明是推断。请确认导入账户和变更。导入后可查看 A、B 级库存变化，配装和分析仍只用 S 级盘。',
    '快读暂存损坏时保留原记录，可重新读取或打开已导出的文件。同一账户在多个页面快读，较晚返回的旧结果不会覆盖新结果。',
    '全扫后回到仍打开的「驱动盘补标」，只保留原组中仍有效的勾选。扫描记录变化时会重新核对。确认后才将锁定和弃置合并提交一次。',
    '手机打开多账户保险库备份并保存一个本机副本后，仍可在「账户与备份」的「文件内账户」切换预览。离开查阅页后清空列表。',
  ],
  english: {
    title: 'Light and dark themes, automatic Disc counts and safer marking',
    scope: 'Appearance, Development, Team Loadouts, Scan & Import, Drive Discs and backups',
    changes: [
      'Soda starts with your system theme. Select the sun or moon at the top of My Assets on mobile or next to the Soda logo in the desktop navigation menu. Your choice stays on this device across pages.',
      'The active Agent and selected slot share a highlight. Wide screens show Agent art and a rotating record. Compact loadouts and individual comparisons also have motion cues. All 18 slots remain available. Loadout rules and scores are unchanged.',
      'Agent portraits, icons and Development artwork have more room. Open upcoming Agents in the Development directory to estimate materials.',
      'Seed’s rotation tips account for other Attack Agents on the squad. When Seed is the only one, the tips show her Steel Charge combo. The shot fired when you release her EX Special gives no Steel Charge.',
      'Screen Scan and Quick Read both support mainland China and global servers. Screen Scan requires Simplified Chinese or English in the game and only updates S-Rank Drive Discs.',
      'Quick Read checks the total Disc count and each rank automatically. Matches to earlier scans based on Disc stats are marked as inferred. Confirm the account and changes before importing. You can review A- and B-Rank changes afterward. Builds and analysis still use only S-Rank Discs.',
      'If a pending Quick Read result is damaged, the original stays on your device. Start a new read or open an exported file. An older read that finishes late in another tab can no longer overwrite a newer result for the same account.',
      'Return to the open Mark Drive Discs page after a full scan to keep eligible selections in each group. Changes to the scan trigger a fresh check. Lock and discard requests are sent together once you confirm.',
      'On mobile, save a local copy from a multi-account vault backup, then preview another account under Account & backup → Accounts in this file. Leaving the reader clears the list.',
    ],
  },
} as const satisfies ReleaseNote
