import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import {
  bridge,
  converted,
  health,
  job,
  persistence,
  prepareStart,
  startAndReceive,
  targetAccountId,
} from './assetQuickReadControllerTestFixture'
import {
  mount,
  diagnosticRegion,
  expectVisibleMainError,
} from './assetQuickReadFeedbackTestFixture'
import { AssetQuickReadController } from './AssetQuickReadController'
import { AssetQuickReadRequestError } from '../assetQuickRead/diagnostics'
import { readAssetDiagnostic } from '../assetQuickRead/feedback'
import { readAssetReceipt } from '../assetQuickRead/feedback'
import { AssetQuickReadImportError } from '../assetQuickRead/importErrors'
import { AssetQuickReadUnavailableError } from '../assetQuickRead/launcher'

vi.mock('../components/ExplanationPopover', () => import('../testing/ExplanationPopoverStub'))
beforeEach(() => localStorage.clear())
it.each([
  [
    'capture_open_failed',
    'Windows 未能打开采集通道，系统返回资源不可用（1450）。',
    '请关闭闲置程序和其他采集工具后重启快读。若仍失败，可重启电脑或用画面扫描导入驱动盘。',
    {
      nativeErrorCode: 1450,
      childExitCode: 1,
      candidateStatus: 'validation_failed',
      candidateIssueCount: 7,
    },
  ],
  [
    'capture_child_start_failed',
    '资产快读采集进程未能启动。',
    '重试仍失败时请发送诊断，已取得的系统错误码会一并保留。',
    { nativeErrorCode: 5, childExitCode: 1 },
  ],
])(
  'keeps %s through the visible terminal status, explicit upload retry and receipt',
  async (code, problem, nextAction, diagnostics) => {
    const client = bridge()
    client.start.mockResolvedValue({
      ...job,
      state: 'error',
      phase: 'driver',
      code,
      diagnostics,
    })
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
      .mockImplementation(async (_input, init) => {
        const sent = JSON.parse(String(init?.body))
        return new Response(
          JSON.stringify({
            status: 'received',
            reportId: sent.reportId,
            receivedAt: '2026-10-16T01:00:00Z',
          }),
        )
      })
    vi.stubGlobal('fetch', fetcher)
    try {
      mount(client)
      await prepareStart()
      await act(async () =>
        fireEvent.click(
          screen.getByRole('button', { name: /^(一键读取|开始本次资产快读|开始读取)$/ }),
        ),
      )
      expect(fetcher).not.toHaveBeenCalled()
      expect(readAssetDiagnostic()).toMatchObject({
        code,
        evidence: { ...diagnostics, jobPhase: 'driver' },
      })
      expect(readAssetDiagnostic()!.counts).not.toHaveProperty('agents')
      expectVisibleMainError(problem)
      const diagnostic = diagnosticRegion()
      expect(within(diagnostic).getByText(nextAction)).not.toBeVisible()
      fireEvent.click(within(diagnostic).getByText('查看诊断'))
      const guidance = diagnostic.querySelector<HTMLElement>(
        '.scanner-diagnostic-feedback__guidance',
      )
      expect(guidance).not.toBeNull()
      expect(within(guidance!).getByText(problem)).toBeVisible()
      expect(within(guidance!).getByText(nextAction)).toBeVisible()
      expect(
        within(diagnostic).getByText(`系统错误码 ${diagnostics.nativeErrorCode}`),
      ).toBeVisible()
      await act(async () => fireEvent.click(screen.getByRole('button', { name: '发送反馈' })))
      expect(readAssetReceipt(readAssetDiagnostic()!)).toBeNull()
      expect(document.body).toHaveTextContent('反馈服务暂不可用')
      const firstBody = fetcher.mock.calls[0]![1]!.body
      await act(async () => fireEvent.click(screen.getByRole('button', { name: '发送反馈' })))
      expect(readAssetReceipt(readAssetDiagnostic()!)).not.toBeNull()
      expect(screen.getByRole('button', { name: '已发送' })).toBeDisabled()
      expect(fetcher).toHaveBeenCalledTimes(2)
      expect(fetcher.mock.calls[1]![1]!.body).toBe(firstBody)
      expect(JSON.parse(String(firstBody)).evidence).toMatchObject(diagnostics)
      expect(persistence.confirm).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  },
)
it('shows the same blocked equipment link in the status and report without importing', async () => {
  const client = bridge()
  client.status.mockResolvedValue({
    ...job,
    state: 'error',
    phase: 'validation',
    code: 'candidate_validation_issues',
    candidateAvailable: false,
    diagnostics: {
      candidateIssueGroup: 'disc_reference',
      candidateStatus: 'validation_failed',
      candidateIssueCount: 1,
    },
  })
  mount(client)
  await startAndReceive()
  const problem = '驱动盘与代理人的穿戴记录对不上，未导入。'
  expectVisibleMainError(problem)
  const diagnostic = diagnosticRegion()
  fireEvent.click(within(diagnostic).getByText('查看诊断'))
  const guidance = diagnostic.querySelector<HTMLElement>('.scanner-diagnostic-feedback__guidance')
  expect(guidance).not.toBeNull()
  expect(within(guidance!).getByText(problem)).toBeVisible()
  expect(within(guidance!).getByText(/补标前先核对盘位/)).toBeVisible()
  expect(readAssetDiagnostic()?.evidence.candidateIssueGroup).toBe('disc_reference')
  expect(client.result).not.toHaveBeenCalled()
  expect(persistence.confirm).not.toHaveBeenCalled()
})
it('uses the same native 1450 evidence in the status-poll failure and diagnostic popover', async () => {
  const client = bridge()
  const diagnostics = {
    nativeErrorCode: 1450,
    childExitCode: 1,
    candidateStatus: 'validation_failed' as const,
    candidateIssueCount: 7,
  }
  client.status.mockResolvedValue({
    ...job,
    state: 'error',
    phase: 'capture',
    code: 'capture_open_failed',
    diagnostics,
  })
  mount(client)
  await startAndReceive()
  expect(readAssetDiagnostic()).toMatchObject({
    code: 'capture_open_failed',
    evidence: { ...diagnostics, jobState: 'error', jobPhase: 'capture' },
  })
  expectVisibleMainError('Windows 未能打开采集通道，系统返回资源不可用（1450）。')
  const diagnostic = diagnosticRegion()
  const nextAction =
    '请关闭闲置程序和其他采集工具后重启快读。若仍失败，可重启电脑或用画面扫描导入驱动盘。'
  expect(within(diagnostic).getByText(nextAction)).not.toBeVisible()
  fireEvent.click(within(diagnostic).getByText('查看诊断'))
  const guidance = diagnostic.querySelector<HTMLElement>('.scanner-diagnostic-feedback__guidance')
  expect(guidance).not.toBeNull()
  expect(
    within(guidance!).getByText('Windows 未能打开采集通道，系统返回资源不可用（1450）。'),
  ).toBeVisible()
  expect(within(guidance!).getByText(nextAction)).toBeVisible()
  expect(persistence.confirm).not.toHaveBeenCalled()
})
it('captures a connection failure locally in the original preparation area', async () => {
  const client = bridge()
  client.connect.mockRejectedValue(
    new AssetQuickReadRequestError('origin_not_allowed', 'private path'),
  )
  mount(client)
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '连接资产快读' })))
  expect(readAssetDiagnostic()).toMatchObject({ stage: 'permission', code: 'origin_not_allowed' })
  expect(screen.getByText('资产快读诊断')).toBeInTheDocument()
  expect(JSON.stringify(readAssetDiagnostic())).not.toContain('private')
  expect(document.body).not.toHaveTextContent('private path')
})

