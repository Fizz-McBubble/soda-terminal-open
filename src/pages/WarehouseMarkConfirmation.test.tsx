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
  ['incomplete', /最近一次扫描不完整/],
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
      expect(run).toHaveBeenCalledOnce()
    } finally {
      run.mockRestore()
    }
  },
)
