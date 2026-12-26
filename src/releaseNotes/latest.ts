import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261227-import-checks',
  date: '2026-12-27',
  title: '快读保留原养成，英文扫描导入更稳',
  scope: '扫描与导入、备份、首页和队伍配装',
  changes: [
    '快读结果中，若代理人的等级与突破阶段不匹配，这两项会保留原记录。其余有效资料和驱动盘仍可导入。',
    '修复部分英文属性含特殊空格时整批扫描文件无法导入的问题。画面扫描只更新 S 盘，已有的 A、B 盘会保留。',
    '连接快读工具时可以取消。点「怎么选？」可定位到下一步，导览不会自动开始读取。',
    '首页稍后再加载图鉴图片，需要时可手动开始。较大的备份会在后台读取，方便继续操作。',
    '部分队伍的手法说明补充了主输出回场后的动作。队伍评分与排序不变。',
  ],
  english: {
    title: 'Safer Quick Read updates and more reliable English scans',
    scope: 'Scan & Import, backups, Home and Team Loadouts',
    changes: [
      'When an Agent’s level and promotion stage conflict, Quick Read keeps both saved values. Other valid data and Drive Discs can still be imported.',
      'Fixed an issue where special spaces in English stat names could prevent an entire scan from importing. Screen Scan updates S-Rank Discs and keeps your existing A- and B-Rank Discs.',
      'You can cancel a Quick Read connection attempt. “Which method?” now highlights the next step without starting a read.',
      'Home waits before loading catalog images. You can start loading them manually. Large backups are read in the background so the page stays responsive.',
      'Some team rotations now specify what to do when the main damage dealer returns to the field. Team scores and rankings are unchanged.',
    ],
  },
} as const satisfies ReleaseNote
