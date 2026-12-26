import Dexie from 'dexie'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAccount, setActiveAccount } from '../accounts/repository'
import { database } from '../db/database'
import { ensureBundledGameDataPacks } from '../gameDataPacks/repository'
import { sampleDiscs } from '../evaluation/fixtures'
import { localCalculationQueryClient } from './localCalculationQueryClient'
import { AccountDecisionWorldProvider } from './accountDecisionWorldLocal'
import { useAccountDecisionWorld } from './accountDecisionWorld'
import { loadWorldInput } from './accountDecisionWorldModel'
import type { AccountDecisionRun, CalculationQueryClient } from './calculationQueryContract'
// Preload the real core outside the deferred requests that exercise account state.
import '../decision/accountDecisionService'
import './localCalculationQueryClientCore'

function Probe() {
  const world = useAccountDecisionWorld()
  return (
    <output
      data-status={world.status}
      data-ready={Boolean(world.liveInput)}
      data-run={world.run?.runId ?? ''}
      data-account-id={world.run?.input.warehouse.accountId ?? ''}
      data-phase={world.calculation?.phase ?? ''}
      data-cancelled={world.calculationCancelled ?? false}
      data-analysis-issue={world.analysisIssue?.kind ?? ''}
    >
      {world.status === 'error' ? world.message : world.status}
      <button onClick={world.cancelCalculation}>停止</button>
      <button onClick={() => void world.refresh({ reuseInitial: true })}>分析当前队伍</button>
      <button onClick={() => void world.refresh()}>重试</button>
    </output>
  )
}

async function setup() {
  await database.open()
  const account = await createAccount('等待体验合成账户')
  await ensureBundledGameDataPacks()
  let delayed = true
  const pending: Array<{ run: AccountDecisionRun; resolve: () => void }> = []
  const release = vi.fn((id: string) => localCalculationQueryClient.releaseAccountDecisionRun?.(id))
  const calculate = vi.fn(
    async (query: Parameters<CalculationQueryClient['calculateAccountDecision']>[0]) => {
      const run = await localCalculationQueryClient.calculateAccountDecision(query)
      if (delayed) await new Promise<void>((resolve) => pending.push({ run, resolve }))
      return run
    },
  )
  return {
    account,
    pending,
    calculate,
    release,
    client: {
      ...localCalculationQueryClient,
      calculateAccountDecision: calculate,
      releaseAccountDecisionRun: release,
    },
    stopDelaying: () => {
      delayed = false
    },
  }
}

afterEach(async () => {
  await Dexie.delete(database.name)
})

