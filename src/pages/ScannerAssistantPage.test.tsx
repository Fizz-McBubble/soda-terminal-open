import { registerScannerRecoveryTests } from './scannerAssistantRecoveryTests'
import { registerScannerDataFileCompatibilityTests } from './scannerDataFileCompatibilityTests'
import { registerScannerCompletedResultTests } from './scannerAssistantCompletedResultTests'
import { registerScannerAssistantAccountCases } from './ScannerAssistantPage.testCases'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSyncExternalStore } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { createAccount, setActiveAccount } from '../accounts/repository'
import { database } from '../db/database'
import { readLastScanDiagnostic } from '../scanner/scanFeedback'
import { readScannerTargetAccountBinding } from '../scanner/targetAccountBinding'
import { scannerDistributionManifest } from '../scanner/distribution'

vi.mock('../components/ExplanationPopover', () => import('../testing/ExplanationPopoverStub'))
import {
  baseScannerSnapshot as baseSnapshot,
  createScannerRuntimeSnapshot,
} from './scannerAssistantTestFixture'
import {
  cleanupScannerPageTestDatabase,
  createScannerRuntimeCommands,
  resetScannerPageTestDatabase,
} from './scannerAssistantPageTestSupport'

const runtimeState = vi.hoisted(() => ({
  listeners: new Set<() => void>(),
  hookCalls: 0,
  snapshot: {} as Record<string, unknown>,
}))

const releaseStateFixture = vi.hoisted(() => ({
  override: null as null | 'published' | 'not_published',
}))

vi.mock('../scanner/distribution', async (importOriginal) => {
  const { scannerDistributionFixture } = await import('../testing/scannerManifestFixture')
  return scannerDistributionFixture(
    await importOriginal<typeof import('../scanner/distribution')>(),
    () => releaseStateFixture.override,
  )
})

const runtimeMock = {
  get hookCalls() {
    return runtimeState.hookCalls
  },
  set hookCalls(value: number) {
    runtimeState.hookCalls = value
  },
  get snapshot() {
    return runtimeState.snapshot
  },
  set snapshot(value: Record<string, unknown>) {
    runtimeState.snapshot = value
    for (const listener of runtimeState.listeners) listener()
  },
  commands: createScannerRuntimeCommands(vi.fn),
}

function subscribeRuntimeSnapshot(listener: () => void) {
  runtimeState.listeners.add(listener)
  return () => {
    runtimeState.listeners.delete(listener)
  }
}

const readRuntimeSnapshot = () => runtimeState.snapshot
let uuidCounter = 0

vi.mock('../scanner/runtimeHooks', () => ({
  useScannerAssistantRuntime: () => {
    runtimeMock.hookCalls += 1
    const snapshot = useSyncExternalStore(subscribeRuntimeSnapshot, readRuntimeSnapshot)
    return { commands: runtimeMock.commands, snapshot }
  },
}))

// The file handoff crosses both lazy routes. Measure interactions after Vite loads their source.
await Promise.all([import('./ScannerAssistantPage'), import('./AssetCenterPage')])

function setRuntimeState(state: string) {
  runtimeMock.snapshot = createScannerRuntimeSnapshot(state)
}

