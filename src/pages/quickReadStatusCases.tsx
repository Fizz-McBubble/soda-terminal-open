import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import {
  bridge,
  health,
  job,
  persistence,
  prepareStart,
  startAndReceive,
  targetAccountId,
} from './assetQuickReadControllerTestFixture'
import { mount, expectVisibleMainError } from './assetQuickReadFeedbackTestFixture'
import { AssetQuickReadController } from './AssetQuickReadController'
import { AssetQuickReadRequestError } from '../assetQuickRead/diagnostics'
import { readAssetDiagnostic } from '../assetQuickRead/feedback'
import { AssetQuickReadUnavailableError } from '../assetQuickRead/launcher'

export function registerQuickReadStatusCases(
  workbench: (parts: { preparation: React.ReactNode; task: React.ReactNode }) => React.ReactElement,
) {
  it.each(['session_invalid', 'token_invalid'])(
    'returns an expired %s start to connection without replaying the read or losing the target',
    async (code) => {
      const client = bridge()
      client.start.mockRejectedValueOnce(new AssetQuickReadRequestError(code, 'private detail'))
      render(
        <AssetQuickReadController
          client={client}
          targetAccountId={targetAccountId}
          activeAccountId={targetAccountId}
          targetAccountName="合成账户"
          workbench={workbench}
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
        code,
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
    },
  )

  function mountTask(client: ReturnType<typeof bridge>) {
    render(
      <AssetQuickReadController
        client={client}
        targetAccountId={targetAccountId}
        activeAccountId={targetAccountId}
        targetAccountName="合成账户"
        workbench={workbench}
      />,
    )
  }
  async function click(name: string) {
    await act(async () => fireEvent.click(screen.getByRole('button', { name })))
  }
  it('uses the tool countdown only after ready and requires a fresh start after a timeout', async () => {
    const client = bridge()
    const waiting = {
      ...job,
      state: 'capturing',
      phase: 'capture',
      readyAt: '2026-10-10T00:00:01Z',
      deadline: '2026-10-10T00:03:01Z',
    }
    client.status
      .mockResolvedValueOnce({ ...waiting, gameRunning: false, remainingSeconds: 180 })
      .mockResolvedValueOnce({ ...waiting, gameRunning: true, remainingSeconds: 110 })
      .mockResolvedValueOnce({ ...waiting, gameRunning: null, remainingSeconds: 109 })
      .mockResolvedValueOnce({ ...waiting, remainingSeconds: 108 })
      .mockResolvedValueOnce({ ...waiting, gameRunning: true, remainingSeconds: 0 })
      .mockResolvedValueOnce({ ...waiting, state: 'timed_out', remainingSeconds: 0 })
    mountTask(client)
    await prepareStart()
    await click('一键读取')
    expect(screen.getByText(/先打开启动器，暂不启动游戏/)).toBeVisible()
    expect(screen.queryByRole('timer')).toBeNull()
    const poll = () => act(async () => vi.advanceTimersByTimeAsync(1000))
    await poll()
    expect(screen.getByRole('timer')).toHaveTextContent('剩余 180 秒已等待 0 秒')
    expect(screen.getByText(/暂未检测到游戏/, { selector: 'strong' })).toHaveTextContent(
      '启动游戏，登录并进入游戏',
    )
    await poll()
    expect(screen.getByRole('timer')).toHaveTextContent('剩余 110 秒已等待 70 秒')
    const running = screen.getByText(/已检测到游戏进程/, { selector: 'strong' })
    expect(running).toHaveTextContent('请登录并进入游戏')
    expect(running).not.toHaveTextContent('启动游戏')
    for (const remaining of [109, 108]) {
      await poll()
      expect(screen.getByRole('timer')).toHaveTextContent(`剩余 ${remaining} 秒`)
      expect(screen.getByText(/资产快读已就绪/, { selector: 'strong' })).not.toHaveTextContent(
        '检测到',
      )
    }
    await poll()
    expect(screen.getByRole('timer')).toHaveTextContent('剩余 0 秒')
    expect(screen.getByText(/正在等待资产快读确认结果/, { selector: 'strong' })).toBeVisible()
    expect(screen.queryByRole('button', { name: '一键读取' })).toBeNull()
    await poll()
    expect(screen.queryByRole('timer')).toBeNull()
    expect(screen.getByRole('region', { name: '等待已结束 · 未收到完整数据' })).toHaveTextContent(
      '180 秒内未收齐数据，本次未导入。请完全退出游戏，保持启动器打开。重新开始读取。',
    )
    expect(client.result).not.toHaveBeenCalled()
    expect(persistence.confirm).not.toHaveBeenCalled()
    expect(client.start).toHaveBeenCalledOnce()
    await click('一键读取')
    expect(screen.queryByRole('timer')).toBeNull()
    expect(screen.queryByText(/180 秒内未收齐数据/)).toBeNull()
    await poll()
    expect(screen.getByRole('button', { name: '导入' })).toBeEnabled()
    expect(client.start).toHaveBeenCalledTimes(2)
    expect(client.result).toHaveBeenCalledOnce()
    expect(persistence.confirm).not.toHaveBeenCalled()
  })
  it('guides a timed-out short-lived tool back to explicit connection without retrying', async () => {
    const client = bridge()
    client.connect.mockResolvedValue({
      ...health,
      capabilities: [...health.capabilities, 'idle_exit'],
    })
    client.status.mockResolvedValueOnce({ ...job, state: 'timed_out', remainingSeconds: 0 })
    mountTask(client)
    await startAndReceive()
    expect(screen.getByRole('region', { name: '等待已结束 · 未收到完整数据' })).toHaveTextContent(
      '重新连接资产快读，再开始读取',
    )
    await click('连接资产快读')
    expect(screen.getByRole('button', { name: '一键读取' })).toBeEnabled()
    expect(client.start).toHaveBeenCalledOnce()
    expect(client.connect).toHaveBeenCalledTimes(2)
    expect(persistence.confirm).not.toHaveBeenCalled()
  })
  it('returns an unused short-lived connection to the launcher without starting anything', async () => {
    const client = bridge()
    client.connect.mockResolvedValue({
      ...health,
      capabilities: [...health.capabilities, 'idle_exit'],
    })
    mountTask(client)
    await prepareStart()
    await act(async () => vi.advanceTimersByTimeAsync(90_000))
    expect(screen.getByRole('button', { name: '连接资产快读' })).toBeEnabled()
    expect(client.connect).toHaveBeenCalledOnce()
    expect(client.start).not.toHaveBeenCalled()
    expect(client.status).not.toHaveBeenCalled()
  })
  it('keeps the result after a short-lived tool exits and only reconnects on request', async () => {
    const client = bridge()
    client.connect.mockResolvedValue({
      ...health,
      capabilities: [...health.capabilities, 'idle_exit'],
    })
    mountTask(client)
    await startAndReceive()
    await act(async () => vi.advanceTimersByTimeAsync(95_000))
    expect(screen.getByRole('button', { name: '导入' })).toBeEnabled()
    await click('导入')
    expect(persistence.confirm).toHaveBeenCalledOnce()
    await click('重新读取')
    // Wait for the account's pending-result check before a new read is allowed.
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(client.connect).toHaveBeenCalledOnce()
    await click('连接资产快读')
    expect(screen.getByRole('button', { name: '一键读取' })).toBeEnabled()
    expect(client.start).toHaveBeenCalledOnce()
    expect(client.connect).toHaveBeenCalledTimes(2)
    expect(persistence.confirm).toHaveBeenCalledOnce()
  })
  it('does not retry a lost start response or assume the job never started', async () => {
    const client = bridge()
    client.start.mockRejectedValueOnce(new AssetQuickReadUnavailableError('private'))
    mountTask(client)
    await prepareStart()
    await click('一键读取')
    expectVisibleMainError('请先确认工具是否已开始读取')
    expect(screen.queryByRole('button', { name: '一键读取' })).not.toBeInTheDocument()
    await click('连接资产快读')
    expect(client.start).toHaveBeenCalledOnce()
    expect(client.cancel).not.toHaveBeenCalled()
    expect(persistence.confirm).not.toHaveBeenCalled()
  })
  it.each(['poll', 'stop', 'result'])(
    'allows manual pairing after expiry during %s without taking over or replaying',
    async (phase) => {
      const client = bridge()
      const denied = new AssetQuickReadRequestError('token_invalid', 'private')
      if (phase === 'poll') client.status.mockRejectedValueOnce(denied)
      if (phase === 'stop') client.cancel.mockRejectedValueOnce(denied)
      if (phase === 'result') client.result.mockRejectedValueOnce(denied)
      mountTask(client)
      await prepareStart()
      await click('一键读取')
      if (phase === 'stop') await click('停止本次资产快读')
      await act(async () => vi.advanceTimersByTimeAsync(3000))
      expect(document.body).toHaveTextContent(
        phase === 'result' ? '结果未导入' : '未确认原任务已停止',
      )
      expect(screen.getByLabelText('游戏安装目录')).toHaveValue("soda-source-ref:24d5780e541a1a1ad1393e8962be6e18")
      expect(client.cancel).toHaveBeenCalledTimes(phase === 'stop' ? 1 : 0)
      await click('连接资产快读')
      expect(client.connect).toHaveBeenCalledTimes(2)
      expect(client.start).toHaveBeenCalledTimes(1)
      expect(persistence.prepare).not.toHaveBeenCalled()
      expect(persistence.confirm).not.toHaveBeenCalled()
    },
  )
  it.each(['manual', 'poll', 'automatic'])(
    'does not treat a legacy %s cancellation acknowledgement as proof of exit',
    async (path) => {
      const client = bridge()
      client.connect.mockResolvedValueOnce({
        ...health,
        capabilities: health.capabilities.filter((value) => value !== 'confirmed_cancel'),
      })
      if (path === 'poll') client.status.mockResolvedValueOnce({ ...job, state: 'stopped' })
      if (path === 'automatic') client.status.mockRejectedValueOnce(new Error('连接中断'))
      mountTask(client)
      await prepareStart()
      await click('一键读取')
      if (path === 'manual') await click('停止本次资产快读')
      await act(async () => vi.advanceTimersByTimeAsync(3000))
      expect(document.body).toHaveTextContent('请先检查资产快读')
      expect(screen.queryByText('读取已停止')).not.toBeInTheDocument()
      expect(client.cancel).toHaveBeenCalledTimes(path === 'poll' ? 0 : 1)
      expect(client.result).not.toHaveBeenCalled()
      expect(persistence.confirm).not.toHaveBeenCalled()
    },
  )
  it('respects a completed read returned by stop without consuming it', async () => {
    const client = bridge()
    client.cancel.mockResolvedValueOnce({ ...job, state: 'received', candidateAvailable: true })
    mountTask(client)
    await prepareStart()
    await click('一键读取')
    await click('停止本次资产快读')
    await act(async () => vi.advanceTimersByTimeAsync(2000))
    expect(document.body).toHaveTextContent('读取在停止前已完成，本次结果未导入')
    expect(document.body).not.toHaveTextContent('读取已停止')
    expect(client.result).not.toHaveBeenCalled()
    expect(persistence.prepare).not.toHaveBeenCalled()
    expect(persistence.confirm).not.toHaveBeenCalled()
  })
  it.each(['pending', 'foreign', 'delayed'])(
    'requires a terminal reply for this read on %s stop',
    async (kind) => {
      const client = bridge()
      if (kind === 'foreign')
        client.cancel.mockResolvedValueOnce({ ...job, targetAccountId: 'other', state: 'stopped' })
      else
        client.cancel.mockRejectedValueOnce(
          new AssetQuickReadRequestError('cancel_pending', 'private'),
        )
      client.status.mockResolvedValue({ ...job, phase: 'cancel', code: 'cancel_pending' })
      if (kind === 'delayed') client.status.mockResolvedValueOnce({ ...job, state: 'stopped' })
      mountTask(client)
      await prepareStart()
      await click('一键读取')
      await click('停止本次资产快读')
      expect(document.body).not.toHaveTextContent('读取已停止')
      await act(async () => vi.advanceTimersByTimeAsync(4000))
      if (kind !== 'delayed') {
        expect(document.body).not.toHaveTextContent('读取已停止')
        await click('尝试停止本次资产快读')
      }
      expect(document.body).toHaveTextContent('读取已停止')
      expect(
        screen
          .getByRole('region', { name: '读取已停止' })
          .textContent?.match(/本次资产快读已停止/g),
      ).toHaveLength(1)
      expect(client.status).toHaveBeenCalledTimes(
        kind === 'delayed' ? 1 : kind === 'foreign' ? 0 : 4,
      )
      expect(client.result).not.toHaveBeenCalled()
      expect(persistence.confirm).not.toHaveBeenCalled()
    },
  )
  it('records unavailable transport during startup as a connection failure code', async () => {
    const client = bridge()
    client.start.mockRejectedValue(new AssetQuickReadUnavailableError('未能连接'))
    mount(client)
    await prepareStart()
    await act(async () =>
      fireEvent.click(
        screen.getByRole('button', { name: /^(一键读取|开始本次资产快读|开始读取)$/ }),
      ),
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
}
