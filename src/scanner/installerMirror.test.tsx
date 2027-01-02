import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import mirrors from '../../deploy/cloudflare/installer-mirrors.json'
import scanner from '../../public/downloads/scanner-installer-release.v1.json'
import { assetQuickReadRelease } from '../assetQuickRead/distribution'
import { AssetQuickReadInstallerAction } from '../pages/AssetQuickReadInstallerAction'
import { ScannerInstallerAction } from '../pages/ScannerInstallerAction'
import { initialDistributionSnapshot } from './distribution'
import pins from './installerMirrorPins.json'
import { createSessions, Sessions } from './useInstallerSession'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const tools = [
  {
    key: 'quick',
    name: '资产快读',
    manifest: assetQuickReadRelease,
    path:
      'asset-quick-read-v' + assetQuickReadRelease.version + '/' + assetQuickReadRelease.fileName,
    ui: <AssetQuickReadInstallerAction />,
  },
  {
    key: 'scanner',
    name: '画面扫描',
    manifest: scanner,
    path: 'scanner-installer-v' + scanner.version + '/' + scanner.assetName,
    ui: <ScannerInstallerAction distribution={initialDistributionSnapshot} />,
  },
] as const

for (const { key, name, manifest, path, ui } of tools) {
  it('links ' + key + ' only to the current verified CNB release', () => {
    const { version, size, sha256 } = manifest
    const url = 'https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/' + path
    expect(pins[key]).toEqual({ version, size, sha256, url })
    expect(
      mirrors.find((m) => m.version === version && m.sha256 === sha256 && m.size === size)?.sources,
    ).toContainEqual({ provider: 'cnb', url })
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    render(ui)
    const link = screen.getByRole('link', { name: '国内镜像 · ' + name })
    expect(link).toHaveClass('button', 'button--quiet', 'is-suggested')
    expect(link).toHaveTextContent('新下载')
    expect(link).toHaveAccessibleDescription(/续传请用原下载按钮/)
    expect(link).toHaveAttribute('href', url)
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(link).not.toHaveAttribute('download')
    fireEvent.click(link)
    expect(fetcher).not.toHaveBeenCalled()
    expect(screen.getByText(/在浏览器下载列表查看进度/)).toBeVisible()
  })
  it('keeps ' + key + ' active on slow startup until the user requests a switch', async () => {
    vi.useFakeTimers()
    const trigger = vi.spyOn(HTMLAnchorElement.prototype, 'click')
    const request = vi.fn(
      (_url, init: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        }),
    )
    vi.stubGlobal('fetch', request)
    render(ui)
    fireEvent.click(screen.getByRole('button', { name: '下载' + name }))
    const link = screen.getByRole('link', { name: '换用国内镜像 · ' + name })
    expect(link).not.toHaveClass('is-suggested')
    await act(() => vi.advanceTimersByTimeAsync(10000))
    expect(link).toHaveClass('is-suggested')
    expect(screen.getByText(/换用国内镜像会从头下载/)).toBeVisible()
    expect(request.mock.calls[0][1].signal?.aborted).toBe(false)
    expect(trigger).not.toHaveBeenCalled()
    await act(async () => {
      fireEvent.click(link)
    })
    expect(request.mock.calls[0][1].signal?.aborted).toBe(true)
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByText(/在浏览器下载列表查看进度/)).toBeVisible()
    expect(screen.queryByText(/下载已取消|文件已准备/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '下载' + name }))
    expect(request).toHaveBeenCalledTimes(2)
  })
  it('emphasizes the ' + key + ' fallback on a failed manifest request', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    render(ui)
    fireEvent.click(screen.getByRole('button', { name: '下载' + name }))
    await waitFor(() =>
      expect(screen.getByRole('link', { name: '国内镜像 · ' + name })).toHaveClass('is-suggested'),
    )
  })
}

it('does not suggest switching during a fast transfer or while saving', async () => {
  vi.useFakeTimers()
  const sessions = createSessions()
  const update = sessions.quick.update
  update({ state: 'downloading' })
  render(
    <Sessions.Provider value={sessions}>
      <AssetQuickReadInstallerAction />
    </Sessions.Provider>,
  )
  const transfer = {
    bytes: 0,
    receivedBytes: 5_000_000,
    total: 100_000_000,
    bytesPerSecond: 500000,
    resumedBytes: 0,
    phase: 'downloading' as const,
    retryAttempt: 0,
  }
  await act(async () => {
    update({ transfer })
    await vi.advanceTimersByTimeAsync(10000)
  })
  expect(screen.getByRole('link')).not.toHaveClass('is-suggested')
  act(() => update({ transfer: { ...transfer, phase: 'retrying', retryAttempt: 1 } }))
  expect(screen.getByRole('link')).toHaveClass('is-suggested')
  act(() => update({ state: 'saving' }))
  expect(screen.queryByRole('link')).toBeNull()
})

it('hides unverified, unavailable or outdated links', () => {
  for (const patch of [{ available: false }, { sha256: '0'.repeat(64) }, { size: 32 }]) {
    const view = render(
      <AssetQuickReadInstallerAction release={{ ...assetQuickReadRelease, ...patch }} />,
    )
    expect(screen.queryByRole('link')).toBeNull()
    view.unmount()
  }
  render(
    <ScannerInstallerAction
      distribution={initialDistributionSnapshot}
      detectedInstallerVersion="99.0.0"
    />,
  )
  expect(screen.queryByRole('link')).toBeNull()
})
