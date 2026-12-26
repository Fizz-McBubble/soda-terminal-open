import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261227-appearance-loadout',
  date: '2026-12-27',
  title: '全站浅深色切换，配装时看清当前角色和盘位',
  scope: '外观、队伍配装、代理人养成、扫描与导入',
  changes: [
    '首次打开时跟随系统外观。在 Soda 标志旁点太阳或月亮即可切换，手机先打开导航。选择保存在本机，切换页面后仍然生效。',
    '队伍配装用同一种颜色标出当前队员和选中盘位。宽屏展示角色立绘和转动的唱片，窄屏优先显示盘位与词条。仍可切换全队 18 槽，配装规则和评分不变。',
    '养成目录把稀有度、属性和特性移到头像外。即将登场的代理人也能从目录查看预估材料。',
    '扫描与快读都支持国服和国际服。画面扫描要求游戏为简体中文或英文，只更新 S 级驱动盘。',
  ],
  english: {
    title: 'Light and dark themes, with clearer squad and Disc selection',
    scope: 'Appearance, Team Loadouts, Agent Development and Scan & Import',
    changes: [
      'Soda starts with your system theme. Select the sun or moon next to the Soda logo to switch. On mobile, open the navigation menu first. Your choice stays on this device across pages.',
      'The active Agent and selected slot now share a highlight. Wide screens show Agent art and a rotating record. Smaller screens give priority to Disc stats. The 18-slot view, loadout rules and scores are unchanged.',
      'Rank, Attribute and Specialty icons now sit beside Agent portraits. Open upcoming Agents from the same directory to estimate materials.',
      'Screen Scan and Quick Read both support mainland China and global servers. Screen Scan requires Simplified Chinese or English in the game and only updates S-Rank Drive Discs.',
    ],
  },
} as const satisfies ReleaseNote
