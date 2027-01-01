import { describe, expect, it } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { scheduledAgents } from './scheduledAgents'
import { phaseOneAgents } from './phaseOne.fixture'
import { ScheduledAgentCard } from './ScheduledAgentCard'
import {
  getTrainingSource,
  trainingBudget,
  shortfall,
  type TrainingTargets,
} from './trainingBudget'
import { ScheduledTraining } from './ScheduledTraining'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { matchesAgentSearchQuery } from '../../application/agentSearchAliases'

const kafka = phaseOneAgents({ query: 'Kafka' })[0]!
const table = getTrainingSource(kafka)!
const targets: TrainingTargets = {
  cap: 60,
  core: 6,
  skills: { basic: 12, dodge: 12, assist: 12, special: 12, chain: 12 },
}
describe('upcoming Agent preparation', () => {
  it('uses the roster avatar for compact rows and keeps the larger directory artwork', () => {
    const view = render(<ScheduledAgentCard agent={kafka} teamFirst />)
    const art = () => view.container.querySelector('.scheduled-card__art > [data-visual-slot]')
    expect(art()).toHaveAttribute('data-visual-slot', 'agent.square-avatar')
    view.rerender(<ScheduledAgentCard agent={kafka} directory />)
    expect(art()).toHaveAttribute('data-visual-slot', 'agent.factual-card')
  })
  it('keeps Phase I aliases searchable and promotes exactly once in Phase II', () => {
    expect(kafka.stableId).toBe('agent-kafka')
    for (const query of ['卡妈', '卡芙卡', 'KaF ka']) {
      expect(
        phaseOneAgents({ query, attribute: 'electric', specialty: 'anomaly', rarity: 'S' }),
      ).toEqual([kafka])
    }
    for (const filter of [
      { specialty: 'support' },
      { rarity: 'A' },
      { attribute: 'fire' },
      { query: 'Miyabi' },
    ])
      expect(phaseOneAgents(filter)).toEqual([])
    expect(scheduledAgents({ query: '卡妈' })).toEqual([])
    expect(publicAssetCatalog.agents.filter((a) => a.stableId === kafka.stableId)).toHaveLength(1)
    expect(matchesAgentSearchQuery(kafka.stableId, kafka.displayName, '卡妈')).toBe(true)
    expect(getTrainingSource({ ...kafka, rawSha256: 'changed' })).toBeUndefined()
    expect(getTrainingSource({ ...kafka, releaseState: 'released' })).toBeUndefined()
    expect(getTrainingSource({ ...kafka, phase: 'phase_i' })).toBeUndefined()
  })
  it('uses paid transitions exactly once across five skills, promotions and passive', () => {
    const result = trainingBudget(table, targets)!
    expect(result.xp).toBe(900000)
    expect(Object.fromEntries(result.totals.map((item) => [item.itemId, item.quantity]))).toEqual({
      '10': 3705000,
      '100213': 4,
      '100223': 32,
      '100233': 30,
      '110511': 60,
      '110009': 9,
      '100113': 25,
      '100123': 75,
      '100133': 250,
      '100941': 5,
    })
    const partial = trainingBudget(table, {
      cap: 20,
      core: 2,
      skills: { basic: 2, dodge: 1, assist: 1, special: 3, chain: 1 },
    })!
    expect(partial.xp).toBe(30000)
    expect(Object.fromEntries(partial.totals.map((item) => [item.itemId, item.quantity]))).toEqual({
      '10': 48000,
      '100213': 4,
      '110511': 2,
      '100113': 7,
    })
    expect(shortfall(7, '4')).toBe(3)
    expect(shortfall(7, '0')).toBe(7)
    expect(shortfall(7, '99')).toBe(0)
    expect(shortfall(7, '')).toBeNull()
    for (const input of ['-1', '2.5', '3e2', '9007199254740992'])
      expect(shortfall(7, input)).toBe('invalid')
  })
  it('never treats missing steps or unverified items as free upgrades', () => {
    for (const coreCosts of [
      {},
      { ...table.coreCosts, 3: {} },
      { ...table.coreCosts, 4: { unknown: 2 } },
    ]) {
      expect(trainingBudget({ ...table, coreCosts }, targets)).toBeNull()
    }
    for (const cap of [-1, 0, 15, 70]) expect(trainingBudget(table, { ...targets, cap })).toBeNull()
    expect(
      trainingBudget(table, { ...targets, skills: { ...targets.skills, special: 15 } }),
    ).toBeNull()
  })
  it('recalculates from the combined total, retaining only this view’s manual entries', () => {
    const { unmount } = render(<ScheduledTraining agent={kafka} en={true} />)
    const denny = screen.getByRole('textbox', { name: 'Owned · Denny' })
    const row = within(denny.closest('tr')!)
    expect(row.getByText('1,205,000')).toBeVisible()
    expect(row.getByText('—')).toBeVisible()
    fireEvent.change(denny, { target: { value: '1205000' } })
    expect(row.getByText('Ready')).toBeVisible()
    fireEvent.change(screen.getByRole('combobox', { name: 'Special' }), { target: { value: '12' } })
    expect(row.getByText('500,000')).toBeVisible()
    expect(screen.getByText('Hamster Cage Pass')).toBeVisible()
    fireEvent.change(denny, { target: { value: '-2' } })
    expect(denny).toHaveAttribute('aria-invalid', 'true')
    unmount()
    render(<ScheduledTraining agent={kafka} en={false} />)
    expect(screen.getByRole('textbox', { name: '已有 · 丁尼' })).toHaveValue('')
    expect(screen.queryByText('「仓鼠笼」访问器')).not.toBeInTheDocument()
  })
})