it.each([
  ['origin_not_allowed', '资产快读尚未允许当前站点连接。', '核对工具版本与当前页面地址'],
  ['bridge_incompatible', '资产快读版本不兼容。', '更新资产快读后重新连接'],
] as const)(
  'keeps safe %s detail in the real workbench status and diagnostic, then clears it on retry',
  async (code, problem, nextAction) => {
    const client = bridge()
    client.connect.mockRejectedValueOnce(
      new AssetQuickReadRequestError(code, "soda-source-ref:7b49bd2ecb2f513254b218dbc48fc648"),
    )
    client.connect.mockResolvedValueOnce({ ...health, version: '1.0.7' })
    render(
      <AssetQuickReadController
        client={client}
        targetAccountId={targetAccountId}
        activeAccountId={targetAccountId}
        targetAccountName="合成账户"
        workbench={({ preparation, task }) => (
          <>
            {preparation}
            {task}
          </>
        )}
      />,
    )
    fireEvent.change(screen.getByLabelText('游戏安装目录'), {
      target: { value: "soda-source-ref:24d5780e541a1a1ad1393e8962be6e18" },
    })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '连接资产快读' })))
    expect(screen.getByRole('alert')).toHaveTextContent(problem)
    expect(screen.getByRole('alert')).toHaveTextContent(nextAction)
    expectVisibleMainError(problem)
    fireEvent.click(screen.getByText('查看诊断'))
    expect(document.body).toHaveTextContent(nextAction)
    expect(document.body).not.toHaveTextContent('请检查安装目录后重试')
    expect(document.body).not.toHaveTextContent('Private')
    expect(document.body).not.toHaveTextContent('synthetic-secret')
    expect(JSON.stringify(readAssetDiagnostic())).not.toContain('Private')
    expect(readAssetDiagnostic()?.code).toBe(code)
    const failureDiagnostic = readAssetDiagnostic()
    await act(async () => vi.advanceTimersByTimeAsync(0))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '连接资产快读' })))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(problem)
    expect(screen.getByRole('button', { name: '一键读取' })).toBeEnabled()
    expect(readAssetDiagnostic()).toEqual(failureDiagnostic)
    expect(client.start).not.toHaveBeenCalled()
    expect(persistence.confirm).not.toHaveBeenCalled()
  },
)

