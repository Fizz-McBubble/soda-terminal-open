import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InstallerFeedbackPage } from './InstallerFeedbackPage'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'
import {
  type InstallerFeedbackReport,
  consumeInstallerFeedbackFragment,
  saveInstallerReceipt,
  installerReceiptStorageKey,
} from '../assetQuickRead/installerFeedback'
import { StrictMode } from 'react'

const mockReport: InstallerFeedbackReport = {
  schema: 1,
  tool: 'asset_quick_read_installer',
  reportId: 'c7b28014-9ff5-4e3a-96e0-20f781df03aa',
  installerVersion: '1.0.9',
  stage: 'protocol',
  code: 'protocol_download_timeout',
  durationMs: 35000,
  attempts: [
    {
      item: 0,
      source: 'github_raw',
      code: 'request_started',
      elapsedMs: 100,
    },
    {
      item: 0,
      source: 'github_raw',
      code: 'protocol_download_timeout',
      elapsedMs: 20000,
    },
  ],
}

describe('InstallerFeedbackPage component', () => {
  it.each([
    ['1.2.9', 'protocol_download_connection_failed', true],
    ['1.2.9', 'protocol_download_timeout', true],
    ['1.3.0', 'protocol_download_connection_failed', true],
    ['1.3.0', 'protocol_download_timeout', true],
    ['1.3.1', 'protocol_download_connection_failed', true],
    ['1.3.1', 'protocol_download_timeout', true],
    ['1.3.3', 'protocol_download_timeout', true],
    ['1.3.3', 'protocol_download_connection_failed', true],
    ['1.3.3', 'protocol_download_hash_mismatch', false],
    ['1.2.8', 'protocol_download_timeout', false],
    ['1.2.9', 'protocol_download_hash_mismatch', false],
    ['1.3.0', 'protocol_download_hash_mismatch', false],
    ['1.3.1', 'protocol_download_hash_mismatch', false],
  ] as const)(
    'limits the ZIP route to supported setup and network failures %s %s',
    (installerVersion, code, available) => {
      const hash =
        '#' + encodeURIComponent(JSON.stringify({ ...mockReport, installerVersion, code }))
      const report = consumeInstallerFeedbackFragment(
        { hash, pathname: '/installer-feedback' },
        { replaceState: vi.fn() },
      )
      expect(report).not.toBeNull()
      render(<InstallerFeedbackPage initialReport={report} />)
      const link = screen.queryByRole('link', { name: /GitHub/ })
      if (available) {
        expect(link).toHaveAttribute(
          'href',
          'https://codeload.github.com/AleXu224/zzz_packet_capture/zip/f86c1876ae03b2ffe6ccd4b043a944d11c8dfb8d',
        )
        expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      } else expect(link).toBeNull()
    },
  )
  it.each(['zh-CN', 'en'] as const)(
    'uses the original installer for a verify lock in %s',
    (locale) => {
      if (locale === 'en') setAppLocale('en', { persist: false })
      render(
        <InstallerFeedbackPage
          initialReport={{
            ...mockReport,
            installerVersion: '1.3.0',
            stage: 'verify',
            code: 'installer_local_operation_failed',
            failure: { operation: 'verify', kind: 'sharing_violation', nativeErrorCode: 32 },
          }}
        />,
      )
      expect(screen.getByText(/校验时安装文件被占用|in use during verification/)).toBeVisible()
      expect(screen.getByText(/无需重新下载安装包|use the same download/)).toBeVisible()
      expect(screen.queryByRole('link', { name: /GitHub/ })).toBeNull()
    },
  )

  it('explains automatic extraction only when setup was waiting for its local payload', () => {
    render(
      <InstallerFeedbackPage
        initialReport={{
          ...mockReport,
          installerVersion: '1.3.0',
          stage: 'prepare',
          code: 'offline_payload_unavailable',
          failure: { operation: 'payload_wait', kind: 'io_error' },
          attempts: [],
        }}
      />,
    )
    expect(screen.getByText(/重新打开原安装包。组件会自动解压/)).toBeVisible()
    expect(screen.queryByRole('link', { name: /GitHub/ })).toBeNull()
  })

  it('keeps integrity failures distinct from transient file contention', () => {
    const report: InstallerFeedbackReport = {
      ...mockReport,
      installerVersion: '1.3.0',
      stage: 'verify',
      code: 'installed_hash_mismatch',
      failure: { operation: 'verify', kind: 'io_error' },
    }
    render(<InstallerFeedbackPage initialReport={report} />)
    expect(screen.queryByText(/无需重新下载安装包/)).toBeNull()
    expect(screen.getByText('安装文件可能在下载过程中损坏，请重新下载官方安装程序。')).toBeVisible()
  })

  it('uses actual repair operation and native code without diagnosing an ACL fault', () => {
    render(
      <InstallerFeedbackPage
        initialReport={{
          ...mockReport,
          stage: 'verify',
          code: 'installed_repair_switch_unavailable',
          failure: { operation: 'repair_switch', kind: 'access_denied', nativeErrorCode: 5 },
        }}
      />,
    )
    expect(
      screen.getByText('Windows 拒绝了切换现有版本目录；文件占用也可能导致此错误。'),
    ).toBeVisible()
    expect(screen.getByText('失败操作：切换现有版本目录')).toBeVisible()
    expect(screen.getByText('系统返回码：5')).toBeVisible()
    expect(
      screen.queryByText('请检查当前账户目录权限或安全软件拦截提示后重试。'),
    ).not.toBeInTheDocument()
  })
  const originalFetch = global.fetch

  beforeEach(() => {
    localStorage.clear()
    window.location.hash = ''
  })

  afterEach(() => {
    resetAppLocaleForTest()
    global.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('localizes the standalone empty page and troubleshooting without sending data', () => {
    setAppLocale('en', { persist: false })
    const fetchMock = vi.fn()
    global.fetch = fetchMock
    const { container } = render(<InstallerFeedbackPage />)

    expect(screen.getByRole('heading', { name: 'Installation feedback' })).toBeVisible()
    expect(
      screen.getByText('Open this page using the feedback action in the installer.'),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Send feedback' })).not.toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('Installation feedback | Soda Terminal')
    expect(container.textContent).not.toMatch(/\p{Script=Han}/u)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('localizes browser download failure evidence and keeps copied diagnostic fields intact', async () => {
    setAppLocale('en', { persist: false })
    const report: InstallerFeedbackReport = {
      ...mockReport,
      tool: 'screen_scanner_installer',
      installerVersion: '1.1.6',
      stage: 'prepare',
      code: 'installer_download_rate_limited',
      download: {
        phase: 'range',
        expectedRelease: { size: 1000, sha256: 'a'.repeat(64) },
        bytesReceived: 200,
        attemptCount: 2,
        waitReason: 'rate_limit',
        httpStatus: 429,
      },
      attempts: [],
    }
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('synthetic network failure'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'received',
          reportId: report.reportId,
          receivedAt: '2026-10-15T00:00:00Z',
        }),
      })
    global.fetch = fetchMock
    const { container } = render(<InstallerFeedbackPage initialReport={report} />)

    expect(screen.getByRole('heading', { name: 'Screen Scan installation feedback' })).toBeVisible()
    expect(screen.getByText('Too many installer download requests.')).toBeVisible()
    const details = screen.getByText('View browser download details').closest('details')!
    expect(details).not.toHaveAttribute('open')
    expect(screen.getByText('Code: installer_download_rate_limited')).not.toBeVisible()
    details.open = true
    expect(screen.getByText('Code: installer_download_rate_limited')).toBeVisible()
    expect(screen.getByText('Download stage: Download file segments')).toBeVisible()
    expect(screen.getByText('Received: 200 / 1,000 B')).toBeVisible()
    expect(screen.getByText('HTTP 429')).toBeVisible()
    expect(container.textContent).not.toMatch(/\p{Script=Han}/u)
    expect(fetchMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))
    expect(await screen.findByText('Feedback could not be sent. Please try again.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Send feedback' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))
    expect(await screen.findByText('Feedback received', { exact: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sent' })).toBeDisabled()
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/_soda/scan-feedback',
      expect.objectContaining({ credentials: 'omit' }),
    )

    expect(JSON.parse(fetchMock.mock.lastCall?.[1].body)).toEqual(report)

    fireEvent.click(screen.getByRole('button', { name: 'Copy diagnostics' }))
    await waitFor(() => expect(screen.getByText('Diagnostics copied.')).toBeVisible())
    expect(writeText).toHaveBeenCalledWith(JSON.stringify(report, null, 2))
  })

  it('renders safe fallback when no fragment or report is provided', () => {
    render(<InstallerFeedbackPage initialReport={null} />)
    expect(screen.getByText('安装问题反馈')).toBeInTheDocument()
    expect(screen.getByText('请从安装器中的“反馈安装问题”打开本页。')).toBeVisible()
    // Does not render send/copy buttons when no report is present
    expect(screen.queryByText('发送反馈')).not.toBeInTheDocument()
    expect(screen.getByText('下载、拦截或连接失败怎么处理')).toBeInTheDocument()
    expect(screen.getByText(/反馈软件名称、检测名称与工具版本；先保留隔离状态/)).toBeInTheDocument()
    expect(
      screen.getByText(/此类提示与安全软件检出不同；仅凭提示无法判断文件安全/),
    ).toBeInTheDocument()
  })

  it.each(['asset_quick_read_installer', 'screen_scanner_installer'] as const)(
    'restores the last acknowledged %s report after refresh without sending again',
    (tool) => {
      const report: InstallerFeedbackReport =
        tool === 'screen_scanner_installer'
          ? {
              ...mockReport,
              tool,
              installerVersion: '1.1.6',
              stage: 'verify',
              code: 'runtime_health_probe_timeout',
              attempts: [],
            }
          : mockReport
      saveInstallerReceipt({ report, receivedAt: '2026-10-15T00:00:00Z' })
      const fetchMock = vi.fn()
      global.fetch = fetchMock
      const first = render(
        <StrictMode>
          <InstallerFeedbackPage />
        </StrictMode>,
      )
      expect(screen.getByRole('status')).toHaveTextContent('反馈已成功接收')
      expect(screen.getByRole('button', { name: '已发送' })).toBeDisabled()
      expect(screen.getByText(`回执编号：${report.reportId}`)).toBeInTheDocument()
      expect(screen.getByText(`代码：${report.code}`)).toBeInTheDocument()
      first.unmount()
      render(<InstallerFeedbackPage initialReport={null} />)
      expect(screen.getByRole('button', { name: '已发送' })).toBeDisabled()
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it('prefers the new fragment report and never inherits the old history receipt', () => {
    saveInstallerReceipt({ report: mockReport, receivedAt: '2026-10-15T00:00:00Z' })
    const current = { ...mockReport, reportId: crypto.randomUUID(), durationMs: 100 }
    render(<InstallerFeedbackPage initialReport={current} />)
    expect(screen.getByRole('button', { name: '发送反馈' })).toBeEnabled()
    expect(screen.queryByText('反馈已成功接收')).not.toBeInTheDocument()
    expect(screen.queryByText(/回执编号/)).not.toBeInTheDocument()
  })

  it('switches tools in a reused tab without retaining the previous receipt or a bad fragment', async () => {
    const fetchMock = vi.fn()
    global.fetch = fetchMock
    const scanner: InstallerFeedbackReport = {
      ...mockReport,
      tool: 'screen_scanner_installer',
      installerVersion: '1.3.5',
      stage: 'verify',
      code: 'runtime_health_probe_timeout',
      attempts: [],
    }
    saveInstallerReceipt({ report: scanner, receivedAt: '2026-12-12T00:00:00Z' })
    render(
      <StrictMode>
        <InstallerFeedbackPage initialReport={scanner} />
      </StrictMode>,
    )
    expect(screen.getByRole('button', { name: '已发送' })).toBeDisabled()
    window.location.hash = encodeURIComponent(
      JSON.stringify({ ...mockReport, installerVersion: '1.2.5' }),
    )
    await screen.findByText('代码：protocol_download_timeout')
    expect(window.location.hash).toBe('')
    expect(screen.queryByText('代码：runtime_health_probe_timeout')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '发送反馈' })).toBeEnabled()
    expect(screen.queryByText(/回执编号/)).not.toBeInTheDocument()
    window.location.hash = '#bad-report'
    await screen.findByText('请从安装器中的“反馈安装问题”打开本页。')
    expect(window.location.hash).toBe('')
    expect(screen.queryByText(/回执编号/)).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects poisoned history instead of displaying or posting it', () => {
    localStorage.setItem(
      installerReceiptStorageKey,
      JSON.stringify({
        report: { ...mockReport, privatePath: 'private' },
        receivedAt: '2026-10-15T00:00:00Z',
      }),
    )
    const fetchMock = vi.fn()
    global.fetch = fetchMock
    render(<InstallerFeedbackPage />)
    expect(screen.getByText('请从安装器中的“反馈安装问题”打开本页。')).toBeVisible()
    expect(screen.queryByRole('button', { name: '发送反馈' })).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows scanner installation facts and sends only on explicit action', async () => {
    const scannerReport: InstallerFeedbackReport = {
      ...mockReport,
      tool: 'screen_scanner_installer',
      installerVersion: '1.1.6',
      stage: 'verify',
      code: 'runtime_health_probe_timeout',
      attempts: [],
    }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'received',
        reportId: scannerReport.reportId,
        receivedAt: '2026-10-13T00:00:00Z',
      }),
    })
    global.fetch = fetchMock
    render(<InstallerFeedbackPage initialReport={scannerReport} />)
    expect(screen.getByRole('heading', { name: '画面扫描安装问题反馈' })).toBeInTheDocument()
    expect(screen.getByText('安装后未能确认画面扫描是否可用。')).toBeInTheDocument()
    expect(screen.queryByText('查看下载诊断记录')).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '发送反馈' }))
    await waitFor(() => expect(screen.getByText('反馈已成功接收')).toBeInTheDocument())
    expect(fetchMock).toHaveBeenCalledWith(
      '/_soda/scan-feedback',
      expect.objectContaining({ credentials: 'omit', body: JSON.stringify(scannerReport) }),
    )
  })

  it('keeps the once-consumed report through StrictMode rendering without sending', () => {
    const fetchMock = vi.fn()
    global.fetch = fetchMock
    window.location.hash = encodeURIComponent(JSON.stringify(mockReport))
    const report = consumeInstallerFeedbackFragment()
    render(
      <StrictMode>
        <InstallerFeedbackPage initialReport={report} />
      </StrictMode>,
    )
    expect(window.location.hash).toBe('')
    expect(screen.getByText('代码：protocol_download_timeout')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('renders safe summary without auto-posting on mount', async () => {
    const fetchMock = vi.fn()
    global.fetch = fetchMock

    render(<InstallerFeedbackPage initialReport={mockReport} />)

    expect(screen.getByText(/安装器版本 1.0.9/)).toBeInTheDocument()
    expect(screen.getByText(/工具所需资料下载超时/)).toBeVisible()
    expect(screen.getByText('代码：protocol_download_timeout')).not.toBeVisible()
    fireEvent.click(screen.getByText('查看下载诊断记录'))
    expect(screen.getByText('代码：protocol_download_timeout')).toBeVisible()
    expect(screen.getByText('阶段：下载工具所需资料')).toBeVisible()
    expect(screen.getByText('诊断记录：2 条')).toBeInTheDocument()

    // Explicitly verify NO automatic fetch / post was dispatched
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('dispatches feedback only upon explicit user click and displays receipt', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'received',
        reportId: mockReport.reportId,
        receivedAt: '2026-10-12T14:30:00.000Z',
      }),
    })
    global.fetch = fetchMock

    render(<InstallerFeedbackPage initialReport={mockReport} />)

    const sendButton = screen.getByRole('button', { name: '发送反馈' })
    fireEvent.click(sendButton)

    await waitFor(() => {
      expect(screen.getByText('反馈已成功接收')).toBeInTheDocument()
    })

    expect(screen.getByText(`回执编号：${mockReport.reportId}`)).toBeInTheDocument()
    expect(screen.getByText('接收时间：2026-10-12T14:30:00.000Z')).toBeInTheDocument()

    // Send button now shows "已发送" and is disabled
    expect(screen.getByRole('button', { name: '已发送' })).toBeDisabled()

    // Verify request format and credentials: omit
    expect(fetchMock).toHaveBeenCalledWith(
      '/_soda/scan-feedback',
      expect.objectContaining({
        method: 'POST',
        credentials: 'omit',
        body: JSON.stringify(mockReport),
      }),
    )
  })

  it('copies sanitized diagnostic report to clipboard upon user click', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, {
      clipboard: { writeText: writeTextMock },
    })

    render(<InstallerFeedbackPage initialReport={mockReport} />)

    const copyButton = screen.getByRole('button', { name: '复制诊断' })
    fireEvent.click(copyButton)

    await waitFor(() => {
      expect(screen.getByText('已复制诊断。')).toBeInTheDocument()
    })

    expect(writeTextMock).toHaveBeenCalledWith(JSON.stringify(mockReport, null, 2))
  })

  it('preserves the report and retry action when submission fails', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('synthetic network failure'))
    global.fetch = fetchMock
    render(<InstallerFeedbackPage initialReport={mockReport} />)
    const details = screen.getByText('查看下载诊断记录').closest('details')!
    expect(details).not.toHaveAttribute('open')
    expect(fetchMock).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '发送反馈' }))
    expect(await screen.findByRole('status')).toHaveTextContent('反馈发送未完成，请重试。')
    expect(screen.getByRole('button', { name: '发送反馈' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '复制诊断' })).toBeEnabled()
    expect(screen.queryByText('反馈已成功接收')).not.toBeInTheDocument()
    expect(screen.getByText('代码：protocol_download_timeout')).toBeInTheDocument()
  })

  it('downloads the named diagnostic report and releases its object URL', async () => {
    const createObjectURL = vi.fn().mockReturnValue('blob:test')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }))
    // jsdom cannot navigate to a blob. Inspect the actual download request.
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      render(<InstallerFeedbackPage initialReport={mockReport} />)
      fireEvent.click(screen.getByRole('button', { name: '下载诊断' }))

      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
      expect(click).toHaveBeenCalledOnce()
      expect(click.mock.contexts[0]).toMatchObject({
        href: 'blob:test',
        download: `soda-installer-diagnostic-${mockReport.reportId}.json`,
      })
      await waitFor(() => expect(revokeObjectURL).toHaveBeenCalledWith('blob:test'))
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
