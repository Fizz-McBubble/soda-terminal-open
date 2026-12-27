import type { ReleaseNote } from './data'

// Keep only this entry in the initial shell. Move it to data.ts on the next release.
export const latestRelease = {
  id: '20261227-import-tools',
  date: '2026-12-27',
  title: '导入自动核数，补标保留勾选，保存方案更安全',
  summary: '画面扫描已更新至 1.5.0，资产快读已更新至 1.3.1。要核对整个盘库请用快读，要在游戏里补标请先全扫。',
  sections: [
    {
      title: '导入与补标',
      changes: [
        '快读会核对总盘数和 S、A、B 各级数量。A、B 盘可在仓库查看，配装和评分仍只用 S 盘。按属性匹配的旧盘会标明是推断。',
        '画面扫描只更新 S 盘，保留已有的 A、B 盘。全扫后回到补标页，仍有效的勾选会保留。请保持游戏内仓库顺序，核对目标后再确认。',
        '补标翻行时会持续报告进度，只有实际核对过的盘才计入已检查数量。',
      ],
    },
    {
      title: '保护已有资料',
      changes: [
        '从养成或配装比较覆盖个人方案前，会请你确认。若方案已在其他页面变动，会拦住旧页面的覆盖操作。',
        '多页快读时，迟到的旧结果不会覆盖新结果。临时文件损坏时保留原记录，可以重新读取或打开已导出的文件。',
        '手机保存备份副本后，仍可在「文件内账户」切换预览其他账户。',
      ],
    },
    {
      title: '下载与安装',
      changes: [
        '下载安装器时会暂缓后台图鉴请求。遇到网络波动，会保留已通过校验的下载片段。',
        '快读安装时会检查写入的文件，区分文件占用与解包失败。两套安装器暂未签名，Windows 可能提示未知发布者，请核对来源和文件摘要。',
      ],
    },
    {
      title: '养成与外观',
      changes: [
        '宽屏养成目录把当前代理人的详情放在右侧。即将登场的代理人可直接点开查看预估材料。席德的打法提示会随队友变化。',
        '浅色和深色可在导航栏切换，手机入口在「我的资产」。队伍配装会同步标出当前队员和盘位，电台、弹窗和备份查阅页也会跟随主题。',
      ],
    },
  ],
  english: {
    title: 'Automatic Disc counts, retained marks and safer plan saves',
    summary: 'Screen Scan 1.5.0 and Quick Read 1.3.1 are available. Use Quick Read to check your inventory or run a full scan before marking Discs in the game.',
    sections: [
      {
        title: 'Import and marking',
        changes: [
          'Quick Read checks the total and the count for each rank. A- and B-Rank Discs are visible in storage. Builds and scores still use S-Rank Discs only. Matches based on stats are labeled as inferred.',
          'Screen Scan updates S-Rank Discs and keeps existing A- and B-Rank Discs. Returning to marking after a full scan retains valid selections. Keep the inventory order unchanged and review the targets before confirming.',
          'Marking reports progress while scrolling to the next row. Only inspected Discs count as checked.',
        ],
      },
      {
        title: 'Protecting your data',
        changes: [
          'Development and loadout comparison ask before replacing a personal plan. An older tab cannot overwrite changes made elsewhere.',
          'Late Quick Read results cannot overwrite newer ones. If temporary data is damaged, existing records stay intact. Read again or open an exported file.',
          'On mobile, you can still preview other accounts in a backup after saving a local copy.',
        ],
      },
      {
        title: 'Downloads and installation',
        changes: [
          'Installer downloads pause background catalog requests and retain verified chunks across network interruptions.',
          'Quick Read checks installed files and distinguishes files in use from extraction errors. Both installers are unsigned. Windows may show an unknown publisher warning. Check the source and file hash.',
        ],
      },
      {
        title: 'Development and appearance',
        changes: [
          'Wide screens show the selected Agent on the right. Open upcoming Agents to estimate materials. Seed’s rotation tips now account for her teammates.',
          'Switch themes in the sidebar or in My Assets on mobile. Team Loadouts highlights the active Agent and slot. The radio, dialogs and backup reader follow your theme.',
        ],
      },
    ],
  },
} as const satisfies ReleaseNote
