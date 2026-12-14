import type { ReleaseNote } from './data'
import { releaseHistory } from './history'

export const earlyDecemberReleases = [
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
  {
    id: '20261206-box-p6-bangboo-expansion',
    date: '2026-12-07',
    title: '满潜长尾评级、全邦布阵营体系排序与全角色技能推荐校准',
    scope: '队伍配装与养成',
    changes: [
      '新增满潜薇薇安和满潜橘福福的队伍评级，仍可切换到原有未激发玩法。',
      '邦布双场对照扩至 44 队／98 组，43 只邦布的推荐考虑本队阵营、专属代理人与技能效果。同体系参考的收益区间使用相同星级和体系的实算样本。',
      '赛维里安／琉音和菲欧妮／维琳娜的同核心替位合并显示，各队保留自己的评级、配装和打法。替位接管主输出时按实际队伍展示。',
      '补充星见雅／莱卡恩／苍角与零号·安比／扳机／奥菲丝的攻略打法。',
      '全量校准 64 名代理人技能推荐：修正挽昼（普攻与特殊／终结同步优先）及朱鸢、艾莲、零号·安比、赛维里安、克拉蕾等主 C 的核心技能分组；消除简、凯撒、柳、赛斯的排序与等级倒挂；纯核心拐辅助与传统击破（妮可、丽娜、苍角、潘引壶、知更鸟等）不再默认推荐耗仓鼠笼的 12 级。',
    ],
    english: {
      title: 'More Potential ratings, Bangboo comparisons, and updated skill recommendations',
      scope: 'Team Builds and Agent Builds',
      changes: [
        'Added ratings for teams with fully unlocked Vivian and Ju Fufu Potential. Their original unawakened playstyles are still available.',
        'Bangboo comparisons now cover 44 teams and 98 scenario pairs. Recommendations for all 43 Bangboo consider faction, required Agents and skill effects. Ranges for similar teams use calculated samples at the same star level and archetype.',
        'Substitutions for Severian / Dialyn and Phoenix / Velina are grouped. Each keeps its rating, build and rotation. When a substitute takes over as main DPS, the card reflects that lineup.',
        'Added guide rotations for Hoshimi Miyabi / Von Lycaon / Soukaku and Soldier 0 - Anby / Trigger / Orphie & Magus.',
        'Recalibrated skill recommendations for all 64 Agents. Sunbringer’s Basic Attack, Special Attack and Ultimate should progress together. Corrected skill groups for damage dealers including Zhu Yuan, Ellen, Soldier 0 - Anby, Severian and Claret, and fixed inconsistent priorities for Jane Doe, Caesar, Tsukishiro Yanagi and Seth. The default recommendations no longer spend a Living Drive on Lv. 12 for core-focused supports and conventional Stun Agents such as Nicole, Rina, Soukaku, Pan Yinhu and Robin.',
      ],
    },
  },
  {
    id: '20261206-box-severian-yuzuha-handoff',
    date: '2026-12-06',
    title: '修正赛维里安柚叶队的首轮交接',
    scope: '队伍配装',
    changes: [
      '琉音／赛维里安／柚叶的固定轴补明「送客！」升级终结的条件，以及首轮终结接「苍风影猎」后柚叶回场续「狸之愿」的顺序。',
    ],
    english: {
      title: 'Clarified the opening handoff in Severian’s Yuzuha team',
      scope: 'Team Builds',
      changes: [
        'The Dialyn / Severian / Yuzuha rotation now explains when Dialyn’s upgraded Chain Attack can hand off to an Ultimate, and when Yuzuha returns to renew her buff after Severian’s first Ultimate and follow-up attack.',
      ],
    },
  },
  {
    id: '20261206-box-severian-fixed-axes',
    date: '2026-12-06',
    title: '补齐三支赛维里安队的固定轴',
    scope: '队伍配装',
    changes: [
      '新增耀嘉音／琉音／赛维里安、琉音／赛维里安／柚叶、耀嘉音／诺姆／赛维里安的固定轴。三队沿用 S90、S91、A+88。',
      '诺姆队的评级轴采用炮台、快速支援和常规失衡连携。',
    ],
    english: {
      title: 'Added fixed rotations for three Severian teams',
      scope: 'Team Builds',
      changes: [
        'Added fixed rotations for Astra Yao / Dialyn / Severian, Dialyn / Severian / Yuzuha, and Astra Yao / Norma / Severian. The ratings remain S 90, S 91 and A+ 88.',
        'The rated Norma rotation uses the turret, Quick Assist and regular Chain Attacks during Stun.',
      ],
    },
  },
  {
    id: '20261206-box-mainstay-guidance',
    date: '2026-12-06',
    title: '补齐爱芮／耀嘉音／维琳娜的固定轴',
    scope: '队伍配装',
    changes: [
      '选中爱芮／耀嘉音／维琳娜后，可查看耀嘉音起手、维琳娜快速支援交接和爱芮蓄力爆发的完整打法。评级沿用 A72。',
    ],
    english: {
      title: 'Added a fixed rotation for Aria, Astra Yao and Velina',
      scope: 'Team Builds',
      changes: [
        'The selected team’s guide covers Astra Yao’s opener, Velina’s Quick Assist handoff and Aria’s charged burst. Its rating remains A 72.',
      ],
    },
  },
  {
    id: '20261206-box-playbook-p6',
    date: '2026-12-06',
    title: '队伍打法分层，新增满潜薇薇安评级',
    scope: '队伍配装',
    changes: [
      '选中队伍后在「打法要点」查看关键前提和操作。主流队直接显示开场、交接与爆发，常规队先看简明要点，较长的循环可展开。',
      '补上琉音／赛维里安／柚叶、诺姆／赛维里安／柚叶和琉音／洛克茜／赛维里安的操作要点。',
      '维琳娜／满潜薇薇安／柚叶新增独立固定轴，双场评级为 S93，未激发打法仍为 A+88。',
    ],
    english: {
      title: 'More detailed team rotations and a fully unlocked Vivian reference',
      scope: 'Team Builds',
      changes: [
        'Play Tips show the prerequisites and the rotation for the selected team. Popular teams show their opening, handoff and burst directly. Other teams show the essentials, with an expandable long rotation where available.',
        'Added play tips for Dialyn / Severian / Yuzuha, Norma / Severian / Yuzuha, and Dialyn / Roxy / Severian.',
        'Velina / fully unlocked Vivian / Yuzuha has a separate fixed rotation rated S 93 across two scenarios. The unawakened playstyle remains A+ 88.',
      ],
    },
  },
  {
    id: '20261206-box-mainstream-operations',
    date: '2026-12-06',
    title: '补齐 21 支主流队伍的手法',
    scope: '队伍配装',
    changes: [
      '新增 14 支队伍的固定轴手法和 7 支队伍的攻略参考，可在选中对应打法后查看使用条件、开场、交接和爆发。',
      '包括赛维里安／琉音／千夏、赛维里安／诺姆／千夏、仪玄／卢西娅／扳机等队。沿用各队现有评级。',
    ],
    english: {
      title: 'Added play tips for 21 popular teams',
      scope: 'Team Builds',
      changes: [
        'Added fixed rotations for 14 teams and guide references for seven. The selected playstyle shows its conditions, opener, handoff and burst.',
        'Teams include Severian / Dialyn / Sunna, Severian / Norma / Sunna, and Yixuan / Lucia / Trigger. Their ratings are unchanged.',
      ],
    },
  },
  {
    id: '20261206-box-selected-play',
    date: '2026-12-06',
    title: '合并队伍手法和使用条件，补齐核心替位',
    scope: '队伍推荐、阵营判定与代理人养成',
    changes: [
      '挽昼／知更鸟的六支替位归到同一核心卡。每支队保留独立评级、配装和打法。其他有阵容来源的同核心搭配也补做了归组。',
      '切换打法时，使用条件和手法一起更新。星见雅／南宫羽／柚叶补充攻略参考，仪玄／橘福福／卢西娅复算满潜固定轴，评级仍为 A78。',
      '修正罗斯凯利法阵营的追加能力判定。补齐挽昼、知更鸟、菲欧妮、赛维里安和蕾米埃尔的养成字段。',
    ],
    english: {
      title: 'Team rotation conditions and same-core substitutions',
      scope: 'Team recommendations, faction conditions, and Agent Builds',
      changes: [
        'Six Sunbringer / Robin substitutions share a core card. Each retains its own rating, build and play tips. Other lineups with evidence for the same core are grouped too.',
        'Switching playstyles updates the conditions and rotation together. Hoshimi Miyabi / Nangong Yu / Yuzuha has a guide reference. Yixuan / Ju Fufu / Lucia was recalculated with fully unlocked Potential and remains A 78.',
        'Corrected the Roscaelifer faction requirement for Additional Abilities. Filled development fields for Sunbringer, Robin, Phoenix, Severian and Remielle Dan.',
      ],
    },
  },
  {
    id: '20261206-phoenix-chain-bangboo',
    date: '2026-12-06',
    title: '复核菲欧妮队连携手法的邦布排序',
    scope: '队伍邦布推荐与适配说明',
    changes: [
      '菲欧妮／蕾米埃尔／维琳娜采用失衡接菲欧妮连携的手法时，1 星超极杰克在两种防御设定均领先 1 星艾瑞儿，进入推荐首位。',
      '适配说明并列展示连携与无连携结果，两种手法的首选不同。比较使用同一配装与星级。',
    ],
    english: {
      title: 'Bangboo ranking reviewed for Phoenix’s Chain Attack',
      scope: 'Team Bangboo recommendations and compatibility notes',
      changes: [
        'When Phoenix / Remielle Dan / Velina uses Phoenix’s Chain Attack after Stun, 1-star Ultra Jake leads 1-star Ariel in both DEF scenarios and becomes the first recommendation.',
        'Compatibility notes show the results with and without the Chain Attack. The two rotations have different leaders, at the same build and star level.',
      ],
    },
  },
  {
    id: '20261206-matched-bangboo-outcomes',
    date: '2026-12-06',
    title: '补充高频队伍邦布整队对照',
    scope: '队伍邦布推荐与适配说明',
    changes: [
      '挽昼／知更鸟／扳机、蕾米埃尔／维琳娜／满潜薇薇安、菲欧妮／蕾米埃尔／维琳娜，新增对应星级的邦布整队双场对照。',
      '罗宾在蕾米埃尔／维琳娜／满潜薇薇安队的同条件对照中领先艾瑞儿，已接入推荐顺序。各队可在邦布「适配说明」查看比较条件和收益。',
    ],
    english: {
      title: 'More full-team Bangboo comparisons for popular lineups',
      scope: 'Team Bangboo recommendations and compatibility notes',
      changes: [
        'Added comparisons at the relevant star levels for Sunbringer / Robin / Trigger, Remielle Dan / Velina / fully unlocked Vivian, and Phoenix / Remielle Dan / Velina across two scenarios.',
        'Robin ranks ahead of Ariel with matched conditions in the Remielle Dan / Velina / fully unlocked Vivian team. Open a Bangboo’s compatibility notes to see the conditions and impact.',
      ],
    },
  },
  {
    id: '20261205-full-potential-and-encounter-review',
    date: '2026-12-05',
    title: '补充满潜评级与挽昼危局实战对照',
    scope: '队伍评级、实战对照与快读说明',
    changes: [
      '补充 14 支薇薇安队和 3 支橘福福队的满潜默认评级、配装与手法。原未激发打法仍可选择。',
      '挽昼与知更鸟的四支击破替位队可查看异构·库萨里库的实战通关分。固定轴伤害对照也可在同一处查看。',
      '更新国服 3.4 快读说明，补上已核对的范围。正式网页升级路由依赖。',
    ],
    english: {
      title: 'More fully unlocked Potential ratings and Sunbringer encounter references',
      scope: 'Team ratings, encounter references, and Quick Read guidance',
      changes: [
        'Added default ratings, builds and rotations for 14 fully unlocked Vivian teams and three fully unlocked Ju Fufu teams. The unawakened playstyles are still available.',
        'Four Stun substitutions for Sunbringer and Robin now show actual clear scores for the Kusrikku encounter alongside fixed-rotation damage comparisons.',
        'Updated the verified scope of Quick Read for the Chinese 3.4 client and upgraded the website’s routing dependency.',
      ],
    },
  },
  {
    id: '20261205-recovery-and-team-build-choices',
    date: '2026-12-05',
    title: '修复快读撤销，区分评级实装与攻略配装',
    scope: '账户备份、阵容配装与版本数据',
    changes: [
      '从账户备份恢复后，可撤销仍与备份资产匹配的快读导入。缺少撤销校验信息的旧备份可以导出导入前资产，恢复成独立账户。',
      '南宫羽的四支阵容可分别选择评级实装和攻略配装。所选方案会带入仓库配装，保存后再打开仍可查看。',
      '版本采集保留待实装角色的排期状态，开放后再进入可拥有目录。',
    ],
    english: {
      title: 'Fixed Quick Read undo and separated rating builds from guide builds',
      scope: 'Backups, Team Builds, and game data',
      changes: [
        'After restoring a backup, you can undo a Quick Read import that still matches its recorded assets. For old backups lacking undo verification, export the pre-import assets and restore them to a separate account.',
        'Four Nangong Yu teams offer a choice between the rating build and the guide build. The selected build is used for inventory fitting and is retained when you reopen a save.',
        'Upcoming Agents retain their scheduled status and enter the ownable catalog only when released.',
      ],
    },
  },
  {
    id: '20261205-quick-assist-and-full-potential',
    date: '2026-12-05',
    title: '补齐南宫羽快支配装与薇薇安满潜评级',
    scope: '队伍评级、手法与阵容配装',
    changes: [
      '耀嘉音／南宫羽／普罗米娅以开场快支打法更新为 B59。南宫羽接到耀嘉音的快速支援时，可用静听嘉音 4 件＋法厄同之歌 2 件。',
      '蕾米埃尔·丹／维琳娜／薇薇安新增满潜默认打法 S+95。原未激发潜能的 S92 打法仍可查看。',
      '挽昼／知更鸟搭配洛克茜、扳机已在同等投入下完成空邦布位与同带 1 星梦游布的双场对照，两队继续为 A+83、A+87。',
    ],
    english: {
      title: 'Nangong Yu Quick Assist builds and a fully unlocked Vivian rating',
      scope: 'Team ratings, rotations, and Team Builds',
      changes: [
        'Astra Yao / Nangong Yu / Promeia moves to B 59 with a Quick Assist opener. If Nangong Yu takes Astra Yao’s Quick Assist, use 4-pc Shining Aria and 2-pc Phaethon’s Melody.',
        'Remielle Dan / Velina / Vivian has a new fully unlocked default at S+ 95. The unawakened S 92 playstyle is still visible.',
        'Sunbringer / Robin with Roxy or Trigger was compared in two scenarios both without a Bangboo and with the same 1-star Sleepwalkerboo. The ratings remain A+ 83 and A+ 87.',
      ],
    },
  },
  {
    id: '20261205-team-loadout-continuity',
    date: '2026-12-05',
    title: '按阵容看配装与音擎，优化邦布推荐',
    scope: '养成、仓库配装与队伍评级',
    changes: [
      '养成页选择三人阵容后，可查看该队驱动盘和音擎建议，并直接按阵容用仓库配装。保存后仍可恢复所选配装方向。',
      '逐条复核 29 条旧配装绑定，28 条完整沿用。耀嘉音／南宫羽／普罗米娅保留已核实的耀嘉音套装，南宫羽的静听嘉音按快支条件显示。',
      '挽昼／知更鸟／洛克茜和扳机两队的赤翼夜曲方案分别更新为 A+83、A+87。丽娜穿透方案可按战斗条件比较。',
      '寻宝布、扑击布加入固定配装的双场对照。对应阵容的邦布建议同时参考已验证的整队伤害、触发条件和星级。',
    ],
    english: {
      title: 'Lineup-specific discs and W-Engines, with better Bangboo suggestions',
      scope: 'Agent Builds, inventory fitting, and team ratings',
      changes: [
        'Select a trio in Agent Builds to see its discs and W-Engines and to fit it from your inventory. Reopening a save restores the selected build direction.',
        'Reviewed 29 previous build references and carried 28 forward in full. Astra Yao / Nangong Yu / Promeia retains Astra Yao’s verified set. Nangong Yu’s Shining Aria recommendation is shown with the Quick Assist condition.',
        'The Bloodwing Nocturne builds for Sunbringer / Robin with Roxy or Trigger are now A+ 83 and A+ 87. The Rina PEN build can be compared under different combat conditions.',
        'Exploreboo and Brawlerboo have two-scenario comparisons using fixed builds. Recommendations account for verified team damage, activation conditions and star level.',
      ],
    },
  },
  {
    id: '20261204-remielle-and-potential-ratings',
    date: '2026-12-04',
    title: '修正蕾米埃尔队伍评级，补齐两支满潜打法',
    scope: '队伍评级与手法',
    changes: [
      '按强化特殊技的实际能量消耗复算 116 条蕾米埃尔·丹相关玩法，并同步对应的输出手法。星见雅／爱芮／蕾米埃尔·丹默认打法更新为 A+86。',
      '星见雅／薇薇安／柚叶新增满潜默认打法 A77。伊芙琳／橘福福／莱特新增满潜默认打法 B+61。原打法与评级仍可查看。',
      '邦布建议补充梦游布 1 星、帕姆 5 星在挽昼／知更鸟不同替换队中的触发条件与双场对照结果。',
    ],
    english: {
      title: 'Corrected Remielle Dan ratings and added two fully unlocked rotations',
      scope: 'Team ratings and rotations',
      changes: [
        'Recomputed 116 Remielle Dan playstyles using the actual Energy cost of EX Special Attacks and updated their rotations. Hoshimi Miyabi / Aria / Remielle Dan now defaults to A+ 86.',
        'Hoshimi Miyabi / Vivian / Yuzuha adds a fully unlocked default at A 77. Evelyn / Ju Fufu / Lighter adds one at B+ 61. The original ratings and rotations remain available.',
        'Bangboo suggestions describe activation and two-scenario results for 1-star Sleepwalkerboo and 5-star Pom-Pom across Sunbringer / Robin variants.',
      ],
    },
  },
  {
    id: '20261204-lineup-builds-and-bangboo',
    date: '2026-12-04',
    title: '补齐挽昼替换队评级，按阵容查看配装',
    summary:
      '补齐挽昼与知更鸟的四支替换队评级。养成可按阵容切换驱动盘建议，邦布推荐会显示适配条件与技能参考。',
    sections: [
      {
        title: '队伍评级',
        changes: [
          '挽昼／知更鸟搭配扳机为 A+86、洛克茜为 A+82、丽娜为 A+81、珂蕾妲为 A76。四队均采用常规毕业配装，完成两场 180 秒结算。',
          '简／薇薇安／柚叶新增满潜打法，评级为 A74。可继续查看原先的打法与评级。',
        ],
      },
      {
        title: '代理人养成',
        changes: [
          '挽昼可在星之碑通用方案与知更鸟／丽娜队的穿透方案之间切换。洛克茜搭配挽昼／知更鸟时可查看赤翼夜曲方案。',
          '星之碑和赤翼夜曲的套装效果已同步到养成和仓库的驱动盘资料。',
          '修复养成列表首行选中描边被挡住的问题。',
          '恢复仍适用的技能养成顺序，补齐队伍属性面板的条件说明。',
        ],
      },
      {
        title: '邦布与账户',
        changes: [
          '补齐梦游布和「帕姆」的额外能力、受益代理人与技能倍率。资产中心可保存自己拥有的邦布星级。',
          '改善账户备份恢复。长名称可直接生成恢复副本，校验通过的待处理快读结果可在副本中继续核对导入。',
        ],
      },
    ],
    english: {
      title: 'Rated four Sunbringer variants and added lineup-specific builds',
      summary:
        'Added ratings for four Sunbringer / Robin variants. Switch disc recommendations by lineup, and see activation conditions and skill references for suggested Bangboo.',
      sections: [
        {
          title: 'Team ratings',
          changes: [
            'Sunbringer / Robin with Trigger is A+ 86, with Roxy A+ 82, with Rina A+ 81, and with Koleda A 76. All four use standard endgame builds and two 180-second scenarios.',
            'Added a fully unlocked playstyle for Jane Doe / Vivian / Yuzuha at A 74. The original playstyle and rating remain available.',
          ],
        },
        {
          title: 'Agent Builds',
          changes: [
            'Switch Sunbringer between the general Monument of the Star build and the PEN build with Robin and Rina. Roxy can view the Bloodwing Nocturne build with Sunbringer and Robin.',
            'Monument of the Star and Bloodwing Nocturne set effects are visible in Agent Builds and the disc catalog.',
            'Fixed a clipped selection outline in the first Agent Builds row.',
            'Restored applicable skill priorities and added conditions for team stats.',
          ],
        },
        {
          title: 'Bangboo and accounts',
          changes: [
            'Added Additional Abilities, eligible Agents and skill multipliers for Sleepwalkerboo and Pom-Pom. Save the stars of Bangboo you own in My Assets.',
            'Improved backup recovery. Long names can be used for recovery copies, and verified pending Quick Read results can be reviewed and imported from the copy.',
          ],
        },
      ],
    },
  },
  {
    id: '20261203-asset-quick-read-124',
    date: '2026-12-03',
    title: '资产快读 1.2.4 支持国服 3.4',
    scope: '扫描与导入',
    changes: [
      '资产快读更新至 1.2.4（Bridge 1.1.2），适配国服 3.4 协议，恢复扫描与导入页的实时一键读取与下载入口。',
      '支持读取国服 3.4 的新代理人、新驱动盘星之碑和赤翼夜曲，以及代理人等级、晋阶与装备归属。',
      '已安装 1.2.0 至 1.2.3 的用户可直接运行新安装器升级；未读到的潜能字段仍保留原值。',
    ],
    english: {
      title: 'Quick Read 1.2.4 supports the Chinese 3.4 client',
      scope: 'Scan & Import',
      changes: [
        'Quick Read 1.2.4 with Bridge 1.1.2 supports the Chinese 3.4 protocol and restores the live Quick Read action and download.',
        'Reads new Agents and the Monument of the Star and Bloodwing Nocturne sets, plus Agent levels, promotions and equipment assignments.',
        'Upgrade directly from 1.2.0 through 1.2.3. Existing Potential is kept if the read does not include it.',
      ],
    },
  },
  {
    id: '20261203-team-rating-astra-calibration',
    date: '2026-12-03',
    title: '3.4 队伍评级与手法校准',
    scope: '队伍配装',
    changes: [
      '潜能角色的新评级默认按满潜计算。橘福福搭配伊芙琳／耀嘉音为 B+65，搭配诺姆／琉音为 B56，搭配赛维里安／千夏为 A+87。',
      '输出手法补充耀嘉音终结后的两次支援转连携。伊芙琳接第一段，橘福福接第二段。',
      '星见雅／蕾米埃尔·丹／维琳娜按属性异常更新至 A+89。仪玄／琉音／卢西娅更新至 A+84。两队补充实算配装和输出手法。',
      '国服 3.4 资产快读适配完成前，扫描与导入页暂隐藏旧版实时读取与下载入口；已有快读文件导入与画面扫描 1.3.3 照常可用。',
    ],
    english: {
      title: 'Version 3.4 team rating and rotation updates',
      scope: 'Team Builds',
      changes: [
        'New ratings default to fully unlocked Potential for Agents who have it. Ju Fufu with Evelyn / Astra Yao rates B+ 65, with Norma / Dialyn B 56, and with Severian / Sunna A+ 87.',
        'Added Astra Yao’s two Assist-to-Chain handoffs after her Ultimate. Evelyn takes the first and Ju Fufu takes the second.',
        'Hoshimi Miyabi / Remielle Dan / Velina moves to A+ 89 in Anomaly. Yixuan / Dialyn / Lucia moves to A+ 84. Both show the builds and rotations used.',
        'While Quick Read was being adapted for the Chinese 3.4 client, the old live read and download were hidden. Existing Quick Read files and Screen Scan 1.3.3 still worked.',
      ],
    },
  },
  {
    id: '20261203-development-and-potential-34',
    date: '2026-12-03',
    title: '3.4 养成、锋御配队与满潜手法',
    summary: '复核全部 64 名已实装代理人的养成建议，并更新部分锋御队和满潜队的实算评级与手法。',
    sections: [
      {
        title: '代理人养成',
        changes: [
          '补齐挽昼的锐能面板、满锐暴条件和音擎、盘位备选。补回赛维里安、菲欧妮和蕾米埃尔·丹的毕业参考。',
          '橘福福、薇薇安采用国服当前技能优先级。已开放潜能的 13 名代理人都可按实际潜能查看养成建议。',
        ],
      },
      {
        title: '队伍配装',
        changes: [
          '挽昼／知更鸟／诺姆 S94，克拉蕾／知更鸟／洛克茜 S93，挽昼／知更鸟／橘福福 S92。挽昼与知更鸟搭配珂蕾妲、丽娜、扳机或洛克茜时可查看各自手法。',
          '同配装下，伊芙琳／橘福福／诺姆从潜能 0 的 B+62 到满潜 B+64，普罗米娅／薇薇安／柚叶从 A77 到 A+82。选择对应打法可查看实算条件与手法。',
        ],
      },
    ],
    english: {
      title: 'Version 3.4 build guidance, Stun teams, and Potential rotations',
      summary:
        'Reviewed build guidance for all 64 released Agents and updated calculated ratings and rotations for selected Stun and fully unlocked Potential teams.',
      sections: [
        {
          title: 'Agent Builds',
          changes: [
            'Added Sunbringer’s Sheer Force stats, conditions for maximum Sheer CRIT, and alternative W-Engines and disc slots. Restored endgame references for Severian, Phoenix and Remielle Dan.',
            'Ju Fufu and Vivian use the Chinese client’s current skill priorities. All 13 Agents with unlocked Potential have guidance for their actual Potential level.',
          ],
        },
        {
          title: 'Team Builds',
          changes: [
            'Sunbringer / Robin / Norma is S 94, Claret / Robin / Roxy S 93, and Sunbringer / Robin / Ju Fufu S 92. Sunbringer and Robin with Koleda, Rina, Trigger or Roxy show their own rotations.',
            'With unchanged builds, Evelyn / Ju Fufu / Norma goes from B+ 62 at Potential 0 to B+ 64 fully unlocked, and Promeia / Vivian / Yuzuha from A 77 to A+ 82. Select the playstyle to see the conditions and rotation.',
          ],
        },
      ],
    },
  },
  {
    id: '20261202-game-data-34-phase1',
    date: '2026-12-02',
    title: '更新 3.4 图鉴与养成',
    scope: '图鉴、养成与队伍配装',
    changes: [
      '挽昼、知更鸟及一期新装备、邦布已加入目录。养成页可查看新角色配装与队伍建议。',
      '队伍榜单按 3.4 的实际机制增量复核，更新叶瞬光与琉音的三人配队评级和顺序，并补充近期代理人的社区配队与替位。',
      '国服 3.4 的资产快读仍在适配，导入旧快读结果与画面扫描仍可使用。',
    ],
    english: {
      title: 'Updated the catalog and Agent Builds for 3.4',
      scope: 'Catalog, Agent Builds, and Team Builds',
      changes: [
        'Sunbringer, Robin and first-half equipment and Bangboo have joined the catalog. See the new Agents’ builds and team recommendations in Agent Builds.',
        'Reviewed 3.4 mechanical changes, updated Ye Shunguang and Dialyn trio ratings and ordering, and added community team suggestions and substitutions for recent Agents.',
        'Quick Read adaptation for the Chinese 3.4 client was in progress. Importing previous Quick Read results and Screen Scan remained available.',
      ],
    },
  },
  {
    id: '20261202-scanner-133',
    date: '2026-12-02',
    title: '画面扫描 1.3.3 支持两套新驱动盘',
    scope: '扫描与导入',
    changes: ['更新星之碑与赤翼夜曲的识别词典。可从 1.3.2 直接升级。'],
    english: {
      title: 'Screen Scan 1.3.3 recognizes two new Drive Disc sets',
      scope: 'Scan & Import',
      changes: [
        'Updated recognition for Monument of the Star and Bloodwing Nocturne. You can upgrade directly from 1.3.2.',
      ],
    },
  },
  {
    id: '20261202-box-team-families',
    date: '2026-12-02',
    title: '合并同核心队伍，修正队伍体系',
    scope: '队伍配装',
    changes: [
      '叶瞬光、琉音队的照、千夏和耀嘉音方案可在同一张卡里切换。每种搭配显示自己的评级。',
      '同分打法按队伍机制确定默认体系。星见雅、蕾米埃尔·丹、维琳娜编队归入属性异常。',
    ],
    english: {
      title: 'Grouped same-core teams and corrected damage archetypes',
      scope: 'Team Builds',
      changes: [
        'Switch between Zhao, Sunna and Astra Yao on the same Ye Shunguang and Dialyn team card. Each lineup shows its own rating.',
        'Tied playstyles are assigned to the archetype that fits their mechanics. Hoshimi Miyabi / Remielle Dan / Velina is listed under Anomaly.',
      ],
    },
  },
  ...releaseHistory,
] as const satisfies readonly ReleaseNote[]
