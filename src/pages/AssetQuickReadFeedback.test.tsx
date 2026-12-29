import { resetAppLocaleForTest, setAppLocale } from '../i18n/locale'
import { act, fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AssetQuickReadFeedback } from './AssetQuickReadFeedback'
import { AssetQuickReadImportError } from '../assetQuickRead/importErrors'
import {
  assetFailureDiagnostic,
  assetQuickReadStatusDiagnostic,
  AssetQuickReadRequestError,
} from '../assetQuickRead/diagnostics'
import { AssetQuickReadUnavailableError } from '../assetQuickRead/launcher'
vi.mock('../components/ExplanationPopover', () => import('../testing/ExplanationPopoverStub'))

import { saveAssetDiagnostic } from '../assetQuickRead/feedback'

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  resetAppLocaleForTest()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it.each([
  ['soda-open-current', true, false],
  ['soda-open-updated', false, false],
  ['soda-open-updated', true, true],
] as const)(
  'offers a refresh only on verified version drift %s %s',
  async (releaseId, separated, changed) => {
    vi.stubEnv('VITE_SODA_RELEASE_ID', 'soda-open-current')
    const community = import.meta.env.VITE_SODA_COMMUNITY_BUILD === 'true'
    vi.stubEnv('VITE_SODA_PUBLIC_BUILD', community ? 'false' : 'true')
    // A marker from the other deployment must not unlock recovery.
    const mode = community
      ? { browserCompute: separated, publicCoreSeparated: !separated }
      : { publicCoreSeparated: separated, browserCompute: !separated }
    const fetcher = vi.fn().mockResolvedValue(Response.json({ releaseId, ...mode }))
    vi.stubGlobal('fetch', fetcher)
    const report = assetFailureDiagnostic(
      'import',
      new AssetQuickReadImportError('import_identity_conflict', ''),
    )
    render(<AssetQuickReadFeedback report={report} />)
    fireEvent.click(screen.getByText('查看诊断'))
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1))
    expect(fetcher).toHaveBeenCalledWith(
      '/offline-shell-manifest.json',
      expect.objectContaining({ credentials: 'omit' }),
    )
    await waitFor(() =>
      expect(document.body).toHaveTextContent(
        changed ? '继续上次读取' : '不要删除旧盘来解决此问题',
      ),
    )
  },
)

