import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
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
} as const satisfies ReleaseNote
