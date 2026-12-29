import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261229-saved-disc-details',
  date: '2026-12-29',
  title: '重开队伍方案可查看每张驱动盘的评分',
  summary: '新保存的队伍方案会保留三名代理人各自六张盘的评分和命中依据。',
  sections: [
    {
      title: '队伍配装',
      changes: [
        '重开方案时，可以逐张核对初始词条和强化命中。旧方案缺少记录，或盘面已变化时，不显示原评分。',
        '试配入口使用方形头像。窄屏上也能看全已保存队伍的三名代理人和邦布。',
      ],
    },
    {
      title: '导入与网页更新',
      changes: [
        '在扫描页选中账户备份时，可转到备份恢复流程。取消操作不会写入账户。',
        '快读连接失效后，可重新连接。工具无法确认停止时，请先检查工具状态。重新连接不会自动重启任务或导入结果。',
        '网页确认版本过期后会暂停操作。新版校验通过后，空闲首页会自动刷新。在其他页面请点「更新网页」。若校验失败，请联网后重试更新。',
      ],
    },
  ],
  english: {
    title: 'Review individual Disc scores in saved team builds',
    summary:
      'New team saves keep scores and matching substat rolls for all six Discs on each of the three Agents.',
    sections: [
      {
        title: 'Team Builds',
        changes: [
          'Reopen a build to check starting substats and upgrade rolls separately. Scores are hidden when an older save lacks those details or the Disc has changed.',
          'The trial entry uses a square portrait. Saved teams show all three Agents and the Bangboo even on narrow screens.',
        ],
      },
      {
        title: 'Imports and website updates',
        changes: [
          'If you select an account backup on the scan page, you can open the restore flow. Cancelling leaves your account unchanged.',
          'Reconnect if your Quick Read connection expires. If the tool cannot confirm that reading stopped, check its status first. Reconnecting will not restart a read or import results automatically.',
          'When a page is confirmed out of date, it pauses until you update. Once the new files are verified, Home refreshes when idle. On other pages, select Update page. If verification fails, reconnect and retry the update.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
