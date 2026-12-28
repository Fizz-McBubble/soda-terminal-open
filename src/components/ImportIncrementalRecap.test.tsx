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
            lowerRankChanges: [],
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
            lowerRankChanges: [],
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

  it.each(['zh-CN', 'en'] as const)(
    'shows A/B inventory without a loadout claim in %s',
    (locale) => {
      resetAppLocaleForTest(locale)
      render(
        <ImportIncrementalRecap
          recap={{
            newSDiscs: 0,
            newMaxedSDiscs: 0,
            upgradedSDiscs: 0,
            totalSDiscs: 12,
            netDiscDelta: 1,
            newAgents: [],
            upgradedAgents: [],
            hasMeaningfulChanges: true,
            lowerRankChanges: [
              { rank: 'A', added: 1, updated: 0, removed: 0 },
              { rank: 'B', added: 0, updated: 1, removed: 0 },
            ],
          }}
        />,
      )
      expect(
        screen.getByText(
          locale === 'en'
            ? /A-Rank · 1 added.*B-Rank · 1 updated.*Only S-Rank/
            : /A 级新增 1 张，B 级更新 1 张。配装与分析只使用 S 级盘/,
        ),
      ).toBeVisible()
      expect(screen.queryByText(/盘库.*不变|inventory.*unchanged/)).not.toBeInTheDocument()
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    },
  )

  it.each([
    [true, 32, true],
    [false, 32, false],
    [true, 0, false],
  ] as const)('routes unchanged live S discs to marking (%s, %i)', (live, total, shown) => {
    render(
      <ImportIncrementalRecap
        liveSDiscs={live}
        recap={{
          newSDiscs: 0,
          newMaxedSDiscs: 0,
          upgradedSDiscs: 0,
          totalSDiscs: total,
          netDiscDelta: 0,
          newAgents: [],
          upgradedAgents: [],
          lowerRankChanges: [],
          hasMeaningfulChanges: false,
        }}
      />,
    )
    const jump = screen.queryByRole('link', { name: /补标/ })
    if (shown) expect(jump).toHaveAttribute('href', '/warehouse/discs')
    else expect(jump).toBeNull()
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
          lowerRankChanges: [],
          hasMeaningfulChanges: false,
        }}
      />,
    )

    expect(screen.queryByText(/既有盘库/)).not.toBeInTheDocument()
    expect(screen.getByText(/本次未检出新增 S 级驱动盘或代理人养成提升/)).toBeInTheDocument()
  })
})