describe('account-owned loading lifecycle', () => {
  it('continues a visible local analysis once on reconnect, with no background work', async () => {
    const { client, calculate, stopDelaying } = await setup()
    stopDelaying()
    calculate.mockRejectedValueOnce(
      new TypeError('Failed to fetch dynamically imported module: http://localhost/index.js'),
    )
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    try {
      render(
        <AccountDecisionWorldProvider queryClient={client} networkWaitRoute="/warehouse/discs">
          <Probe />
        </AccountDecisionWorldProvider>,
      )
      const state = await screen.findByRole('status')
      await waitFor(() => expect(state).toHaveAttribute('data-phase', 'waiting_for_network'))
      expect(calculate).toHaveBeenCalledTimes(1)
      visible.mockReturnValue('hidden')
      online.mockReturnValue(true)
      fireEvent(window, new Event('online'))
      expect(calculate).toHaveBeenCalledTimes(1)
      visible.mockReturnValue('visible')
      fireEvent(document, new Event('visibilitychange'))
      fireEvent(window, new Event('online'))
      await waitFor(() => expect(state).toHaveAttribute('data-status', 'current'), {
        timeout: 12000,
      })
      expect(calculate).toHaveBeenCalledTimes(2)
      expect(calculate.mock.calls[1]![0].runId).toBe(calculate.mock.calls[0]![0].runId)
    } finally {
      online.mockRestore()
      visible.mockRestore()
    }
  }, 25000)

  it.each(['cancel', 'leave', 'switch'] as const)(
    'stops the network wait on %s',
    async (action) => {
      const { client, calculate } = await setup()
      calculate.mockRejectedValueOnce(new TypeError('Importing a module script failed.'))
      const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
      try {
        const view = (page: string) => (
          <AccountDecisionWorldProvider
            queryClient={client}
            networkWaitRoute={page}
            autoCalculate={false}
          >
            <Probe />
          </AccountDecisionWorldProvider>
        )
        const page = render(view('/loadouts/team'))
        const state = await screen.findByRole('status')
        await waitFor(() => expect(state).toHaveAttribute('data-ready', 'true'))
        fireEvent.click(screen.getByRole('button', { name: '分析当前队伍' }))
        await waitFor(() => expect(state).toHaveAttribute('data-phase', 'waiting_for_network'))
        if (action === 'cancel') fireEvent.click(screen.getByRole('button', { name: '停止' }))
        if (action === 'leave') page.rerender(view('/warehouse/discs'))
        if (action === 'switch') {
          await act(async () => {
            const other = await createAccount('换号核对')
            await setActiveAccount(other.id)
          })
        }
        await waitFor(() =>
          expect(screen.getByRole('status')).not.toHaveAttribute(
            'data-phase',
            'waiting_for_network',
          ),
        )
        online.mockReturnValue(true)
        fireEvent(window, new Event('online'))
        await act(async () => {
          await loadWorldInput()
        })
        expect(calculate).toHaveBeenCalledTimes(1)
        expect(screen.getByRole('status')).toHaveAttribute('data-run', '')
      } finally {
        online.mockRestore()
      }
    },
  )

  it('rechecks a manually requested inventory before resuming any download', async () => {
    const { account, client, calculate } = await setup()
    calculate.mockRejectedValueOnce(new TypeError('Error loading dynamically imported module'))
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    try {
      render(
        <AccountDecisionWorldProvider
          queryClient={client}
          networkWaitRoute="/loadouts/team"
          autoCalculate={false}
        >
          <Probe />
        </AccountDecisionWorldProvider>,
      )
      const state = await screen.findByRole('status')
      await waitFor(() => expect(state).toHaveAttribute('data-ready', 'true'))
      fireEvent.click(screen.getByRole('button', { name: '重试' }))
      await waitFor(() => expect(state).toHaveAttribute('data-phase', 'waiting_for_network'))
      await act(async () => {
        await database.accountDriveDiscs.add({
          ...sampleDiscs.treasureCandidate,
          id: 'edited-while-offline',
          scopedId: account.id + ':edited-while-offline',
          sourceLegacyId: null,
          migratedAt: null,
          accountId: account.id,
        })
      })
      online.mockReturnValue(true)
      fireEvent(window, new Event('online'))
      await waitFor(() => expect(state).toHaveTextContent('账户资料已变化'))
      expect(calculate).toHaveBeenCalledTimes(1)
      expect(state).toHaveAttribute('data-run', '')
    } finally {
      online.mockRestore()
    }
  })

  it('does not retry a calculation failure or classify it as a missing download', async () => {
    const { client, calculate } = await setup()
    calculate.mockRejectedValueOnce(new Error('输入条件不完整'))
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    try {
      render(
        <AccountDecisionWorldProvider queryClient={client} networkWaitRoute="/warehouse/discs">
          <Probe />
        </AccountDecisionWorldProvider>,
      )
      const state = await screen.findByRole('status')
      await waitFor(() =>
        expect(state).toHaveAttribute('data-analysis-issue', 'calculation_failed'),
      )
      online.mockReturnValue(true)
      fireEvent(window, new Event('online'))
      expect(calculate).toHaveBeenCalledTimes(1)
      expect(state).toHaveTextContent('输入条件不完整')
    } finally {
      online.mockRestore()
    }
  })

  it('reuses an already resolved account instead of looking up the active pointer again', async () => {
    await database.open()
    const account = await createAccount('已解析账户复用')
    const settingsGet = vi.spyOn(database.settings, 'get')
    try {
      await expect(loadWorldInput(account)).resolves.toMatchObject({
        warehouse: { accountId: account.id },
      })
      expect(settingsGet).not.toHaveBeenCalledWith('active-account-id')
    } finally {
      settingsGet.mockRestore()
    }
  })

  it('uses the observed team input once and still reads fresh data before publishing', async () => {
    const { client, pending, calculate } = await setup()
    const reads = vi.spyOn(database.accountDriveDiscs, 'where')
    try {
      render(
        <AccountDecisionWorldProvider queryClient={client} autoCalculate={false}>
          <Probe />
        </AccountDecisionWorldProvider>,
      )
      const status = await screen.findByRole('status')
      await waitFor(() => expect(status).toHaveAttribute('data-ready', 'true'))
      expect(reads).toHaveBeenCalledTimes(1)
      fireEvent.click(screen.getByRole('button', { name: '分析当前队伍' }))
      await waitFor(() => expect(pending).toHaveLength(1))
      expect(reads).toHaveBeenCalledTimes(1)
      await act(async () => pending[0].resolve())
      await waitFor(() => expect(status).toHaveAttribute('data-run', pending[0].run.runId))
      expect(reads).toHaveBeenCalledTimes(2)
      expect(calculate).toHaveBeenCalledTimes(1)
      fireEvent.click(screen.getByRole('button', { name: '重试' }))
      await waitFor(() => expect(pending).toHaveLength(2))
      expect(reads).toHaveBeenCalledTimes(3)
      await act(async () => pending[1].resolve())
      await waitFor(() => expect(status).toHaveAttribute('data-run', pending[1].run.runId))
      expect(reads).toHaveBeenCalledTimes(4)
    } finally {
      reads.mockRestore()
    }
  })

  it('keeps the visible page mounted while switching accounts and rejects a late previous result', async () => {
    const { account: first, client, pending, release, stopDelaying } = await setup()
    const second = await createAccount('切换过渡合成账户')
    await setActiveAccount(first.id)
    render(
      <AccountDecisionWorldProvider queryClient={client}>
        <input aria-label="页面上下文" defaultValue="保留位置" />
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await waitFor(() => expect(pending).toHaveLength(1))
    const input = screen.getByLabelText('页面上下文')
    fireEvent.change(input, { target: { value: '切换前的上下文' } })
    await act(async () => {
      await setActiveAccount(second.id)
    })
    await waitFor(() => expect(pending).toHaveLength(2))
    expect(screen.getByLabelText('页面上下文')).toBe(input)
    expect(input).toHaveValue('切换前的上下文')
    expect(screen.getByRole('status')).toHaveAttribute('data-run', '')
    expect(release).toHaveBeenCalledWith(pending[0]!.run.runId)
    stopDelaying()
    await act(async () => {
      pending[1]!.resolve()
    })
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-account-id', second.id),
    )
    const secondRun = screen.getByRole('status').getAttribute('data-run')
    await act(async () => {
      pending[0]!.resolve()
    })
    expect(screen.getByRole('status')).toHaveAttribute('data-run', secondRun)
    await act(async () => {
      await setActiveAccount(first.id)
    })
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-account-id', first.id),
    )
    expect(screen.getByLabelText('页面上下文')).toBe(input)
    expect(screen.getByRole('status')).not.toHaveAttribute('data-run', pending[0]!.run.runId)
  })

  it('reports a lost Worker handle without changing the retained input or route', async () => {
    const { client, stopDelaying, calculate } = await setup()
    stopDelaying()
    let retained = true
    const listeners = new Set<() => void>()
    const observable: CalculationQueryClient = {
      ...client,
      hasAccountDecisionRun: () => retained,
      subscribeAccountDecisionRuns(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
    }
    render(
      <AccountDecisionWorldProvider queryClient={observable}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-status', 'current'),
    )
    const runId = screen.getByRole('status').getAttribute('data-run')
    expect(screen.getByRole('status')).toHaveAttribute('data-analysis-issue', '')
    expect(listeners.size).toBeGreaterThan(0)
    await act(async () => {
      retained = false
      for (const listener of listeners) listener()
    })
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-analysis-issue', 'run_lost'),
    )
    expect(screen.getByRole('status')).toHaveAttribute('data-status', 'current')
    expect(screen.getByRole('status')).toHaveAttribute('data-run', runId)
    expect(calculate).toHaveBeenCalledTimes(1)
  })

  it('keeps one pending request across route exit and return, then reuses the completed result', async () => {
    const { client, pending, calculate, release } = await setup()
    const view = render(
      <AccountDecisionWorldProvider queryClient={client}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await waitFor(() => expect(pending).toHaveLength(1))
    expect(screen.getByRole('status')).toHaveAttribute('data-phase', 'analyzing')
    fireEvent.click(screen.getByRole('button', { name: '分析当前队伍' }))
    expect(release).not.toHaveBeenCalled()
    view.rerender(
      <AccountDecisionWorldProvider queryClient={client} autoCalculate={false}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    view.rerender(
      <AccountDecisionWorldProvider queryClient={client}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    expect(calculate).toHaveBeenCalledTimes(1)
    await act(async () => {
      pending[0].resolve()
    })
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-run', pending[0].run.runId),
    )
    expect(release).not.toHaveBeenCalledWith(pending[0].run.runId)
    view.rerender(
      <AccountDecisionWorldProvider queryClient={client} autoCalculate={false}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    view.rerender(
      <AccountDecisionWorldProvider queryClient={client}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    expect(calculate).toHaveBeenCalledTimes(1)
  })

  it('pauses account input observation without releasing the retained run', async () => {
    const { client, pending, calculate, release, stopDelaying } = await setup()
    stopDelaying()
    const view = render(
      <AccountDecisionWorldProvider queryClient={client} observeInput={false}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await act(async () => {
      await Promise.resolve()
    })
    expect(calculate).not.toHaveBeenCalled()

    view.rerender(
      <AccountDecisionWorldProvider queryClient={client} observeInput>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-status', 'current'),
    )
    const runId = screen.getByRole('status').getAttribute('data-run')
    expect(runId).toBeTruthy()

    view.rerender(
      <AccountDecisionWorldProvider queryClient={client} observeInput={false}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    expect(screen.getByRole('status')).toHaveAttribute('data-status', 'loading')
    expect(release).not.toHaveBeenCalled()

    view.rerender(
      <AccountDecisionWorldProvider queryClient={client} observeInput>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await waitFor(() => expect(screen.getByRole('status')).toHaveAttribute('data-run', runId))
    expect(calculate).toHaveBeenCalledTimes(1)
    expect(pending).toHaveLength(0)
  })

  it('releases a cancelled request immediately, ignores its late result and supports retry', async () => {
    const { client, pending, calculate, release, stopDelaying } = await setup()
    render(
      <AccountDecisionWorldProvider queryClient={client}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await waitFor(() => expect(pending).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: '停止' }))
    expect(release).toHaveBeenCalledWith(pending[0].run.runId)
    expect(screen.getByRole('status')).toHaveAttribute('data-cancelled', 'true')
    expect(screen.getByRole('status')).toHaveAttribute('data-phase', '')
    await act(async () => {
      pending[0].resolve()
    })
    expect(screen.getByRole('status')).toHaveAttribute('data-run', '')
    expect(calculate).toHaveBeenCalledTimes(1)
    stopDelaying()
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-status', 'current'),
    )
    expect(calculate).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('status')).toHaveAttribute('data-cancelled', 'false')
    expect(screen.getByRole('status')).toHaveAttribute('data-phase', '')
  })

  it('supersedes an initial capture after an account edit and rejects the old late result', async () => {
    const { client, pending, calculate, release } = await setup()
    render(
      <AccountDecisionWorldProvider queryClient={client}>
        <Probe />
      </AccountDecisionWorldProvider>,
    )
    await waitFor(() => expect(pending).toHaveLength(1))
    await act(async () => {
      await database.accountDriveDiscs.add({
        ...sampleDiscs.treasureCandidate,
        id: 'new-synthetic-disc',
        scopedId: 'synthetic-initial-edit-disc',
        sourceLegacyId: null,
        migratedAt: null,
        accountId: pending[0].run.input.warehouse.accountId!,
      })
    })
    await waitFor(() => expect(pending).toHaveLength(2))
    expect(calculate).toHaveBeenCalledTimes(2)
    expect(release).toHaveBeenCalledWith(pending[0].run.runId)
    expect(pending[1].run.input.warehouse.discs).toHaveLength(1)
    await act(async () => {
      pending[1].resolve()
    })
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveAttribute('data-run', pending[1].run.runId),
    )
    await act(async () => {
      pending[0].resolve()
    })
    expect(screen.getByRole('status')).toHaveAttribute('data-run', pending[1].run.runId)
  })
})
