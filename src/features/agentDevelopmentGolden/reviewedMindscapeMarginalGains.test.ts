import { describe, expect, it } from 'vitest'
import {
  reviewedMarginalGainReferences,
  selectReviewedMarginalGains,
  type ReviewedMarginalGainReference,
} from './reviewedMindscapeMarginalGains'

describe('selectReviewedMarginalGains', () => {
  it('returns Roxy M1 -> M2 only when agent, mindscape, and exact version identity match', () => {
    const matched = selectReviewedMarginalGains({
      agentId: 'agent-roxy',
      currentMindscape: 1,
      gameVersion: '3.4',
      packageVersion: '3.4.0-current.2',
      phase: 'phase_ii',
    })
    expect(matched).toHaveLength(1)
    expect(
      selectReviewedMarginalGains({
        agentId: 'agent-roxy',
        currentMindscape: 1,
        gameVersion: '3.4',
        packageVersion: '3.4.0-current.1',
        phase: 'phase_i',
      }),
    ).toHaveLength(0)
    expect(matched[0].id).toBe('roxy-m1-m2-fixed-rotation-3.4')
    expect(matched[0].scenes).toHaveLength(2)

    expect(
      selectReviewedMarginalGains({
        agentId: 'agent-roxy',
        currentMindscape: 2,
        gameVersion: '3.4',
        packageVersion: '3.4.0-current.2',
        phase: 'phase_ii',
      }),
    ).toHaveLength(0)

    expect(
      selectReviewedMarginalGains({
        agentId: 'agent-roxy',
        currentMindscape: 1,
        gameVersion: '3.5',
        packageVersion: '3.5.0-current.1',
        phase: 'phase_i',
      }),
    ).toHaveLength(0)
  })

  it('supports multiple marginal gain slices (mindscape + wengine) for any agent declaratively', () => {
    const custom: ReviewedMarginalGainReference[] = [
      ...reviewedMarginalGainReferences,
      {
        id: 'sample-m0-m1',
        kind: 'mindscape',
        gameVersion: '3.4',
        packageVersion: '3.4.0-current.2',
        phase: 'phase_ii',
        agentId: 'agent-sunbringer',
        fromMindscape: 0,
        toMindscape: 1,
        agents: ['agent-sunbringer', 'agent-robin', 'agent-lucia'],
        durationSeconds: 180,
        resistance: 0.2,
        scenes: [{ defense: 700, teamDpsDelta: 1000, teamDpsIncreaseRatio: [0.08] }],
        summaryZh: 'M0 → M1 固定循环参考',
        summaryEn: 'M0 → M1 fixed-rotation comparison',
        noteZh: '示例',
        noteEn: 'Sample',
      },
      {
        id: 'sample-sig',
        kind: 'wengine',
        gameVersion: '3.4',
        packageVersion: '3.4.0-current.2',
        phase: 'phase_ii',
        agentId: 'agent-sunbringer',
        fromMindscape: 0,
        agents: ['agent-sunbringer', 'agent-robin', 'agent-lucia'],
        durationSeconds: 180,
        resistance: 0.2,
        scenes: [{ defense: 700, teamDpsDelta: 1500, teamDpsIncreaseRatio: [0.12] }],
        summaryZh: '精1 专武对比参考',
        summaryEn: 'R1 signature W-Engine comparison',
        noteZh: '示例',
        noteEn: 'Sample',
      },
    ]
    const matched = selectReviewedMarginalGains({
      agentId: 'agent-sunbringer',
      currentMindscape: 0,
      gameVersion: '3.4',
      packageVersion: '3.4.0-current.2',
      phase: 'phase_ii',
      references: custom,
    })
    expect(matched.map((item) => item.kind)).toEqual(['mindscape', 'wengine'])
  })
})
