import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { assetQuickReadReleaseProtocol } from '../assetQuickRead/distribution'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { AssetQuickReadScope } from './AssetQuickReadIntroduction'
import {
  AssetCaptureMethodsNotice,
  AssetCaptureRiskNotice,
  AssetCaptureRiskDetails,
} from './AssetCaptureMethodsNotice'

it('keeps the persistent risk notice to one statement with details and official terms', () => {
  render(<AssetCaptureRiskNotice />)
  const notice = screen.getByRole('complementary', {
    name: '非官方工具风险提示',
  })
  expect(notice).toHaveTextContent('存在账号处罚风险，无法保证账号安全')
  expect(notice.querySelectorAll(':scope > p')).toHaveLength(1)
  expect(within(notice).getByRole('button', { name: '风险说明' })).toBeInTheDocument()
  expect(within(notice).getByRole('link', { name: '游戏协议' })).toHaveAttribute(
    'href',
    'https://fastcdn.mihoyo.com/static-resource-v2/2025/12/30/f91a0c8796a63ce69bb054d096371593_7574548664798296571.pdf',
  )
})

it('compares only the scope, prerequisites and limits players need to choose a method', () => {
  render(<AssetCaptureMethodsNotice />)
  const scan = screen.getByRole('article', { name: '画面扫描说明' })
  const quick = screen.getByRole('article', { name: '资产快读说明' })
  expect(quick).toHaveTextContent('驱动盘仓库、代理人养成，以及当前装备的驱动盘和音擎')
  expect(scan).toHaveTextContent('云·绝区零')
  expect(scan).toHaveTextContent('支持国服与国际服 Windows 客户端')
  expect(scan).toHaveTextContent('简体中文或英文')
  expect(quick).toHaveTextContent('需要重新登录')
  expect(quick).toHaveTextContent('支持国服与国际服 Windows 客户端')
  expect(quick).toHaveTextContent('也支持直接导入 ZOD 文件')
  expect(quick).toHaveTextContent('不操作鼠标')
  expect(scan).toHaveTextContent('文字识别可能出错')
  expect(scan).toHaveTextContent('只更新所选账户已确认的 S 级驱动盘')
  expect(scan).toHaveTextContent('A/B 级、品质未确认的盘，以及代理人养成和音擎记录都会保留')
  expect(quick).toHaveTextContent('可查看换装前后的面板')
  expect(quick).toHaveTextContent('配装与分析使用 S 级盘，读到的 A/B 级盘也会保存在仓库')
  expect(quick).toHaveTextContent('未读到的潜能保留原值')
  expect(quick).not.toHaveTextContent('游戏面板校对')
  expect(within(quick).queryByRole('button', { name: '测试版' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: '能帮你做什么' })).not.toBeInTheDocument()
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
})

it('uses the active installer protocol when showing quick-read availability', () => {
  render(<AssetQuickReadScope renderParts />)
  const gameVersion = currentGameDataSelection.gameVersion
  const protocolVersion = assetQuickReadReleaseProtocol
  if (protocolVersion && protocolVersion !== gameVersion) {
    expect(
      screen.getByText(`${gameVersion} 快读适配中，可用画面扫描或导入已保存的快读结果。`),
    ).toBeVisible()
    expect(screen.queryByText(/需重新登录/)).not.toBeInTheDocument()
  } else {
    expect(screen.getByText(/需重新登录/)).toBeVisible()
    expect(screen.queryByText(/国服与国际服/)).not.toBeInTheDocument()
  }
})

it('retains distinct driver, privacy and uncertainty information without repeating import instructions', () => {
  render(<AssetCaptureRiskDetails />)
  expect(screen.getByText(/未取得官方书面授权/)).toHaveTextContent('没有依据比较封号概率')
  const permissions = screen.getByText(/两种工具都需要管理员权限/)
  expect(permissions).toHaveTextContent('资产快读还需要 WinDivert 网络驱动，并会联网查询设置')
  expect(permissions).toHaveTextContent('停止读取不会自动卸载驱动')
  expect(screen.getByText(/资产在本机处理/)).toHaveTextContent(
    '不读取账号密码，不上传或保存原始流量、密钥',
  )
  expect(screen.queryByText(/核对.*导入/)).not.toBeInTheDocument()
})