it('shows explicit close-game guidance directly in workbench failure view when game is running', async () => {
  const client = bridge()
  client.start.mockRejectedValueOnce(
    new AssetQuickReadRequestError(
      'game_must_be_closed',
      '请先完全退出游戏客户端，再开始本次资产快读。启动器可以保留。',
    ),
  )
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
      workbench={({ preparation, task }) => (
        <>
          {preparation}
          {task}
        </>
      )}
    />,
  )
  await prepareStart()
  await act(async () =>
    fireEvent.click(
      screen.getByRole('button', { name: /^(一键读取|开始本次资产快读|开始读取)$/ }),
    ),
  )
  const failureBox = document.querySelector('.asset-quick-read__failure')
  expect(failureBox).not.toBeNull()
  expect(failureBox).toHaveTextContent('游戏仍在运行。')
  expect(failureBox).toHaveTextContent('退出游戏，开始读取。')
  expect(document.body).not.toHaveTextContent('启动请求未完成')
})

it('does not infer a directory, permission denial or stopped service from an unknown connection exception', async () => {
  const client = bridge()
  client.connect.mockRejectedValue(new Error("soda-source-ref:7b49bd2ecb2f513254b218dbc48fc648"))
  render(
    <AssetQuickReadController
      client={client}
      workbench={({ preparation, task }) => (
        <>
          {preparation}
          {task}
        </>
      )}
    />,
  )
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '连接资产快读' })))
  expect(screen.getByRole('alert')).toHaveTextContent('请确认工具已运行')
  expect(screen.getByRole('alert')).toHaveTextContent('允许本站访问本机设备')
  expect(document.body).not.toHaveTextContent('Private')
  expect(document.body).not.toHaveTextContent('synthetic-secret')
  expect(document.body).not.toHaveTextContent('请检查安装目录后重试')
  expect(document.body).not.toHaveTextContent('资产快读尚未启动')
  expect(readAssetDiagnostic()).toMatchObject({ stage: 'connection', code: 'bridge_unavailable' })
})

it('preserves the same safe connection code on a fresh failed retry instead of treating it as an old error', async () => {
  const client = bridge()
  client.connect.mockRejectedValue(
    new AssetQuickReadRequestError('origin_not_allowed', 'private response'),
  )
  render(
    <AssetQuickReadController
      client={client}
      workbench={({ preparation, task }) => (
        <>
          {preparation}
          {task}
        </>
      )}
    />,
  )
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '连接资产快读' })))
  const previousId = readAssetDiagnostic()!.reportId
  expect(screen.getByRole('alert')).toHaveTextContent('资产快读尚未允许当前站点连接。')
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '连接资产快读' })))
  expect(client.connect).toHaveBeenCalledTimes(2)
  expect(readAssetDiagnostic()).toMatchObject({ code: 'origin_not_allowed' })
  expect(readAssetDiagnostic()!.reportId).not.toBe(previousId)
  expect(screen.getByRole('alert')).toHaveTextContent('资产快读尚未允许当前站点连接。')
  expect(screen.getByRole('alert')).toHaveTextContent('核对工具版本与当前页面地址')
  expect(document.body).not.toHaveTextContent('private response')
  expect(document.body).not.toHaveTextContent('请确认工具已运行')
})
it('explains an unrecognized disc without asking the player to confirm a blocked import', async () => {
  converted.candidate.importable = false
  converted.candidate.issues = [
    { code: 'unknown_disc_catalog', kind: 'discs', message: '驱动盘套装尚未识别。' },
  ]
  mount()
  await startAndReceive()
  expect(readAssetDiagnostic()).toMatchObject({
    code: 'import_review_required',
    stage: 'import',
    evidence: { reviewReason: 'unknown_disc_catalog', uiState: 'received' },
  })
  expect(document.body).toHaveTextContent('请保留这份结果并发送诊断，不用反复读取。')
  expect(document.body).not.toHaveTextContent('再确认导入')
  expect(persistence.prepare).not.toHaveBeenCalled()
  expect(persistence.confirm).not.toHaveBeenCalled()
})