it.each([
  ['game_running', '游戏仍在运行。停在登录界面也需退出。', '退出游戏，开始读取。看到“已就绪”后再启动游戏并登录。'],
  [
    'origin_not_allowed',
    '资产快读尚未允许当前站点连接。',
    '请核对工具版本与当前页面地址后重新连接。',
  ],
  ['bridge_incompatible', '资产快读版本不兼容。', '请更新资产快读后重新连接。'],
] as const)(
  'replays known connection code %s without reducing it to stage-only advice',
  (code, problem, nextAction) => {
    const report = assetFailureDiagnostic(
      'connection',
      new AssetQuickReadRequestError(code, 'private response'),
    )
    render(<AssetQuickReadFeedback report={report} />)
    fireEvent.click(screen.getByText('查看诊断'))
    expect(screen.getAllByText(problem).length).toBeGreaterThan(0)
    expect(screen.getByText(nextAction)).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent('Windows 权限提示')
    expect(document.body).not.toHaveTextContent('private response')
  },
)
it('keeps candidate validation guidance about preserving diagnostics and inventory', () => {
  const report = assetFailureDiagnostic(
    'result',
    new AssetQuickReadRequestError('candidate_validation_issues', 'private issue body'),
  )
  render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('查看诊断'))
  expect(document.body).toHaveTextContent('本次读取结果未通过校验。')
  expect(document.body).toHaveTextContent('请保留诊断和当前库存；不要据此导入未校验结果。')
  expect(document.body).not.toHaveTextContent('核对游戏目录')
  expect(document.body).not.toHaveTextContent('private issue body')
})
it('records finite connection, action and UI evidence without exposing a local address', () => {
  const report = assetFailureDiagnostic(
    'connection',
    new AssetQuickReadUnavailableError('private local address', {
      diagnostic: {
        connectionStage: 'protocol_launch',
        protocolLaunchAttempted: true,
        healthProbeAttempts: 12,
      },
    }),
    null,
    undefined,
    undefined,
    'connect',
    'connecting',
  )
  render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('查看诊断'))
  expect(document.body).toHaveTextContent('失败阶段 启动资产快读')
  expect(document.body).toHaveTextContent('连接检查 12 次')
  expect(document.body).toHaveTextContent('最后操作 连接资产快读')
  expect(document.body).toHaveTextContent('界面状态 连接中')
  expect(document.body).not.toHaveTextContent('private local address')
})
it('classifies capture-open evidence and gives actionable recovery guidance', () => {
  const report = assetFailureDiagnostic(
    'startup',
    undefined,
    {
      jobId: '1e80b26d-39fa-41a5-afbf-fca374acb6ee',
      targetAccountId: 'account-synthetic',
      state: 'error',
      phase: 'driver',
      code: 'capture_open_failed',
      startedAt: '2026-10-10T00:00:00Z',
      readyAt: null,
      deadline: null,
      remainingSeconds: null,
      counts: { discs: 0, engines: 0, agents: 0 },
      candidateAvailable: false,
      diagnostics: { nativeErrorCode: 1450, childExitCode: 1 },
    },
    '1.0.10',
    undefined,
    'start',
    'error',
  )
  render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('查看诊断'))
  expect(document.body).toHaveTextContent('读取游戏数据 系统资源不可用')
  expect(document.body).toHaveTextContent('系统返回资源不可用（1450）')
  expect(document.body).toHaveTextContent('关闭闲置程序和其他采集工具后重启快读')
  expect(report.evidence).toMatchObject({
    captureOpenReason: 'system_resources_unavailable',
    lastAction: 'start',
    uiState: 'error',
  })
})
it('keeps a neutral status report precise and secondary', async () => {
  const report = assetQuickReadStatusDiagnostic('idle', null, '1.0.10')
  const fetcher = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        status: 'received',
        reportId: report.reportId,
        receivedAt: '2026-10-18T00:00:00Z',
      }),
    ),
  )
  vi.stubGlobal('fetch', fetcher)
  render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('查看诊断'))
  const action = screen.getByRole('button', { name: '报告界面状态' })
  expect(action).toHaveClass('button--quiet')
  expect(document.body).toHaveTextContent('界面状态 未连接')
  fireEvent.click(action)
  await screen.findByText('已发送')
  const sent = JSON.parse(fetcher.mock.calls[0][1].body)
  expect(sent).toMatchObject({
    code: 'status_only',
    evidence: { lastAction: 'status_feedback', uiState: 'idle' },
  })
})
it('keeps task evidence for a status-only report and shows reviewed candidate facts', () => {
  const report = assetQuickReadStatusDiagnostic(
    'stopped',
    {
      jobId: '1e80b26d-39fa-41a5-afbf-fca374acb6ee',
      targetAccountId: 'account-synthetic',
      state: 'stopped',
      phase: 'validation',
      code: 'candidate_status_invalid',
      startedAt: '2026-10-18T00:00:00Z',
      readyAt: null,
      deadline: null,
      remainingSeconds: 120,
      counts: { discs: 0, engines: 0, agents: 0 },
      candidateAvailable: false,
      diagnostics: {
        candidateStatus: 'unknown',
        candidateIssueCount: 0,
      },
    },
    '1.0.10',
  )
  render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('查看诊断'))
  expect(document.body).toHaveTextContent('界面状态 已停止')
  expect(document.body).toHaveTextContent('读取结果状态 未识别')
  expect(document.body).toHaveTextContent('检查发现问题 0 项')
  expect(report).toMatchObject({
    stage: 'result',
    outcome: 'unknown',
    code: 'status_only',
    evidence: {
      jobState: 'stopped',
      candidateStatus: 'unknown',
      candidateIssueCount: 0,
    },
  })
})
it('never sends on mount, opens folded summary, sends only on click and restores receipt after refresh', async () => {
  const report = assetFailureDiagnostic('waiting')
  saveAssetDiagnostic(report)
  const fetcher = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        status: 'received',
        reportId: report.reportId,
        receivedAt: '2026-10-11T00:00:00Z',
      }),
    ),
  )
  vi.stubGlobal('fetch', fetcher)
  const view = render(<AssetQuickReadFeedback report={report} />)
  expect(fetcher).not.toHaveBeenCalled()
  expect(screen.getByRole('region', { name: '资产快读诊断' })).toHaveClass(
    'scanner-diagnostic-entry',
  )
  expect(screen.getByText('查看诊断')).toBeInTheDocument()
  expect(view.container.querySelector('pre')).toBeNull()
  fireEvent.click(screen.getByText('查看诊断'))
  fireEvent.click(screen.getByText('发送反馈'))
  await screen.findByText('已发送')
  expect(screen.getByText(report.reportId)).toBeInTheDocument()
  view.unmount()
  render(<AssetQuickReadFeedback report={report} />)
  expect(screen.getByText('已发送')).toBeDisabled()
  expect(fetcher).toHaveBeenCalledTimes(1)
})
it('ignores old receipt after report changes and retries failed send with same ID', async () => {
  const report = assetFailureDiagnostic('startup')
  const next = assetFailureDiagnostic('import')
  let complete!: (response: Response) => void
  const fetcher = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          complete = resolve
        }),
    )
    .mockResolvedValue(new Response('', { status: 503 }))
  vi.stubGlobal('fetch', fetcher)
  const view = render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('发送反馈'))
  view.rerender(<AssetQuickReadFeedback report={next} />)
  await act(async () =>
    complete(
      new Response(
        JSON.stringify({
          status: 'received',
          reportId: report.reportId,
          receivedAt: '2026-10-11T00:00:00Z',
        }),
      ),
    ),
  )
  expect(screen.queryByText('已发送')).toBeNull()
  fireEvent.click(screen.getByText('发送反馈'))
  await screen.findByText('反馈服务暂不可用，请复制或下载诊断保留，稍后再试。')
  fireEvent.click(screen.getByText('发送反馈'))
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(3))
  expect(JSON.parse(fetcher.mock.calls[1][1].body).reportId).toBe(next.reportId)
  expect(fetcher.mock.calls[1][1].body).toBe(fetcher.mock.calls[2][1].body)
})
it('copies and downloads the same sanitized report identity without sending', async () => {
  const report = assetFailureDiagnostic('result')
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const create = vi.fn().mockReturnValue('blob:synthetic')
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: create })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('复制诊断'))
  await screen.findByText('已复制诊断。')
  expect(JSON.parse(writeText.mock.calls[0][0])).toEqual(report)
  fireEvent.click(screen.getByText('下载诊断'))
  expect(create).toHaveBeenCalledOnce()
  expect(click).toHaveBeenCalledOnce()
  expect(fetcher).not.toHaveBeenCalled()
  click.mockRestore()
})

