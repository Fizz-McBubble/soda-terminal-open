import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20270102-download-choice',
  date: '2027-01-02',
  title: '下载慢时可换用国内镜像',
  scope: '扫描与导入',
  changes: [
    '「国内直连」改名为「国内镜像」。切换后浏览器会从头下载，想继续上次的进度请点原下载按钮。',
    '再次打开网页或检查安装包版本时，如果连接突然中断，网页会自动重试一次。',
    '等待资产快读启动时，网页会逐渐减少连接尝试，仍会等待 30 秒。',
  ],
  english: {
    title: 'Switch mirrors when a download slows down',
    scope: 'Scan & Import',
    changes: [
      'The China mirror button now sits beside Download. Switching starts over in your browser. Use Download to resume.',
      'If the connection drops when you revisit the site or check an installer version, the page retries once.',
      'The page checks less often while waiting for Quick Read to open. The connection timeout is still 30 seconds.',
    ],
  },
} as const satisfies ReleaseNote
