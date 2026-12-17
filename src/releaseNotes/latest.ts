import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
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
} as const satisfies ReleaseNote
