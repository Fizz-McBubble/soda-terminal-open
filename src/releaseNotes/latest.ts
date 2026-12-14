import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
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
} as const satisfies ReleaseNote
