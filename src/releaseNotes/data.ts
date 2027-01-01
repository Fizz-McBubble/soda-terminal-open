import { december31Releases } from "./december31";
import { december28Releases } from "./december28";
import { december17To21Releases } from "./december17";
import { december14Releases } from "./december14";
import { earlyDecemberReleases } from "./decemberEarly";
import { latestRelease } from "./latest";

type ReleaseNoteContent = {
  readonly title: string;
} & (
  | { readonly scope: string; readonly changes: readonly string[] }
  | {
      readonly summary: string;
      readonly sections: readonly {
        readonly title: string;
        readonly changes: readonly string[];
      }[];
    }
);

export type ReleaseNote = {
  readonly id: string;
  readonly date: string;
  readonly english: ReleaseNoteContent;
} & ReleaseNoteContent;

// Record player-visible changes at their public release date, newest first.
export const releases = [
  latestRelease,
  {
    id: '20270101-build-conditions',
    date: '2027-01-01',
    title: '配装比较更省心了',
    summary: '养成和配装时自动套用比较条件，卡芙卡新增三支队伍的打法与评级。',
    sections: [
      {
        title: '养成与配装',
        changes: [
          '叶瞬光的强化招式默认按帷幕内的易伤上限比较，上限随影画变化。也可以改成帷幕外，或手动填写易伤。',
          '钢铁肉垫和涅槃初翎默认按常规命中比较。需要比较背后命中或火伤增益时，可在「适用条件」里调整。',
        ],
      },
      {
        title: '卡芙卡配队',
        changes: [
          '新增浮波柚叶搭配柏妮思或月城柳、南宫羽搭配薇薇安的三套打法。可查看出场顺序、配装和评级，柏妮思按潜能激发 6 阶比较。',
        ],
      },
    ],
    english: {
      title: 'Easier build comparisons',
      summary:
        'Build comparisons now apply default conditions. Three more Kafka teams have rotations and ratings.',
      sections: [
        {
          title: 'Agent builds',
          changes: [
            'Ye Shunguang’s enhanced attacks use the Veil Vulnerability cap for her Mindscape. You can move the target outside the Veil or enter a custom percentage.',
            'Steel Cushion and First Plumage default to normal hits. Change the comparison conditions to include hits from behind or the Fire DMG bonus.',
          ],
        },
        {
          title: 'Kafka teams',
          changes: [
            'See rotations, builds and ratings for Kafka with Ukinami Yuzuha and either Burnice or Yanagi, or with Nangong Yu and Vivian. Burnice uses Potential 6.',
          ],
        },
      ],
    },
  },
  {
    id: '20270101-kafka',
    date: '2027-01-01',
    title: '卡芙卡的养成与配队',
    summary: '在代理人养成页查看卡芙卡的面板目标、影画建议和配队打法。',
    sections: [
      {
        title: '卡芙卡',
        changes: [
          '对照当前面板查看达标和毕业参考。与浮波柚叶同队时，还能查看谶羽之誓的搭配建议。',
          '卡芙卡、薇薇安和浮波柚叶的队伍新增评级和打法，包含起手、强化特殊技的衔接和失序回响的使用时机。',
        ],
      },
      {
        title: '卡片操作',
        changes: ['卡片上的光效跟随指针移动，选中边框贴合圆角，靠近列表边缘时也能看清。'],
      },
    ],
    english: {
      title: 'Kafka builds and teams',
      summary:
        'Check Kafka’s stat targets, Mindscape priorities and team rotations in Agent Development.',
      sections: [
        {
          title: 'Kafka',
          changes: [
            'Compare your stats with both target levels. When Ukinami Yuzuha is on the team, you can also review a Feathered Fate build.',
            'The Kafka, Vivian and Ukinami Yuzuha team now has a rating and a rotation guide covering the opener, EX Special Attack sequences and when to use Disordered Echo.',
          ],
        },
        {
          title: 'Card controls',
          changes: [
            'Card lighting follows your pointer. Selection borders fit the rounded corners and stay visible at the edges of lists.',
          ],
        },
      ],
    },
  },
  ...december31Releases,
  {
    id: '20261230-saved-disc-details',
    date: '2026-12-30',
    title: '重开队伍方案可查看每张驱动盘的评分',
    summary: '新保存的队伍方案会保留三名代理人各自六张盘的评分和命中依据。',
    sections: [
      {
        title: '队伍配装与仓库',
        changes: [
          '重开方案时，可以逐张核对初始词条和强化命中。旧方案缺少记录，或盘面已变化时，不显示原评分。',
          '覆盖队伍方案前，可以看清谁换了哪几个号位的盘。两份方案的 18 张盘无法逐一核对时，会提示无法比较。',
          '仓库可以一键清除筛选。按游戏顺序或套装号位排序时，清除筛选后仍沿用原来的顺序。',
          '试配入口使用方形头像。窄屏上也能看全已保存队伍的三名代理人和邦布。',
          '缩小窗口或滚动页面时，原盘对比会跟随当前号位。用快捷键关闭快速跳转后，可以从原处继续操作。',
        ],
      },
      {
        title: '导入与网页更新',
        changes: [
          '在扫描页选中账户备份时，可转到备份恢复流程。取消操作不会写入账户。',
          '补扫结果不能替换整个仓库。需要更新整个仓库时，请使用完整扫描。',
          '快读时保留的旧盘仍在本机。能核对导入前的记录和本次盘位时，只对本次读到的盘补标。盘位不符时仍会停止。',
          '画面扫描结果取回后，即使工具断开，也可以继续核对。快读导入前的保留选项和说明更容易看清。',
          '快读连接失效后，可重新连接。工具无法确认停止时，请先检查工具状态。重新连接不会自动重启任务或导入结果。',
          '网页确认版本过期后会暂停操作。新版校验通过后，空闲首页会自动刷新。在其他页面请点「更新网页」。若校验失败，请联网后重试更新。',
        ],
      },
    ],
    english: {
      title: 'Review individual Disc scores in saved team builds',
      summary:
        'New team saves keep scores and matching substat rolls for all six Discs on each of the three Agents.',
      sections: [
        {
          title: 'Team Builds and Warehouse',
          changes: [
            'Reopen a build to check starting substats and upgrade rolls separately. Scores are hidden when an older save lacks those details or the Disc has changed.',
            'Before overwriting a team build, review which Disc slots changed for each Agent. If any of the 18 Discs cannot be checked, you’ll see that the comparison is unavailable.',
            'Clear all warehouse filters at once. If you sorted by In-Game Order or Set & Slot, the list keeps that order.',
            'The trial entry uses a square portrait. Saved teams show all three Agents and the Bangboo even on narrow screens.',
            'Disc comparisons follow the selected slot when you scroll or resize the window. Closing Quick Jump with the keyboard returns focus to where you left off.',
          ],
        },
        {
          title: 'Imports and website updates',
          changes: [
            'If you select an account backup on the scan page, you can open the restore flow. Cancelling leaves your account unchanged.',
            'A partial scan cannot replace your inventory. Use a full scan to update your entire inventory.',
            'Older Discs you keep stay on this device. If the previous inventory and the latest Quick Read can be verified, only Discs in the latest read are eligible for marking. Marking stops if the slots do not match.',
            'You can keep reviewing a retrieved Screen Scan result after the tool disconnects. The option to keep older Discs is easier to read before importing.',
            'Reconnect if your Quick Read connection expires. If the tool cannot confirm that reading stopped, check its status first. Reconnecting will not restart a read or import results automatically.',
            'When a page is confirmed out of date, it pauses until you update. Once the new files are verified, Home refreshes when idle. On other pages, select Update page. If verification fails, reconnect and retry the update.',
          ],
        },
      ],
    },
  },
  ...december28Releases,
  {
    id: '20261227-import-tools',
    date: '2026-12-27',
    title: '导入自动核数，补标保留勾选，保存方案更安全',
    summary: '画面扫描已更新至 1.5.0，资产快读已更新至 1.3.1。要核对整个盘库请用快读，要在游戏里补标请先全扫。',
    sections: [
      {
        title: '导入与补标',
        changes: [
          '快读会核对总盘数和 S、A、B 各级数量。A、B 盘可在仓库查看，配装和评分仍只用 S 盘。按属性匹配的旧盘会标明是推断。',
          '画面扫描只更新 S 盘，保留已有的 A、B 盘。全扫后回到补标页，仍有效的勾选会保留。请保持游戏内仓库顺序，核对目标后再确认。',
          '补标翻行时会持续报告进度，只有实际核对过的盘才计入已检查数量。',
        ],
      },
      {
        title: '保护已有资料',
        changes: [
          '从养成或配装比较覆盖个人方案前，会请你确认。若方案已在其他页面变动，会拦住旧页面的覆盖操作。',
          '多页快读时，迟到的旧结果不会覆盖新结果。临时文件损坏时保留原记录，可以重新读取或打开已导出的文件。',
          '手机保存备份副本后，仍可在「文件内账户」切换预览其他账户。',
        ],
      },
      {
        title: '下载与安装',
        changes: [
          '下载安装器时会暂缓后台图鉴请求。遇到网络波动，会保留已通过校验的下载片段。',
          '快读安装时会检查写入的文件，区分文件占用与解包失败。两套安装器暂未签名，Windows 可能提示未知发布者，请核对来源和文件摘要。',
        ],
      },
      {
        title: '养成与外观',
        changes: [
          '宽屏养成目录把当前代理人的详情放在右侧。即将登场的代理人可直接点开查看预估材料。席德的打法提示会随队友变化。',
          '浅色和深色可在导航栏切换，手机入口在「我的资产」。队伍配装会同步标出当前队员和盘位，电台、弹窗和备份查阅页也会跟随主题。',
        ],
      },
    ],
    english: {
      title: 'Automatic Disc counts, retained marks and safer plan saves',
      summary: 'Screen Scan 1.5.0 and Quick Read 1.3.1 are available. Use Quick Read to check your inventory or run a full scan before marking Discs in the game.',
      sections: [
        {
          title: 'Import and marking',
          changes: [
            'Quick Read checks the total and the count for each rank. A- and B-Rank Discs are visible in storage. Builds and scores still use S-Rank Discs only. Matches based on stats are labeled as inferred.',
            'Screen Scan updates S-Rank Discs and keeps existing A- and B-Rank Discs. Returning to marking after a full scan retains valid selections. Keep the inventory order unchanged and review the targets before confirming.',
            'Marking reports progress while scrolling to the next row. Only inspected Discs count as checked.',
          ],
        },
        {
          title: 'Protecting your data',
          changes: [
            'Development and loadout comparison ask before replacing a personal plan. An older tab cannot overwrite changes made elsewhere.',
            'Late Quick Read results cannot overwrite newer ones. If temporary data is damaged, existing records stay intact. Read again or open an exported file.',
            'On mobile, you can still preview other accounts in a backup after saving a local copy.',
          ],
        },
        {
          title: 'Downloads and installation',
          changes: [
            'Installer downloads pause background catalog requests and retain verified chunks across network interruptions.',
            'Quick Read checks installed files and distinguishes files in use from extraction errors. Both installers are unsigned. Windows may show an unknown publisher warning. Check the source and file hash.',
          ],
        },
        {
          title: 'Development and appearance',
          changes: [
            'Wide screens show the selected Agent on the right. Open upcoming Agents to estimate materials. Seed’s rotation tips now account for her teammates.',
            'Switch themes in the sidebar or in My Assets on mobile. Team Loadouts highlights the active Agent and slot. The radio, dialogs and backup reader follow your theme.',
          ],
        },
      ],
    },
  },
  {
    id: '20261227-appearance-loadout',
    date: '2026-12-27',
    title: '浅深色切换、快读自动核数和补标复核',
    scope: '外观、养成与配装、扫描与导入、盘库、备份',
    changes: [
      '首次打开时跟随系统外观。点太阳或月亮即可切换主题。手机在「我的资产」顶部切换，电脑版在导航栏的 Soda 标志旁切换。选择保存在本机，切换页面后仍然生效。',
      '队伍配装用同色标出当前队员和盘位。宽屏展示立绘和转动的唱片，窄屏配装和个人比较也有动态提示。全队 18 槽仍可切换，配装规则和评分不变。',
      '调整了代理人卡片的头像、图标和养成立绘布局。即将登场的代理人也能从养成目录查看预估材料。',
      '席德的打法提示会按队内其他强攻角色说明如何维持「围杀」。队内没有其他强攻时，改为提示钢能连招。松开强化特殊技时的炮击不会积攒钢能。',
      '扫描与快读都支持国服和国际服。画面扫描要求游戏为简体中文或英文，只更新 S 级驱动盘。',
      '资产快读自动核对总盘数和 S、A、B 各级数量。按属性匹配的旧扫描盘会标明是推断。请确认导入账户和变更。导入后可查看 A、B 级库存变化，配装和分析仍只用 S 级盘。',
      '快读暂存损坏时保留原记录，可重新读取或打开已导出的文件。同一账户在多个页面快读，较晚返回的旧结果不会覆盖新结果。',
      '全扫后回到仍打开的「驱动盘补标」，只保留原组中仍有效的勾选。扫描记录变化时会重新核对。确认后才将锁定和弃置合并提交一次。',
      '手机打开多账户保险库备份并保存一个本机副本后，仍可在「账户与备份」的「文件内账户」切换预览。离开查阅页后清空列表。',
    ],
    english: {
      title: 'Light and dark themes, automatic Disc counts and safer marking',
      scope: 'Appearance, Development, Team Loadouts, Scan & Import, Drive Discs and backups',
      changes: [
        'Soda starts with your system theme. Select the sun or moon at the top of My Assets on mobile or next to the Soda logo in the desktop navigation menu. Your choice stays on this device across pages.',
        'The active Agent and selected slot share a highlight. Wide screens show Agent art and a rotating record. Compact loadouts and individual comparisons also have motion cues. All 18 slots remain available. Loadout rules and scores are unchanged.',
        'Agent portraits, icons and Development artwork have more room. Open upcoming Agents in the Development directory to estimate materials.',
        'Seed’s rotation tips account for other Attack Agents on the squad. When Seed is the only one, the tips show her Steel Charge combo. The shot fired when you release her EX Special gives no Steel Charge.',
        'Screen Scan and Quick Read both support mainland China and global servers. Screen Scan requires Simplified Chinese or English in the game and only updates S-Rank Drive Discs.',
        'Quick Read checks the total Disc count and each rank automatically. Matches to earlier scans based on Disc stats are marked as inferred. Confirm the account and changes before importing. You can review A- and B-Rank changes afterward. Builds and analysis still use only S-Rank Discs.',
        'If a pending Quick Read result is damaged, the original stays on your device. Start a new read or open an exported file. An older read that finishes late in another tab can no longer overwrite a newer result for the same account.',
        'Return to the open Mark Drive Discs page after a full scan to keep eligible selections in each group. Changes to the scan trigger a fresh check. Lock and discard requests are sent together once you confirm.',
        'On mobile, save a local copy from a multi-account vault backup, then preview another account under Account & backup → Accounts in this file. Leaving the reader clears the list.',
      ],
    },
  },
  {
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
  },
  {
    id: '20261226-disc-preferences',
    date: '2026-12-26',
    title: '个人和队伍共用选盘条件',
    scope: '新手导览、养成、队伍、仓库与导入',
    changes: [
      '在养成或队伍配装中点「即将登场」，可提前算材料、试配整队，查看缺盘和借用情况。预载资料可能调整。电脑上点「保存预案」可留到实装后核对，不占用装备。',
      '首页优先加载当前操作需要的资料。资产和扫描页面会在你准备进入时加载。',
      '新手导览会按已有资料推荐下一步，可随时直达。扫描与导入页点「怎么选？」可逐项查看读取方式。资产和养成卡片用橙色 S、紫色 A 标识稀有度。',
      '手机上可以查看备份里的个人留盘和队伍选盘条件。查驱动盘时可输入 S、A 或 B，再选号位。切换分类保留筛选和列表位置。',
      '打开「选盘条件」可一次选好套装和 4、5、6 号位主词条。四件套之外可选多套两件套，满足其中一套即可。队伍可沿用个人留盘目标。',
      '国际服实时快读支持在确认前检查可同步移除的旧盘，导入国际服文件仍只合并。补标停止时会区分盘位不符与画面变化，无需删除账户。',
    ],
    english: {
      title: 'One set of Disc preferences for Agents and teams',
      scope: 'Quick tour, builds, teams, inventory and imports',
      changes: [
        'Open Upcoming in Agent Builds or Team Loadouts to plan materials and see which Discs a team needs to borrow or is missing. Preview data may change. Use Save plan on desktop to review it after release. Gear stays available.',
        'Home loads the resources you need first. My Assets and Scan & Import load as you approach those pages.',
        'Quick tour adapts to your inventory. Use “Which method?” in Scan & Import to explore your options. Orange S and purple A marks show rarity on asset and Agent cards.',
        'View saved Disc preferences on your phone. Search by rank and slot, then switch categories without losing your filters or place in the list.',
        'Choose sets and Slot 4–6 main stats together. A four-piece set can pair with any one of several selected two-piece sets. Teams can reuse a personal collection target.',
        'Review eligible removals before confirming a live Global Quick Read. Global files still merge only. Marking now distinguishes mismatched positions from a changed screen. Keep your account.',
      ],
    },
  },
  {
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
  },
  {
    id: "20261223-order-scan148",
    date: "2026-12-23",
    title: "补标核对盘序，自选套装联动养成与配装",
    scope: "画面扫描 1.4.8、驱动盘分析、扫描与导入、养成与配装",
    changes: [
      "补标会等待详情画面稳定，再核对所选位置。位置不符时停止，返回清单仍保留勾选和浏览位置。",
      "快读刷新时，整批 S 级盘和装备情况一致可沿用实扫顺序。推算位置会单独提示，核对进度与实际加标数量分开显示。",
      "自选套装偏好会用于队伍配装和留盘判断。养成建议会先看仓库里有哪些盘值得换上。",
      "可导入国际服四区的兼容快读结果文件。ZOD 导入会保留文件未提供的养成资料。",
    ],
    english: {
      title:
        "Marking checks disc positions and builds respect your set choices",
      scope:
        "Screen Scan 1.4.8, Drive Disc Analysis, Import, Development and Loadouts",
      changes: [
        "Marking waits for details to settle and stops on a position mismatch. Returning to the list keeps your selections and scroll position.",
        "Quick Read reuses scan order when all S-Rank discs and equipment states match. Estimated positions are labeled. Checked discs and applied marks are counted separately.",
        "Custom sets guide team loadouts and which discs to keep. Development checks for upgrades you already own.",
        "Import compatible Quick Read files from all four global regions. ZOD imports preserve development data omitted from the file.",
      ],
    },
  },
  {
    id: "20261222-development-warehouse",
    date: "2026-12-22",
    title: "养成与盘库提速，修复 ZOD 导入",
    scope: "代理人养成、驱动盘分析、我的资产、扫描与导入",
    changes: [
      "已修复谶羽之誓、荆棘玫瑰、星之碑、赤翼夜曲在 ZOD 文件中的识别问题。此前导入失败可直接重选原文件。",
      "打开养成和切换代理人时，优先加载当前需要的资料。",
      "盘库可以先查看，完整分析在后台继续。分析时复用相同的套装判断，保留原有评分和建议规则。",
      "查看资产时按需准备各页资料，减少与离线下载争用带宽。",
    ],
    english: {
      title: "Faster Agent and Drive Disc views, plus a ZOD import fix",
      scope: "Agent Development, Drive Disc Analysis, My Assets and Import",
      changes: [
        "ZOD imports now recognize Feathered Fate, Thorned Rose, Monument of the Star and Bloodwing Nocturne. Retry with your original file.",
        "Opening Development or switching Agents now prioritizes the data you need first.",
        "Browse your inventory while analysis runs. Repeated set checks are reused without changing the scoring or recommendation rules.",
        "My Assets loads data on demand and gives the current view priority over offline downloads.",
      ],
    },
  },
  {
    id: "20261222-import-recovery-scan147",
    date: "2026-12-22",
    title: "扫描更稳，快读安装可复用本机资料",
    scope: "画面扫描 1.4.7、资产快读 1.2.9、图鉴",
    changes: [
      "扫描和补标回到仓库顶部时会核对盘面。选中框闪动或滚动条短暂偏移时，先等画面恢复再继续。",
      "快读升级会优先使用已校验的本机资料。下载超时可从安装反馈页获取 ZIP，原名放在安装包旁再重试。",
      "快读连接失败时会给出更具体的处理建议。多个页面打开图鉴时会共用图片缓存，遇到限流后按提示时间重试。",
    ],
    english: {
      title: "Steadier scanning and easier Quick Read setup",
      scope: "Screen Scan 1.4.7, Asset Quick Read 1.2.9 and the catalog",
      changes: [
        "Scanning and marking now check the inventory view at the top and wait for brief selection or scrollbar movement to settle.",
        "Quick Read setup reuses verified local files. If a download times out, get the ZIP from the feedback page, keep its original name beside the installer and retry.",
        "Quick Read offers more specific troubleshooting steps. Catalog tabs share cached images and respect the retry time when downloads are limited.",
      ],
    },
  },
  ...december17To21Releases,
  {
    id: "20261216-motion-perf-and-en-polish",
    date: "2026-12-16",
    title: "液态切页动效、精致分享卡片、提速与英文全链路收口",
    scope: "全局动效交互、分享图卡片、首屏性能、英文站与无障碍",
    changes: [
      "顶栏板块胶囊升级为液态弹性伸缩与方向感知滚筒过渡，桌面端电台定锚不动；同步为「达标/毕业」、我的资产页签、队伍视图及分享弹窗补齐平滑滑块指示器。",
      "全面升级分享卡片 UI 与信息细节：支持「浅色纸感 / 暗夜终端」双主题切换与全部 64 名代理人官方角色专属色（对齐游戏内角色主题色与 PS5 手柄灯色），配装卡新增生效 4+2 套装徽章与副词条 +1/+2/+3 强化命中标，配队卡直接展示每人音擎、时间线打法与 18 盘完整度进度条。",
      "大幅瘦身我的资产（备份按需加载）、驱动盘仓库与队伍配装详情页首屏代码；修复后台图鉴同步重复重建已加载图片的问题，合并视口观察器并启用首屏立绘预连接加速。",
      "修复英文对比页元素氛围失效、切语言重置筛选、我的资产切语言不刷新及中屏扫描按钮裁切，补全删除弹窗、仓库副词条强化、配装差异与团队提示等英文文案，并改进仓库单栏定位与焦点循环。",
    ],
    english: {
      title:
        "Liquid motion, richer share cards, faster loads and English polish",
      scope:
        "Motion & interaction, share cards, performance, English UX and a11y",
      changes: [
        "Upgraded the topbar section pill with liquid width morphing and directional text transitions while anchoring the desktop radio player in place; added sliding pill indicators across Ready/Endgame switches, My Assets tabs, Team Execution toggles and the Share dialog.",
        "Redesigned Share Cards with Light Editorial & Dark Terminal themes, official per-agent signature colors for all 64 Agents (matching in-game / PS5 DualSense accents), active 4pc/2pc set pills, +1/+2/+3 substat roll badges, per-agent W-Engine rows, timeline rotation steps and an 18-disc squad progress bar.",
        "Trimmed initial payloads across My Assets (lazy backup module), Drive Disc Warehouse and Team Loadout details; prevented background catalog sync from remounting painted images, consolidated viewport observers and added hero preconnect loading.",
        "Fixed English ambient element theming on comparison pages, preserved selections when switching languages, made My Assets react immediately to language toggles, fixed mid-width English Scanner button clipping and localized remaining dialogs, warehouse details and feedback.",
      ],
    },
  },
  {
    id: "20261216-chrome-speed-and-en-targets",
    date: "2026-12-16",
    title: "切页顶栏稳态与提速，全角色目标说明英文补全",
    scope: "顶栏与页面加载、音擎与对比口径、英文站体验",
    changes: [
      "切换板块时顶部导航与按钮保持原位不再重建，切页进度改为顶栏底沿细进度条，不再挤占当前板块标题。",
      "精简代理人养成、队伍配装、资产备份与扫描页的首屏代码并开启空闲预热，首次进入更轻快。",
      "统一 3.4 代理人音擎推荐与对比页当前等级口径，修复侧栏「说明」徽标选中态可见性及全屏加载样式。",
      "英文站切页持续保留 ?lang=en，补全全部 64 名代理人的养成目标条件与面板标签英文显示。",
    ],
    english: {
      title: "Steady top bar, faster page switches and full English targets",
      scope:
        "Navigation shell, performance, 3.4 gear alignment and English site",
      changes: [
        "The top bar and controls now stay mounted across section switches; route loading uses a subtle bottom progress track instead of crowding the current section pill.",
        "Trimmed initial page bundles across Agent Development, Team Loadouts, Asset Center and Scanner with idle route prewarming for faster first visits.",
        "Aligned 3.4 W-Engine recommendations and comparison level context, and fixed the active sidebar Guide badge contrast and loading shell styling.",
        "English mode (?lang=en) now persists across navigation and covers target-panel qualifiers and build conditions for all 64 Agents.",
      ],
    },
  },
  {
    id: "20261216-intl-readiness-and-teams",
    date: "2026-12-16",
    title: "养成目标与配队建议统一，英文站全页补全",
    scope: "代理人养成、队伍配装与英文站体验",
    changes: [
      "64 名代理人的「达标 / 毕业」养成目标统一口径：纯参考或共用档位不再显示误导性进度条，并补齐挽昼 3 把推荐音擎的中英文使用说明。",
      "代理人养成的「配队建议」统一按实际开场与接力站位展示，补齐 3.4 新队伍的双语打法说明，桌面端三列卡片并区分已有组合与图鉴推荐。",
      "修复队伍配装推荐列表带展开按钮时的文字与换人按钮重叠问题，并收口多处窄屏与英文排版换行。",
      "英文站新增多路由直达与语言选择持久化（切页与刷新保留 ?lang=en），补全音擎适用条件、影画推荐、3.4 队伍条件及高可见度界面文案的英文翻译。",
    ],
    english: {
      title: "Unified training targets, team advice and full English routes",
      scope: "Agent Development, Team Loadouts and English site",
      changes: [
        "Unified Ready and Endgame training targets across all 64 Agents: reference-only and shared targets no longer show misleading progress bars, and Sunbringer’s three recommended W-Engines now include bilingual notes.",
        "Team Suggestions in Agent Development now follow verified opener and handoff order, add bilingual rotation tips for 3.4 teams, use a three-column desktop card layout and separate owned teams from catalog suggestions.",
        "Fixed overlapping team rating labels and variant buttons on recommended team rows, along with several narrow-screen and English layout wraps.",
        "English links (?lang=en) now work directly across major pages and persist through navigation and reloads, with full English coverage for W-Engine conditions, Mindscape notes, 3.4 team rules and UI labels.",
      ],
    },
  },
  {
    id: "20261215-training-and-disc-marks",
    date: "2026-12-15",
    title: "养成看进度，驱动盘按需补标",
    scope: "代理人养成、队伍配装、驱动盘分析与导入工具",
    changes: [
      "养成可切换「达标」和「毕业」，查看还差哪些技能、面板和材料。影画赠送的技能等级不重复计费。",
      "知更鸟优先提升核心技和特殊技，后台协奏时可暂缓普攻和闪避。",
      "补齐 5 个备选玩法的开场、换人和爆发顺序。换到不同主输出时，站位和打法一起更新。",
      "驱动盘分析可按用途查看评分。导入后保持仓库不变，选好要锁定或弃置的盘，确认后用画面扫描补标。已有标记会跳过，不会拆解。",
      "扫描和资产页都能识别备份、扫描、快读和 ZOD 文件。站内切页时，工具下载会继续。",
      "画面扫描 1.3.9 改进翻行定位，资产快读 1.2.7 可读取锁定和弃置。首次安装可选盘，升级沿用原位置。",
    ],
    english: {
      title: "Track training progress and mark Drive Discs",
      scope:
        "Agent Development, Team Loadouts, Drive Disc Analysis and imports",
      changes: [
        "Switch between Ready and Endgame to check skills, stats and materials. Costs exclude free skill levels from Mindscapes.",
        "Prioritize Robin’s Core Skill and Special Attack. Basic Attack and Dodge can wait when she plays off-field.",
        "Five alternate playstyles now include openers, swaps and burst timing. Lineups and tips follow the selected damage dealer.",
        "Check Disc scores by use. Keep your inventory unchanged after import, select Discs to lock or discard and confirm in Screen Scan. Existing marks stay intact. No Discs are dismantled.",
        "Both import screens recognize backups, scans, Quick Read results and ZOD files. Tool downloads continue as you navigate the site.",
        "Screen Scan 1.3.9 improves row tracking. Asset Quick Read 1.2.7 reads lock and discard marks. Choose a drive on first install. Upgrades keep the current location.",
      ],
    },
  },
  ...december14Releases,
  {
    id: "20261212-native-feedback-languages",
    date: "2026-12-13",
    title: "汽水电台、双语工具与配队建议",
    summary:
      "首页先显示账户和下一步操作。切换资产分类时保留焦点，进入扫描页时不再闪过加载提示。",
    sections: [
      {
        title: "汽水电台与打法要点",
        changes: [
          "在顶栏点播放，拖动波形跳到想听的段落。点曲名打开歌单，切换页面时音乐继续播放。听过的完整曲目可从本机缓存复听。",
          "已评分玩法都能查看打法。优先显示核对过的轮转和攻略，其余根据开场、角色招式和输出体系给出接力建议。",
        ],
      },
      {
        title: "扫描与导入",
        changes: [
          "画面扫描 1.3.7 和资产快读 1.2.5 的安装、升级、卸载与诊断向导支持英文。修复画面扫描升级后卸载仍残留旧卸载程序的问题。画面扫描可识别简中和英文盘名与词条，其他语言请先切换游戏内文字。",
          "安装反馈显示下载阶段、重试时间和接收回执。两款工具的检查、校准和恢复提示跟随界面语言，导出的诊断字段保持原样。",
        ],
      },
      {
        title: "养成与配装",
        changes: [
          "大仓库打开配装时减少重复读取。挽昼、琉音、知更鸟队和柏妮思、莱特、露西队补入参考轮转，更新克拉蕾、莱卡恩、丽娜队的失衡时机。",
          "当版及沿用的打法要点可用英文阅读。修正克拉蕾、洛克茜、知更鸟的固定轮转，以及叶瞬光、橘福福、照队的虎啸暴击伤害说明。",
          "驱动盘分析可按清理顺序筛选。拆前可核对同类余量、成对好词条和容易认错的同词条盘。",
          "克拉蕾队满足对应配装和轮转条件时，可对照换盘前后的整队预估伤害。",
        ],
      },
      {
        title: "账户与纪念卡",
        changes: [
          "备份、恢复、导入撤销、养成目标、失效方案和往期更新支持中英文。",
          "中文导航栏可免费保存绳匠气泡卡，昵称可选。已签发的纪念卡保留原编号。",
        ],
      },
    ],
    english: {
      title: "Soda Radio, bilingual tools and team tips",
      summary:
        "Home shows your account and next step first. Asset tabs keep keyboard focus, and brief account checks no longer flash a loading card in Scan & Import.",
      sections: [
        {
          title: "Soda Radio and Play Tips",
          changes: [
            "Play original tracks in the header. Drag the waveform to seek or select the title for the playlist. Music keeps playing between pages. Fully cached tracks can play offline.",
            "Every rated play has tips. When a reviewed rotation or guide is unavailable, see suggestions based on your opener, Agent moves and damage type.",
          ],
        },
        {
          title: "Scan & Import",
          changes: [
            "Screen Scan 1.3.7 and Asset Quick Read 1.2.5 support English setup, updates, removal and diagnostics. Uninstalling Screen Scan after an upgrade now removes the old uninstaller. For scanning, set in-game text to English or Simplified Chinese.",
            "Installation feedback shows the download stage, retry timing and receipt. Checks, calibration and recovery use your selected language. Exported diagnostic fields are unchanged.",
          ],
        },
        {
          title: "Agent Builds & Team Loadouts",
          changes: [
            "Team Loadouts reads large inventories fewer times. Added rotations for Sunbringer, Dialyn and Robin and for Burnice, Lighter and Lucy. Updated Stun timing for Claret, Lycaon and Rina.",
            "Read current and carried-forward Play Tips in English. Corrected the Claret, Roxy and Robin rotation and the Tiger’s Roar CRIT DMG explanation for Ye Shunguang, Ju Fufu and Zhao.",
            "Review cleanup candidates by priority. Check useful stat pairs, look-alike discs and how many matching copies would remain.",
            "For the matching Claret team, loadout and rotation, compare estimated team damage before and after a Drive Disc swap.",
          ],
        },
        {
          title: "Accounts & Keepsakes",
          changes: [
            "Backups, recovery, import undo, build targets, outdated plans and earlier changelogs are available in both languages.",
            "Issued keepsakes keep the same number across languages. The free Fizz Card in Chinese navigation has no serial number.",
          ],
        },
      ],
    },
  },
  {
    id: "20261211-locale-and-support-layout",
    date: "2026-12-11",
    title: "首页默认语言与赞助排版调整",
    scope: "语言、扫描与导入、项目赞助",
    changes: [
      "首次打开主网址时默认简体中文。手动切换语言后，刷新会保留选择。",
      "补齐英文快读指南、安装目录、故障排查和继续读取文案。国际服仍可通过 ZOD JSON 导入。",
      "调整首页和侧栏的赞助排版，Patreon 和国内支付入口更容易找到。",
    ],
    english: {
      title: "Default language, Quick Read help, and support layout",
      scope: "Language, Scan & Import, and sponsorship",
      changes: [
        "The site opens in Simplified Chinese on a first visit. Your language choice is remembered after you switch.",
        "Quick Read instructions, directory help, troubleshooting, and resume messages are now available in English. Global players can import ZOD JSON files.",
        "The home and sidebar support panels make Patreon and domestic payment options easier to find.",
      ],
    },
  },
  {
    id: "20261211-global-import-and-workspace",
    date: "2026-12-11",
    title: "国际服网页与导入、盘库和配装更新",
    scope: "扫描与导入、我的资产、代理人养成、队伍配装、项目赞助",
    changes: [
      "网页支持简体中文和英文。国际服可在扫描与导入页预览 ZOD 文件，确认后导入本机账户。",
      "备份导出后可继续切换资产页签。备份有损坏记录或账户冲突时，导入预检会指出原因。",
      "桌面宽屏盘库每行显示 12 张。配装选中样式统一，正常驱动盘图标去掉底纹，切换配装时减少重复加载。",
      "队伍站位随打法开场与所选玩法更新，补充七支挽昼队的参考轮转。技能培养建议可查看升到目标等级所需材料。",
      "可从现有赞助入口查看本区的支持方式与支持者通行证。",
    ],
    english: {
      title: "Global web and import support, inventory and build updates",
      scope:
        "Import, inventory, agent development, team builds and sponsorship",
      changes: [
        "Switch the site between English and Simplified Chinese. Global players can preview a ZOD file on the import page and confirm the import into a local account.",
        "Switch inventory tabs after exporting a backup. Import checks explain damaged records and account conflicts before you restore.",
        "Wide desktop inventories show 12 drive discs per row. Build selections are consistent, disc art is clearer, and switching builds avoids duplicate loading.",
        "Team slots follow the selected opening and playstyle. Seven more Sunbringer teams have reference rotations. Skill recommendations show the total materials needed for the target level.",
        "Open the existing support panel to view regional sponsorship options and Proxy Keepsake Cards.",
      ],
    },
  },
  {
    id: "20261210-development-route-workbench",
    date: "2026-12-10",
    title: "切换养成路线可继续搭配和保存",
    scope: "代理人养成、队伍配装与界面",
    changes: [
      "切换养成路线后仍可查看当前面板、推荐音擎和配队建议，也可按路线生成六盘、比较和保存。",
      "资产里的驱动盘会用头像标出当前装备角色，盘卡和详情都能看见。",
      "调整驱动盘卡片间距、页面切换和侧栏的帮助与隐私入口。",
    ],
    english: {
      title: "Keep building and saving when you switch build routes",
      scope: "Agent Builds, Team Builds, and interface",
      changes: [
        "The current stats, recommended W-Engines and team guidance stay visible when you switch routes. You can generate six discs for the selected route, compare builds and save.",
        "Drive Disc cards and details in My Assets show the portrait of the Agent who currently has the disc equipped.",
        "Adjusted disc card spacing, page transitions and the Help & Privacy link in the sidebar.",
      ],
    },
  },
  {
    id: "20261210-comparison-disc-owners",
    date: "2026-12-10",
    title: "方案比较显示驱动盘装备人",
    scope: "代理人养成、队伍配装与驱动盘说明",
    changes: [
      "比较配装时，盘卡显示当前装备人的头像。悬停或聚焦可查看姓名，其他养成方案的引用通过数量标记查看。",
      "补充法厄同之歌四件套的说明。异常精通和队友触发的以太增伤均持续 8 秒，各自刷新。",
      "挽昼、知更鸟、洛克茜队的邦布说明采用 180 秒战斗倒计时模拟，可查看梦游布、「帕姆」和扑击布在两场的表现。",
    ],
    english: {
      title: "Build comparisons show who has each disc equipped",
      scope: "Agent Builds, Team Builds, and Drive Disc guidance",
      changes: [
        "Disc cards show the current wearer. Hover or focus to see their name. A count badge shows references from other saved builds.",
        "Clarified the Phaethon’s Melody 4-pc bonus. Anomaly Proficiency and the Ether DMG bonus triggered by a teammate each last 8 seconds and refresh independently.",
        "The Bangboo guidance for Sunbringer, Robin and Roxy uses a 180-second combat countdown. Compare Sleepwalkerboo, Pom-Pom and Brawlerboo in both scenarios.",
      ],
    },
  },
  {
    id: "20261210-conditional-build-matching",
    date: "2026-12-10",
    title: "条件配装与仓库搭配对齐",
    scope: "代理人养成、队伍配装",
    changes: [
      "穿透等条件配装会按所选阵容和套装去搭配，六张驱动盘、比较与保存均沿该队伍方案。",
      "套装和适用条件更紧凑，条件配装音擎与当前音擎分开显示。",
    ],
    english: {
      title: "Team-specific builds carry through to inventory fitting",
      scope: "Agent Builds and Team Builds",
      changes: [
        "Builds with conditions, including PEN builds, use the selected lineup and sets for all six discs, comparisons and saved results.",
        "Set bonuses and their conditions take less space. The recommended W-Engine for the team is shown separately from the equipped one.",
      ],
    },
  },
  {
    id: "20261210-build-direction-layout",
    date: "2026-12-10",
    title: "配装方向切换和页面布局优化",
    scope: "代理人养成、队伍配装与驱动盘分析",
    changes: [
      "养成页可原位切换普适配装和有队伍条件的配装，同步查看套装、主词条和培养目标。",
      "配队建议更容易对照，驱动盘列表更紧凑，窄屏也能完整查看资料版本。",
    ],
    english: {
      title: "Easier build switching and more compact pages",
      scope: "Agent Builds, Team Builds, and Drive Disc Analysis",
      changes: [
        "Switch between general and team-specific builds in place. Disc sets, main stats and development targets update with the selected build.",
        "Team recommendations are easier to compare, disc lists are denser, and the game data version is readable on narrow screens.",
      ],
    },
  },
  {
    id: "20261209-workspace-loading",
    date: "2026-12-09",
    title: "页面加载和配装浏览优化",
    scope: "养成、配装与页面导航",
    changes: [
      "切换页面时保留当前内容，等待稍长会显示打开提示。页面打不开时可重新加载。",
      "选择代理人后提前准备养成工作台。技能和 4+2 套装图标可完整查看。",
    ],
    english: {
      title: "Smoother page loading and build browsing",
      scope: "Agent Builds, Team Builds, and navigation",
      changes: [
        "The current page remains visible while the next page loads. If the wait is longer, a loading indicator appears. You can retry when a page fails to open.",
        "The build workspace starts preparing after you select an Agent. Skill icons and both sets in a 4+2 build remain visible.",
      ],
    },
  },
  {
    id: "20261209-phaethons-melody",
    date: "2026-12-09",
    title: "法厄同之歌纳入配装比较",
    scope: "驱动盘与动作比较",
    changes: [
      "队伍施放强化特殊技后，穿戴法厄同之歌四件套的角色获得 45 点异常精通，持续 8 秒。由队友施放且触发条件满足时，穿戴者另获得 25% 以太伤害加成。",
    ],
    english: {
      title: "Phaethon’s Melody in build comparisons",
      scope: "Drive Discs and action comparisons",
      changes: [
        "After the squad uses an EX Special Attack, the Agent wearing 4-pc Phaethon’s Melody gains 45 Anomaly Proficiency for 8 seconds. If a teammate used the attack and the conditions are met, the wearer also gains 25% Ether DMG.",
      ],
    },
  },
  {
    id: "20261209-drive-disc-conditions",
    date: "2026-12-09",
    title: "星之碑和赤翼夜曲纳入配装比较",
    scope: "队伍配装与动作比较",
    changes: [
      "星之碑四件套只在穿戴者造成火属性锐化伤害时计入 20% 无视防御。",
      "赤翼夜曲由暴击率达到 50% 的击破角色施放强化特殊技或连携技后生效。全队锐化伤害提升 8%，持续 25 秒，重复触发刷新时间。",
    ],
    english: {
      title: "Monument of the Star and Bloodwing Nocturne in build comparisons",
      scope: "Team Builds and action comparisons",
      changes: [
        "Monument of the Star’s 4-pc bonus counts 20% DEF Ignore only when the wearer deals Fire Sheer DMG.",
        "Bloodwing Nocturne triggers when a Stun Agent with at least 50% CRIT Rate uses an EX Special Attack or Chain Attack. The squad gains 8% Sheer DMG for 25 seconds. Triggering it again refreshes the duration.",
      ],
    },
  },
  {
    id: "20261209-bangboo-build-guidance",
    date: "2026-12-09",
    title: "邦布推荐依据、个人配装与导入诊断",
    scope: "队伍配装、代理人养成与资产导入",
    changes: [
      "队伍配装的邦布建议标出依据。可区分当前队伍的模拟结果、类似阵容的参考结果和邦布单次招式伤害。",
      "挽昼和知更鸟补齐个人配装目标。试算页标出当前对比基线，赤翼夜曲的仓库留盘判断计入暴击率门槛。",
      "养成和代理人资产列表首行的选中框完整显示，窄屏下也能阅读画面扫描和资产快读的诊断信息。",
    ],
    english: {
      title: "Bangboo evidence, personal builds, and import diagnostics",
      scope: "Team Builds, Agent Builds, and asset imports",
      changes: [
        "Bangboo suggestions label the evidence so you can distinguish simulations for that exact team, results from similar teams, and damage from a single Bangboo action.",
        "Sunbringer and Robin have additional personal build targets. The comparison page identifies its baseline, and Bloodwing Nocturne disc retention accounts for its CRIT Rate threshold.",
        "The first row’s selection outline is fully visible in Agent Builds and My Assets. Screen Scan and Quick Read diagnostics are easier to read on narrow screens.",
      ],
    },
  },
  {
    id: "20261208-sigrid-specialized-builds",
    date: "2026-12-08",
    title: "六支替位队评级校准与专门玩法配装",
    scope: "队伍配装与代理人养成",
    changes: [
      "希格莉德／诺姆／柚叶按一影精一对照调整为 A+ 86，希格莉德／洛克茜／柚叶调整为 A 78。同投入两场均由千夏领跑，洛克茜队的耀嘉音也领先柚叶。",
      "新增四支柚叶替位队的同投入对照。佩洛伊斯／诺姆 A 74，朱鸢／诺姆 A 72，挽昼／诺姆 A+ 81，挽昼／琉音 A 72。打法要点同步显示各队影画和适用条件。",
      "朱鸢新增「一影站场配装」，伊芙琳新增「双支援站场配装」，希希芙新增「二影主输出配装」。养成页可查看音擎、驱动盘和培养目标，再带着所选方案进入队伍试配并保存。",
      "养成总览区分关键影画与可选提升，按当前影画提示下一目标。挽昼、知更鸟、菲欧妮、希格莉德、希希芙和蕾米埃尔·丹可展开查看带来源的影画与专武投入顺序。",
    ],
    english: {
      title: "Six substitute teams recalibrated and new specialized builds",
      scope: "Team Builds and Agent Builds",
      changes: [
        "With the same M1 and R1 support investment, Sigrid de la Sur / Norma / Yuzuha moves to A+ 86, and Sigrid de la Sur / Roxy / Yuzuha to A 78. Sunna leads both scenarios. Astra Yao also beats Yuzuha in the Roxy team.",
        "Added four matched Yuzuha comparisons. Pyrois / Norma is A 74, Zhu Yuan / Norma A 72, Sunbringer / Norma A+ 81, and Sunbringer / Dialyn A 72. Team Play Tips show the Mindscapes and conditions used.",
        "Zhu Yuan has an M1 on-field build, Evelyn an on-field build with two supports, and Cissia an M2 main DPS build. Review the recommended W-Engines, discs and targets, then try and save the selected build with the team.",
        "Agent overviews separate key Mindscapes from optional upgrades and suggest the next milestone from your current Mindscape. Source-backed Mindscape and signature W-Engine priorities are available for Sunbringer, Robin, Phoenix, Sigrid de la Sur, Cissia and Remielle Dan.",
      ],
    },
  },
  {
    id: "20261208-sunbringer-matched-ratings",
    date: "2026-12-08",
    title: "校准挽昼与赛维里安的四支替换队",
    scope: "队伍配装",
    changes: [
      "按一影精一辅助对照，丽娜穿透队评级调整为 A+ 86，柚叶队调整为 A+ 85。丽娜穿透队在高防御场领先更明显。可在所选队伍的打法要点查看配装、影画和操作条件。",
      "赛维里安的两支柚叶队按一影柚叶复算。琉音队调整为 S 92，诺姆队调整为 S 90，并同步打法要点。",
    ],
    english: {
      title: "Four Sunbringer and Severian variants recalibrated",
      scope: "Team Builds",
      changes: [
        "With matched M1 and R1 supports, Sunbringer’s Rina PEN team is A+ 86 and the Yuzuha team A+ 85. Rina leads by more against high DEF. See the builds, Mindscapes and execution conditions under the selected team’s Play Tips.",
        "Recomputed both Severian variations with M1 Yuzuha. The Dialyn team is S 92 and the Norma team S 90. Their Play Tips were updated.",
      ],
    },
  },
  {
    id: "20261208-cultivation-team-disc",
    date: "2026-12-08",
    title: "挽昼穿透配装、推荐队伍与驱动盘分析优化",
    scope: "代理人养成、队伍配装与驱动盘分析",
    changes: [
      "挽昼养成可展开「穿透配装」，查看知更鸟与丽娜队的驱动盘、音擎和培养目标，并进入对应队伍配装。挽昼与知更鸟图鉴补上关键影画，桌面养成将代理人信息移至立绘右上角。",
      "推荐列表用「展开 N 种」显示可切换阵容。补齐同核心替位，保留菲欧妮和星见雅作为主输出的独立打法。队伍总评级统一对齐，每种阵容仍显示自己的评级和配装。",
      "同一张驱动盘在仓库记录重复时，留存分析提示核对并暂停评分，已有保护标记继续生效。",
    ],
    english: {
      title: "Sunbringer PEN builds, team recommendations, and disc analysis",
      scope: "Agent Builds, Team Builds, and Drive Disc Analysis",
      changes: [
        "Expand Sunbringer’s PEN build to see the discs, W-Engines and targets for the Robin and Rina lineup, then open its team build. Sunbringer and Robin’s catalogs show key Mindscapes. On desktop, Agent information sits at the top right of the portrait.",
        "Cards show how many lineups you can expand and switch between. Same-core substitutions are grouped, with separate main DPS playstyles for Phoenix and Hoshimi Miyabi. Each lineup keeps its own rating and build.",
        "When an inventory contains duplicate records for the same disc, retention analysis pauses scoring and asks you to review the records. Existing protection marks remain in effect.",
      ],
    },
  },
  {
    id: "20261207-box-visibility-disc-analysis",
    date: "2026-12-07",
    title: "更容易浏览推荐队伍和驱动盘",
    scope: "队伍配装与驱动盘分析",
    changes: [
      "同核心搭配标出固定成员和可换第三位。推荐页显示实际队数、分组数及页码，仅共享主输出的队伍各自成卡。工具栏与滚动条留出间距。",
      "打法要点使用游戏中文技能名和段数。挽昼／知更鸟／洛克茜的赤翼夜曲攻略支持猩红渴望试配，可保存并重开。",
      "驱动盘分析的列表、主词条筛选及同类对比统一使用 S 级盘。切换号位时会清除该号位无法使用的旧筛选条件。",
    ],
    english: {
      title: "Easier browsing for team recommendations and Drive Discs",
      scope: "Team Builds and Drive Disc Analysis",
      changes: [
        "Same-core groups show fixed members and the interchangeable third slot. Recommendations show the actual team count, group count and page number. Teams that share only a main DPS have separate cards. The toolbar leaves room for the scrollbar.",
        "Play Tips show skill names and sequence counts. The Bloodwing Nocturne guide for Sunbringer / Robin / Roxy supports trying, saving and reopening a Crimson Thirst build.",
        "Disc lists, main-stat filters and comparisons use S-rank discs. Switching slots clears filters that do not apply to the new slot.",
      ],
    },
  },
  {
    id: "20261207-cultivation-narrow-layout",
    date: "2026-12-07",
    title: "修复养成页手机宽度下的属性溢出",
    scope: "代理人养成",
    changes: [
      "当前面板和培养目标适应窄屏，挽昼的长属性名称和配装参考数值可完整阅读。",
    ],
    english: {
      title: "Fixed stat overflow in Agent Builds on small screens",
      scope: "Agent Builds",
      changes: [
        "Current stats and development targets fit narrow screens, including Sunbringer’s longer stat names and reference values.",
      ],
    },
  },
  {
    id: "20261207-development-box-potential",
    date: "2026-12-07",
    title: "养成页优化与队伍评级校准",
    scope: "代理人养成与队伍配装",
    changes: [
      "养成页优先展示通用配装与培养目标数值，适用条件可展开查看。独立玩法保留专属配装，配队建议展示前三支。展开建议时，桌面立绘随页面调整位置。",
      "指定阵容的评级实装和攻略配装可在队伍配装内选择，并带入仓库试配与方案保存。",
      "重排零号·安比／扳机／奥菲丝的追击轴，评级由 B 53 调整为 A 79。更新星见雅／莱卡恩／苍角的展旗交接，评级调整为 B+ 63。",
      "补齐 10 支满潜薇薇安队和 1 支满潜橘福福队的独立打法与双场评级。仪玄／琉音／满潜橘福福调整为 S 90。",
    ],
    english: {
      title: "Agent Builds improvements and team rating calibration",
      scope: "Agent Builds and Team Builds",
      changes: [
        "General builds and numeric development targets appear first. Expand the conditions as needed. Specialized playstyles keep their own builds. Team recommendations show the top three, and the desktop portrait moves with the expanded list.",
        "In Team Builds, select the gear used for the rating reference or the gear from a guide, then try it using your inventory and save the result.",
        "Reworked the Aftershock rotation for Soldier 0 - Anby / Trigger / Orphie & Magus, moving its rating from B 53 to A 79. Updated the flag handoff for Hoshimi Miyabi / Von Lycaon / Soukaku, now B+ 63.",
        "Added separate rotations and two-scenario ratings for 10 teams with fully unlocked Vivian Potential and one with fully unlocked Ju Fufu Potential. Yixuan / Dialyn / fully unlocked Ju Fufu is now S 90.",
      ],
    },
  },
  ...earlyDecemberReleases,
] as const satisfies readonly ReleaseNote[];
