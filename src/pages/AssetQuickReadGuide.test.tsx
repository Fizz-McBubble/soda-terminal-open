import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'
import {
  AssetQuickReadGuide,
  AssetQuickReadBlockGuide,
  AssetQuickReadDirectoryGuide,
} from './AssetQuickReadGuide'
import { assetQuickReadRelease } from '../assetQuickRead/distribution'

describe('AssetQuickReadGuide component', () => {
  afterEach(() => resetAppLocaleForTest())

  it('provides reading instructions and directory guide through shared popovers', () => {
    render(<AssetQuickReadGuide />)
    const trigger = screen.getByRole('button', { name: '资产快读指南' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('首次使用')).toBeInTheDocument()
    expect(screen.getByText('读取顺序')).toBeInTheDocument()
    expect(screen.getByText('读到数据以后')).toBeInTheDocument()
    expect(screen.getByText(/继续上次读取/)).toHaveTextContent('在“导入记录”查看是否仍可恢复')
    expect(screen.getByText('等待或重试')).toBeInTheDocument()
  })

  it('includes actionable tool block guidance for asset quick read', () => {
    render(<AssetQuickReadGuide />)
    expect(screen.getByText('下载或启动受阻')).toBeInTheDocument()
    expect(screen.getByText('下载、拦截或连接失败怎么处理')).toBeInTheDocument()

    // 1. Distribution constants check
    expect(
      screen.getByText(new RegExp(`资产快读 ${assetQuickReadRelease.version}`)),
    ).toBeInTheDocument()
    if (assetQuickReadRelease.version === '1.2.0')
      expect(screen.getAllByText(/支持国服 3\.2/).length).toBeGreaterThanOrEqual(2)
    else expect(screen.queryByText(/官网下载版.*仅支持国服 3\.2/)).not.toBeInTheDocument()
    expect(screen.getAllByText(new RegExp(assetQuickReadRelease.fileName)).length).toBeGreaterThan(
      0,
    )

    // 2. Download reputation check
    expect(screen.getByText(/仅凭提示无法判断文件安全/)).toBeInTheDocument()

    // 3. Antivirus detection and quarantine check
    expect(screen.getByText(/反馈软件名称、检测名称与工具版本/)).toBeInTheDocument()
    expect(screen.getByText(/保护历史记录/)).toBeInTheDocument()
    expect(screen.getByText(/先保留隔离状态/)).toBeInTheDocument()

    // 4. Permission / launch failure check
    const installHelp = screen.getByText(/完整性校验失败时重新下载官方安装包/)
    expect(installHelp).toHaveTextContent('解压未完成时检查磁盘空间，再打开原安装包')
    expect(installHelp).toHaveTextContent('文件被占用时稍后重试')
    expect(installHelp).toHaveTextContent('访问被拒绝时核对目录权限与文件占用')

    // 5. Connection failure check
    expect(screen.getByText(/工具已启动但网页连接失败/)).toBeInTheDocument()
    expect(screen.getByText(/本地地址是否被代理/)).toBeInTheDocument()
  })

  it('localizes the English guide, directory instructions and expanded troubleshooting', async () => {
    setAppLocale('en', { persist: false })
    const user = userEvent.setup()
    const { container } = render(
      <>
        <AssetQuickReadGuide />
        <AssetQuickReadDirectoryGuide />
      </>,
    )
    expect(screen.getByRole('button', { name: 'Guide' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'How to find' })).toBeInTheDocument()
    expect(
      screen.getByText(/Asset Quick Read supports the CN and Global Windows clients/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Start Quick Read.*When you see/)).toBeInTheDocument()
    expect(screen.getByText(/Resume Previous Read.*Import History/)).toBeInTheDocument()
    expect(screen.getByText(/Allow up to 3 minutes/)).toBeInTheDocument()
    expect(screen.getByText(/In File Explorer, click the address bar/)).toBeInTheDocument()
    expect(screen.getByText('ZenlessZoneZero_Data')).toBeInTheDocument()

    const details = container.querySelector('details')!
    expect(details).not.toHaveAttribute('open')
    await user.click(details.querySelector('summary')!)
    expect(details).toHaveAttribute('open')
    expect(details).toHaveTextContent(assetQuickReadRelease.version)
    expect(details).toHaveTextContent(assetQuickReadRelease.fileName)
    expect(details.querySelectorAll('li')).toHaveLength(4)
    expect(container).not.toHaveTextContent(/\p{Script=Han}/u)
  })

  it('renders dedicated AssetQuickReadBlockGuide popover entry', () => {
    render(<AssetQuickReadBlockGuide />)
    const trigger = screen.getByRole('button', { name: '下载或启动受阻' })
    expect(trigger).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('renders directory guide popover', () => {
    render(<AssetQuickReadDirectoryGuide />)
    const trigger = screen.getByRole('button', { name: '如何查找' })
    expect(trigger).toBeInTheDocument()
    expect(screen.getByText(/查找游戏安装目录/)).toBeInTheDocument()
  })
})
