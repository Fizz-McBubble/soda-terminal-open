import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20270102-installer-mirrors',
  date: '2027-01-02',
  title: '导入工具新增国内直连',
  scope: '扫描与导入',
  changes: [
    '画面扫描和资产快读都可以选「国内直连」。网页下载慢或中断时，会突出显示这个入口。',
    '切换后，浏览器会从头下载安装包。想接着上次的进度下载，请继续用原下载按钮。',
  ],
  english: {
    title: 'A China mirror for both import tools',
    scope: 'Scan & Import',
    changes: [
      'Screen Scan and Quick Read now offer a China mirror. The link is highlighted when a download is slow or interrupted.',
      'Switching restarts the download in your browser. To resume a previous transfer, use the original download button.',
    ],
  },
} as const satisfies ReleaseNote