it('shows the undo action in both languages and keeps the diagnostic unchanged', () => {
  const report = assetFailureDiagnostic('import', undefined, null, undefined, undefined, 'restore')
  render(<AssetQuickReadFeedback report={report} />)
  fireEvent.click(screen.getByText('查看诊断'))
  expect(document.body).toHaveTextContent('最后操作 撤销导入')
  act(() => setAppLocale('en', { persist: false }))
  expect(document.body).toHaveTextContent('Last action: Undo import')
  expect(document.body).not.toHaveTextContent('undefined')
  expect(report.evidence.lastAction).toBe('restore')
})

it('keeps a named local planning reason out of the anonymous feedback payload', async () => {
  const report = assetFailureDiagnostic('import')
  const localReason = '规划“合成私有周末队”（plan-private-synthetic）引用了将移除的盘，请调整用盘。'
  const fetcher = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        status: 'received',
        reportId: report.reportId,
        receivedAt: '2026-10-12T00:00:00Z',
      }),
    ),
  )
  vi.stubGlobal('fetch', fetcher)
  render(
    <AssetQuickReadFeedback
      report={report}
      workspaceMessage={localReason}
      workspaceMessageRole="alert"
    />,
  )
  expect(screen.getByRole('alert')).toHaveTextContent(localReason)
  expect(fetcher).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('发送反馈'))
  await screen.findByText('已发送')
  const body = fetcher.mock.calls[0][1].body as string
  expect(JSON.parse(body)).toEqual(report)
  expect(body).not.toContain('合成私有周末队')
  expect(body).not.toContain('plan-private-synthetic')
})