it('returns from a rejected result to preparation without appending the old diagnostic', async () => {
  persistence.prepare.mockRejectedValueOnce(new Error('snapshot_already_imported'))
  const client = mount()
  await startAndReceive()
  expect(screen.getByText('资产快读诊断')).toBeInTheDocument()
  const failureDiagnostic = readAssetDiagnostic()
  expect(failureDiagnostic).toMatchObject({ stage: 'import' })
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '放弃' })))
  expect(screen.queryByText('资产快读诊断')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '准备资产快读' })).toBeDisabled()
  expect(screen.getByText('正在核对上次读取结果。')).toBeInTheDocument()
  // Replacement remains blocked until the fresh pending-result read completes.
  await act(async () => vi.advanceTimersByTimeAsync(0))
  expect(screen.queryByText('正在核对上次读取结果。')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '准备资产快读' })).toBeEnabled()
  expect(readAssetDiagnostic()).toMatchObject({ stage: 'import' })
  expect(readAssetDiagnostic()).toEqual(failureDiagnostic)
  fireEvent.click(screen.getByRole('button', { name: '准备资产快读' }))
  const consent = screen.getByRole('checkbox', { name: /我已阅读上述风险/ })
  expect(consent).not.toBeChecked()
  expect(screen.getByRole('button', { name: '开始本次资产快读' })).toBeDisabled()
  fireEvent.click(consent)
  expect(screen.getByRole('button', { name: '开始本次资产快读' })).toBeEnabled()
  expect(client.start).toHaveBeenCalledOnce()
  expect(client.start.mock.calls[0]?.[1]).toBe(targetAccountId)
  expect(persistence.confirm).not.toHaveBeenCalled()
})
it('preserves concrete UAC failure on the starting response', async () => {
  const client = bridge()
  client.start.mockResolvedValue({ ...job, state: 'error', phase: 'uac', code: 'uac_declined' })
  mount(client)
  await prepareStart()
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: /^(一键读取|开始本次资产快读|开始读取)$/ })),
  )
  expect(readAssetDiagnostic()).toMatchObject({ stage: 'permission', code: 'uac_declined' })
})
it('records terminal wait timeout without private native job identity', async () => {
  const client = bridge()
  client.status.mockResolvedValue({
    ...job,
    state: 'timed_out',
    phase: 'capture',
    code: null,
    remainingSeconds: 0,
  })
  mount(client)
  await startAndReceive()
  expect(readAssetDiagnostic()).toMatchObject({
    stage: 'waiting',
    code: 'wait_timeout',
    evidence: { remainingSeconds: 0 },
  })
  expect(JSON.stringify(readAssetDiagnostic())).not.toContain(targetAccountId)
})
it('records result reading failure before account mutation', async () => {
  const client = bridge()
  client.result.mockRejectedValue(
    new AssetQuickReadRequestError('candidate_schema_invalid', 'raw error'),
  )
  mount(client)
  await startAndReceive()
  expect(readAssetDiagnostic()).toMatchObject({ stage: 'result', code: 'candidate_schema_invalid' })
  expect(persistence.confirm).not.toHaveBeenCalled()
})
it('records import failure only after the user import action', async () => {
  mount()
  await startAndReceive()
  expect(readAssetDiagnostic()).toBeNull()
  persistence.confirm.mockRejectedValue(new Error('private account error'))
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '导入' })))
  expect(readAssetDiagnostic()).toMatchObject({ stage: 'import', code: 'import_failed' })
  expect(readAssetDiagnostic()).toMatchObject({ evidence: {}, durationMs: null })
})

