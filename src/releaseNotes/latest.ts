import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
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
} as const satisfies ReleaseNote
