import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import * as worldModule from '../application/accountDecisionWorld'
import type { WarehouseActionItem } from '../application/warehouseActionContract'
import { createEmptyRoster } from '../assault/catalog'
import { sampleDiscs } from '../evaluation/fixtures'
import { WarehouseDiscsPage } from './WarehouseDiscsPage'
import { WarehouseUsedAgents } from './WarehouseUsedAgents'
import { WarehouseActionDrawer } from './WarehouseActionDrawer'
import { evidence, matchingRetentionUse } from './WarehouseRetentionEvidence.testFixture'

const disc = { ...sampleDiscs.treasureCandidate, id: 'favorite-disc', rarity: 'S' as const }
function item(): WarehouseActionItem {
  return {
    disc,
    action: 'keep',
    retentionBasis: 'account_fit',
    recommendationState: 'current',
    reasons: [],
    statuses: [],
    compatibleAgentIds: [],
    usageAgentIds: [],
    affectedAgentIds: [],
    affectedPlans: [],
    affectedTeams: [],
    alternativeDiscIds: [],
  }
}

describe('warehouse favorite and actual usage presentation', () => {
  afterEach(() => vi.restoreAllMocks())
  it('passes current roster ownership through the page and drawer independently of use value', async () => {
    const roster = createEmptyRoster()
    roster.agents.find((agent) => agent.agentId === 'agent-nicole')!.owned = true
    const actions = [
      {
        ...item(),
        action: 'cleanup' as const,
        absoluteRetention: evidence({
          ownedUseAgentIds: [],
          unownedUseAgentIds: [],
          leadingUses: [
            matchingRetentionUse(disc.setId, 'nicole-below-cutoff', 15, 10, 'agent-nicole'),
            matchingRetentionUse(disc.setId, 'lycaon-below-cutoff', 25, 20, 'agent-lycaon'),
          ],
        }),
      },
    ]
    const before = structuredClone({ actions, roster })
    vi.spyOn(worldModule, 'useAccountDecisionWorld').mockReturnValue({
      status: 'current',
      run: {
        warehouseActions: {
          state: 'current',
          actions,
          counts: { keep: 0, enhance: 0, cleanup: 1 },
        },
        input: {
          drafts: [],
          activePlanIds: {},
          warehouse: { account: { id: 'isolated-owned-reference' }, discs: [disc], roster },
        },
      },
    } as never)
    render(
      <MemoryRouter>
        <WarehouseDiscsPage />
      </MemoryRouter>,
    )
    await userEvent.click(screen.getAllByRole('button', { name: /查看 .*详情，/ })[0]!)
    const references = await screen.findByRole('list', { name: '适用角色' })
    expect(within(references).getByRole('button', { name: /妮可/ })).toHaveTextContent('已拥有')
    expect(within(references).getByRole('button', { name: /莱卡恩/ })).toHaveTextContent('未拥有')
    expect({ actions, roster }).toEqual(before)
  })
  it('renders each exact user once and omits an empty users list', () => {
    const { rerender } = render(<WarehouseUsedAgents agentIds={['agent-nicole', 'agent-nicole']} />)
    const list = screen.getByRole('list', { name: '使用角色' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(within(list).getByRole('img', { name: /妮可/ })).toHaveAttribute(
      'data-visual-slot',
      'agent.square-avatar',
    )
    rerender(<WarehouseUsedAgents agentIds={[]} />)
    expect(screen.queryByRole('list', { name: '使用角色' })).not.toBeInTheDocument()
  })

  it('explains an old flat team reference without showing teammates as disc users', () => {
    render(
      <WarehouseActionDrawer
        ownedAgentIds={new Set()}
        item={{
          ...item(),
          affectedPlans: [{ id: 'old-team', name: '旧队伍方案', state: 'saved', active: false }],
          affectedTeams: [
            {
              candidateId: 'old-team',
              memberIds: ['agent-nicole', 'agent-billy', 'agent-anby'],
              status: 'needs_confirmation',
              decisionAuthority: null,
            },
          ],
        }}
        disc={disc}
        discs={[disc]}
        decisionLabel="建议保留"
        relations={['已保存方案使用']}
      />,
    )
    expect(screen.getByText('已有方案使用这张盘，未记录具体分配给哪位代理人。')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: '使用角色' })).not.toBeInTheDocument()
    const impact = screen.getByRole('heading', { name: '队伍影响' }).closest('section')!
    expect(impact).toHaveTextContent('妮可')
    expect(impact).toHaveTextContent('比利')
    expect(screen.getByText(/旧队伍方案/)).toBeInTheDocument()
  })

  it('omits retired favorite controls and keeps sorting in the filter bar', async () => {
    const other = { ...disc, id: 'ordinary-disc' }
    const actions = [
      item(),
      { ...item(), disc: other, retentionBasis: 'account_fit' as const, statuses: [], reasons: [] },
    ]
    vi.spyOn(worldModule, 'useAccountDecisionWorld').mockReturnValue({
      status: 'current',
      run: {
        warehouseActions: {
          state: 'current',
          actions,
          counts: { keep: 2, enhance: 0, cleanup: 0 },
        },
        input: {
          drafts: [],
          activePlanIds: {},
          warehouse: {
            account: { id: 'isolated-favorite' },
            discs: [disc, other],
            roster: createEmptyRoster(),
          },
        },
      },
    } as never)
    const before = structuredClone(actions)
    render(
      <MemoryRouter>
        <WarehouseDiscsPage />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('combobox', { name: '收藏状态' })).not.toBeInTheDocument()
    for (const name of ['品质与保护', '核对状态', '用途范围'])
      expect(screen.queryByRole('combobox', { name })).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '等级/强化' })).toBeVisible()
    expect(screen.getByRole('combobox', { name: '方案使用' })).toBeVisible()
    expect(
      screen.getByRole('combobox', { name: '排序方式' }).closest('.warehouse-analysis-filters'),
    ).not.toBeNull()
    expect(screen.getByText('驱动盘 · 2 张')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: /查看 .*详情，/ })[0]!)
    await userEvent.click(screen.getByRole('button', { name: /^继续观察/ }))
    expect(screen.getByText('驱动盘 · 0 / 2 张')).toBeInTheDocument()
    expect(screen.queryByText(/暂时显示第一张/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', { name: '排序方式' }))
    await userEvent.click(screen.getByRole('option', { name: '培养优先' }))
    expect(screen.getByRole('combobox', { name: '排序方式' })).toHaveValue('development')
    await userEvent.click(screen.getByRole('button', { name: /^继续观察/ }))
    expect(screen.getByRole('combobox', { name: '排序方式' })).toHaveValue('game')
    expect(screen.getByText('驱动盘 · 2 张')).toBeInTheDocument()
    expect(actions).toEqual(before)
  })
})
