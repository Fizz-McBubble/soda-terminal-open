import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261220-disc-marks-and-loadouts',
  date: '2026-12-20',
  title: '补标核对更稳，队伍配装少走一步',
  scope: '画面扫描 1.4.1、驱动盘与队伍配装',
  changes: [
    '画面扫描安装包缩小至约 128 MB。本地游戏和 Windows 云绝共用内置识别，云绝遇到画面延迟会多等一会儿。',
    '在本地客户端补标前会核对目标盘。已有标记和已装备盘会跳过，无法确认时停下并保留进度。请先更新画面扫描。',
    '从已保存的队伍直接重新搭配。符合条件的特殊配装会用同一仓库试配，手动选择优先。',
    '减少进站和编辑方案时的闪动，改善页面切换和小图标显示。',
  ],
  english: {
    title: 'More reliable Disc marking and faster loadout comparisons',
    scope: 'Screen Scan 1.4.1, Drive Discs and Team Loadouts',
    changes: [
      'The installer is now about 128 MB. Local and Windows cloud clients use the same on-device recognition engine. Cloud scans allow more time for delayed frames.',
      'Update Screen Scan to mark Discs on a local client. It checks each target, skips equipped or marked Discs, and saves progress if a match is uncertain.',
      'Rematch a saved team directly. Eligible alternate builds use the same inventory for comparison. Your manual selections take priority.',
      'Reduced flicker on entry and when editing plans. Page transitions and small icons are clearer.',
    ],
  },
} as const satisfies ReleaseNote
