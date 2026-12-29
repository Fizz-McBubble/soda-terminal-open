import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAccount, setActiveAccount } from '../accounts/repository'
import { database } from '../db/databaseCore'
import { warehouseTestDisc } from '../warehouse/discWarehouseAnalysis.testFixtures'
import { createScannerRuntimeSnapshot } from './scannerAssistantTestFixture'
import { ScannerAssistantPage } from './ScannerAssistantPage'
import {
  createScannerTargetAccountBinding,
  readScannerTargetAccountBinding,
  saveScannerTargetAccountBinding,
  scannerTargetAccountBindingStorageKey,
} from '../scanner/targetAccountBinding'
import { discardedScannerResultHandleKey } from './scannerAssistantStatePresentation'
import { readLastScanDiagnostic } from '../scanner/scanFeedback'
import { scannerDistributionManifest } from '../scanner/distribution'

const runtime = vi.hoisted(() => ({
  snapshot: {} as Record<string, unknown>,
  commands: {
    openHelper: vi.fn(),
    retryConnection: vi.fn(),
    startScan: vi.fn(),
    safeStop: vi.fn(),
    requestResultFile: vi.fn(),
  },
}))
vi.mock('../scanner/runtimeHooks', () => ({ useScannerAssistantRuntime: () => runtime }))
const page = () => (
  <MemoryRouter>
    <ScannerAssistantPage />
  </MemoryRouter>
)

