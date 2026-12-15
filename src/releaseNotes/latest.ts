import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261215-training-and-disc-marks',
  date: '2026-12-15',
  title: '养成看进度，驱动盘按需补标',
  scope: '代理人养成、队伍配装、驱动盘分析与导入工具',
  changes: [
    '养成可切换「达标」和「毕业」，查看还差哪些技能、面板和材料。影画赠送的技能等级不重复计费。',
    '知更鸟优先提升核心技和特殊技，后台协奏时可暂缓普攻和闪避。',
    '补齐 5 个备选玩法的开场、换人和爆发顺序。换到不同主输出时，站位和打法一起更新。',
    '驱动盘分析可按用途查看评分。导入后保持仓库不变，选好要锁定或弃置的盘，确认后用画面扫描补标。已有标记会跳过，不会拆解。',
    '扫描和资产页都能识别备份、扫描、快读和 ZOD 文件。站内切页时，工具下载会继续。',
    '画面扫描 1.3.9 改进翻行定位，资产快读 1.2.7 可读取锁定和弃置。首次安装可选盘，升级沿用原位置。',
  ],
  english: {
    title: 'Track training progress and mark Drive Discs',
    scope: 'Agent Development, Team Loadouts, Drive Disc Analysis and imports',
    changes: [
      'Switch between Ready and Endgame to check skills, stats and materials. Costs exclude free skill levels from Mindscapes.',
      'Prioritize Robin’s Core Skill and Special Attack. Basic Attack and Dodge can wait when she plays off-field.',
      'Five alternate playstyles now include openers, swaps and burst timing. Lineups and tips follow the selected damage dealer.',
      'Check Disc scores by use. Keep your inventory unchanged after import, select Discs to lock or discard and confirm in Screen Scan. Existing marks stay intact. No Discs are dismantled.',
      'Both import screens recognize backups, scans, Quick Read results and ZOD files. Tool downloads continue as you navigate the site.',
      'Screen Scan 1.3.9 improves row tracking. Asset Quick Read 1.2.7 reads lock and discard marks. Choose a drive on first install. Upgrades keep the current location.',
    ],
  },
} as const satisfies ReleaseNote
