import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261223-order-scan148',
  date: '2026-12-23',
  title: '补标核对盘序，自选套装联动养成与配装',
  scope: '画面扫描 1.4.8、驱动盘分析、扫描与导入、养成与配装',
  changes: [
    '补标会等待详情画面稳定，再核对所选位置。位置不符时停止，返回清单仍保留勾选和浏览位置。',
    '快读刷新时，整批 S 级盘和装备情况一致可沿用实扫顺序。推算位置会单独提示，核对进度与实际加标数量分开显示。',
    '自选套装偏好会用于队伍配装和留盘判断。养成建议会先看仓库里有哪些盘值得换上。',
    '可导入国际服四区的兼容快读结果文件。ZOD 导入会保留文件未提供的养成资料。',
  ],
  english: {
    title: 'Marking checks disc positions and builds respect your set choices',
    scope: 'Screen Scan 1.4.8, Drive Disc Analysis, Import, Development and Loadouts',
    changes: [
      'Marking waits for details to settle and stops on a position mismatch. Returning to the list keeps your selections and scroll position.',
      'Quick Read reuses scan order when all S-Rank discs and equipment states match. Estimated positions are labeled. Checked discs and applied marks are counted separately.',
      'Custom sets guide team loadouts and which discs to keep. Development checks for upgrades you already own.',
      'Import compatible Quick Read files from all four global regions. ZOD imports preserve development data omitted from the file.',
    ],
  },
} as const satisfies ReleaseNote