it.each(['import_scope_changed', 'import_account_changed', 'import_conservation_failed'] as const)(
  'keeps the actual transaction blocker %s after refreshing the import preview',
  async (code) => {
    mount()
    await startAndReceive()
    persistence.confirm.mockRejectedValue(new AssetQuickReadImportError(code, '账户保护已阻止导入'))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '导入' })))
    expect(readAssetDiagnostic()).toMatchObject({ stage: 'import', code, evidence: {} })
    expect(JSON.stringify(readAssetDiagnostic())).not.toContain(targetAccountId)
    expect(screen.getByRole('button', { name: '导入' })).toBeEnabled()
  },
)

it('keeps the recovery quota reason without the captured job facts or account writes', async () => {
  persistence.prepare.mockRejectedValue(
    new AssetQuickReadImportError('import_recovery_limit_reached', '已达 10 份'),
  )
  mount()
  await startAndReceive()
  expect(readAssetDiagnostic()).toMatchObject({
    stage: 'import',
    code: 'import_recovery_limit_reached',
    counts: { processed: null, total: null },
    evidence: {},
    durationMs: null,
  })
  expect(readAssetDiagnostic()!.counts).not.toHaveProperty('agents')
  expect(persistence.confirm).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: '导入' })).toBeDisabled()
})

it('returns an expired start to connection without replaying the read or losing the target', async () => {
  const client = bridge()
  client.start.mockRejectedValueOnce(
    new AssetQuickReadRequestError('session_invalid', 'private detail'),
  )
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
      workbench={({ preparation, task }) => (
        <>
          {preparation}
          {task}
        </>
      )}
    />,
  )
  await prepareStart()
  const start = () => screen.getByRole('button', { name: '一键读取' })
  await act(async () => fireEvent.click(start()))
  expectVisibleMainError('资产快读连接已失效。请重新连接资产快读。')
  expect(screen.queryByRole('button', { name: '一键读取' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('游戏安装目录')).toHaveValue("soda-source-ref:24d5780e541a1a1ad1393e8962be6e18")
  expect(document.body).not.toHaveTextContent('private detail')
  expect(readAssetDiagnostic()).toMatchObject({
    stage: 'connection',
    code: 'session_invalid',
    evidence: { lastAction: 'start' },
  })
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '连接资产快读' })))
  expect(start()).toBeEnabled()
  expect(document.body).not.toHaveTextContent('资产快读连接已失效')
  expect(client.start).toHaveBeenCalledTimes(1)
  await act(async () => fireEvent.click(start()))
  expect(client.start).toHaveBeenCalledTimes(2)
  expect(client.start).toHaveBeenLastCalledWith("soda-source-ref:24d5780e541a1a1ad1393e8962be6e18", targetAccountId)
  expect(persistence.confirm).not.toHaveBeenCalled()
})

it('records unavailable transport during startup as a connection failure code', async () => {
  const client = bridge()
  client.start.mockRejectedValue(new AssetQuickReadUnavailableError('未能连接'))
  mount(client)
  await prepareStart()
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: /^(一键读取|开始本次资产快读|开始读取)$/ })),
  )
  expect(readAssetDiagnostic()).toMatchObject({
    stage: 'startup',
    code: 'bridge_unavailable',
    evidence: {},
    durationMs: null,
  })
})

it.each([false, true])('retry status GET (closed %s)', async (closed) => {
  const client = bridge()
  client.status.mockRejectedValueOnce(new AssetQuickReadUnavailableError('offline'))
  mount(client)
  await startAndReceive()
  expect(client.status).toHaveBeenCalledOnce()
  if (closed) cleanup()
  await act(async () => vi.advanceTimersByTimeAsync(250))
  expect(client.status).toHaveBeenCalledTimes(closed ? 1 : 2)
  expect(client.status).toHaveBeenLastCalledWith(job.jobId)
  expect(client.start).toHaveBeenCalledOnce()
  expect(client.result).toHaveBeenCalledTimes(closed ? 0 : 1)
  if (!closed) expect(client.cancel).not.toHaveBeenCalled()
  expect(persistence.confirm).not.toHaveBeenCalled()
})
