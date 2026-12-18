import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261218-team-auto-best-panel-ux-and-zero-freeze',
  date: '2026-12-18',
  title: '队伍标准配装自动择优、菲欧妮/挽昼毕业面板补全、全站交互与切流防卡死',
  scope: '队伍自动择优、毕业面板补全、全站 UI/文案类级修复、零卡死更新与 CI 提速',
  changes: [
    '明确区分「本队标准配装」与「特殊玩法」：知更鸟·洛克茜·挽昼与知更鸟·挽昼·扳机（赤翼夜曲）作为本队标准配装进队自动套用；需要更换整套驱动盘与毕业条件的丽娜·知更鸟·挽昼（32 穿荆棘玫瑰 + 河豚电音）标注为「特殊玩法」并在满足仓盘时自动择优匹配，仓库缺盘时平滑回退常规星之碑配装并提示原因（不再弹出死胡同报错）；星见雅异常流、朱鸢一影站场、伊芙琳双支援站场、希希芙二影单核等同样归类为「特殊玩法」。',
    '补全菲欧妮毕业面板展示（在异常掌控 255 机制门槛旁补齐 3.3 已验证的攻击力 2400–2600+ 与异常精通 330–420+，达标/毕业切换可正常区分），并让挽昼毕业面板按当前是否装备专武自动区分 128% / 148% 局外暴击率参考。',
    '全站类级 UI 与交互精修：为所有 F5 状态/提示卡片补齐统一内边距、间距与加载流光条；消除「我的资产」保存闪白、「队伍配装」切换方案/保存时的额外跳转与页头错位换行；修复仓库清理建议口径、驱动盘分析移动端溢出与搭配比较页响应式错位；统一中英文品牌副标题、扫描补扫名称、禁用按钮悬停提示与帮助页隐私口径。',
    '新增前端版本切流自动同步保护（捕获旧版资源分片失效并防循环单次平滑刷新），避免站点发版切换时已打开页面卡死；同时将公开仓 CI 扩展为 8 分片并行以缩短后续更新等待时间。',
  ],
  english: {
    title: 'Auto team-standard loadouts, Phoenix/Sunbringer panels, site-wide UX & seamless updates',
    scope: 'Auto team loadouts, graduation panels, class-level UI/i18n fixes & zero-freeze updates',
    changes: [
      'Distinguished Team Standard loadouts from Special Playstyles (which change drive-disc sets and graduation targets): Roxy–Robin–Sunbringer and Trigger–Robin–Sunbringer (Bloodwing Nocturne) auto-apply as Team Standard; Sunbringer–Robin–Rina (32% PEN Thorned Rose + Puffer) is labeled as a Special Playstyle that auto-matches when your inventory has 6 qualifying discs and falls back smoothly otherwise; Miyabi Anomaly, Zhu Yuan M1, Evelyn dual-support and Cissia M2 remain opt-in Special Playstyles.',
      'Completed Phoenix graduation targets by restoring her verified ATK (2400–2600+) and Anomaly Proficiency (330–420+) targets alongside the 255 Anomaly Mastery cap (enabling Ready vs Endgame switching), and made Sunbringer out-of-combat CRIT Rate reference switch between 128% (signature) and 148% (non-signature).',
      'Site-wide class-level UI & copy sweep: added unified F5 padding, spacing and loading shimmer to all status/empty cards; eliminated My Assets blank flash on save, Team Loadout switch/save jumps and wrapped headers; fixed Warehouse cleanup labels, narrow-viewport overflow and comparison mobile grid; localized remaining shell/team/scanner strings and added tooltips to disabled actions.',
      'Added bounded stale-chunk auto-sync protection on production cutovers so open tabs recover smoothly instead of stalling during deployments, and expanded public CI tests to 8 parallel shards.',
    ],
  },
} as const satisfies ReleaseNote
