import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { resetAppLocaleForTest } from '../i18n'
import { ImportIncrementalRecap } from './ImportIncrementalRecap'

describe('ImportIncrementalRecap', () => {
  afterEach(() => {
    resetAppLocaleForTest('zh-CN')
  })

  it('renders localized disc and agent increments with quick jump links in Chinese', () => {
    resetAppLocaleForTest('zh-CN')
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
    expect(screen.getByText('2 位')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '知更鸟' })).toHaveAttribute(
      'href',
      '/development/agent-robin',
    )
    expect(screen.getByRole('link', { name: '挽昼' })).toHaveAttribute(
      'href',
      '/development/agent-sunbringer',
    )
    expect(screen.getByText('等级 50 → 60')).toBeInTheDocument()
    expect(screen.getByText('影画 0 → 1')).toBeInTheDocument()
    expect(screen.queryByText(/agent-/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Lv\./)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /去驱动盘仓库/ })).toHaveAttribute(
      'href',
      '/warehouse/discs',
    )
    expect(screen.getByRole('link', { name: /去队伍配装/ })).toHaveAttribute(
      'href',
      '/loadouts/team',
    )
  })

  it('renders localized English agent names and labels when locale is en', () => {
    resetAppLocaleForTest('en')
    render(
      <MemoryRouter>
        <ImportIncrementalRecap
          recap={{
            newSDiscs: 3,
            newMaxedSDiscs: 1,
            upgradedSDiscs: 0,
            totalSDiscs: 200,
            netDiscDelta: 3,
            newAgents: [],
            upgradedAgents: [
              {
                agentId: 'agent-manato',
                previousLevel: 40,
                nextLevel: 56,
                previousMindscape: 0,
                nextMindscape: 1,
                coreDelta: 1,
                skillDelta: 12,
                wEngineChanged: false,
                wEngineLevelUp: true,
                wEngineRefinementUp: false,
              },
            ],
            hasMeaningfulChanges: true,
          }}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('Import Incremental Recap')).toBeInTheDocument()
    expect(screen.getByText('Lv.40 → 56')).toBeInTheDocument()
    expect(screen.getByText('M0 → M1')).toBeInTheDocument()
    expect(screen.getByText('Core +1')).toBeInTheDocument()
    expect(screen.getByText('Skills +12')).toBeInTheDocument()
    expect(screen.queryByText(/agent-/i)).not.toBeInTheDocument()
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
