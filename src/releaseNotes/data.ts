import { december14Releases } from './december14'
import { earlyDecemberReleases } from './decemberEarly'
import { latestRelease } from './latest'

type ReleaseNoteContent = {
  readonly title: string
} & (
  | { readonly scope: string; readonly changes: readonly string[] }
  | {
      readonly summary: string
      readonly sections: readonly { readonly title: string; readonly changes: readonly string[] }[]
    }
)

export type ReleaseNote = {
  readonly id: string
  readonly date: string
  readonly english: ReleaseNoteContent
} & ReleaseNoteContent

// Record player-visible changes at their public release date, newest first.
export const releases = [
  latestRelease,
  {
    id: '20261218-team-auto-best-panel-ux-and-zero-freeze',
    date: '2026-12-18',
    title: '队伍标准配装自动择优、菲欧妮/挽昼毕业面板补全、全站交互与切流防卡死',
    scope: '队伍自动择优、毕业面板补全、全站 UI/文案类级修复、零卡死更新与 CI 提速',
    changes: [
      '明确区分「本队标准配装」与「特殊玩法」：知更鸟·洛克茜·挽昼与知更鸟·挽昼·扳机（赤翼夜曲，无条件整队 +7.2% 且不改毕业面板）作为「本队标准」进队自动套用，缺盘时静默回退并提示；需要更换全套驱动盘与毕业条件的丽娜·知更鸟·挽昼（32 穿荆棘玫瑰 + 河豚电音，需丽娜一影加专武）、星见雅异常流、朱鸢一影站场、伊芙琳双支援站场、希希芙二影单核等统一归类为「特殊玩法」，默认不强行覆盖高词条常规套装，手动切换时保留原配装不闪白、缺盘温和提示不炸页。',
      '补全菲欧妮毕业面板展示（在异常掌控 255 机制门槛旁补齐 3.3 已验证的攻击力 2400–2600+ 与异常精通 330–420+，达标/毕业切换可正常区分），并让挽昼毕业面板按当前是否装备专武自动区分 128% / 148% 局外暴击率参考。',
      '全站类级 UI 与交互精修：为所有 F5 状态/提示卡片补齐统一内边距、间距与加载流光条；消除「我的资产」保存闪白、「队伍配装」切换方案/保存时的额外跳转与页头错位换行；修复仓库清理建议口径、驱动盘分析移动端溢出与搭配比较页响应式错位；统一中英文品牌副标题、扫描补扫名称、禁用按钮悬停提示与帮助页隐私口径。',
      '新增前端版本切流自动同步保护（捕获旧版资源分片失效并防循环单次平滑刷新），避免站点发版切换时已打开页面卡死；同时将公开仓 CI 扩展为 8 分片并行以缩短后续更新等待时间。',
    ],
    english: {
      title:
        'Auto team-standard loadouts, Phoenix/Sunbringer panels, site-wide UX & seamless updates',
      scope:
        'Auto team loadouts, graduation panels, class-level UI/i18n fixes & zero-freeze updates',
      changes: [
        'Distinguished Team Standard loadouts from opt-in Special Playstyles: Roxy–Robin–Sunbringer and Trigger–Robin–Sunbringer (Bloodwing Nocturne, +7.2% team gain without changing graduation targets) now auto-apply as Team Standard with graceful fallback; Sunbringer–Robin–Rina (32% PEN Thorned Rose + Puffer), Miyabi Anomaly, Zhu Yuan M1, Evelyn dual-support and Cissia M2 are labeled as opt-in Special Playstyles so they never override higher-substat standard builds automatically, and switching keeps the workspace mounted without blank flashes or dead-end errors.',
        'Completed Phoenix graduation targets by restoring her verified ATK (2400–2600+) and Anomaly Proficiency (330–420+) targets alongside the 255 Anomaly Mastery cap (enabling Ready vs Endgame switching), and made Sunbringer out-of-combat CRIT Rate reference switch between 128% (signature) and 148% (non-signature).',
        'Site-wide class-level UI & copy sweep: added unified F5 padding, spacing and loading shimmer to all status/empty cards; eliminated My Assets blank flash on save, Team Loadout switch/save jumps and wrapped headers; fixed Warehouse cleanup labels, narrow-viewport overflow and comparison mobile grid; localized remaining shell/team/scanner strings and added tooltips to disabled actions.',
        'Added bounded stale-chunk auto-sync protection on production cutovers so open tabs recover smoothly instead of stalling during deployments, and expanded public CI tests to 8 parallel shards.',
      ],
    },
  },
  {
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
  },
  {
    id: '20261217-recap-cmdk-and-tactile-craft',
    date: '2026-12-17',
    title: '导入增量复盘、Ctrl+K 全局速达、影画轨迹与全站交互微雕',
    scope: '导入增量复盘、全局速达、影画参考、离线自愈与全站质感升级',
    changes: [
      '资产快读与画面扫描导入完成后新增「本次导入增量复盘」轻卡片，基于本机前后快照自动汇总新增 S 盘、新晋 +15 满级 S 盘与代理人养成提升，并提供直达驱动盘仓库与队伍配装的快捷入口（不改写既有方案）。',
      '新增懒加载 Ctrl+K / ⌘K 全局命令面板（侧栏底部附可点击的「速达 Ctrl K」键帽入口），支持中英文名称与常用别称一键直达 64 位代理人与 6 大功能板块。',
      '升级代理人影画参考为 6 节点视觉进度轨迹与等宽投入顺序胶囊，并在「帮助与隐私」新增「刷新离线缓存」一键自愈按钮（仅清理旧版离线壳，零触碰本地账户数据）。',
      '全站落地按钮三层微光分级、精致滚动条与双环焦点、驱动盘副词条 +1/+2/+3/+4 金属色阶、64 人官方专属色卡片悬停边光、首页 3 层微视差、分享图弹窗 3D 倾角扫光预览、养成加载骨架条与电台硬件细节微雕。',
    ],
    english: {
      title: 'Import incremental recap, Ctrl+K quick jump, Mindscape track and UI craft',
      scope: 'Import recap, quick jump, Mindscape track, offline self-heal and tactile UI polish',
      changes: [
        'Added a local before/after Import Incremental Recap card after Quick Read and Screen Scan imports summarizing new S-Rank discs, newly +15 discs, and Agent progression upgrades with one-click jumps to Warehouse and Team Loadouts.',
        'Added a lazy-loaded Ctrl+K / ⌘K Global Command Palette with a clickable sidebar keycap trigger to jump directly to any of the 64 Agents or 6 sections by English/Chinese name or nickname.',
        'Upgraded Agent Mindscape references with a 6-node visual progression track and monospace investment pills, and added a one-click Offline Shell Refresh button in Help & Privacy (clears cached app shells only; local account data stays untouched).',
        'Refined tactile polish site-wide: 3-tier button lighting, slim accessible scrollbars and dual-ring focus, metallic substat roll tiers (+1/+2/+3/+4), 64-Agent signature-color card rims, 3-layer Home hero parallax, 3D tilt Share Card preview, shimmer loading skeletons and Soda FM hardware touches.',
      ],
    },
  },
  {
    id: '20261217-cnb-mirror-methodology-and-seo',
    date: '2026-12-17',
    title: '国内高速镜像直下、评分口径说明与中文子路由 SEO',
    scope: '安装包国内直下、帮助与口径说明、分享卡与中文 SEO',
    changes: [
      '补齐画面扫描 1.3.9 与资产快读 1.2.7 的 CNB 国内高速镜像并逐字节核验 SHA-256，下载区新增经校验的「国内镜像直下（CNB）」入口并在弱网时突出引导。',
      '在「帮助与隐私」新增「评分与计算口径」说明专区，清晰拆解队伍参考评级、个人配装分与单盘留存候选各自的评估前提与本机离线边界。',
      '中文侧边栏补齐海外 Patreon 轻入口使双端赞助渠道一致；升级首页首访一句话定位，并为中文子路由补齐独立页面标题与搜索描述（根页保持逐字节不变）。',
      '强化分享卡片底部 SODA TERMINAL 品牌标识与复制直贴提示，已保存队伍删除成功提示改为 3.2 秒自动收口。',
    ],
    english: {
      title: 'Domestic CNB direct mirrors, methodology guide and Chinese SEO',
      scope: 'Installer mirrors, Help methodology, share cards and SEO',
      changes: [
        'Published SHA-256-verified CNB domestic mirrors for Screen Scan 1.3.9 and Asset Quick Read 1.2.7 with direct mirror fallback links.',
        'Added a Scoring & Methodology section to Help & Privacy explaining Team Reference Tiers, Personal Loadout Scores, Disc Retention candidates, and local-first boundaries.',
        'Aligned sidebar sponsor channels, clarified the first-visit home summary, and added per-route Chinese SEO titles and descriptions while keeping the root shell byte-identical.',
        'Highlighted the Soda Terminal brand badge on exported share cards with direct-paste copy feedback, and made saved-team delete notices auto-dismiss after 3.2 seconds.',
      ],
    },
  },
  {
    id: '20261216-motion-perf-and-en-polish',
    date: '2026-12-16',
    title: '液态切页动效、精致分享卡片、提速与英文全链路收口',
    scope: '全局动效交互、分享图卡片、首屏性能、英文站与无障碍',
    changes: [
      '顶栏板块胶囊升级为液态弹性伸缩与方向感知滚筒过渡，桌面端电台定锚不动；同步为「达标/毕业」、我的资产页签、队伍视图及分享弹窗补齐平滑滑块指示器。',
      '全面升级分享卡片 UI 与信息细节：支持「浅色纸感 / 暗夜终端」双主题切换与全部 64 名代理人官方角色专属色（对齐游戏内角色主题色与 PS5 手柄灯色），配装卡新增生效 4+2 套装徽章与副词条 +1/+2/+3 强化命中标，配队卡直接展示每人音擎、时间线打法与 18 盘完整度进度条。',
      '大幅瘦身我的资产（备份按需加载）、驱动盘仓库与队伍配装详情页首屏代码；修复后台图鉴同步重复重建已加载图片的问题，合并视口观察器并启用首屏立绘预连接加速。',
      '修复英文对比页元素氛围失效、切语言重置筛选、我的资产切语言不刷新及中屏扫描按钮裁切，补全删除弹窗、仓库副词条强化、配装差异与团队提示等英文文案，并改进仓库单栏定位与焦点循环。',
    ],
    english: {
      title: 'Liquid motion, richer share cards, faster loads and English polish',
      scope: 'Motion & interaction, share cards, performance, English UX and a11y',
      changes: [
        'Upgraded the topbar section pill with liquid width morphing and directional text transitions while anchoring the desktop radio player in place; added sliding pill indicators across Ready/Endgame switches, My Assets tabs, Team Execution toggles and the Share dialog.',
        'Redesigned Share Cards with Light Editorial & Dark Terminal themes, official per-agent signature colors for all 64 Agents (matching in-game / PS5 DualSense accents), active 4pc/2pc set pills, +1/+2/+3 substat roll badges, per-agent W-Engine rows, timeline rotation steps and an 18-disc squad progress bar.',
        'Trimmed initial payloads across My Assets (lazy backup module), Drive Disc Warehouse and Team Loadout details; prevented background catalog sync from remounting painted images, consolidated viewport observers and added hero preconnect loading.',
        'Fixed English ambient element theming on comparison pages, preserved selections when switching languages, made My Assets react immediately to language toggles, fixed mid-width English Scanner button clipping and localized remaining dialogs, warehouse details and feedback.',
      ],
    },
  },
  {
    id: '20261216-chrome-speed-and-en-targets',
    date: '2026-12-16',
    title: '切页顶栏稳态与提速，全角色目标说明英文补全',
    scope: '顶栏与页面加载、音擎与对比口径、英文站体验',
    changes: [
      '切换板块时顶部导航与按钮保持原位不再重建，切页进度改为顶栏底沿细进度条，不再挤占当前板块标题。',
      '精简代理人养成、队伍配装、资产备份与扫描页的首屏代码并开启空闲预热，首次进入更轻快。',
      '统一 3.4 代理人音擎推荐与对比页当前等级口径，修复侧栏「说明」徽标选中态可见性及全屏加载样式。',
      '英文站切页持续保留 ?lang=en，补全全部 64 名代理人的养成目标条件与面板标签英文显示。',
    ],
    english: {
      title: 'Steady top bar, faster page switches and full English targets',
      scope: 'Navigation shell, performance, 3.4 gear alignment and English site',
      changes: [
        'The top bar and controls now stay mounted across section switches; route loading uses a subtle bottom progress track instead of crowding the current section pill.',
        'Trimmed initial page bundles across Agent Development, Team Loadouts, Asset Center and Scanner with idle route prewarming for faster first visits.',
        'Aligned 3.4 W-Engine recommendations and comparison level context, and fixed the active sidebar Guide badge contrast and loading shell styling.',
        'English mode (?lang=en) now persists across navigation and covers target-panel qualifiers and build conditions for all 64 Agents.',
      ],
    },
  },
  {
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
  },
  {
    id: '20261215-training-and-disc-marks',
    date: '2026-12-15',
    title: '养成看进度，驱动盘按需补标',
    scope: '代理人养成、队伍配装、驱动盘分析与导入工具',
    changes: [
      '养成可切换「达标」和「毕业」，查看还差哪些技能、面板和材料。影画赠送的技能等级不重复计费。',
      '知更鸟优先提升核心技和特殊技，后台协奏时可暂缓普攻和闪避。',
      '补齐 5 个备选玩法的开场、换人和爆发顺序。换到不同主输出时，站位和打法一起更新。',
      '驱动盘分析可按用途查看评分。导入后保持仓库不变，选好要锁定或弃置的盘，确认后用画面扫描补标。已有标记会跳过，不会拆解。',
      '扫描和资产页都能识别备份、扫描、快读和 ZOD 文件。站内切页时，工具下载会继续。',
      '画面扫描 1.3.9 改进翻行定位，资产快读 1.2.7 可读取锁定和弃置。首次安装可选盘，升级沿用原位置。',
    ],
    english: {
      title: 'Track training progress and mark Drive Discs',
      scope: 'Agent Development, Team Loadouts, Drive Disc Analysis and imports',
      changes: [
        'Switch between Ready and Endgame to check skills, stats and materials. Costs exclude free skill levels from Mindscapes.',
        'Prioritize Robin’s Core Skill and Special Attack. Basic Attack and Dodge can wait when she plays off-field.',
        'Five alternate playstyles now include openers, swaps and burst timing. Lineups and tips follow the selected damage dealer.',
        'Check Disc scores by use. Keep your inventory unchanged after import, select Discs to lock or discard and confirm in Screen Scan. Existing marks stay intact. No Discs are dismantled.',
        'Both import screens recognize backups, scans, Quick Read results and ZOD files. Tool downloads continue as you navigate the site.',
        'Screen Scan 1.3.9 improves row tracking. Asset Quick Read 1.2.7 reads lock and discard marks. Choose a drive on first install. Upgrades keep the current location.',
      ],
    },
  },
  ...december14Releases,
  {
    id: '20261212-native-feedback-languages',
    date: '2026-12-13',
    title: '汽水电台、双语工具与配队建议',
    summary: '首页先显示账户和下一步操作。切换资产分类时保留焦点，进入扫描页时不再闪过加载提示。',
    sections: [
      {
        title: '汽水电台与打法要点',
        changes: [
          '在顶栏点播放，拖动波形跳到想听的段落。点曲名打开歌单，切换页面时音乐继续播放。听过的完整曲目可从本机缓存复听。',
          '已评分玩法都能查看打法。优先显示核对过的轮转和攻略，其余根据开场、角色招式和输出体系给出接力建议。',
        ],
      },
      {
        title: '扫描与导入',
        changes: [
          '画面扫描 1.3.7 和资产快读 1.2.5 的安装、升级、卸载与诊断向导支持英文。修复画面扫描升级后卸载仍残留旧卸载程序的问题。画面扫描可识别简中和英文盘名与词条，其他语言请先切换游戏内文字。',
          '安装反馈显示下载阶段、重试时间和接收回执。两款工具的检查、校准和恢复提示跟随界面语言，导出的诊断字段保持原样。',
        ],
      },
      {
        title: '养成与配装',
        changes: [
          '大仓库打开配装时减少重复读取。挽昼、琉音、知更鸟队和柏妮思、莱特、露西队补入参考轮转，更新克拉蕾、莱卡恩、丽娜队的失衡时机。',
          '当版及沿用的打法要点可用英文阅读。修正克拉蕾、洛克茜、知更鸟的固定轮转，以及叶瞬光、橘福福、照队的虎啸暴击伤害说明。',
          '驱动盘分析可按清理顺序筛选。拆前可核对同类余量、成对好词条和容易认错的同词条盘。',
          '克拉蕾队满足对应配装和轮转条件时，可对照换盘前后的整队预估伤害。',
        ],
      },
      {
        title: '账户与纪念卡',
        changes: [
          '备份、恢复、导入撤销、养成目标、失效方案和往期更新支持中英文。',
          '中文导航栏可免费保存绳匠气泡卡，昵称可选。已签发的纪念卡保留原编号。',
        ],
      },
    ],
    english: {
      title: 'Soda Radio, bilingual tools and team tips',
      summary:
        'Home shows your account and next step first. Asset tabs keep keyboard focus, and brief account checks no longer flash a loading card in Scan & Import.',
      sections: [
        {
          title: 'Soda Radio and Play Tips',
          changes: [
            'Play original tracks in the header. Drag the waveform to seek or select the title for the playlist. Music keeps playing between pages. Fully cached tracks can play offline.',
            'Every rated play has tips. When a reviewed rotation or guide is unavailable, see suggestions based on your opener, Agent moves and damage type.',
          ],
        },
        {
          title: 'Scan & Import',
          changes: [
            'Screen Scan 1.3.7 and Asset Quick Read 1.2.5 support English setup, updates, removal and diagnostics. Uninstalling Screen Scan after an upgrade now removes the old uninstaller. For scanning, set in-game text to English or Simplified Chinese.',
            'Installation feedback shows the download stage, retry timing and receipt. Checks, calibration and recovery use your selected language. Exported diagnostic fields are unchanged.',
          ],
        },
        {
          title: 'Agent Builds & Team Loadouts',
          changes: [
            'Team Loadouts reads large inventories fewer times. Added rotations for Sunbringer, Dialyn and Robin and for Burnice, Lighter and Lucy. Updated Stun timing for Claret, Lycaon and Rina.',
            'Read current and carried-forward Play Tips in English. Corrected the Claret, Roxy and Robin rotation and the Tiger’s Roar CRIT DMG explanation for Ye Shunguang, Ju Fufu and Zhao.',
            'Review cleanup candidates by priority. Check useful stat pairs, look-alike discs and how many matching copies would remain.',
            'For the matching Claret team, loadout and rotation, compare estimated team damage before and after a Drive Disc swap.',
          ],
        },
        {
          title: 'Accounts & Keepsakes',
          changes: [
            'Backups, recovery, import undo, build targets, outdated plans and earlier changelogs are available in both languages.',
            'Issued keepsakes keep the same number across languages. The free Fizz Card in Chinese navigation has no serial number.',
          ],
        },
      ],
    },
  },
  {
    id: '20261211-locale-and-support-layout',
    date: '2026-12-11',
    title: '首页默认语言与赞助排版调整',
    scope: '语言、扫描与导入、项目赞助',
    changes: [
      '首次打开主网址时默认简体中文。手动切换语言后，刷新会保留选择。',
      '补齐英文快读指南、安装目录、故障排查和继续读取文案。国际服仍可通过 ZOD JSON 导入。',
      '调整首页和侧栏的赞助排版，Patreon 和国内支付入口更容易找到。',
    ],
    english: {
      title: 'Default language, Quick Read help, and support layout',
      scope: 'Language, Scan & Import, and sponsorship',
      changes: [
        'The site opens in Simplified Chinese on a first visit. Your language choice is remembered after you switch.',
        'Quick Read instructions, directory help, troubleshooting, and resume messages are now available in English. Global players can import ZOD JSON files.',
        'The home and sidebar support panels make Patreon and domestic payment options easier to find.',
      ],
    },
  },
  {
    id: '20261211-global-import-and-workspace',
    date: '2026-12-11',
    title: '国际服网页与导入、盘库和配装更新',
    scope: '扫描与导入、我的资产、代理人养成、队伍配装、项目赞助',
    changes: [
      '网页支持简体中文和英文。国际服可在扫描与导入页预览 ZOD 文件，确认后导入本机账户。',
      '备份导出后可继续切换资产页签。备份有损坏记录或账户冲突时，导入预检会指出原因。',
      '桌面宽屏盘库每行显示 12 张。配装选中样式统一，正常驱动盘图标去掉底纹，切换配装时减少重复加载。',
      '队伍站位随打法开场与所选玩法更新，补充七支挽昼队的参考轮转。技能培养建议可查看升到目标等级所需材料。',
      '可从现有赞助入口查看本区的支持方式与支持者通行证。',
    ],
    english: {
      title: 'Global web and import support, inventory and build updates',
      scope: 'Import, inventory, agent development, team builds and sponsorship',
      changes: [
        'Switch the site between English and Simplified Chinese. Global players can preview a ZOD file on the import page and confirm the import into a local account.',
        'Switch inventory tabs after exporting a backup. Import checks explain damaged records and account conflicts before you restore.',
        'Wide desktop inventories show 12 drive discs per row. Build selections are consistent, disc art is clearer, and switching builds avoids duplicate loading.',
        'Team slots follow the selected opening and playstyle. Seven more Sunbringer teams have reference rotations. Skill recommendations show the total materials needed for the target level.',
        'Open the existing support panel to view regional sponsorship options and Proxy Keepsake Cards.',
      ],
    },
  },
  {
    id: '20261210-development-route-workbench',
    date: '2026-12-10',
    title: '切换养成路线可继续搭配和保存',
    scope: '代理人养成、队伍配装与界面',
    changes: [
      '切换养成路线后仍可查看当前面板、推荐音擎和配队建议，也可按路线生成六盘、比较和保存。',
      '资产里的驱动盘会用头像标出当前装备角色，盘卡和详情都能看见。',
      '调整驱动盘卡片间距、页面切换和侧栏的帮助与隐私入口。',
    ],
    english: {
      title: 'Keep building and saving when you switch build routes',
      scope: 'Agent Builds, Team Builds, and interface',
      changes: [
        'The current stats, recommended W-Engines and team guidance stay visible when you switch routes. You can generate six discs for the selected route, compare builds and save.',
        'Drive Disc cards and details in My Assets show the portrait of the Agent who currently has the disc equipped.',
        'Adjusted disc card spacing, page transitions and the Help & Privacy link in the sidebar.',
      ],
    },
  },
  {
    id: '20261210-comparison-disc-owners',
    date: '2026-12-10',
    title: '方案比较显示驱动盘装备人',
    scope: '代理人养成、队伍配装与驱动盘说明',
    changes: [
      '比较配装时，盘卡显示当前装备人的头像。悬停或聚焦可查看姓名，其他养成方案的引用通过数量标记查看。',
      '补充法厄同之歌四件套的说明。异常精通和队友触发的以太增伤均持续 8 秒，各自刷新。',
      '挽昼、知更鸟、洛克茜队的邦布说明采用 180 秒战斗倒计时模拟，可查看梦游布、「帕姆」和扑击布在两场的表现。',
    ],
    english: {
      title: 'Build comparisons show who has each disc equipped',
      scope: 'Agent Builds, Team Builds, and Drive Disc guidance',
      changes: [
        'Disc cards show the current wearer. Hover or focus to see their name. A count badge shows references from other saved builds.',
        'Clarified the Phaethon’s Melody 4-pc bonus. Anomaly Proficiency and the Ether DMG bonus triggered by a teammate each last 8 seconds and refresh independently.',
        'The Bangboo guidance for Sunbringer, Robin and Roxy uses a 180-second combat countdown. Compare Sleepwalkerboo, Pom-Pom and Brawlerboo in both scenarios.',
      ],
    },
  },
  {
    id: '20261210-conditional-build-matching',
    date: '2026-12-10',
    title: '条件配装与仓库搭配对齐',
    scope: '代理人养成、队伍配装',
    changes: [
      '穿透等条件配装会按所选阵容和套装去搭配，六张驱动盘、比较与保存均沿该队伍方案。',
      '套装和适用条件更紧凑，条件配装音擎与当前音擎分开显示。',
    ],
    english: {
      title: 'Team-specific builds carry through to inventory fitting',
      scope: 'Agent Builds and Team Builds',
      changes: [
        'Builds with conditions, including PEN builds, use the selected lineup and sets for all six discs, comparisons and saved results.',
        'Set bonuses and their conditions take less space. The recommended W-Engine for the team is shown separately from the equipped one.',
      ],
    },
  },
  {
    id: '20261210-build-direction-layout',
    date: '2026-12-10',
    title: '配装方向切换和页面布局优化',
    scope: '代理人养成、队伍配装与驱动盘分析',
    changes: [
      '养成页可原位切换普适配装和有队伍条件的配装，同步查看套装、主词条和培养目标。',
      '配队建议更容易对照，驱动盘列表更紧凑，窄屏也能完整查看资料版本。',
    ],
    english: {
      title: 'Easier build switching and more compact pages',
      scope: 'Agent Builds, Team Builds, and Drive Disc Analysis',
      changes: [
        'Switch between general and team-specific builds in place. Disc sets, main stats and development targets update with the selected build.',
        'Team recommendations are easier to compare, disc lists are denser, and the game data version is readable on narrow screens.',
      ],
    },
  },
  {
    id: '20261209-workspace-loading',
    date: '2026-12-09',
    title: '页面加载和配装浏览优化',
    scope: '养成、配装与页面导航',
    changes: [
      '切换页面时保留当前内容，等待稍长会显示打开提示。页面打不开时可重新加载。',
      '选择代理人后提前准备养成工作台。技能和 4+2 套装图标可完整查看。',
    ],
    english: {
      title: 'Smoother page loading and build browsing',
      scope: 'Agent Builds, Team Builds, and navigation',
      changes: [
        'The current page remains visible while the next page loads. If the wait is longer, a loading indicator appears. You can retry when a page fails to open.',
        'The build workspace starts preparing after you select an Agent. Skill icons and both sets in a 4+2 build remain visible.',
      ],
    },
  },
  {
    id: '20261209-phaethons-melody',
    date: '2026-12-09',
    title: '法厄同之歌纳入配装比较',
    scope: '驱动盘与动作比较',
    changes: [
      '队伍施放强化特殊技后，穿戴法厄同之歌四件套的角色获得 45 点异常精通，持续 8 秒。由队友施放且触发条件满足时，穿戴者另获得 25% 以太伤害加成。',
    ],
    english: {
      title: 'Phaethon’s Melody in build comparisons',
      scope: 'Drive Discs and action comparisons',
      changes: [
        'After the squad uses an EX Special Attack, the Agent wearing 4-pc Phaethon’s Melody gains 45 Anomaly Proficiency for 8 seconds. If a teammate used the attack and the conditions are met, the wearer also gains 25% Ether DMG.',
      ],
    },
  },
  {
    id: '20261209-drive-disc-conditions',
    date: '2026-12-09',
    title: '星之碑和赤翼夜曲纳入配装比较',
    scope: '队伍配装与动作比较',
    changes: [
      '星之碑四件套只在穿戴者造成火属性锐化伤害时计入 20% 无视防御。',
      '赤翼夜曲由暴击率达到 50% 的击破角色施放强化特殊技或连携技后生效。全队锐化伤害提升 8%，持续 25 秒，重复触发刷新时间。',
    ],
    english: {
      title: 'Monument of the Star and Bloodwing Nocturne in build comparisons',
      scope: 'Team Builds and action comparisons',
      changes: [
        'Monument of the Star’s 4-pc bonus counts 20% DEF Ignore only when the wearer deals Fire Sheer DMG.',
        'Bloodwing Nocturne triggers when a Stun Agent with at least 50% CRIT Rate uses an EX Special Attack or Chain Attack. The squad gains 8% Sheer DMG for 25 seconds. Triggering it again refreshes the duration.',
      ],
    },
  },
  {
    id: '20261209-bangboo-build-guidance',
    date: '2026-12-09',
    title: '邦布推荐依据、个人配装与导入诊断',
    scope: '队伍配装、代理人养成与资产导入',
    changes: [
      '队伍配装的邦布建议标出依据。可区分当前队伍的模拟结果、类似阵容的参考结果和邦布单次招式伤害。',
      '挽昼和知更鸟补齐个人配装目标。试算页标出当前对比基线，赤翼夜曲的仓库留盘判断计入暴击率门槛。',
      '养成和代理人资产列表首行的选中框完整显示，窄屏下也能阅读画面扫描和资产快读的诊断信息。',
    ],
    english: {
      title: 'Bangboo evidence, personal builds, and import diagnostics',
      scope: 'Team Builds, Agent Builds, and asset imports',
      changes: [
        'Bangboo suggestions label the evidence so you can distinguish simulations for that exact team, results from similar teams, and damage from a single Bangboo action.',
        'Sunbringer and Robin have additional personal build targets. The comparison page identifies its baseline, and Bloodwing Nocturne disc retention accounts for its CRIT Rate threshold.',
        'The first row’s selection outline is fully visible in Agent Builds and My Assets. Screen Scan and Quick Read diagnostics are easier to read on narrow screens.',
      ],
    },
  },
  {
    id: '20261208-sigrid-specialized-builds',
    date: '2026-12-08',
    title: '六支替位队评级校准与专门玩法配装',
    scope: '队伍配装与代理人养成',
    changes: [
      '希格莉德／诺姆／柚叶按一影精一对照调整为 A+ 86，希格莉德／洛克茜／柚叶调整为 A 78。同投入两场均由千夏领跑，洛克茜队的耀嘉音也领先柚叶。',
      '新增四支柚叶替位队的同投入对照。佩洛伊斯／诺姆 A 74，朱鸢／诺姆 A 72，挽昼／诺姆 A+ 81，挽昼／琉音 A 72。打法要点同步显示各队影画和适用条件。',
      '朱鸢新增「一影站场配装」，伊芙琳新增「双支援站场配装」，希希芙新增「二影主输出配装」。养成页可查看音擎、驱动盘和培养目标，再带着所选方案进入队伍试配并保存。',
      '养成总览区分关键影画与可选提升，按当前影画提示下一目标。挽昼、知更鸟、菲欧妮、希格莉德、希希芙和蕾米埃尔·丹可展开查看带来源的影画与专武投入顺序。',
    ],
    english: {
      title: 'Six substitute teams recalibrated and new specialized builds',
      scope: 'Team Builds and Agent Builds',
      changes: [
        'With the same M1 and R1 support investment, Sigrid de la Sur / Norma / Yuzuha moves to A+ 86, and Sigrid de la Sur / Roxy / Yuzuha to A 78. Sunna leads both scenarios. Astra Yao also beats Yuzuha in the Roxy team.',
        'Added four matched Yuzuha comparisons. Pyrois / Norma is A 74, Zhu Yuan / Norma A 72, Sunbringer / Norma A+ 81, and Sunbringer / Dialyn A 72. Team Play Tips show the Mindscapes and conditions used.',
        'Zhu Yuan has an M1 on-field build, Evelyn an on-field build with two supports, and Cissia an M2 main DPS build. Review the recommended W-Engines, discs and targets, then try and save the selected build with the team.',
        'Agent overviews separate key Mindscapes from optional upgrades and suggest the next milestone from your current Mindscape. Source-backed Mindscape and signature W-Engine priorities are available for Sunbringer, Robin, Phoenix, Sigrid de la Sur, Cissia and Remielle Dan.',
      ],
    },
  },
  {
    id: '20261208-sunbringer-matched-ratings',
    date: '2026-12-08',
    title: '校准挽昼与赛维里安的四支替换队',
    scope: '队伍配装',
    changes: [
      '按一影精一辅助对照，丽娜穿透队评级调整为 A+ 86，柚叶队调整为 A+ 85。丽娜穿透队在高防御场领先更明显。可在所选队伍的打法要点查看配装、影画和操作条件。',
      '赛维里安的两支柚叶队按一影柚叶复算。琉音队调整为 S 92，诺姆队调整为 S 90，并同步打法要点。',
    ],
    english: {
      title: 'Four Sunbringer and Severian variants recalibrated',
      scope: 'Team Builds',
      changes: [
        'With matched M1 and R1 supports, Sunbringer’s Rina PEN team is A+ 86 and the Yuzuha team A+ 85. Rina leads by more against high DEF. See the builds, Mindscapes and execution conditions under the selected team’s Play Tips.',
        'Recomputed both Severian variations with M1 Yuzuha. The Dialyn team is S 92 and the Norma team S 90. Their Play Tips were updated.',
      ],
    },
  },
  {
    id: '20261208-cultivation-team-disc',
    date: '2026-12-08',
    title: '挽昼穿透配装、推荐队伍与驱动盘分析优化',
    scope: '代理人养成、队伍配装与驱动盘分析',
    changes: [
      '挽昼养成可展开「穿透配装」，查看知更鸟与丽娜队的驱动盘、音擎和培养目标，并进入对应队伍配装。挽昼与知更鸟图鉴补上关键影画，桌面养成将代理人信息移至立绘右上角。',
      '推荐列表用「展开 N 种」显示可切换阵容。补齐同核心替位，保留菲欧妮和星见雅作为主输出的独立打法。队伍总评级统一对齐，每种阵容仍显示自己的评级和配装。',
      '同一张驱动盘在仓库记录重复时，留存分析提示核对并暂停评分，已有保护标记继续生效。',
    ],
    english: {
      title: 'Sunbringer PEN builds, team recommendations, and disc analysis',
      scope: 'Agent Builds, Team Builds, and Drive Disc Analysis',
      changes: [
        'Expand Sunbringer’s PEN build to see the discs, W-Engines and targets for the Robin and Rina lineup, then open its team build. Sunbringer and Robin’s catalogs show key Mindscapes. On desktop, Agent information sits at the top right of the portrait.',
        'Cards show how many lineups you can expand and switch between. Same-core substitutions are grouped, with separate main DPS playstyles for Phoenix and Hoshimi Miyabi. Each lineup keeps its own rating and build.',
        'When an inventory contains duplicate records for the same disc, retention analysis pauses scoring and asks you to review the records. Existing protection marks remain in effect.',
      ],
    },
  },
  {
    id: '20261207-box-visibility-disc-analysis',
    date: '2026-12-07',
    title: '更容易浏览推荐队伍和驱动盘',
    scope: '队伍配装与驱动盘分析',
    changes: [
      '同核心搭配标出固定成员和可换第三位。推荐页显示实际队数、分组数及页码，仅共享主输出的队伍各自成卡。工具栏与滚动条留出间距。',
      '打法要点使用游戏中文技能名和段数。挽昼／知更鸟／洛克茜的赤翼夜曲攻略支持猩红渴望试配，可保存并重开。',
      '驱动盘分析的列表、主词条筛选及同类对比统一使用 S 级盘。切换号位时会清除该号位无法使用的旧筛选条件。',
    ],
    english: {
      title: 'Easier browsing for team recommendations and Drive Discs',
      scope: 'Team Builds and Drive Disc Analysis',
      changes: [
        'Same-core groups show fixed members and the interchangeable third slot. Recommendations show the actual team count, group count and page number. Teams that share only a main DPS have separate cards. The toolbar leaves room for the scrollbar.',
        'Play Tips show skill names and sequence counts. The Bloodwing Nocturne guide for Sunbringer / Robin / Roxy supports trying, saving and reopening a Crimson Thirst build.',
        'Disc lists, main-stat filters and comparisons use S-rank discs. Switching slots clears filters that do not apply to the new slot.',
      ],
    },
  },
  {
    id: '20261207-cultivation-narrow-layout',
    date: '2026-12-07',
    title: '修复养成页手机宽度下的属性溢出',
    scope: '代理人养成',
    changes: ['当前面板和培养目标适应窄屏，挽昼的长属性名称和配装参考数值可完整阅读。'],
    english: {
      title: 'Fixed stat overflow in Agent Builds on small screens',
      scope: 'Agent Builds',
      changes: [
        'Current stats and development targets fit narrow screens, including Sunbringer’s longer stat names and reference values.',
      ],
    },
  },
  {
    id: '20261207-development-box-potential',
    date: '2026-12-07',
    title: '养成页优化与队伍评级校准',
    scope: '代理人养成与队伍配装',
    changes: [
      '养成页优先展示通用配装与培养目标数值，适用条件可展开查看。独立玩法保留专属配装，配队建议展示前三支。展开建议时，桌面立绘随页面调整位置。',
      '指定阵容的评级实装和攻略配装可在队伍配装内选择，并带入仓库试配与方案保存。',
      '重排零号·安比／扳机／奥菲丝的追击轴，评级由 B 53 调整为 A 79。更新星见雅／莱卡恩／苍角的展旗交接，评级调整为 B+ 63。',
      '补齐 10 支满潜薇薇安队和 1 支满潜橘福福队的独立打法与双场评级。仪玄／琉音／满潜橘福福调整为 S 90。',
    ],
    english: {
      title: 'Agent Builds improvements and team rating calibration',
      scope: 'Agent Builds and Team Builds',
      changes: [
        'General builds and numeric development targets appear first. Expand the conditions as needed. Specialized playstyles keep their own builds. Team recommendations show the top three, and the desktop portrait moves with the expanded list.',
        'In Team Builds, select the gear used for the rating reference or the gear from a guide, then try it using your inventory and save the result.',
        'Reworked the Aftershock rotation for Soldier 0 - Anby / Trigger / Orphie & Magus, moving its rating from B 53 to A 79. Updated the flag handoff for Hoshimi Miyabi / Von Lycaon / Soukaku, now B+ 63.',
        'Added separate rotations and two-scenario ratings for 10 teams with fully unlocked Vivian Potential and one with fully unlocked Ju Fufu Potential. Yixuan / Dialyn / fully unlocked Ju Fufu is now S 90.',
      ],
    },
  },
  ...earlyDecemberReleases,
] as const satisfies readonly ReleaseNote[]
