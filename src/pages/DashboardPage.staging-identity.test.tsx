import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmptyRoster } from '../assault/catalog'
import { useAccountDecisionWorld } from '../application/accountDecisionWorld'
import { database } from '../db/database'
import { DashboardPage } from './DashboardPage'

vi.mock('../application/accountDecisionWorld', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../application/accountDecisionWorld')>()
  return { ...actual, useAccountDecisionWorld: vi.fn() }
})
// This focused page mount has no shell account-summary context; sponsorship
// does not participate in the staging query or homepage next action.
vi.mock('../components/SponsorSupport', () => ({ SponsorSupport: () => null }))

describe('Dashboard staging identity with the actual reactive query', () => {
  afterEach(() => vi.restoreAllMocks())

  it('does not expose retained account A staging while account B query is delayed', async () => {
    const worldFor = (accountId: string) =>
      ({
        status: 'unavailable',
        run: null,
        nextAction: null,
        liveInput: {
          warehouse: {
            accountId,
            account: { id: accountId, displayName: accountId },
            roster: createEmptyRoster(),
            discs: [],
          },
          drafts: [],
        },
      }) as unknown as ReturnType<typeof useAccountDecisionWorld>
    // Control transport timing only: Dashboard still uses real useLiveQuery,
    // including its retention of the last value when dependencies change.
    const collection = database.accountScanImportBatches
      .where('accountId')
      .equals('account-staging-a')
    const prototype = Object.getPrototypeOf(collection) as typeof collection
    let finishB!: (value: []) => void
    const heldB = new Promise<[]>((resolve) => {
      finishB = resolve
    })
    const read = vi
      .spyOn(prototype, 'toArray')
      .mockResolvedValueOnce([{ importHistory: [] }, { importHistory: [] }] as never)
      .mockReturnValueOnce(heldB as ReturnType<typeof prototype.toArray>)
    vi.mocked(useAccountDecisionWorld).mockReturnValue(worldFor('account-staging-a'))
    const view = render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )
    try {
      await screen.findByText('2 份扫描结果等待确认。')
      vi.mocked(useAccountDecisionWorld).mockReturnValue(worldFor('account-staging-b'))
      view.rerender(
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>,
      )
      await waitFor(() => expect(read).toHaveBeenCalledTimes(2))
      expect(screen.getByRole('region', { name: '本地资料' })).toHaveTextContent(
        'account-staging-b',
      )
      expect(screen.queryByText(/2 份扫描结果等待确认/)).not.toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: '继续正式导入' })).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { name: '等待扫描结果' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: '扫描或导入本地数据' })).not.toBeInTheDocument()
      await act(async () => finishB([]))
      expect(screen.getByRole('heading', { name: '扫描或导入本地数据' })).toBeInTheDocument()
    } finally {
      finishB([])
      view.unmount()
    }
  })

  it('retains a read failure and retries before reporting a true empty result', async () => {
    vi.mocked(useAccountDecisionWorld).mockReturnValue({
      status: 'unavailable',
      run: null,
      nextAction: null,
      liveInput: {
        warehouse: {
          accountId: 'staging-error',
          account: { id: 'staging-error', displayName: '测试账户' },
          roster: createEmptyRoster(),
          discs: [],
        },
        drafts: [],
      },
    } as unknown as ReturnType<typeof useAccountDecisionWorld>)
    const collection = database.accountScanImportBatches.where('accountId').equals('staging-error')
    const read = vi
      .spyOn(Object.getPrototypeOf(collection) as typeof collection, 'toArray')
      .mockRejectedValueOnce(new Error('internal database path must not appear'))
      .mockResolvedValueOnce([])
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )
    await screen.findByRole('button', { name: '重试核对' })
    expect(screen.queryByRole('heading', { name: '扫描或导入本地数据' })).not.toBeInTheDocument()
    expect(document.body.textContent).not.toContain('internal database path')
    fireEvent.click(screen.getByRole('button', { name: '重试核对' }))
    await screen.findByRole('heading', { name: '扫描或导入本地数据' })
    expect(read).toHaveBeenCalledTimes(2)
  })

  it.each([
    { pending: false, destination: '/system/scanner', heading: '扫描或导入本地数据' },
    { pending: true, destination: '/system/data/import-discs', heading: '继续检查并导入' },
    { pending: false, destination: '/assets/agents', heading: '记录代理人资料' },
  ])(
    'keeps the visible disc count and routes the tour to $destination',
    async ({ pending, destination, heading }) => {
      const accountId = 'guide-route'
      const hasRecommendableDisc = destination === '/assets/agents'
      const agents = hasRecommendableDisc ? ['agent-a'] : ['agent-a', 'agent-b', 'agent-c']
      vi.mocked(useAccountDecisionWorld).mockReturnValue({
        status: 'unavailable',
        run: null,
        nextAction: null,
        liveInput: {
          warehouse: {
            accountId,
            account: { id: accountId, displayName: '测试账户' },
            roster: {
              ...createEmptyRoster(),
              agents: agents.map((agentId) => ({ agentId, owned: true })),
            },
            discs: [
              { id: 'disc', rarity: hasRecommendableDisc ? 'S' : 'A' },
              { id: 'b-disc', rarity: 'B' },
              { id: 'legacy-disc' },
            ],
          },
          drafts: [],
        },
      } as unknown as ReturnType<typeof useAccountDecisionWorld>)
      const collection = database.accountScanImportBatches.where('accountId').equals(accountId)
      vi.spyOn(Object.getPrototypeOf(collection) as typeof collection, 'toArray').mockResolvedValue(
        pending ? ([{ importHistory: [] }] as never) : [],
      )

      render(
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>,
      )
      await screen.findByRole('heading', { name: heading })
      expect(
        within(screen.getByRole('region', { name: '本地资料' })).getByText('3 张'),
      ).toBeVisible()
      const primary = document.querySelector<HTMLAnchorElement>('.home-primary-action')!
      expect(primary).toHaveAttribute('href', destination)

      const tour = document.querySelector<HTMLDialogElement>('.journey-guide')!
      tour.showModal = () => tour.setAttribute('open', '')
      fireEvent.click(screen.getByRole('button', { name: '新手导览' }))
      expect(within(tour).getByRole('link', { name: primary.textContent!.trim() })).toHaveAttribute(
        'href',
        destination,
      )
      expect(tour).toHaveTextContent(hasRecommendableDisc ? '1 / 3' : '1 / 2')
      fireEvent.click(within(tour).getByRole('button', { name: '下一步' }))
      expect(within(tour).getByRole('link')).toHaveAttribute(
        'href',
        hasRecommendableDisc ? '/development' : '/assets',
      )
      if (!hasRecommendableDisc) {
        expect(within(tour).queryByRole('button', { name: '下一步' })).not.toBeInTheDocument()
      }
    },
  )
})
