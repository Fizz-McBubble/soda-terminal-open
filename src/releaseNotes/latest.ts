import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261223-quick-read-130-global',
  date: '2026-12-23',
  title: '资产快读 1.3.0 上线，支持国服与国际服四区一键读取',
  scope: '资产快读 1.3.0（Bridge 1.1.4）、扫描与导入',
  changes: [
    '资产快读 1.3.0 现支持国服与国际服四区（美服、亚服、欧服、台港澳服）Windows 客户端一键读取。连接后按所填游戏目录本地识别版本，登录时按固定 3.4 协议自动核对对应区服，国际服不发额外网络请求。',
    '所有四个国际服区服账户均已接入资产快读工作台；若本机仍运行旧版资产快读（1.2.9 及更早），网页会自动提示更新工具，同时保留 ZOD 文件导入与画面扫描路径。',
    '修复暂存待导入结果对国际服四区快照的校验放行，确保读取、预览、确认导入与备份恢复全链路贯通。',
  ],
  english: {
    title: 'Asset Quick Read 1.3.0 adds live reading for all four global regions',
    scope: 'Asset Quick Read 1.3.0 (Bridge 1.1.4), Scan & Import',
    changes: [
      'Asset Quick Read 1.3.0 now supports live reading for both CN and all four Global Windows regions (America, Asia, Europe, and TW, HK, MO). The client edition is detected locally from your game folder and the exact region is verified automatically on login with zero extra network requests for Global.',
      'All four Global account regions now work directly in the Quick Read workbench. If an older Quick Read version (1.2.9 or earlier) is connected, the page prompts you to update while keeping ZOD JSON import and Screen Scan available.',
      'Aligned pending-result recovery checks for Global snapshots across read, preview, import confirmation, and local undo.',
    ],
  },
} as const satisfies ReleaseNote
