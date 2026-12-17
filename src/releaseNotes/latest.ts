import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261217-cnb-mirror-methodology-and-seo',
  date: '2026-12-17',
  title: '国内高速镜像直下、弱网碎块瘦身、评分口径说明与体验收口',
  scope: '安装包国内直下、弱网性能、帮助与口径说明、分享卡与中文 SEO',
  changes: [
    '补齐画面扫描 1.3.9 与资产快读 1.2.7 的 CNB 国内高速镜像并逐字节核验 SHA-256；下载区新增经校验的「国内镜像直下（CNB）」入口（弱网重试或超时时突出引导），同时合并 110 个前端小碎块以降低弱网建连压力。',
    '在「帮助与隐私」新增「评分与计算口径」说明专区，清晰拆解队伍参考评级、个人配装分与单盘留存候选各自的评估前提与本机离线边界。',
    '中文侧边栏补齐海外 Patreon 轻入口使双端赞助渠道一致；升级首页首访一句话定位，并为中文子路由补齐独立页面标题与搜索描述（根页保持逐字节不变）。',
    '强化分享卡片底部 SODA TERMINAL 品牌标识与复制直贴提示，已保存队伍删除成功提示改为 3.2 秒自动收口。',
  ],
  english: {
    title: 'Domestic CNB direct mirrors, chunk slimming, methodology guide and UX polish',
    scope: 'Installer mirrors, weak-network performance, Help methodology, share cards and SEO',
    changes: [
      'Published SHA-256-verified CNB domestic mirrors for Screen Scan 1.3.9 and Asset Quick Read 1.2.7 with direct mirror fallback links, and consolidated 110 small JS chunks to reduce weak-network request overhead.',
      'Added a Scoring & Methodology section to Help & Privacy explaining Team Reference Tiers, Personal Loadout Scores, Disc Retention candidates, and local-first boundaries.',
      'Aligned sidebar sponsor channels, clarified the first-visit home summary, and added per-route Chinese SEO titles and descriptions while keeping the root shell byte-identical.',
      'Highlighted the Soda Terminal brand badge on exported share cards with direct-paste copy feedback, and made saved-team delete notices auto-dismiss after 3.2 seconds.',
    ],
  },
} as const satisfies ReleaseNote
