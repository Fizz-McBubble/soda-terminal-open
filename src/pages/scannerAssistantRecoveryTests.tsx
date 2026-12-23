import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { ComponentType } from 'react'
import { createAccount, setActiveAccount } from '../accounts/repository'
import { database } from '../db/database'
import { baseScannerSnapshot as baseSnapshot } from './scannerAssistantTestFixture'
import { readLastScanDiagnostic } from '../scanner/scanFeedback'
import { scannerDistributionManifest } from '../scanner/distribution'
import {
  createScannerTargetAccountBinding,
  saveScannerTargetAccountBinding,
} from '../scanner/targetAccountBinding'
import {
  createReadyScannerStaging,
  type createScannerRuntimeCommands,
} from './scannerAssistantPageTestSupport'

async function findCompletedReviewAction() {
  const results = await screen.findByRole('region', { name: '扫描结果与下一步' }, { timeout: 5000 })
  return within(results).getByRole('button', { name: '检查需确认的记录' })
}

export function registerScannerRecoveryTests({
  App,
  runtimeMock,
  setRuntimeState,
  setPublishedRelease,
}: {
  App: ComponentType
  runtimeMock: {
    snapshot: Record<string, unknown>
    commands: ReturnType<typeof createScannerRuntimeCommands>
  }
  setRuntimeState: (state: string) => void
  setPublishedRelease: () => void
}) {
  it('offers updating a connected old Helper and prevents starting another scan', async () => {
    setPublishedRelease()
    const account = await createAccount('主账号', database, { id: 'account-main' })
    await setActiveAccount(account.id, database)
    setRuntimeState('ready')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      distribution: {
        ...baseSnapshot.distribution,
        targetVersion: scannerDistributionManifest.runtime.version,
        state: 'update_available',
        action: 'update',
        message: '请更新画面扫描后再扫描。',
      },
    }
    render(<App />)
    await screen.findByRole('combobox', { name: '目标账户' }, { timeout: 5000 })
    expect(screen.getByRole('button', { name: '更新画面扫描' })).toBeVisible()
    expect(screen.getByRole('button', { name: '开始扫描' })).toBeDisabled()
    expect(screen.getAllByRole('button', { name: '更新画面扫描' })).toHaveLength(1)
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
  })

  it('offers updating and blocks another start when the connected Helper becomes outdated', async () => {
    setPublishedRelease()
    const account = await createAccount('主账号', database, { id: 'account-main' })
    await setActiveAccount(account.id, database)
    setRuntimeState('ready')
    const error = new Error('请更新画面扫描后再扫描。')
    error.name = 'ScannerHelperCompatibilityError'
    runtimeMock.commands.startScan.mockRejectedValueOnce(error)
    render(<App />)
    await screen.findByRole('combobox', { name: '目标账户' }, { timeout: 5000 })
    const start = screen.getByRole('button', { name: '开始扫描' })
    await waitFor(() => expect(start).toBeEnabled())
    fireEvent.click(start)
    await screen.findByRole('button', { name: '更新画面扫描' })
    expect(screen.getByRole('button', { name: '开始扫描' })).toBeDisabled()
    expect(
      within(await screen.findByRole('region', { name: '扫描诊断' })).getByText('查看诊断'),
    ).toBeVisible()
    expect(runtimeMock.commands.startScan).toHaveBeenCalledTimes(1)
  })

  it('keeps the shared file entry disabled while a scan is running', async () => {
    setRuntimeState('scanning')
    render(<App />)
    await screen.findByLabelText('选择本机文件（JSON）', {}, { timeout: 5000 })
    await screen.findByRole('button', { name: '停止本次扫描' })
    expect(screen.getByLabelText('选择本机文件（JSON）')).toBeDisabled()
  })
  it.each([500, 401])(
    'recovers a completed result HTTP %s without exposing raw helper errors',
    { timeout: 10000 },
    async (status) => {
      const account = await createAccount('恢复账户', database, { id: 'account-recovery-account' })
      await setActiveAccount(account.id, database)
      saveScannerTargetAccountBinding(
        createScannerTargetAccountBinding({ account, baselineDiscCount: 0 }),
      )
      setRuntimeState('completed')
      runtimeMock.commands.requestResultFile.mockRejectedValueOnce(
        new Error(`helper_request_failed_${status}`),
      )
      render(<App />)
      fireEvent.click(await findCompletedReviewAction())
      expect(await screen.findByText(/暂时无法读取本次扫描结果。请重试/)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '检查需确认的记录' })).toBeEnabled()
      expect(screen.getByLabelText('选择本机文件（JSON）')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '反馈此问题' })).toBeEnabled()
      await waitFor(() => expect(readLastScanDiagnostic()?.code).toBe('scan_result_read_failed'))
      expect(screen.queryByLabelText('扫描技术诊断内容')).not.toBeInTheDocument()
      expect(
        within(screen.getByRole('region', { name: '扫描诊断' })).getByText('查看诊断'),
      ).toBeVisible()
      expect(screen.queryByText(`helper_request_failed_${status}`)).not.toBeInTheDocument()
      expect(await database.accountDriveDiscs.count()).toBe(0)
      expect(await database.accountScanImportBatches.count()).toBe(0)
    },
  )

  it('bounds a pending result read and ignores its late response before staging', async () => {
    const account = await createAccount('超时恢复账户', database, { id: 'account-timeout-account' })
    await setActiveAccount(account.id, database)
    saveScannerTargetAccountBinding(
      createScannerTargetAccountBinding({ account, baselineDiscCount: 0 }),
    )
    setRuntimeState('completed')
    let resolveResult!: (
      value: Awaited<ReturnType<typeof runtimeMock.commands.requestResultFile>>,
    ) => void
    runtimeMock.commands.requestResultFile.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveResult = resolve
        }),
    )
    render(<App />)
    const trigger = await findCompletedReviewAction()
    vi.useFakeTimers()
    try {
      fireEvent.click(trigger)
      expect(screen.getByRole('button', { name: '放弃' })).toBeEnabled()
      await act(() => vi.advanceTimersByTimeAsync(15001))
      expect(screen.getByText(/扫描结果读取超时，请重试/)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '检查需确认的记录' })).toBeEnabled()
      expect(screen.getByRole('button', { name: '反馈此问题' })).toBeEnabled()
      expect(readLastScanDiagnostic()?.code).toBe('scan_result_timeout')
      expect(screen.queryByLabelText('扫描技术诊断内容')).not.toBeInTheDocument()
      await act(async () =>
        resolveResult({
          resultFileHandle: 'local-staging.json',
          resultStatus: 'needs_review',
          accountWriteEnabled: false,
        }),
      )
      expect(runtimeMock.commands.requestResultStaging).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
    expect(await database.accountDriveDiscs.count()).toBe(0)
    expect(await database.accountScanImportBatches.count()).toBe(0)
  }, 10000)

  it('cancels a pending staging read and prevents its late data entering the next scan', async () => {
    const account = await createAccount('取消恢复账户', database, { id: 'account-cancel-account' })
    await setActiveAccount(account.id, database)
    saveScannerTargetAccountBinding(
      createScannerTargetAccountBinding({ account, baselineDiscCount: 0 }),
    )
    setRuntimeState('completed')
    let resolveStaging!: (
      value: Awaited<ReturnType<typeof runtimeMock.commands.requestResultStaging>>,
    ) => void
    runtimeMock.commands.requestResultStaging.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveStaging = resolve
        }),
    )
    const rendered = render(<App />)
    fireEvent.click(await findCompletedReviewAction())
    await waitFor(() =>
      expect(runtimeMock.commands.requestResultStaging).toHaveBeenCalledExactlyOnceWith(
        'local-staging.json',
        expect.objectContaining({ aborted: false }),
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: '放弃' }))
    expect(await screen.findByRole('heading', { name: '画面扫描已连接' })).toBeInTheDocument()
    expect(runtimeMock.commands.requestResultStaging).toHaveBeenCalledWith(
      'local-staging.json',
      expect.objectContaining({ aborted: true }),
    )
    const start = screen.getByRole('button', { name: '开始扫描' })
    await waitFor(() => expect(start).toBeEnabled())
    fireEvent.click(start)
    await waitFor(() => expect(runtimeMock.commands.startScan).toHaveBeenCalledOnce())
    setRuntimeState('scanning')
    rendered.rerender(<App />)
    await act(async () => resolveStaging(createReadyScannerStaging()))
    expect(
      await screen.findByRole('progressbar', { name: '已处理 128，共 384' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '导入' })).not.toBeInTheDocument()
    expect(await database.accountDriveDiscs.count()).toBe(0)
    expect(await database.accountScanImportBatches.count()).toBe(0)
  }, 10000)

  it('shows formal import feedback while a failed database write preserves the account warehouse', async () => {
    const account = await createAccount('导入失败恢复账户', database, {
      id: 'account-import-failure-feedback',
    })
    await setActiveAccount(account.id, database)
    saveScannerTargetAccountBinding(
      createScannerTargetAccountBinding({ account, baselineDiscCount: 0 }),
    )
    setRuntimeState('completed')
    runtimeMock.commands.requestResultStaging.mockResolvedValueOnce(createReadyScannerStaging())
    render(<App />)
    fireEvent.click(await findCompletedReviewAction())
    const confirm = await screen.findByRole('button', { name: '导入' }, { timeout: 5000 })
    await waitFor(() => expect(confirm).toBeEnabled())
    const before = await database.accountDriveDiscs.toArray()
    const profilesBefore = await database.accounts.toArray()
    const failWrite = () => {
      throw new Error('synthetic write rejected')
    }
    database.accountDriveDiscs.hook('creating', failWrite)
    try {
      fireEvent.click(confirm)
      expect(await screen.findByRole('button', { name: '反馈此问题' })).toBeEnabled()
      await waitFor(() => expect(readLastScanDiagnostic()?.code).toBe('scan_import_failed'))
      expect(JSON.stringify(readLastScanDiagnostic())).not.toContain('synthetic write rejected')
      expect(screen.queryByLabelText('扫描技术诊断内容')).not.toBeInTheDocument()
      expect(await database.accountDriveDiscs.toArray()).toEqual(before)
      expect(await database.accounts.toArray()).toEqual(profilesBefore)
      expect(localStorage.getItem('soda.scanner.completedImport')).toBeNull()
      expect(screen.getByRole('button', { name: '放弃' })).toBeEnabled()
    } finally {
      database.accountDriveDiscs.hook('creating').unsubscribe(failWrite)
    }
  }, 10000)
}
