import type { ReleaseNote } from './data'
import { octoberReleases } from './october'

export const earlyNovemberReleases = [
  {
    id: "20261124-reviewed-team-operations",
    date: "2026-11-24",
    title: "补充 A 档及以上队伍手法，优化 BOX 搜索与多队组合",
    scope: "BOX、队伍手法与配装",
    changes: [
      "补充 223 种 A 档及以上打法的开场、交接、循环与爆发，覆盖不同打法的实际换人顺序、支援动作与核心招式。",
      "A、A+、S、S+ 合计 329 种打法均有完整说明，原有手法可继续查看。整榜共 354 种已准入打法有四段手法。",
      "搜索优先使用已准入队伍的数据。无匹配时直接给出结果，需要补充队伍时再加载完整索引。",
      "多队组队提前排除成员重复的组合，减少反复检查同一队的装备。评分、配装条件和保存重开沿用原规则。",
    ],
    english: {
      title: "Play tips for tier A and above, plus faster BOX search and multi-team planning",
      scope: "BOX, team rotations, and Team Builds",
      changes: [
        "Added opening, handoff, loop and burst guidance for 223 playstyles rated A or above, covering actual swap orders, Assists and key attacks.",
        "All 329 A, A+, S, and S+ setups have complete guidance, including the previously available notes. The rankings contain 354 reviewed setups with all four rotation sections.",
        "Search checks reviewed teams first and can show that nothing matches immediately. It loads the full index when additional teams are needed.",
        "Multi-team planning filters out lineups with overlapping Agents before checking equipment, avoiding repeat fitting checks. Ratings, fitting requirements, and reopening saved plans follow the existing rules."
      ]
    },
  },
  {
    id: '20261124-box-grades-and-workspace',
    date: '2026-11-24',
    title: '3.3 下半重整队伍推荐、养成配装与仓库',
    summary: '从队伍推荐进入毕业目标和十八盘配装，可直接回查账户原盘和关联方案。',
    sections: [
      {
        title: '队伍推荐',
        changes: [
          '统一校准 1,321 支准入队、1,986 种打法的毕业档位。相同阵容的不同打法各有评级和配装目标。',
          '移除「更多配队」。可从主推荐或角色搜索找队，手动组队、补位和旧方案入口继续可用。',
          '新增 96 条开场、交接、循环和爆发手法。',
        ],
      },
      {
        title: '养成与配装',
        changes: [
          '按账户投入和成型情况排列当前培养顺位。队伍详情可比较当前装备和毕业目标，分配十八张盘，再按保存时的阵容和说明重开。',
        ],
      },
      {
        title: '驱动盘分析',
        changes: [
          '配装盘卡可回查原盘与方案引用。仓库结合实装状态、保存方案和适用角色提供保留与强化建议。',
        ],
      },
      {
        title: '扫描与导入',
        changes: [
          '资产快读 1.2.1 支持国服 3.3，画面扫描 1.3.1 可继续恢复已保存的扫描结果和账户备份。',
          '两款工具优先从国内镜像下载，镜像不可用时会切换下载源。',
        ],
      },
    ],
    english: {
      title: 'Second-half 3.3 team recommendations, builds, and inventory updates',
      summary:
        'From team recommendations, open endgame targets or fit 18 discs, then find their original inventory entries and linked builds.',
      sections: [
        {
          title: 'Team recommendations',
          changes: [
            'Calibrated endgame tiers for 1,321 eligible teams and 1,986 playstyles. Different playstyles of the same lineup have separate ratings and targets.',
            'Removed the separate More Teams action. Find teams in the main recommendations or Agent search. Manual teams, filling slots and old saves remain available.',
            'Added 96 references for openers, handoffs, loops and bursts.',
          ],
        },
        {
          title: 'Agent Builds and Team Builds',
          changes: [
            'Development priorities use account investment and readiness. Team details compare current gear with endgame targets, assign 18 discs, and reopen with the saved lineup and notes.',
          ],
        },
        {
          title: 'Drive Disc Analysis',
          changes: [
            'Disc cards link to the original items and their saved build references. Retention and upgrade recommendations consider equipped gear, saved builds and applicable Agents.',
          ],
        },
        {
          title: 'Scan & Import',
          changes: [
            'Quick Read 1.2.1 supports the Chinese 3.3 client. Screen Scan 1.3.1 can still recover saved scan results and account backups.',
            'The two tools prefer the local mirror in China and switch download sources if it is unavailable.',
          ],
        },
      ],
    },
  },
  {
    id: '20261123-version33-workspace-highlights',
    date: '2026-11-23',
    title: '3.3 下半｜从自己的 BOX 配队，配齐三人的十八盘',
    summary:
      '这版重新梳理了从看资产、定养成目标到选队配盘的流程。选好打法后，可以对照三人的毕业面板，保存方案，再回仓库核对每张盘的去向。',
    sections: [
      {
        title: 'BOX 配队 · 同一阵容按打法看评级',
        changes: [
          '默认推荐从 1,321 支准入队中匹配你已拥有的代理人。1,986 个已评分打法按各自的玩法给出参考评级，同一阵容可以有多种打法。',
          '星见雅的直伤和属性异常分别看失衡窗口、交接和配装目标。队伍详情展示已核准的首发、站位、快速支援、循环与爆发说明。',
          '每支准入队有 3 个邦布参考，可结合队友和激活条件选择。队伍强度与当前账号的培养顺位分别呈现，方便决定先练谁。',
        ],
      },
      {
        title: '队伍配装 · 一次分齐十八盘，换人后按新阵容配',
        changes: [
          '三个人一起分配驱动盘，同一张实体盘只用一次。逐人对照当前装备、候选配装和该打法的毕业目标，可以看到具体差在哪项属性、哪个盘位。',
          '同核心换人也会重新核对配装。在同一份实测仓库中，星见雅与蕾米埃尔·丹的异常队把维琳娜换成柳后，雅有 5 个盘位发生变化。',
          '保存时记录阵容、站位、十八盘和当时的配装说明。从总览重开会打开选中的方案，盘卡可回查仓库里的原盘。',
        ],
      },
      {
        title: '我的资产 · 实装和保存的方案都能查清',
        changes: [
          '在资产页核对代理人、当前音擎和驱动盘。编辑当前装备后，养成和配装会使用更新后的账户装备，已保存方案保留原记录。',
          '驱动盘库存可以查到这张盘当前给谁穿、被哪些方案引用。备份恢复后，角色、装备和方案继续对应同一张实体盘。',
          '补齐代理人、音擎、驱动盘和邦布图鉴，统一技能效果中的数值单位，并修正部分邦布的暴击成长数据。',
        ],
      },
      {
        title: '代理人养成 · 从当前六盘看到毕业差距',
        changes: [
          '打开角色先显示实装六盘，再读取完整养成建议。技能顺序、音擎、四件套加两件套和主副词条可以一起查看。',
          '个人培养目标和队伍里的打法目标分开。结合角色影画、潜能和所选打法查看毕业属性，换音擎或驱动盘时可对照面板差值。',
          '升阶材料、核心技和技能建议共用当前版本资料。缺少来源的目标继续显示未知，方便区分已确认的培养缺口。',
        ],
      },
      {
        title: '驱动盘分析 · 按用途判断留盘和强化',
        changes: [
          '结合当前穿戴、已保存方案以及套装和主词条需求，给出保留、替代、强化或清理候选。当前被使用或已明确保留的盘会显示对应理由。',
          '同类盘比较可分别看当前属性、继续强化的空间和适用队伍。点盘卡可回查关联方案，分析本身不会更改库存。',
          '推荐和分析使用已确认的 S 级驱动盘。已录入的 A、B 级及品质未知记录仍可在资产中查看。',
        ],
      },
      {
        title: '资料与导入 · 3.3 下半角色、音擎和现行工具',
        changes: [
          '赛维里安与禁罪囚笼已纳入图鉴、培养材料和配装参考，保留 3.3 上半的菲欧妮与涅槃初翎。',
          '画面扫描 1.2.3 与资产快读 1.2.0 均可从网站下载，已有读取结果和备份可以继续导入。快读 1.2.0 支持国服 3.2 的直接读取，国服 3.3 需要后续兼容版本。',
        ],
      },
      {
        title: '网页体验 · 主图更早出现，大仓更快看到推荐',
        changes: [
          '40 名代理人、2,079 张驱动盘的同仓复测中，BOX 在线预览从点击到首行由 25.09 秒降至 12.43 秒，正式站复测为 9.83 秒。',
          '首页主图在读取账户时提前显示。鼠标扫过或用 Tab 浏览侧栏时，页面继续响应，选定入口后再加载对应页面。',
          '切页时顶栏波形固定在同一位置，主紫渐变贯穿工作区。资产选中、养成切人、队伍选盘和仓库换盘都有短反馈。',
        ],
      },
    ],
    english: {
      title: 'Version 3.3, second half — build from your BOX and fit all 18 discs',
      summary:
        'The update connects your inventory, development targets, team choices and fitting. Choose a playstyle, compare each of the three Agents against their endgame targets, save and check where each disc went.',
      sections: [
        {
          title: 'BOX teams and playstyle ratings',
          changes: [
            'Default recommendations match owned Agents against 1,321 eligible teams. Each of 1,986 rated playstyles has its own reference rating. A lineup can have more than one playstyle.',
            'Hoshimi Miyabi’s direct damage and Anomaly builds have separate Stun windows, handoffs and targets. Team details show reviewed opening members, slots, Quick Assists, loops and bursts.',
            'Every eligible team offers three Bangboo suggestions based on its members and activation conditions. Team strength and the account’s development priority are shown separately.',
          ],
        },
        {
          title: 'Team Builds for all 18 discs',
          changes: [
            'Assign all three Agents together. A physical disc is used only once. Compare equipped gear, candidates and endgame targets per Agent to see the exact stat and slot gaps.',
            'Fitting updates when you swap a same-core teammate. In the same tested inventory, replacing Velina with Tsukishiro Yanagi in the Hoshimi Miyabi / Remielle Dan Anomaly team changed five of Miyabi’s slots.',
            'Saving records the lineup, positions, 18 discs and build notes. The overview reopens the selected build, and disc cards link to the original inventory items.',
          ],
        },
        {
          title: 'My Assets and item references',
          changes: [
            'Review Agents, current W-Engines and discs. Editing equipped gear updates Agent Builds and Team Builds, while saved builds retain their original records.',
            'A disc shows its current wearer and the builds that reference it. Restoring a backup preserves references to the same physical disc.',
            'Expanded the Agent, W-Engine, Drive Disc and Bangboo catalogs, standardized skill effect units and corrected some Bangboo CRIT growth values.',
          ],
        },
        {
          title: 'Agent Builds and endgame gaps',
          changes: [
            'The six equipped discs appear first, then full development guidance loads. View skill priorities, W-Engines, 4+2 sets, and main and substats together.',
            'Personal targets and team-specific targets are separate. View endgame stats by Mindscape, Potential and playstyle, and compare stat changes after swapping a W-Engine or disc.',
            'Promotion materials, Core Skills and skill recommendations use the current data. Unsourced targets remain unknown so confirmed gaps stay clear.',
          ],
        },
        {
          title: 'Drive Disc Analysis by use case',
          changes: [
            'Keep, replace, upgrade or cleanup suggestions use equipped gear, saved builds, sets and main-stat needs. Discs in use or marked to keep show why.',
            'Compare similar discs by current stats, upgrade headroom and team fit. Open a disc to view linked builds. Analysis leaves inventory unchanged.',
            'Recommendations and analysis use confirmed S-rank discs. A, B and unknown ranks remain visible in My Assets.',
          ],
        },
        {
          title: 'Current data and import tools',
          changes: [
            'Severian and Cage of Confined Sin join the catalog, development materials and builds. Phoenix and First Plumage of Nirvana remain from the first half of 3.3.',
            'Screen Scan 1.2.3 and Quick Read 1.2.0 are available. Existing reads and backups still import. Quick Read 1.2.0 supports direct reads on the Chinese 3.2 client. Chinese 3.3 requires an updated tool.',
          ],
        },
        {
          title: 'Website responsiveness',
          changes: [
            'In the same test inventory of 40 Agents and 2,079 discs, BOX preview time from click to first row fell from 25.09 to 12.43 seconds, then measured 9.83 seconds on the live site.',
            'The Home illustration appears while the account loads. Hovering or tabbing through the sidebar stays responsive, and a destination loads when selected.',
            'The waveform stays fixed when switching pages. Selection feedback is brief in assets, Agent Builds, Team Builds and inventory.',
          ],
        },
      ],
    },
  },
  {
    id: '20261122-version33-phase2-and-loadouts',
    date: '2026-11-22',
    scope: '3.3 下半资料、BOX、养成与队伍配装',
    title: '采用 3.3 下半资料，更新配队与配装',
    changes: [
      '加入赛维里安和音擎禁罪囚笼，同步代理人图鉴、培养材料、构筑资料与队伍参考。',
      'BOX 从本期 1,321 支准入队伍中优先匹配你能组出的阵容。手选、补位和重开旧方案时再读取相应资料。',
      'BOX 分析会复用已加载的版本资料。队伍建议出现后，再加载所显示的代理人和邦布图标。',
      '同一阵容的不同打法分别显示参考评级与配装目标。队伍详情可查看已核准的打法条件、站位和交接说明。',
      '每支本期核准队伍提供 3 个邦布参考。更换队员或确认其他邦布后，按新阵容核对配装。',
      '十八盘方案保存时记录当时的阵容、出场顺序、配装参数和说明。重开方案可查看保存时的说明，并从盘卡核对仓库中的原盘。',
      '代理人资产、养成和队伍配装共同读取当前装备。对照可查看换装前后的属性，以及该打法下的毕业差距。',
    ],
    english: {
      title: 'Second-half 3.3 data, team recommendations, and builds',
      scope: 'Second-half 3.3 data, BOX, Agent Builds, and Team Builds',
      changes: [
        'Added Severian and Cage of Confined Sin to the catalog, development materials, builds and team references.',
        'BOX prioritizes teams you can form from 1,321 eligible lineups. Manual choices, filling slots and reopening old builds load the relevant data on demand.',
        'BOX analysis reuses loaded version data. Agent and Bangboo icons load after team suggestions appear.',
        'Different playstyles of the same lineup show their own reference ratings and targets. Team details include reviewed conditions, positions and handoffs.',
        'Each approved team has three Bangboo suggestions. Replacing an Agent or confirming another Bangboo rechecks the build for that lineup.',
        'Saved 18-disc builds retain their lineup, deployment order, parameters and notes. Reopen them to read the original notes and check the inventory items.',
        'My Assets, Agent Builds and Team Builds share the equipped gear. Compare stats before and after changing gear and see the endgame gaps for that playstyle.',
      ],
    },
  },
  {
    id: '20261122-workspace-navigation-and-recovery',
    date: '2026-11-22',
    scope: '网页体验、驱动盘分析与工具下载',
    title: '调整工作区动效，完善仓库重开与下载',
    changes: [
      '顶栏波形固定在页眉下沿，切换页面时位置保持一致。主紫渐变从页眉延伸到侧栏和工作区外缘。',
      '队伍配装与驱动盘分析旁的「说明」缩为轻量文字入口，支持键盘和触屏。资产选中、养成切人、队伍选盘和仓库换盘都有短反馈。',
      '首次打开驱动盘分析时，先计算账户，再分析库存。账户资料未变时，同一会话内返回仓库可直接复用结果。',
      '安装工具入口继续提供资产快读 1.2.0 和画面扫描 1.2.3，修复快读下载清单无法正确读取的问题。',
      '资产快读 1.2.0 暂未支持国服 3.3 读取。已有读取结果可继续查看或导入，也可从备份恢复账户、驱动盘和方案。',
    ],
    english: {
      title: 'Workspace motion, inventory reopening, and installer downloads',
      scope: 'Website, Drive Disc Analysis, and downloads',
      changes: [
        'The waveform remains at the bottom of the header when changing pages. The purple gradient extends from the header through the sidebar and workspace.',
        'Team Builds and Drive Disc Analysis use a lighter help link that works by keyboard and touch. Asset, Agent, disc and replacement selections give brief feedback.',
        'Drive Disc Analysis evaluates the account first, then its inventory. Returning within the same session reuses results if the account has not changed.',
        'The downloads remain Quick Read 1.2.0 and Screen Scan 1.2.3. Fixed an issue reading the Quick Read download manifest.',
        'Quick Read 1.2.0 did not yet support reading the Chinese 3.3 client. You could still open or import previous reads and restore accounts, discs and builds from a backup.',
      ],
    },
  },
  ...octoberReleases,
] as const satisfies readonly ReleaseNote[]