it.each([
  [429, '反馈提交过于频繁，请至少等待 30 秒后重试。诊断仍保留在本机。'],
  [413, '本次诊断未通过接收检查，请复制或下载保留，并通过问题与反馈入口说明提交问题。'],
  [409, '反馈编号与已接收内容冲突，请保留诊断并通过问题与反馈入口说明，避免反复提交。'],
])(
  'shows actionable HTTP %i feedback failure separately from the original diagnostic',
  async (status, message) => {
    const report = assetFailureDiagnostic('waiting')
    saveAssetDiagnostic(report)
    const fetcher = vi.fn().mockResolvedValue(
      new Response('private server message', {
        status: Number(status),
        headers: { 'Retry-After': '30' },
      }),
    )
    vi.stubGlobal('fetch', fetcher)
    render(<AssetQuickReadFeedback report={report} />)
    fireEvent.click(screen.getByText('发送反馈'))
    await screen.findByText(message)
    expect(screen.getByRole('button', { name: '发送反馈', hidden: true })).toBeEnabled()
    expect(screen.getByText('复制诊断')).toBeEnabled()
    expect(screen.getByText('下载诊断')).toBeEnabled()
    expect(screen.getAllByText('资产快读未收到完整数据。')).toHaveLength(2)
    expect(screen.queryByText('private server message')).not.toBeInTheDocument()
    expect(fetcher).toHaveBeenCalledOnce()
  },
)

it('localizes a saved native failure and retry feedback while preserving the diagnostic contract', async () => {
  const report = assetFailureDiagnostic(
    'connection',
    new AssetQuickReadUnavailableError('private local address', {
      diagnostic: {
        connectionStage: 'protocol_launch',
        protocolLaunchAttempted: true,
        healthProbeAttempts: 12,
      },
    }),
    null,
    undefined,
    undefined,
    'connect',
    'connecting',
  )
  const original = JSON.stringify(report)
  setAppLocale('en', { persist: false })
  const fetcher = vi
    .fn()
    .mockResolvedValue(new Response(null, { status: 429, headers: { 'Retry-After': '15' } }))
  vi.stubGlobal('fetch', fetcher)
  render(<AssetQuickReadFeedback report={report} previous />)
  fireEvent.click(screen.getByText('Diagnostics'))
  expect(document.body).toHaveTextContent('The connection to Quick Read timed out.')
  expect(document.body).toHaveTextContent('Failed stage: Starting Quick Read')
  expect(document.body).toHaveTextContent('Connection checks: 12')
  expect(document.body.textContent).not.toMatch(/\p{Script=Han}/u)
  expect(fetcher).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))
  await waitFor(() => expect(document.body).toHaveTextContent('Wait at least 15 seconds'))
  expect(JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body))).toEqual(JSON.parse(original))
  expect(document.body).not.toHaveTextContent('private local address')
  act(() => setAppLocale('zh-CN', { persist: false }))
  expect(document.body).toHaveTextContent('请至少等待 15 秒')
})
