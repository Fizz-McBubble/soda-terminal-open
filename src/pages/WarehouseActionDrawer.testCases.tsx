import { expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { disc, action, drawer } from './warehouseActionDrawerTestFixture'
import { WarehouseActionNextStep } from './WarehouseActionGuidance'
import { evidence } from './WarehouseRetentionEvidence.testFixture'

export function registerWarehouseActionDrawerCases() {
  it.each([
    ['low_investment_value', 9, /仍有机会强化到有效词条/],
    ['proven_low_ceiling', 12, /剩余强化即使全中最佳词条/],
  ] as const)('shows %s alongside the stat pair warning at +%i', (reasonKind, level, message) => {
    render(
      <WarehouseActionNextStep
        item={{
          ...action({
            action: 'cleanup',
            disc: { ...disc, level },
            absoluteRetention: evidence({ disposition: 'cleanup_candidate', reasonKind }),
            nextStep: { kind: 'manual_cleanup', targetLevel: null, detail: '人工复核' },
          }),
          cleanupGroup: 'flex',
          cleanupPair: 'anomaly',
        }}
        decisionLabel="清理候选"
        discLevel={level}
      />,
    )
    const decision = screen.getByLabelText('当前建议与下一步')
    expect(decision).toHaveTextContent('大攻击和异常精通')
    expect(decision).toHaveTextContent(message)
  })

  it.each([
    ['Experimental', '暂时无法判断这队的强弱'],
    ['A', '评级 A'],
  ])('uses the shared team-strength meaning for warehouse impact %s', (band, label) => {
    render(
      drawer(
        action({
          affectedTeams: [
            {
              candidateId: 'semantic-team',
              memberIds: ['agent-claret', 'agent-rina', 'agent-roxy'],
              status: 'ready',
              decisionAuthority: {
                teamRating: band,
                confidence: 'low',
                cultivationPriority: 'experimental',
              },
            },
          ],
        }),
      ),
    )
    const impact = screen.getByRole('heading', { name: '队伍影响' }).parentElement!
    expect(impact).toHaveTextContent(label)
    expect(impact).not.toHaveTextContent('Experimental')
  })
}