describe('ScannerAssistantPage', () => {
  beforeEach(async () => {
    releaseStateFixture.override = null
    setRuntimeState('unchecked')
    runtimeMock.hookCalls = 0
    vi.clearAllMocks()
    await resetScannerPageTestDatabase()
    Object.defineProperty(globalThis.crypto, 'randomUUID', {
      configurable: true,
      value: vi.fn(() => `00000000-0000-4000-8000-${String((uuidCounter += 1)).padStart(12, '0')}`),
    })
    window.history.pushState({}, '', '/system/scanner')
  })

  afterEach(async () => {
    await cleanupScannerPageTestDatabase()
  })

  it('offers live Quick Read first and an optional order-only scan without changing inventory', async () => {
    const account = await createAccount('主账号', database, { id: 'account-main' })
    await setActiveAccount(account.id, database)
    setRuntimeState('ready')
    window.history.replaceState({}, '', '/system/scanner?lang=zh-CN&guide=mark-order')
    render(<App />)
    expect(await screen.findByText(/完整实时快读可直接补标，无需重扫/)).toBeVisible()
    const guidance = await screen.findByText(/只补盘序时/)
    expect(guidance.closest('#scanner-ocr')).toHaveAttribute('data-mark-order', 'true')
    expect(await screen.findByRole('button', { name: '开始扫描' })).toBeVisible()
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('keeps JSON and history on mobile without Windows installation prompts', async () => {
    const ua = vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Android Mobile')
    try {
      render(<App />)
      expect(await screen.findByText(/有 JSON 文件可在上方选择/)).toBeVisible()
      expect(screen.getByLabelText('选择本机文件（JSON）')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '导入记录' })).toBeVisible()
      expect(document.querySelector('#scanner-ocr, #scanner-quick-read')).toBeNull()
      expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
    } finally {
      ua.mockRestore()
    }
  })

  it('offers the current published installer when the scanner is not installed', async () => {
    const user = userEvent.setup()
    releaseStateFixture.override = 'published'
    runtimeMock.snapshot = {
      ...baseSnapshot,
      readiness: { ...baseSnapshot.readiness, helperConnected: false },
      distribution: {
        ...baseSnapshot.distribution,
        state: 'not_installed',
        installedVersion: null,
        action: 'download',
      },
    }
    render(<App />)
    expect(
      await screen.findByRole('button', { name: '下载画面扫描' }, { timeout: 10000 }),
    ).toBeEnabled()
    expect(screen.getAllByRole('button', { name: '连接画面扫描' })).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: '连接画面扫描' }))
    await waitFor(() => expect(runtimeMock.commands.openHelper).toHaveBeenCalledWith(true))
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  }, 20000)

  it('offers reconnection without an obsolete download while the current runtime is unpublished', async () => {
    const user = userEvent.setup()
    releaseStateFixture.override = 'not_published'
    runtimeMock.snapshot = {
      ...baseSnapshot,
      readiness: { ...baseSnapshot.readiness, helperConnected: false },
      distribution: {
        state: 'not_installed',
        installedVersion: null,
        targetVersion: 'soda-scanner-native-ppocrv6-3',
        progressPercent: null,
        action: 'none',
        message: '扫描组件发布包尚未就绪，暂时不能下载。',
      },
    }
    render(<App />)
    await user.click(await screen.findByRole('button', { name: '连接画面扫描' }))
    expect(runtimeMock.commands.retryConnection).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('正在处理…')).not.toBeInTheDocument()
    expect(screen.queryByText('已重新连接画面扫描。')).not.toBeInTheDocument()
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: '下载画面扫描' })).not.toBeInTheDocument()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('does not claim an account was selected when only the helper is connected', async () => {
    const user = userEvent.setup()
    setRuntimeState('ready')
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: '画面扫描已连接' }, { timeout: 10000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '新账户名称' })).toBeVisible()
    expect(screen.getByRole('link', { name: '选择目标账户' })).toHaveAttribute(
      'href',
      '#scanner-target',
    )
    expect(screen.queryByRole('button', { name: '开始扫描' })).not.toBeInTheDocument()
    expect(
      screen.queryByText('已选择接收结果的本地账户。', { exact: false }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('先确定数据归属')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '断开授权' }))
    expect(runtimeMock.commands.revokePairing).toHaveBeenCalledTimes(1)
    expect(await database.accountDriveDiscs.count()).toBe(0)
  }, 20000)

  it('shows a verified installed component as one-click open without changing account data', async () => {
    const user = userEvent.setup()
    releaseStateFixture.override = 'published'
    setRuntimeState('connection_failed')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      readiness: { ...baseSnapshot.readiness, helperConnected: false },
      distribution: {
        state: 'ready',
        installedVersion: scannerDistributionManifest.runtime.version,
        targetVersion: scannerDistributionManifest.runtime.version,
        progressPercent: null,
        action: 'open',
        message: '扫描组件已校验，可由网页直接打开。',
      },
    }
    render(<App />)
    await user.click(await screen.findByRole('button', { name: '重新连接画面扫描' }))
    await waitFor(() => expect(runtimeMock.commands.openHelper).toHaveBeenCalledTimes(1))
    expect(runtimeMock.commands.retryConnection).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('keeps reconnection failures in player language without requesting a scan or install', async () => {
    const user = userEvent.setup()
    releaseStateFixture.override = 'not_published'
    setRuntimeState('connection_failed')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      readiness: { ...baseSnapshot.readiness, helperConnected: false },
    }
    runtimeMock.commands.retryConnection.mockRejectedValueOnce(
      new Error('helper_request_failed_503'),
    )
    render(<App />)
    await user.click(
      await screen.findByRole('button', { name: '重新连接画面扫描' }, { timeout: 10000 }),
    )
    expect(
      within(await screen.findByRole('region', { name: '扫描诊断' })).getByText('查看诊断'),
    ).toBeVisible()
    expect(
      screen.queryByText('未能连接画面扫描，请确认画面扫描已运行后重试。'),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('helper_request_failed_503')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(readLastScanDiagnostic()).toMatchObject({
        code: 'helper_unavailable',
        stage: 'connection',
        outcome: 'failed',
      }),
    )
    expect(screen.getAllByText('网页暂时没有连接到画面扫描。').length).toBeGreaterThan(0)
    expect(runtimeMock.commands.retryConnection).toHaveBeenCalledTimes(1)
    expect(runtimeMock.commands.openHelper).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: '下载画面扫描' })).not.toBeInTheDocument()
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('keeps the JSON fallback in the page-level recovery area rather than the result dialog', async () => {
    runtimeMock.snapshot = createScannerRuntimeSnapshot('connection_failed')
    render(<App />)
    await screen.findByLabelText('选择本机文件（JSON）')
    expect(screen.getByText('S 级驱动盘 · 无需重新登录')).toBeVisible()
    expect(screen.queryByText('扫描准备条件与导入范围')).not.toBeInTheDocument()
    expect(screen.queryByText(/\d \/ 5 项准备已通过/)).not.toBeInTheDocument()
    expect(document.querySelector('.scanner-task dialog')).toBeNull()
    expect(screen.getAllByLabelText('选择本机文件（JSON）')).toHaveLength(1)
    expect(screen.getByLabelText('选择本机文件（JSON）')).toHaveAttribute('type', 'file')
    expect(document.querySelector('.scanner-task dialog')).toBeNull()
  })
  it.each(['unchecked', 'ready'])(
    'offers the secondary JSON entry during %s preparation',
    async (state) => {
      setRuntimeState(state)
      render(<App />)
      expect(await screen.findByLabelText('选择本机文件（JSON）')).toHaveAttribute('type', 'file')
      const scope = screen.getByText('S 级驱动盘 · 无需重新登录')
      expect(scope).toBeVisible()
      const common = screen.getByText('两种方式均支持国服和国际服')
      expect(common.closest('#scanner-acquisition')).not.toBeNull()
      expect(common.closest('#scanner-quick-read')).toBeNull()
      expect(screen.getByText('画面扫描时，请将游戏文字设为简体中文或英文。')).toBeVisible()
      expect(screen.queryByText(/140 张\/分钟/)).not.toBeInTheDocument()
      expect(screen.queryByText('辅助信息与备用导入')).not.toBeInTheDocument()
    },
  )

  // Ongoing checks and permission prompts restore their active task status.
  // A replayed completion after preparing another scan is covered separately.
  it.each([
    ['connection_failed', '本次扫描未完成', null],
    ['ready', '画面扫描已连接', null],
    ['checking', '画面扫描正在检查游戏与权限', null],
    ['awaiting_elevation', '请确认管理员权限提示', null],
    ['scanning', null, '停止本次扫描'],
    ['completed', null, '用此账户检查结果'],
  ])('renders the isolated %s state without account writes', async (state, heading, action) => {
    setRuntimeState(state)
    render(<App />)
    await screen.findByRole('heading', { name: '扫描与导入' }, { timeout: 10000 })
    if (heading)
      expect(
        await screen.findByRole('heading', { name: heading }, { timeout: 10000 }),
      ).toBeInTheDocument()
    if (action) expect(await screen.findByRole('button', { name: action })).toBeInTheDocument()
    if (state === 'scanning') {
      expect(await screen.findByRole('progressbar')).toBeInTheDocument()
      expect(
        within(screen.getByRole('region', { name: '扫描诊断' })).getByText('查看诊断'),
      ).toBeVisible()
      expect(screen.queryByLabelText('扫描技术诊断内容')).not.toBeInTheDocument()
    }
    if (state === 'completed')
      expect(await screen.findByRole('region', { name: '已完成扫描结果' })).toBeInTheDocument()
    expect(document.querySelector('.scanner-golden')).toHaveAttribute(
      'data-scanner-visual-state',
      state,
    )
    expect(document.querySelector('.scanner-task__slant')).toBeNull()
    expect(await database.accounts.count()).toBe(0)
    expect(await database.accountDriveDiscs.count()).toBe(0)
    expect(await database.accountScanImportBatches.count()).toBe(0)
  })

  it('does not present a disconnected Helper failure as connected preparation', async () => {
    setRuntimeState('connection_failed')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      readiness: { ...baseSnapshot.readiness, helperConnected: false },
    }
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: '画面扫描尚未连接' }, { timeout: 10000 }),
    ).toBeVisible()
    expect(screen.queryByRole('heading', { name: '画面扫描已连接' })).not.toBeInTheDocument()
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('shows an unknown total without inventing zero percent or zero inventory', async () => {
    setRuntimeState('scanning')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      progress: {
        processed: 169,
        total: null,
        stageLabel: '正在读取驱动盘',
        etaSeconds: null,
      },
    }
    render(<App />)
    const progress = await screen.findByRole('progressbar', {
      name: '已处理 169，总量待确认',
    })
    expect(progress).not.toHaveAttribute('value')
    expect(screen.queryByText('0%')).not.toBeInTheDocument()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('reports a partial scan failure without offering it as a complete import', async () => {
    setRuntimeState('connection_failed')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      progress: {
        processed: 169,
        total: 492,
        stageLabel: '读取中断',
        etaSeconds: null,
      },
    }
    render(<App />)
    expect(await screen.findByRole('heading', { name: '本次扫描未完成' })).toBeInTheDocument()
    expect(screen.getByText(/本次已处理 169 张，部分结果不会作为完整仓库导入/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '反馈此问题' })).toBeEnabled()
    expect(screen.queryByLabelText('扫描技术诊断内容')).not.toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('region', { name: '扫描诊断' })).getByText('查看诊断'))
    const diagnostic = readLastScanDiagnostic()
    expect(diagnostic?.counts).toEqual({ processed: 169, total: 492 })
    expect(diagnostic?.reportId).toMatch(/^[0-9a-f-]{36}$/)
    expect(diagnostic?.durationMs).toBeNull()
    const scanDiagnostic = within(screen.getByRole('region', { name: '扫描诊断' }))
    expect(scanDiagnostic.getByText('遇到的问题')).toBeVisible()
    expect(scanDiagnostic.getByText('可以这样做')).toBeVisible()
    expect(scanDiagnostic.getByText('已处理 169 / 492 张')).toBeVisible()
    expect(screen.queryByText(diagnostic!.reportId)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '反馈此问题' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: /确认导入/ })).not.toBeInTheDocument()
    expect(await database.accountDriveDiscs.count()).toBe(0)
  })

  it('keeps route focus on the unique page heading during direct state restoration', async () => {
    setRuntimeState('scanning')
    render(<App />)
    const progress = await screen.findByRole('progressbar', {
      name: '已处理 128，共 384',
    })
    const pageHeading = screen.getByRole('heading', { name: '扫描与导入' })
    await waitFor(() => expect(pageHeading).toHaveFocus())
    expect(progress).not.toHaveFocus()
    expect(screen.getByRole('progressbar', { name: '已处理 128，共 384' })).toBeInTheDocument()
  })

  it('lets the helper atomically check and start when browser-side game facts are missing', async () => {
    const user = userEvent.setup()
    const account = await createAccount('主账号', database, {
      id: 'account-main',
    })
    await setActiveAccount(account.id, database)
    setRuntimeState('ready')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      prepare: {
        ...baseSnapshot.prepare,
        playerChecks: {
          filtersClear: null,
          overlayClear: null,
          inventoryCapacity: null,
        },
      },
    }
    render(<App />)
    const start = await screen.findByRole('button', { name: '开始扫描' })
    await waitFor(() => expect(start).toBeEnabled())
    expect(screen.getByRole('heading', { name: '画面扫描已连接' })).toBeInTheDocument()
    expect(screen.queryByText('仍有筛选条件')).not.toBeInTheDocument()
    expect(screen.queryByText(/项准备全部通过/)).not.toBeInTheDocument()
    await user.click(start)
    await waitFor(() => expect(runtimeMock.commands.startScan).toHaveBeenCalledTimes(1))
    expect(readScannerTargetAccountBinding()).toMatchObject({
      valid: true,
      binding: { accountId: 'account-main', baselineDiscCount: 0 },
    })
  })

  it('keeps the single start action gated by the target account and local helper only', async () => {
    const account = await createAccount('主账号', database, {
      id: 'account-main',
    })
    await setActiveAccount(account.id, database)
    setRuntimeState('unchecked')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      readiness: {
        ...baseSnapshot.readiness,
        helperConnected: false,
        gameFrameReadable: false,
      },
      prepare: undefined,
    }
    render(<App />)
    await screen.findByRole('combobox', { name: '目标账户' })
    expect(screen.getByRole('button', { name: '连接画面扫描' })).toBeEnabled()
    const preparation = screen.getByRole('region', { name: '扫描前必需条件' })
    expect(preparation).toBeVisible()
    expect(
      within(preparation).getByText(/打开「驱动仓库」，清除筛选.*「稀有度」默认排序/),
    ).toBeVisible()
    expect(within(preparation).getByText(/扫描时保持画面可见，勿操作键鼠或切换窗口/)).toBeVisible()
    expect(screen.getByRole('heading', { name: '画面扫描未连接' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '实际准备检查结果' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '连接画面扫描' })).toHaveLength(1)
    expect(
      screen.getAllByText('首次使用先下载安装，装过直接连接。更新时打开安装包，选「升级安装」。'),
    ).toHaveLength(2)
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
  })

  it('shows the dynamic warehouse count and opens the gate only after all checks pass', async () => {
    const user = userEvent.setup()
    const account = await createAccount('主账号', database, {
      id: 'account-main',
    })
    await setActiveAccount(account.id, database)
    setRuntimeState('ready')
    runtimeMock.snapshot = {
      ...runtimeMock.snapshot,
      prepare: {
        ...baseSnapshot.prepare,
        observedTotal: 417,
        expectedTotal: 417,
      },
      config: {
        ...baseSnapshot.config,
        scopeLabel: '完整驱动盘仓库 · 417 张',
      },
    }
    render(<App />)
    expect(await screen.findByText(/417 \/ 3000/)).toBeInTheDocument()
    const start = screen.getByRole('button', { name: '开始扫描' })
    await screen.findByRole('combobox', { name: '目标账户' })
    await waitFor(() => expect(start).toBeEnabled())
    await user.click(start)
    await waitFor(() => expect(runtimeMock.commands.startScan).toHaveBeenCalledTimes(1))
    expect(readScannerTargetAccountBinding()).toMatchObject({
      valid: true,
      binding: {
        accountId: 'account-main',
        displayName: '主账号',
        operation: 'replace_drive_discs',
        baselineDiscCount: 0,
      },
    })
  })

  it('creates an explicit empty account before opening the scan gate', async () => {
    const user = userEvent.setup()
    setRuntimeState('ready')
    render(<App />)

    fireEvent.change(await screen.findByRole('textbox', { name: '新账户名称' }), {
      target: { value: '复扫账号' },
    })
    const create = screen.getByRole('button', { name: '创建并选用' })
    await waitFor(() => expect(create).toBeEnabled())
    await user.click(create)
    await waitFor(async () => expect(await database.accounts.count()).toBe(1))
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: '目标账户' })).toHaveTextContent('复扫账号'),
    )
    expect(await database.accountDriveDiscs.count()).toBe(0)
    expect(screen.queryByText(/替换前 0 张|再次更新/)).not.toBeInTheDocument()
    expect(screen.queryByText(/已创建.*本次操作将保存/)).not.toBeInTheDocument()
    const target = screen.getByRole('region', { name: '本次操作目标账户' })
    expect(target.querySelectorAll('.scanner-workbench__account')).toHaveLength(1)
    expect(target.querySelectorAll('.scanner-workbench__new-account')).toHaveLength(1)
    expect(within(target).getAllByRole('button', { name: '选择或拖入 JSON' })).toHaveLength(1)
    expect(target.querySelectorAll('input[type="file"]')).toHaveLength(1)
    await waitFor(() => expect(screen.getByRole('button', { name: '开始扫描' })).toBeEnabled())
    expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
  })

  it('keeps an unbound completed result visible while a zero-account user creates its target', async () => {
    const user = userEvent.setup()
    setRuntimeState('completed')
    render(<App />)

    expect(await screen.findByRole('region', { name: '已完成扫描结果' })).toBeInTheDocument()
    const result = screen.getByRole('region', { name: '已完成扫描结果' })
    expect(result).toHaveTextContent(
      '本次结果 · 平均 230 张/分钟384 张可直接导入 350 张待校准30 张',
    )
    expect(screen.getByRole('button', { name: '用此账户检查结果' })).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: '新账户名称' }), '扫描结果账户')
    await user.click(screen.getByRole('button', { name: '创建并选用' }))

    await waitFor(async () => expect(await database.accounts.count()).toBe(1))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '用此账户检查结果' })).toBeEnabled(),
    )
    expect(await database.accountDriveDiscs.count()).toBe(0)
    expect(await database.accountScanImportBatches.count()).toBe(0)
    expect(runtimeMock.commands.requestResultFile).not.toHaveBeenCalled()
  })

  registerScannerAssistantAccountCases({ App, database, setRuntimeState })

  registerScannerCompletedResultTests({ App, runtimeMock, setRuntimeState })
  registerScannerRecoveryTests({
    App,
    runtimeMock,
    setRuntimeState,
    setPublishedRelease: () => {
      releaseStateFixture.override = 'published'
    },
  })
  registerScannerDataFileCompatibilityTests({
    App,
    setRuntimeState,
    runtimeMock,
  })
})
