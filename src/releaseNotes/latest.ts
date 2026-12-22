import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261222-import-recovery-scan147',
  date: '2026-12-22',
  title: '扫描更稳，快读安装可复用本机资料',
  scope: '画面扫描 1.4.7、资产快读 1.2.9、图鉴',
  changes: [
    '扫描和补标回到仓库顶部时会核对盘面。选中框闪动或滚动条短暂偏移时，先等画面恢复再继续。',
    '快读升级会优先使用已校验的本机资料。下载超时可从安装反馈页获取 ZIP，原名放在安装包旁再重试。',
    '快读连接失败时会给出更具体的处理建议。多个页面打开图鉴时会共用图片缓存，遇到限流后按提示时间重试。',
  ],
  english: {
    title: 'Steadier scanning and easier Quick Read setup',
    scope: 'Screen Scan 1.4.7, Asset Quick Read 1.2.9 and the catalog',
    changes: [
      'Scanning and marking now check the inventory view at the top and wait for brief selection or scrollbar movement to settle.',
      'Quick Read setup reuses verified local files. If a download times out, get the ZIP from the feedback page, keep its original name beside the installer and retry.',
      'Quick Read offers more specific troubleshooting steps. Catalog tabs share cached images and respect the retry time when downloads are limited.',
    ],
  },
} as const satisfies ReleaseNote
