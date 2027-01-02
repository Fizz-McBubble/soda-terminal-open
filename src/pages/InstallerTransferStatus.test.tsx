import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useState, type ReactNode } from 'react'
import { ScannerPreparationStatus, type PreparationStatus } from './ScannerPreparationStatus'
import { ScannerInstallerAction } from './ScannerInstallerAction'
import { AssetQuickReadInstallerAction } from './AssetQuickReadInstallerAction'
import { initialDistributionSnapshot } from '../scanner/distribution'
import {
  installerOutcomeMessage,
  installerTransferStatus,
} from '../scanner/installerTransferStatus'
import type { InstallerTransferProgress } from '../scanner/installerDownload'
import { assetQuickReadRelease } from '../assetQuickRead/distribution'

const { download, release } = vi.hoisted(() => ({
  download: vi.fn(),
  release: {
    version: '1.1.7',
    fileName: 'SodaTerminal-Scanner-Setup-1.1.7.exe',
    downloadUrl: '/downloads/Soda-Scanner-Setup.exe',
    size: 133_528_903,
    sha256: 'a'.repeat(64),
  },
}))
vi.mock('../scanner/installerDownload', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../scanner/installerDownload')>()
  return { ...actual, downloadScannerInstaller: download }
})
vi.mock('../scanner/installerRelease', () => ({ readInstallerRelease: async () => release }))
vi.mock('../scanner/distribution', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../scanner/distribution')>()
  return {
    ...actual,
    scannerDistributionManifest: {
      ...actual.scannerDistributionManifest,
      runtime: { ...actual.scannerDistributionManifest.runtime, releaseState: 'published' },
    },
  }
})

function Preparation({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<PreparationStatus>({ text: '尚未连接', pending: false })
  return (
    <ScannerPreparationStatus.Provider value={setStatus}>
      <div role="status">{status.text}</div>
      {children}
    </ScannerPreparationStatus.Provider>
  )
}
const progress: InstallerTransferProgress = {
  phase: 'downloading',
  bytes: 12_000_000,
  total: 186_844_149,
  bytesPerSecond: 128_000,
  resumedBytes: 8_000_000,
  retryAttempt: 0,
}
beforeEach(() => {
  download.mockReset().mockImplementation(() => new Promise(() => {}))
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(assetQuickReadRelease)))
})
afterEach(() => vi.unstubAllGlobals())

it.each([
  ['画面扫描', () => <ScannerInstallerAction distribution={initialDistributionSnapshot} />],
  ['资产快读', () => <AssetQuickReadInstallerAction />],
])(
  'shows %s speed and retry feedback inside its existing preparation status',
  async (name, view) => {
    render(<Preparation>{view()}</Preparation>)
    fireEvent.click(screen.getByRole('button', { name: `下载${name}` }))
    await act(async () => {})
    const callbacks = download.mock.calls[0][0]
    act(() => {
      callbacks.onProgress(progress.bytes)
      callbacks.onTransfer(progress)
    })
    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(screen.getByRole('status')).toHaveTextContent('12.0 MB / 186.8 MB · 128 KB/s · 已续传')
    expect(screen.getByRole('button', { name: /下载中/ })).toBeDisabled()
    act(() => callbacks.onTransfer({ ...progress, phase: 'retrying', retryAttempt: 2 }))
    expect(screen.getByRole('status')).toHaveTextContent('连接中断，正在续传（2/3）')
    expect(screen.queryByRole('button', { name: '切换线路' })).not.toBeInTheDocument()
  },
)

it.each([
  ['rate_limit', '下载请求过多', 'Too many downloads'],
  ['server_busy', '下载服务繁忙', 'Download service busy'],
  ['network', '下载连接中断', 'Connection interrupted'],
] as const)('distinguishes %s from local tool readiness', (waitReason, zh, en) => {
  const retrying = { ...progress, phase: 'retrying' as const, retryAttempt: 1, waitReason }
  expect(installerTransferStatus(retrying, 'en')).toContain(en)
  expect(installerOutcomeMessage('error', false, 'zh-CN', waitReason)).toContain(zh)
  expect(installerOutcomeMessage('error', true, 'zh-CN', waitReason)).toContain('下载超时')
})

it('formats connecting, small bytes and unknown numbers without inventing speed', () => {
  expect(
    installerTransferStatus({ ...progress, bytes: 0, bytesPerSecond: 0, resumedBytes: 0 }),
  ).toBe('0 B / 186.8 MB · 连接中')
  expect(
    installerTransferStatus({ ...progress, bytes: 500, bytesPerSecond: 50, resumedBytes: 0 }),
  ).toBe('500 B / 186.8 MB · 50 B/s')
  expect(
    installerTransferStatus({ ...progress, bytes: NaN, bytesPerSecond: 0, resumedBytes: 0 }),
  ).toBe('— / 186.8 MB · 连接中')
  expect(
    installerTransferStatus({ ...progress, phase: 'retrying', bytes: 0, retryAttempt: 1 }),
  ).toBe('连接中断，正在重试（1/3）')
})
