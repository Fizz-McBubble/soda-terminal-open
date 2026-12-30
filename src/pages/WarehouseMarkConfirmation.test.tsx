import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { accountId, disc } from './warehouseMarkFixture'
import { WarehouseMarkConfirmation } from './WarehouseMarkConfirmation'
import * as task from './warehouseMarkTask'
import * as source from './warehouseMarkScan'

it.each([
  ['changed', /账户、仓库或用盘情况已变化/],
  ['noScan', /缺少完整的快读或扫描顺序/],
  ['incomplete', /仓库格数或盘序无法核验。可先完整实时快读，导入后重新分析。只补盘序也可全扫/],
] as const)('distinguishes a local %s check from a failed game position', async (state, notice) => {
  const check = vi.spyOn(source, 'checkMarkScan').mockResolvedValueOnce({ state })
  const run = vi.spyOn(task, 'runMarkTask').mockImplementationOnce(async (_, verify) => {
    await verify()
  })
  try {
    render(
      <WarehouseMarkConfirmation
        accountId={accountId}
        discs={[disc]}
        selected={{ keep: [disc], cleanup: [] }}
        taskRef={{ current: null }}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: '确认补标' }))
    expect(await screen.findByText(notice)).toBeVisible()
    expect(screen.queryByText(/恢复默认排序/)).toBeNull()
    expect(screen.queryByRole('button', { name: '确认补标' })).toBeNull()
  } finally {
    check.mockRestore()
    run.mockRestore()
  }
})

it.each(['changed', 'stopped'] as const)(
  'returns to selection without replay after %s',
  async (phase) => {
    const back = vi.fn()
    const run = vi
      .spyOn(task, 'runMarkTask')
      .mockImplementationOnce(async (_, _verify, progress) => {
        progress({ phase, locked: 1, discarded: 0, total: 2 })
      })
    try {
      const other = { ...disc, id: 'second' }
      render(
        <WarehouseMarkConfirmation
          accountId={accountId}
          discs={[disc, other]}
          selected={{ keep: [disc], cleanup: [other] }}
          taskRef={{ current: null }}
          onBack={back}
          onClose={vi.fn()}
        />,
      )
      await userEvent.click(screen.getByRole('button', { name: '确认补标' }))
      const review = await screen.findByRole('button', { name: '核对已选盘' })
      expect(screen.getByText(/已确认锁定 1 张/)).toBeVisible()
      await userEvent.click(review)
      expect(back).toHaveBeenCalledOnce()
      expect(screen.queryByRole('button', { name: '仅重发反馈' })).not.toBeInTheDocument()
      expect(run).toHaveBeenCalledOnce()
    } finally {
      run.mockRestore()
    }
  },
)

it('lets players stop during setup without showing takeover or asking to install', async () => {
  const run = vi
    .spyOn(task, 'runMarkTask')
    .mockImplementationOnce(async (_, _verify, _progress, signal) => {
      await new Promise<void>((_, reject) =>
        signal.addEventListener('abort', () => reject(Error('offline')), { once: true }),
      )
    })
  const back = vi.fn()
  try {
    render(
      <WarehouseMarkConfirmation
        accountId={accountId}
        discs={[disc]}
        selected={{ keep: [disc], cleanup: [] }}
        taskRef={{ current: null }}
        onBack={back}
        onClose={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: '确认补标' }))
    expect(await screen.findByText(/正在连接画面扫描/)).toBeVisible()
    expect(screen.queryByText(/已自动接管|保持游戏在前台/)).toBeNull()
    await vi.waitFor(() => expect(run).toHaveBeenCalledOnce())
    await userEvent.click(screen.getByRole('button', { name: '停止' }))
    await userEvent.click(await screen.findByRole('button', { name: '核对已选盘' }))
    expect(screen.queryByText(/未安装/)).toBeNull()
    expect(back).toHaveBeenCalledOnce()
    expect(run).toHaveBeenCalledOnce()
  } finally {
    run.mockRestore()
  }
})

it('shows the actual viewport row and a recovery action when a quick-read cell is wrong', async () => {
  const run = vi.spyOn(task, 'runMarkTask').mockImplementationOnce(async (_, _verify, progress) => {
    progress({ phase: 'applying', topRow: 12, locked: 0, discarded: 0, total: 1 })
    expect(await screen.findByText(/第 12 行/)).toBeVisible()
    progress({ phase: 'changed', issue: 'order_mismatch', locked: 0, discarded: 0, total: 1 })
  })
  try {
    render(
      <WarehouseMarkConfirmation
        accountId={accountId}
        discs={[disc]}
        selected={{ keep: [disc], cleanup: [] }}
        taskRef={{ current: null }}
        onBack={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: '确认补标' }))
    expect(await screen.findByText(/盘位不符.*画面扫描更新顺序/)).toBeVisible()
    expect(screen.queryByText(/第 12 行/)).toBeNull()
  } finally {
    run.mockRestore()
  }
})
