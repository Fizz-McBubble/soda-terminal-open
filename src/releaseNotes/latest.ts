import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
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
    scope: 'UI craft, smoother loads, smart mirror fallback, Soda FM, team grouping and mobile polish',
    changes: [
      'Upgraded primary/secondary buttons with matte soda-can micro-grille and subtle fizz feedback; redesigned all 64 My Assets agent cards into display-window showcases with higher-contrast scrims, glass sheen and gentle breathing motion; added 6-segment signature-color Mindscape LED bars in Development and restored smooth scrolling and alignment in the right detail card.',
      'Switched the topbar section pill to GPU-only transitions for stutter-free route changes; trimmed idle preloads and deferred full background catalog sync to keep first clicks fast; sorted Ctrl+K agents by official release order and merged the verified CNB mirror fallback directly into the single installer download buttons.',
      'Lowered default Soda FM entry loudness to a comfortable ambient curve (48% perceptual slider) with a smooth 1.6s fade-in, added a persisted volume slider in the radio panel and fixed a first-visit gesture race on new devices.',
      'Grouped Lucia into the Sunbringer-Robin core and Nicole into the Severian-Dialyn core with zero score changes; pixel-aligned the Home and sidebar sponsor cards, optically centered the sidebar Guide micro-pills and synced mobile breakpoints across the drawer, topbar, radio panel and scanner actions.',
    ],
  },
} as const satisfies ReleaseNote
