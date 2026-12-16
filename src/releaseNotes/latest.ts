import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261216-chrome-speed-and-en-targets',
  date: '2026-12-16',
  title: '切页顶栏稳态与提速，全角色目标说明英文补全',
  scope: '顶栏与页面加载、音擎与对比口径、英文站体验',
  changes: [
    '切换板块时顶部导航与按钮保持原位不再重建，切页进度改为顶栏底沿细进度条，不再挤占当前板块标题。',
    '精简代理人养成、队伍配装、资产备份与扫描页的首屏代码并开启空闲预热，首次进入更轻快。',
    '统一 3.4 代理人音擎推荐与对比页当前等级口径，修复侧栏「说明」徽标选中态可见性及全屏加载样式。',
    '英文站切页持续保留 ?lang=en，补全全部 64 名代理人的养成目标条件与面板标签英文显示。',
  ],
  english: {
    title: 'Steady top bar, faster page switches and full English targets',
    scope: 'Navigation shell, performance, 3.4 gear alignment and English site',
    changes: [
      'The top bar and controls now stay mounted across section switches; route loading uses a subtle bottom progress track instead of crowding the current section pill.',
      'Trimmed initial page bundles across Agent Development, Team Loadouts, Asset Center and Scanner with idle route prewarming for faster first visits.',
      'Aligned 3.4 W-Engine recommendations and comparison level context, and fixed the active sidebar Guide badge contrast and loading shell styling.',
      'English mode (?lang=en) now persists across navigation and covers target-panel qualifiers and build conditions for all 64 Agents.',
    ],
  },
} as const satisfies ReleaseNote