describe('preparing another scan', () => {
  beforeEach(async () => {
    database.close()
    await Dexie.delete(database.name)
    await database.open()
    localStorage.clear()
    vi.clearAllMocks()
    runtime.snapshot = createScannerRuntimeSnapshot('unchecked')
  })
  afterEach(async () => {
    database.close()
    await Dexie.delete(database.name)
  })

  it.each([discardedScannerResultHandleKey, scannerTargetAccountBindingStorageKey])(
    'keeps the scanner usable without replay or writes when reading %s is denied',
    async (key) => {
      const account = await createAccount('存储受限账户', database, { id: 'account-storage' })
      await setActiveAccount(account.id, database)
      const binding = createScannerTargetAccountBinding({ account, baselineDiscCount: 0 })
      saveScannerTargetAccountBinding(binding)
      localStorage.setItem(discardedScannerResultHandleKey, 'local-staging.json')
      const original = Storage.prototype.getItem
      const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (
        this: Storage,
        name,
      ) {
        if (name === key) throw new DOMException('denied', 'SecurityError')
        return original.call(this, name)
      })
      try {
        const rendered = render(page())
        expect(await screen.findByText(/请允许网站存储后重新加载页面/)).toBeVisible()
        const completed = createScannerRuntimeSnapshot('completed')
        runtime.snapshot = {
          ...completed,
          summary: { ...completed.summary, resultStatus: 'ready_for_review', needsReview: 0 },
        }
        rendered.rerender(page())
        expect(screen.queryByRole('button', { name: '继续上次扫描' })).not.toBeInTheDocument()
        expect(screen.queryByRole('region', { name: '已完成扫描结果' })).not.toBeInTheDocument()
        await userEvent.setup().click(screen.getByRole('button', { name: '开始扫描' }))
        expect(runtime.commands.startScan).not.toHaveBeenCalled()
        expect(runtime.commands.requestResultFile).not.toHaveBeenCalled()
        expect(await database.accountScanImportBatches.count()).toBe(0)
        expect(await database.accountDriveDiscs.count()).toBe(0)
        if (key === scannerTargetAccountBindingStorageKey)
          expect(readScannerTargetAccountBinding()).toMatchObject({
            valid: false,
            code: 'binding_unavailable',
          })
      } finally {
        read.mockRestore()
      }
      expect(readScannerTargetAccountBinding()).toEqual({ valid: true, binding })
      expect(localStorage.getItem(discardedScannerResultHandleKey)).toBe('local-staging.json')
      sessionStorage.removeItem(scannerTargetAccountBindingStorageKey)
    },
  )

  it('preserves a connection failure after initial connection preparation', async () => {
    const connecting = createScannerRuntimeSnapshot('connecting')
    runtime.snapshot = {
      ...connecting,
      readiness: { ...connecting.readiness, helperConnected: false },
    }
    const rendered = render(page())
    await screen.findByLabelText('选择本机文件（JSON）', {}, { timeout: 10000 })
    const failure = createScannerRuntimeSnapshot('connection_failed')
    runtime.snapshot = {
      ...failure,
      readiness: { ...failure.readiness, helperConnected: false },
    }
    rendered.rerender(page())
    expect(await screen.findByRole('heading', { name: '画面扫描尚未连接' })).toBeVisible()
    expect(document.querySelector('.scanner-golden')).toHaveAttribute(
      'data-scanner-visual-state',
      'connection_failed',
    )
    expect(screen.queryByRole('heading', { name: '画面扫描已连接' })).not.toBeInTheDocument()
    expect(runtime.commands.startScan).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('does not promote a replayed completed result while a new start is pending', async () => {
    const account = await createAccount('重连账户', database, { id: 'account-new-start' })
    await setActiveAccount(account.id, database)
    const rendered = render(page())
    await screen.findByRole('region', { name: '本次操作目标账户' })
    runtime.snapshot = {
      ...createScannerRuntimeSnapshot('completed'),
      diagnostics: { reportId: '00000000-0000-4000-8000-000000000005' },
    }
    rendered.rerender(page())
    expect(screen.queryByRole('region', { name: '已完成扫描结果' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '查看上次扫描结果' })).not.toBeInTheDocument()
    const previousResult = screen.getByRole('button', { name: '继续上次扫描' })
    expect(previousResult.closest('[popover]')).toBeNull()
    expect(previousResult).toBeVisible()
    expect(previousResult).toHaveClass('button--quiet')
    let finish!: () => void
    runtime.commands.startScan.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    await userEvent.setup().click(screen.getByRole('button', { name: '开始扫描' }))
    await waitFor(() => expect(runtime.commands.startScan).toHaveBeenCalledOnce())
    expect(readScannerTargetAccountBinding()).toMatchObject({
      valid: true,
      binding: { accountId: account.id },
    })
    expect(screen.queryByText(/已锁定.*导入时将再次确认/)).not.toBeInTheDocument()
    rendered.rerender(page())
    expect(screen.queryByRole('region', { name: '已完成扫描结果' })).not.toBeInTheDocument()
    expect(await database.accountScanImportBatches.count()).toBe(0)
    finish()
    runtime.snapshot = createScannerRuntimeSnapshot('checking')
    rendered.rerender(page())
    expect(
      await screen.findByRole('heading', { name: '画面扫描正在检查游戏与权限' }),
    ).toBeInTheDocument()
  })

  it('returns a completed offline scan to the connect button without contacting the helper', async () => {
    const account = await createAccount('完成账户', database, { id: 'account-offline-complete' })
    await setActiveAccount(account.id, database)
    const result = createScannerRuntimeSnapshot('completed')
    runtime.snapshot = {
      ...result,
      readiness: { ...result.readiness, helperConnected: false, gameFrameReadable: false },
    }
    localStorage.setItem(
      'soda.scanner.completedImport',
      JSON.stringify({ accountId: account.id, count: 1, resultFileHandle: 'local-staging.json' }),
    )
    render(page())
    await userEvent.setup().click(await screen.findByRole('button', { name: '重新扫描' }))
    const connect = await screen.findByRole('button', { name: '重新连接画面扫描' })
    expect(connect).toBeEnabled()
    expect(runtime.commands.retryConnection).not.toHaveBeenCalled()
    expect(runtime.commands.openHelper).not.toHaveBeenCalled()
    await userEvent.setup().click(connect)
    if (scannerDistributionManifest.runtime.releaseState === 'not_published')
      expect(runtime.commands.retryConnection).toHaveBeenCalledOnce()
    else expect(runtime.commands.openHelper).toHaveBeenCalledWith(true)
    expect(runtime.commands.requestResultFile).not.toHaveBeenCalled()
    expect(runtime.commands.startScan).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('ignores the same attempt replay but presents a new external scan and its completion', async () => {
    const account = await createAccount('外部重扫账户', database, { id: 'account-external-rescan' })
    await setActiveAccount(account.id, database)
    const oldId = '00000000-0000-4000-8000-000000000001'
    const newId = '00000000-0000-4000-8000-000000000002'
    const oldCompleted = {
      ...createScannerRuntimeSnapshot('completed'),
      diagnostics: { reportId: oldId },
    }
    runtime.snapshot = oldCompleted
    localStorage.setItem(
      'soda.scanner.completedImport',
      JSON.stringify({
        accountId: account.id,
        count: 1,
        attemptReportId: oldId,
        resultFileHandle: 'local-staging.json',
      }),
    )
    const rendered = render(page())
    await userEvent.setup().click(await screen.findByRole('button', { name: '重新扫描' }))
    expect(document.querySelector('.scanner-workbench__account-message')).toBeNull()
    runtime.snapshot = { ...oldCompleted }
    rendered.rerender(page())
    expect(screen.getByRole('heading', { name: '画面扫描已连接' })).toBeInTheDocument()
    runtime.snapshot = {
      ...createScannerRuntimeSnapshot('scanning'),
      diagnostics: { reportId: newId },
    }
    rendered.rerender(page())
    expect(
      await screen.findByRole('progressbar', { name: '已处理 128，共 384' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '导入完成' })).not.toBeInTheDocument()
    runtime.snapshot = {
      ...createScannerRuntimeSnapshot('completed'),
      diagnostics: { reportId: newId },
      summary: { ...oldCompleted.summary!, resultFileHandle: 'new-staging.json' },
    }
    rendered.rerender(page())
    expect(await screen.findByRole('region', { name: '已完成扫描结果' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '用此账户检查结果' })).toBeEnabled()
    expect(runtime.commands.startScan).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('uses a new result handle to leave preparation when an older helper has no attempt facts', async () => {
    const account = await createAccount('结果标识恢复账户', database, {
      id: 'account-result-handle-rescan',
    })
    await setActiveAccount(account.id, database)
    runtime.snapshot = createScannerRuntimeSnapshot('completed')
    const rendered = render(page())
    await userEvent.setup().click(await screen.findByRole('button', { name: '放弃' }))
    const next = createScannerRuntimeSnapshot('completed')
    runtime.snapshot = {
      ...next,
      summary: { ...next.summary!, resultFileHandle: 'another-staging.json' },
    }
    rendered.rerender(page())
    expect(await screen.findByRole('region', { name: '已完成扫描结果' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '画面扫描已连接' })).not.toBeInTheDocument()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('does not let a saved import for an old result hide a new completed result after refresh', async () => {
    const account = await createAccount('刷新恢复账户', database, {
      id: 'account-completed-identity',
    })
    await setActiveAccount(account.id, database)
    localStorage.setItem(
      'soda.scanner.completedImport',
      JSON.stringify({ accountId: account.id, count: 1, resultFileHandle: 'old-staging.json' }),
    )
    runtime.snapshot = createScannerRuntimeSnapshot('completed')
    render(page())
    expect(await screen.findByRole('region', { name: '已完成扫描结果' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '导入完成' })).not.toBeInTheDocument()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('does not reuse a failed local start binding for a later external attempt', async () => {
    const account = await createAccount('启动失败恢复账户', database, {
      id: 'account-failed-start',
    })
    await setActiveAccount(account.id, database)
    const accountsBefore = await database.accounts.toArray()
    runtime.snapshot = {
      ...createScannerRuntimeSnapshot('ready'),
      diagnostics: { reportId: '00000000-0000-4000-8000-000000000003' },
    }
    runtime.commands.startScan.mockRejectedValueOnce(new Error('扫描启动失败，请重试。'))
    const rendered = render(page())
    expect(runtime.commands.startScan).not.toHaveBeenCalled()
    await userEvent.setup().click(await screen.findByRole('button', { name: '开始扫描' }))
    // Binding refresh temporarily disables the account fieldset. Observe the
    // rejected command and settled account read before asserting recovery.
    await waitFor(() => {
      expect(runtime.commands.startScan).toHaveBeenCalledOnce()
      expect(readLastScanDiagnostic()).toMatchObject({ code: 'scanner_failure', outcome: 'failed' })
      expect(
        within(screen.getByRole('region', { name: '扫描诊断' })).getByRole('button', {
          name: '查看诊断',
        }),
      ).toBeEnabled()
    })
    expect(readScannerTargetAccountBinding()).toMatchObject({
      valid: true,
      binding: { accountId: account.id },
    })
    runtime.snapshot = {
      ...createScannerRuntimeSnapshot('scanning'),
      diagnostics: { reportId: '00000000-0000-4000-8000-000000000004' },
    }
    rendered.rerender(page())
    expect(
      await screen.findByRole('progressbar', { name: '已处理 128，共 384' }),
    ).toBeInTheDocument()
    expect(readScannerTargetAccountBinding()).toMatchObject({ valid: false })
    expect(runtime.commands.startScan).toHaveBeenCalledOnce()
    expect(await database.accounts.toArray()).toEqual(accountsBefore)
    expect(await database.accountScanImportBatches.count()).toBe(0)
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it.each(['unchecked', 'completed'])(
    'ignores the old completed replay after restarting from %s',
    async (initialState) => {
      const user = userEvent.setup()
      const account = await createAccount('重扫账户', database, { id: 'account-rescan-replay' })
      await setActiveAccount(account.id, database)
      await database.accountDriveDiscs.add({
        ...warehouseTestDisc('kept-disc'),
        accountId: account.id,
        scopedId: `${account.id}:kept-disc`,
        sourceLegacyId: null,
        migratedAt: null,
      })
      const before = await database.accountDriveDiscs.toArray()
      window.localStorage.setItem(
        'soda.scanner.completedImport',
        JSON.stringify({ accountId: account.id, count: 1, resultFileHandle: 'local-staging.json' }),
      )
      runtime.snapshot = createScannerRuntimeSnapshot(initialState)
      const rendered = render(page())
      if (initialState === 'completed')
        await user.click(await screen.findByRole('button', { name: '重新扫描' }))
      expect(await screen.findByRole('heading', { name: '画面扫描已连接' })).toBeInTheDocument()

      // Reconnection can return the previous result after the user has restarted.
      runtime.snapshot = createScannerRuntimeSnapshot('completed')
      rendered.rerender(page())
      expect(screen.queryByRole('heading', { name: '导入完成' })).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { name: '画面扫描已连接' })).toBeInTheDocument()
      expect(runtime.commands.startScan).not.toHaveBeenCalled()
      expect(await database.accountDriveDiscs.toArray()).toEqual(before)

      await user.click(screen.getByRole('button', { name: '开始扫描' }))
      await waitFor(() => expect(runtime.commands.startScan).toHaveBeenCalledTimes(1))
      runtime.snapshot = createScannerRuntimeSnapshot('checking')
      rendered.rerender(page())
      expect(
        screen.getByRole('heading', { name: '画面扫描正在检查游戏与权限' }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: '导入完成' })).not.toBeInTheDocument()
      expect(await database.accountDriveDiscs.toArray()).toEqual(before)
    },
  )
})
