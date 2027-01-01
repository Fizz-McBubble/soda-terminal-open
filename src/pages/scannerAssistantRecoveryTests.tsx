import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { ComponentType } from 'react'
import { createAccount, setActiveAccount } from '../accounts/repository'
import { database } from '../db/database'
import {
  baseScannerSnapshot as baseSnapshot,
  createScannerRuntimeSnapshot,
} from './scannerAssistantTestFixture'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'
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
  it('keeps the preflight count failure, diagnostics and retry without suggesting the game is closed', async () => {
    setAppLocale('en')
    try {
      const account = await createAccount('Test', database, { id: 'account-count-failure' })
      await setActiveAccount(account.id, database)
      runtimeMock.snapshot = {
        ...createScannerRuntimeSnapshot('connection_failed'),
        prepare: undefined,
        error: {
          userMessage: '未能识别仓库数量',
          diagnosticCode: 'inventory_count_ocr_failed',
          recoveryAction: 'retry',
        },
      }
      render(<App />)
      const back = await screen.findByRole(
        'button',
        { name: 'Back to preparation' },
        { timeout: 10000 },
      )
      const task = screen.getByRole('region', { name: 'Screen Scan actions and results' })
      expect(task).toHaveTextContent(
        /could not read the disc count.*previous result are unchanged.*download the diagnostics/,
      )
      expect(task).not.toHaveTextContent(
        /launch the game|bring the game to the foreground|inventory_count_ocr_failed|\p{Script=Han}/iu,
      )
      const diagnostics = within(screen.getByRole('region', { name: 'Scanner Diagnostics' }))
      fireEvent.click(diagnostics.getByText('Diagnostics'))
      expect(diagnostics.getByRole('button', { name: 'Download diagnostics' })).toBeEnabled()
      // The panel renders before useScannerFailureDiagnostic persists its report.
      await waitFor(() =>
        expect(readLastScanDiagnostic()).toMatchObject({
          code: 'inventory_count_ocr_failed',
          stage: 'preflight',
        }),
      )
      fireEvent.click(back)
      expect(await screen.findByRole('button', { name: 'Retry Scan' })).toBeEnabled()
      expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
      expect(await database.accountDriveDiscs.count()).toBe(0)
    } finally {
      resetAppLocaleForTest()
    }
  }, 15000)

  it.each([
    ['zh-CN', 'local', /本次画面 1920 × 1200.*游戏显示设置.*1920×1080/, /云绝|缩放/],
    [
      'en',
      'cloud',
      /Game view: 1920 × 1200.*cloud panel.*Large Window or Windowed/,
      /resolution|display settings|scaling/,
    ],
  ] as const)(
    'shows the measured %s game view and the correct fix before opening diagnostics',
    async (locale, clientKind, action, excluded) => {
      setAppLocale(locale)
      try {
        const account = await createAccount('Test', database, { id: 'account-size-failure' })
        await setActiveAccount(account.id, database)
        const code = 'ppocrv6_detail_geometry_incompatible'
        runtimeMock.snapshot = {
          ...createScannerRuntimeSnapshot('connection_failed'),
          prepare: undefined,
          error: { userMessage: '画面检查未通过', diagnosticCode: code, recoveryAction: 'retry' },
          diagnostics: {
            reportId: crypto.randomUUID(),
            code,
            outcome: 'failed',
            stage: 'preflight',
            environment: { width: 1920, height: 1200 },
            evidence: { clientKind, geometryFailure: 'client_size_unsupported' },
            versions: {},
            counts: {},
            durationMs: null,
          },
        }
        render(<App />)
        const heading = await screen.findByRole(
          'heading',
          { name: locale === 'en' ? 'The scan did not finish' : '本次扫描未完成' },
          { timeout: 10000 },
        )
        const main = heading.nextElementSibling
        expect(main).toBeVisible()
        expect(main).toHaveTextContent(action)
        expect(main).not.toHaveTextContent(excluded)
        expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
      } finally {
        resetAppLocaleForTest()
      }
    },
    15000,
  )

  it('acknowledges an in-game stop only after the native scan returns to ready', async () => {
    const account = await createAccount('停止扫描', database, { id: 'account-scan-stop' })
    await setActiveAccount(account.id, database)
    const capabilities = ['scan_escape']
    runtimeMock.snapshot = { ...createScannerRuntimeSnapshot('scanning'), capabilities }
    render(<App />)
    expect(await screen.findByText(/在游戏中按 Esc/, {}, { timeout: 10000 })).toBeVisible()
    expect(screen.queryByText(/扫描已停止，本次未导入/)).not.toBeInTheDocument()
    act(() => {
      runtimeMock.snapshot = {
        ...createScannerRuntimeSnapshot('ready'),
        capabilities,
        stopReason: 'escape',
      }
    })
    expect(await screen.findByText(/扫描已停止，本次未导入/)).toBeVisible()
    expect(screen.queryByText(/在游戏中按 Esc/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '停止本次扫描' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '开始扫描' })).toBeEnabled()
    expect(runtimeMock.commands.safeStop).not.toHaveBeenCalled()
    expect(await database.accountScanImportBatches.count()).toBe(0)
    expect(await database.accountDriveDiscs.count()).toBe(0)
  }, 15000)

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
