import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261230-saved-disc-details',
  date: '2026-12-30',
  title: '重开队伍方案可查看每张驱动盘的评分',
  summary: '新保存的队伍方案会保留三名代理人各自六张盘的评分和命中依据。',
  sections: [
    {
      title: '队伍配装与仓库',
      changes: [
        '重开方案时，可以逐张核对初始词条和强化命中。旧方案缺少记录，或盘面已变化时，不显示原评分。',
        '覆盖队伍方案前，可以看清谁换了哪几个号位的盘。两份方案的 18 张盘无法逐一核对时，会提示无法比较。',
        '仓库可以一键清除筛选。按游戏顺序或套装号位排序时，清除筛选后仍沿用原来的顺序。',
        '试配入口使用方形头像。窄屏上也能看全已保存队伍的三名代理人和邦布。',
        '缩小窗口或滚动页面时，原盘对比会跟随当前号位。用快捷键关闭快速跳转后，可以从原处继续操作。',
      ],
    },
    {
      title: '导入与网页更新',
      changes: [
        '在扫描页选中账户备份时，可转到备份恢复流程。取消操作不会写入账户。',
        '补扫结果不能替换整个仓库。需要更新整个仓库时，请使用完整扫描。',
        '快读时保留的旧盘仍在本机。能核对导入前的记录和本次盘位时，只对本次读到的盘补标。盘位不符时仍会停止。',
        '画面扫描结果取回后，即使工具断开，也可以继续核对。快读导入前的保留选项和说明更容易看清。',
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
        title: 'Team Builds and Warehouse',
        changes: [
          'Reopen a build to check starting substats and upgrade rolls separately. Scores are hidden when an older save lacks those details or the Disc has changed.',
          'Before overwriting a team build, review which Disc slots changed for each Agent. If any of the 18 Discs cannot be checked, you’ll see that the comparison is unavailable.',
          'Clear all warehouse filters at once. If you sorted by In-Game Order or Set & Slot, the list keeps that order.',
          'The trial entry uses a square portrait. Saved teams show all three Agents and the Bangboo even on narrow screens.',
          'Disc comparisons follow the selected slot when you scroll or resize the window. Closing Quick Jump with the keyboard returns focus to where you left off.',
        ],
      },
      {
        title: 'Imports and website updates',
        changes: [
          'If you select an account backup on the scan page, you can open the restore flow. Cancelling leaves your account unchanged.',
          'A partial scan cannot replace your inventory. Use a full scan to update your entire inventory.',
          'Older Discs you keep stay on this device. If the previous inventory and the latest Quick Read can be verified, only Discs in the latest read are eligible for marking. Marking stops if the slots do not match.',
          'You can keep reviewing a retrieved Screen Scan result after the tool disconnects. The option to keep older Discs is easier to read before importing.',
          'Reconnect if your Quick Read connection expires. If the tool cannot confirm that reading stopped, check its status first. Reconnecting will not restart a read or import results automatically.',
          'When a page is confirmed out of date, it pauses until you update. Once the new files are verified, Home refreshes when idle. On other pages, select Update page. If verification fails, reconnect and retry the update.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
