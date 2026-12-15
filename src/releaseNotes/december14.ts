import type { ReleaseNote } from './data'

export const december14Releases = [
  {
    id: '20261214-two-teams',
    date: '2026-12-14',
    title: '一个仓库，怎么给两队分盘？',
    scope: '英文首页与配装示例',
    changes: [
      '英文首页新增双队示例。首次使用时，不用创建账户或导入数据，就能查看六名代理人的 36 个盘位。',
      '跟着示例保存第一队，再在「再组一队」里勾选它。下一次推荐会避开这三名代理人和他们的 18 张盘。',
    ],
    english: {
      title: 'How do you gear two teams from one inventory?',
      scope: 'English home page and Team Loadouts',
      changes: [
        'New to Soda Terminal? Explore all 36 Drive Disc slots for six Agents from the English home page before creating an account or importing anything.',
        'See how to save Team 1 and check its plan under Build Another Team. The next recommendation skips those three Agents and their 18 Discs.',
      ],
    },
  },
  {
    id: '20261214-team-rotations',
    date: '2026-12-14',
    title: '推荐队伍怎么起手、怎么接招',
    scope: '队伍配装与打法要点',
    changes: [
      '知更鸟、卢西娅、挽昼新增毕业评级 A+ 88 分。知更鸟开大后快支卢西娅，打完第五段普攻开梦境，再交给挽昼。',
      '赛维里安 14 队、满潜薇薇安 5 队和仪玄 1 队补齐参考轮转。在「打法要点」里看谁先上场、失衡时谁接招，以及下一轮怎么攒资源。',
      '推荐站位跟随开场调整，已保存的站位和手动选择保持不变。',
    ],
    english: {
      title: 'Openers and handoffs for recommended teams',
      scope: 'Team Loadouts and rotation tips',
      changes: [
        'Robin, Lucia and Sunbringer now have an A+ rating of 88 with the reference builds. Open with Robin’s Ultimate, Quick Assist to Lucia and finish her fifth Basic hit to enter Dream before switching to Sunbringer.',
        'Added reference rotations for 14 Severian teams, 5 teams with Vivian at full Potential and 1 Yixuan team. Check who opens, who takes the Stun window and how to prepare for the next cycle.',
        'Recommended positions follow the opener. Saved positions and manual selections stay as you set them.',
      ],
    },
  },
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
] as const satisfies readonly ReleaseNote[]
