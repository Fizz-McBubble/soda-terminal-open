import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ImportIncrementalRecap } from './ImportIncrementalRecap'

describe('ImportIncrementalRecap', () => {
  it('renders disc and agent increments with quick jump links when changes exist', () => {
    render(
      <MemoryRouter>
        <ImportIncrementalRecap
          recap={{
            newSDiscs: 5,
            newMaxedSDiscs: 2,
            upgradedSDiscs: 1,
            totalSDiscs: 560,
            netDiscDelta: 5,
            newAgents: [{ agentId: 'agent-robin', level: 60, mindscape: 0 }],
            upgradedAgents: [
              {
                agentId: 'agent-sunbringer',
                previousLevel: 50,
                nextLevel: 60,
                previousMindscape: 0,
                nextMindscape: 1,
                coreDelta: 1,
                skillDelta: 2,
                wEngineChanged: false,
                wEngineLevelUp: false,
                wEngineRefinementUp: true,
              },
            ],
            hasMeaningfulChanges: true,
          }}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('本次导入增量复盘')).toBeInTheDocument()
    expect(screen.getByText('+5')).toBeInTheDocument()
    expect(screen.getByText('+2')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /去驱动盘仓库/ })).toHaveAttribute(
      'href',
      '/warehouse/discs',
    )
    expect(screen.getByRole('link', { name: /去队伍配装/ })).toHaveAttribute(
      'href',
      '/loadouts/team',
    )
  })

  it('renders a quiet steady notice when no meaningful increments occurred', () => {
    render(
      <ImportIncrementalRecap
        recap={{
          newSDiscs: 0,
          newMaxedSDiscs: 0,
          upgradedSDiscs: 0,
          totalSDiscs: 555,
          netDiscDelta: 0,
          newAgents: [],
          upgradedAgents: [],
          hasMeaningfulChanges: false,
        }}
      />,
    )

    expect(screen.getByText(/本次未检出新增 S 级驱动盘或代理人养成提升/)).toBeInTheDocument()
  })
})
