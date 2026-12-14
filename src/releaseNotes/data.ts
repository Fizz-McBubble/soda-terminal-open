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
    id: '20261214-loadouts-warehouse',
    date: '2026-12-14',
    title: '大仓库分析更快了',
    scope: '驱动盘、队伍配装与弱网恢复',
    changes: [
      '分析驱动盘时复用同一张盘的词条判断。队伍首次演算少读一次仓库，出结果前仍会检查装备变化。',
      '修正部分队伍换人后沿用上一队邦布备选的问题。复核简和柏妮思的 9 种打法，调整 3 处评分，评级档位不变。',
      '克拉蕾、洛克茜、知更鸟的固定循环试算支持 5 种四号盘强化分配。实装符合参考配装时，会从闲置盘里找出两场都能提升的替换盘。',
      '首次打开时减少入口文件请求。网络较慢时，已准备好离线资源的页面会更早使用本地副本。',
    ],
    english: {
      title: 'Faster analysis for large inventories',
      scope: 'Drive Discs, Team Loadouts and slow connections',
      changes: [
        'Disc analysis reuses stat checks. The first team calculation skips one inventory read and still checks for equipment changes before showing results.',
        'Fixed stale Bangboo suggestions after swapping Agents. We reviewed nine Jane Doe and Burnice rotations and updated three scores. Tiers are unchanged.',
        'The Claret, Roxy and Robin fixed rotation now covers five Slot 4 roll distributions. With the reference build equipped, the comparison looks for an unequipped disc that improves both scenarios.',
        'First visits require fewer startup requests. On slow connections, pages with verified offline files switch to the cached copy sooner.',
      ],
    },
  },
  {
    id: '20261214-offline-indexes',
    date: '2026-12-14',
    title: '首次离线准备更轻了',
    scope: '离线使用与队伍配装',
    changes: [
      '首次准备离线资源时，先缓存日常查阅和常用配队需要的内容。完整榜单在需要时联网加载，缓存后可离线复用。',
      '克拉蕾、洛克茜、知更鸟的固定循环换盘试算，按感电剩余整秒结算乱流。整队 DPS 估算与换盘增量现在采用相同的显示精度。',
    ],
    english: {
      title: 'A smaller initial offline download',
      scope: 'Offline access and Team Loadouts',
      changes: [
        'Browsing and common teams are ready first. The full rankings load online when needed and stay available offline once cached.',
        'The Claret, Roxy and Robin disc comparison uses whole seconds of Shock left when Vortex triggers. Estimated team DPS now shows the same precision as the change in DPS.',
      ],
    },
  },
  {
    id: '20261214-share-portraits',
    date: '2026-12-14',
    title: '分享图会自动补齐头像',
    scope: '队伍配装与代理人养成',
    changes: [
      '切换邦布后可以直接打开分享图。头像还在加载时会先显示预览，加载完成后原图自动更新。',
      '网络较慢时可以先保存预览。离线缺图时会用名字的首字代替。',
      '英文配装卡缩短了部分主词条名称，方便看清属性和数值。',
    ],
    english: {
      title: 'Share cards now fill in missing portraits',
      scope: 'Team Loadouts and Agent builds',
      changes: [
        'Open a share card right after switching Bangboo. The preview updates as soon as the portraits are ready.',
        'On slow connections you can save the preview while you wait. Unavailable portraits use initials.',
        'Shorter main stat labels keep the damage type and value visible on English loadout cards.',
      ],
    },
  },
  {
    id: '20261214-team-selection-and-recovery',
    date: '2026-12-14',
    title: '队伍推荐、配装比较与账户恢复',
    summary: '推荐队伍会标出同阵容的已存方案。选好邦布进入配装，保存后可接着看刚才筛选的队伍。',
    sections: [
      {
        title: '配队与养成',
        changes: [
          '优先带入当前星级下可激活额外能力的邦布。手动选择和已保存方案中的邦布保持不变。',
          '格莉丝从潜能 1 起可由其他异常队友激活额外能力，珂蕾妲从潜能 1 起可由锋御队友激活。推荐仍按满潜计算，账户按记录的潜能判断。',
          '队伍推荐、我的配队、养成建议和六盘配装都能生成分享图。图片在本机生成，不含账户名和 UID。',
          '比较配装时合并相同提示，省去方案与自身的比较。保存和返回时减少重复演算。',
        ],
      },
      {
        title: '账户与电台',
        changes: [
          '恢复备份前看清新建或覆盖的目标。记录缺失时，可按提示定位到具体条目。',
          '进入网站时电台会尝试播放。若浏览器要求先操作，首次互动时再试。静音会保留，暂停后切页也不会自动播放。',
        ],
      },
    ],
    english: {
      title: 'Team picks, build comparisons and account recovery',
      summary:
        'See when a saved loadout matches your trio. Pick a Bangboo, save your build and return to the same filtered teams.',
      sections: [
        {
          title: 'Teams and builds',
          changes: [
            'Team picks favor a Bangboo whose Additional Ability can activate at its current star level. Manual choices and saved loadouts keep their Bangboo.',
            'At Potential 1 or higher, another Anomaly Agent can activate Grace’s Additional Ability and an Armorer can activate Koleda’s. Ratings assume full Potential. Account checks use recorded levels.',
            'Share a recommended team, your own lineup, an Agent guide or a six-disc build. Cards are created on your device and leave out your account name and UID.',
            'Build comparisons group repeated notes and skip comparing a build with itself. Saving and returning to the team list now take fewer calculations.',
          ],
        },
        {
          title: 'Accounts and Soda Radio',
          changes: [
            'Check whether a restore will create or replace an account. If a backup has a missing reference, the message points to the affected entry.',
            'Soda Radio tries to play on arrival. If your browser requires interaction, it tries again on your first action. Mute is remembered and changing pages keeps paused music paused.',
          ],
        },
      ],
    },
  },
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
  {
    id: '20261207-box-aggregation-rating-calibration',
    date: '2026-12-07',
    title: '合并同主输出搭配，优化多队规划，补齐挽昼阵容',
    scope: '队伍配装',
    changes: [
      '同一主输出、同体系的多套阵容可在同一卡片切换。各队保留独立评级、配装、打法和邦布建议。只有一名固定成员时，卡片会同时显示两名队友。切换后按所选三人阵容进入配装。',
      '多队规划支持优先保住最弱一队的评分，或优先提高总分。两种方式都按各队评级分求解，排名靠后的队伍同样可用来补足互不冲突的阵容。',
      '挽昼新增 14 支可比较的队伍，包含有知更鸟和无知更鸟的搭配。挽昼／赛维里安／克拉蕾顶配为 S+，星见雅、叶瞬光提升至 S，仪玄提升至 A+ 89。',
      '精简队伍配装、代理人养成与导入体验：打法要点直接展示全部步骤并移除多余标注，精简推荐说明与邦布标签；代理人养成「通用配装」与「配队建议」统一按 Soda 设计语言重构，移除进入养成页时的冗余过渡页、2 件套复读弹窗与内部来源术语；统一驱动盘与队伍配装入口命名，简化扫码/快读说明并在启动导入后自动收起对比表；资产页邦布保持纯图鉴预览。',
    ],
    english: {
      title:
        'Grouped same-DPS teams, improved multi-team planning, and expanded Sunbringer’s lineup',
      scope: 'Team Builds',
      changes: [
        'Lineups with the same main DPS and damage archetype can be switched on one card. Each keeps its own rating, build, rotation and Bangboo suggestions. When only one member is fixed, the card shows both teammates. Fitting uses the selected trio.',
        'Multi-team planning can prioritize the weakest team’s score or maximize total score. Both settings use team ratings and can include lower-ranked lineups to fill non-overlapping rosters.',
        'Added 14 comparable Sunbringer teams with and without Robin. A fully geared Sunbringer / Severian / Claret rates S+. Hoshimi Miyabi and Ye Shunguang rise to S, and Yixuan to A+ 89.',
        'Play Tips show the relevant steps in place, with shorter team and Bangboo labels. General builds and team recommendations use the same layout. Removed redundant build transitions and set popups, aligned disc and team labels, and collapsed the scan comparison after you begin importing. Bangboo in My Assets remain a catalog preview.',
      ],
    },
  },
  ...earlyDecemberReleases,
] as const satisfies readonly ReleaseNote[]
