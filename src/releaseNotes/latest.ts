import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261216-intl-readiness-and-teams',
  date: '2026-12-16',
  title: '养成目标与配队建议统一，英文站全页补全',
  scope: '代理人养成、队伍配装与英文站体验',
  changes: [
    '64 名代理人的「达标 / 毕业」养成目标统一口径：纯参考或共用档位不再显示误导性进度条，并补齐挽昼 3 把推荐音擎的中英文使用说明。',
    '代理人养成的「配队建议」统一按实际开场与接力站位展示，补齐 3.4 新队伍的双语打法说明，桌面端三列卡片并区分已有组合与图鉴推荐。',
    '修复队伍配装推荐列表带展开按钮时的文字与换人按钮重叠问题，并收口多处窄屏与英文排版换行。',
    '英文站新增多路由直达与语言选择持久化（切页与刷新保留 ?lang=en），补全音擎适用条件、影画推荐、3.4 队伍条件及高可见度界面文案的英文翻译。',
  ],
  english: {
    title: 'Unified training targets, team advice and full English routes',
    scope: 'Agent Development, Team Loadouts and English site',
    changes: [
      'Unified Ready and Endgame training targets across all 64 Agents: reference-only and shared targets no longer show misleading progress bars, and Sunbringer’s three recommended W-Engines now include bilingual notes.',
      'Team Suggestions in Agent Development now follow verified opener and handoff order, add bilingual rotation tips for 3.4 teams, use a three-column desktop card layout and separate owned teams from catalog suggestions.',
      'Fixed overlapping team rating labels and variant buttons on recommended team rows, along with several narrow-screen and English layout wraps.',
      'English links (?lang=en) now work directly across major pages and persist through navigation and reloads, with full English coverage for W-Engine conditions, Mindscape notes, 3.4 team rules and UI labels.',
    ],
  },
} as const satisfies ReleaseNote
