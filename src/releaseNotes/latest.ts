import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20270102-catalog-downloads',
  date: '2027-01-02',
  title: '下载工具时，图鉴会让出带宽',
  scope: '图鉴与导入工具',
  changes: [
    '多个标签页同时补齐图鉴时，会尽量共用已下载的图片。下载工具遇到拥堵时，图鉴会暂停补齐，之后自动继续。',
    '国内镜像适合从头下载。要接着上次的进度下载，请用原下载按钮。',
    '下载中断时，网页会区分请求过多、服务繁忙和网络断开，提示你如何继续。',
  ],
  english: {
    title: 'Tool downloads get priority over catalog images',
    scope: 'Catalog & import tools',
    changes: [
      'Open tabs can share downloaded images. When a tool download slows due to congestion, catalog downloads pause and resume automatically.',
      'Use the China mirror for a new download. To resume a previous transfer, use the original download button.',
      'If a download stops, the page tells you whether there were too many requests, the service was busy, or the connection dropped.',
    ],
  },
} as const satisfies ReleaseNote
