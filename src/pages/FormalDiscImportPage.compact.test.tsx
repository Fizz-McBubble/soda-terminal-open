import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  current: null as unknown,
  preflight: vi.fn(),
  arm: vi.fn(),
  replace: vi.fn(),
}))
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => mocks.current }))
vi.mock('../db/databaseCore', () => ({ database: {} }))
vi.mock('../db/accountScanImport', () => ({
  stageAccountPaddleScanImport: vi.fn(),
  preflightAccountScanReviewBatch: mocks.preflight,
  armAccountScanReviewImport: mocks.arm,
  replaceReadyAccountScanStaging: mocks.replace,
}))
import { FormalDiscImportPage } from './FormalDiscImportPage'
import { createSyntheticFormalImportCurrent } from './formalDiscImportTestFixture'

function pending() {
  const current = createSyntheticFormalImportCurrent()
  current.batch.reviewState.preflight = 'pending'
  return current
}
const page = (onError = vi.fn()) => (
  <BrowserRouter>
    <FormalDiscImportPage
      embedded
      compact
      onError={onError}
      secondaryAction={<button>放弃</button>}
    />
  </BrowserRouter>
)

describe('compact OCR import preflight', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/system/scanner')
    mocks.current = pending()
    mocks.preflight.mockReset()
    mocks.arm.mockReset()
    mocks.replace.mockReset()
  })

  it('automatically checks a complete result once, shows only counts and never writes before import', async () => {
    const current = pending()
    mocks.current = current
    mocks.preflight.mockImplementation(async () => {
      current.batch.reviewState.preflight = 'complete'
      return { complete: true }
    })
    const view = render(page())
    await waitFor(() => expect(screen.getByRole('button', { name: '导入' })).toBeEnabled())
    expect(screen.getByText('S 级驱动盘')).toBeVisible()
    expect(screen.getByText('343 张')).toBeVisible()
    expect(screen.getByRole('img', { name: '比上次多 343 张' })).toHaveTextContent('+343')
    expect(screen.getByText('测试账户')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '本次扫描结果' })).toBeVisible()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByText(/方案关联|导出备份|确认的 S 级记录/)).not.toBeInTheDocument()
    expect(screen.queryByText(/仓库\s*\d+\s*→\s*\d+\s*张/)).not.toBeInTheDocument()
    expect(screen.queryByText(/重新检查通过/)).not.toBeInTheDocument()
    view.rerender(page())
    expect(mocks.preflight).toHaveBeenCalledTimes(1)
    expect(mocks.arm).not.toHaveBeenCalled()
    expect(mocks.replace).not.toHaveBeenCalled()
  })

  it.each([
    [527, 527, '比上次少 33 张'],
    [527, 500, '比上次少 6 张'],
    [527, 494, '数量不变'],
    [527, 480, '比上次多 14 张'],
  ] as const)(
    'uses the current complete scan with %d local discs including %d S-Rank',
    (total, sDiscs, change) => {
      const current = createSyntheticFormalImportCurrent()
      mocks.current = {
        ...current,
        discs: total,
        sDiscs,
        binding: { ...current.binding, baselineDiscCount: total },
        items: Array.from({ length: 494 }, (_, i) => ({ sourceIdentity: String(i) })),
        summary: { ...current.summary, ready: 494, total: 494 },
        batch: { ...current.batch, total: 494, manifest: { expectedTotal: 494 } },
      }
      render(page())
      expect(screen.getByText('494 张')).toBeVisible()
      const delta = screen.getByRole('img', { name: change })
      expect(delta).toBeVisible()
      expect(delta).toHaveTextContent(
        sDiscs === 494 ? '持平' : sDiscs < 494 ? '+14' : `−${sDiscs - 494}`,
      )
      if (sDiscs !== 494) expect(screen.getByText(String(sDiscs))).toBeVisible()
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: '导入并替换 S 级盘' })).toBeEnabled()
      expect(mocks.arm).not.toHaveBeenCalled()
      expect(mocks.replace).not.toHaveBeenCalled()
    },
  )

  it('keeps failed checking blocked without an automatic loop, and retries explicitly', async () => {
    mocks.preflight.mockRejectedValue(new Error('复核草稿已被其他页面更新，请重读后重新预检。'))
    render(page())
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '扫描结果已变化，请重新打开最新结果并核对。',
    )
    expect(screen.getByRole('button', { name: '导入' })).toBeDisabled()
    expect(mocks.preflight).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: '重新检查' }))
    await waitFor(() => expect(mocks.preflight).toHaveBeenCalledTimes(2))
    expect(mocks.replace).not.toHaveBeenCalled()
  })

  it('ignores a late failure after the account and result change, then checks the new result', async () => {
    let rejectOld!: (error: Error) => void
    mocks.preflight.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectOld = reject
        }),
    )
    const onError = vi.fn()
    const view = render(page(onError))
    const next = pending()
    next.account.id = 'account-next'
    next.account.displayName = '另一测试账户'
    next.batch.id = 'next-result'
    mocks.current = next
    mocks.preflight.mockImplementationOnce(async () => {
      next.batch.reviewState.preflight = 'complete'
      return { complete: true }
    })
    view.rerender(page(onError))
    await act(async () => rejectOld(new Error('旧结果失败')))
    await waitFor(() => expect(mocks.preflight).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByRole('button', { name: '导入' })).toBeEnabled())
    expect(screen.queryByText('旧结果失败')).not.toBeInTheDocument()
    expect(onError).not.toHaveBeenCalled()
    expect(mocks.preflight.mock.calls[1].slice(0, 2)).toEqual(['account-next', 'next-result'])
    expect(mocks.arm).not.toHaveBeenCalled()
    expect(mocks.replace).not.toHaveBeenCalled()
  })

  it('blocks repeated import after a transaction failure and requires explicit rechecking', async () => {
    const current = pending()
    current.batch.reviewState.preflight = 'complete'
    mocks.current = current
    mocks.replace.mockRejectedValue(new Error('当前装备无法与扫描结果唯一对应'))
    mocks.preflight.mockResolvedValue({ complete: true })
    render(page())
    fireEvent.click(screen.getByRole('button', { name: '导入' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('当前装备无法与扫描结果唯一对应')
    expect(screen.getByRole('button', { name: '导入' })).toBeDisabled()
    expect(mocks.preflight).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '重新检查' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '导入' })).toBeEnabled())
    expect(mocks.preflight).toHaveBeenCalledOnce()
    expect(mocks.replace).toHaveBeenCalledOnce()
  })

  it.each(['missing', 'duplicate'])(
    'does not preflight or write a %s source record set',
    async (issue) => {
      const current = pending()
      if (issue === 'missing') current.items.pop()
      else current.items[1].sourceIdentity = current.items[0].sourceIdentity
      mocks.current = current
      render(page())
      expect(screen.getByRole('button', { name: '导入' })).toBeDisabled()
      await act(async () => {})
      expect(mocks.preflight).not.toHaveBeenCalled()
      expect(mocks.replace).not.toHaveBeenCalled()
    },
  )

  it('blocks account binding conflicts before checking or writing', () => {
    mocks.current = { bindingError: '当前账户与扫描目标不符，请重新选择' }
    render(page())
    expect(screen.getByRole('alert')).toHaveTextContent('扫描目标不符')
    expect(screen.queryByRole('button', { name: '导入' })).not.toBeInTheDocument()
    expect(mocks.preflight).not.toHaveBeenCalled()
    expect(mocks.replace).not.toHaveBeenCalled()
  })
})
