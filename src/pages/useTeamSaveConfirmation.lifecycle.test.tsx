import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useTeamSaveConfirmation } from './useTeamSaveConfirmation'
import type { AccountPlanningDraft } from '../accounts/types'
import { execution, warehouse } from './teamExecutionPresentation.testFixture'
import { savedTeamDiscChanges } from './savedTeamDiscChanges'

const list = vi.hoisted(() => vi.fn())
vi.mock('../accounts/planningDraftReads', () => ({
  listAccountPlanningDrafts: list,
  getAccountPlanningDraft: vi.fn(),
}))

it('settles a save confirmation cancelled by leaving during its local plan read', async () => {
  let finish!: (plans: AccountPlanningDraft[]) => void
  list.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  const view = renderHook(useTeamSaveConfirmation)
  const pending = view.result.current.request('isolated-a', ['agent-billy'])
  view.unmount()
  await act(async () => {
    finish([{ kind: 'team', selection: { agentIds: ['agent-billy'] } } as AccountPlanningDraft])
  })
  await expect(pending).resolves.toBeNull()
})

function comparison() {
  const before = execution()
  const after = execution()
  const plan = {
    accountId: 'isolated-a',
    id: 'saved',
    name: '原有配装',
    revision: 2,
    kind: 'team',
    selection: { agentIds: [...before.memberIds] },
    teamExecutionSnapshot: before,
    warehouseRefs: [...before.physicalDiscIds],
  } as AccountPlanningDraft
  const proposal = { execution: after, discs: warehouse().discs }
  return { plan, proposal }
}

it('compares the named saved allocation even when two Agents exchange the same physical discs, then cancels', async () => {
  const { plan, proposal } = comparison()
  const [first, second] = proposal.execution.members
  first!.suggested.discIds[3] = 'disc-9'
  second!.suggested.discIds[3] = 'disc-3'
  proposal.execution.members.reverse()
  list.mockResolvedValue([plan, { ...plan, id: 'other', name: '另一份配装' }])
  const before = structuredClone({ plan, proposal })
  const view = renderHook(useTeamSaveConfirmation)
  let pending!: ReturnType<typeof view.result.current.request>
  await act(async () => {
    pending = view.result.current.request(
      plan.accountId,
      plan.selection.agentIds,
      plan.id,
      null,
      undefined,
      proposal,
    )
  })
  render(view.result.current.dialog)
  const dialog = screen.getByRole('dialog', { name: '覆盖已保存队伍？' })
  expect(dialog).toHaveTextContent('原有配装')
  expect(dialog).not.toHaveTextContent('另一份配装')
  expect(dialog).toHaveTextContent(/与已保存方案相比，.+换 4 号位 · .+换 4 号位/)
  expect(dialog).not.toHaveTextContent('当前装备')
  fireEvent.click(screen.getByRole('button', { name: '取消' }))
  await expect(pending).resolves.toBeNull()
  expect({ plan, proposal }).toEqual(before)
})

it('does not claim a saved comparison for missing discs, repeated IDs or conflicting records', () => {
  const { plan, proposal } = comparison()
  expect(savedTeamDiscChanges(plan, proposal)).toEqual([])
  expect(savedTeamDiscChanges({ ...plan, teamExecutionSnapshot: undefined }, proposal)).toBeNull()
  expect(savedTeamDiscChanges({ ...plan, warehouseRefs: [] }, proposal)).toBeNull()
  expect(savedTeamDiscChanges(plan, { ...proposal, discs: proposal.discs.slice(1) })).toBeNull()
  proposal.execution.members[1]!.suggested.discIds[0] = 'disc-0'
  expect(savedTeamDiscChanges(plan, proposal)).toBeNull()
})
