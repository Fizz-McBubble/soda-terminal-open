import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261220-scanner143-disc-priorities',
  date: '2026-12-20',
  title: '扫描翻行更稳，配装跟随实际面板',
  scope: '画面扫描 1.4.3、资产导入与驱动盘配装',
  changes: [
    '更新画面扫描到 1.4.3，改善仓库回顶和首次翻行判断。若停在第 27 张，可从诊断查看原因和重试方法。',
    '本地客户端的补标支持更多 16∶9 画面尺寸。位置不确定时会停止，收到进度后可返回核对已选盘。云游戏仅支持扫描。',
    '快读短暂断连时会再查一次进度。导入前提示可能的装备冲突。',
    '挽昼可选炎狱重金属两件套，搭配会考虑换套后的暴击率。三名异常代理人组队时，蕾米埃尔初始攻击达到 4,000 后优先补异常精通。',
    '同一仓库比较特殊配装时保留手动选择，减少不同方案重复占用驱动盘。',
  ],
  english: {
    title: 'Smoother scanning and builds that reflect your stats',
    scope: 'Screen Scan 1.4.3, imports and Drive Disc builds',
    changes: [
      'Update Screen Scan to 1.4.3 for better detection of the top row and the first scroll. If scanning stops at Disc 27, open Diagnostics for retry steps.',
      'Disc marking supports more 16:9 sizes on the local client. It stops when a position is uncertain. Review your selection after a progress report. Cloud play supports scanning only.',
      'Quick Read checks progress again after a brief disconnect. Review equipment conflicts before importing.',
      'Sunbringer can use two pieces of Inferno Metal. Builds account for CRIT Rate after a swap. In a team of three Anomaly Agents, Remielle prioritizes Anomaly Proficiency after reaching 4,000 initial ATK.',
      'Compare alternate builds in the same inventory while keeping manual choices and reducing Disc conflicts across plans.',
    ],
  },
} as const satisfies ReleaseNote
