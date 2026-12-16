import { describe, expect, it } from 'vitest'
import { resolveElementPalette } from './sharePaint'
import { summarizeActiveDiscSets } from '../../application/agentElementAtmosphere'

describe('Share Card element palettes and set summaries', () => {
  it('resolves distinct accessible palettes for all nine ZZZ elements and falls back cleanly', () => {
    const elements = [
      'ether',
      'ice',
      'frost',
      'fire',
      'blazeforge',
      'electric',
      'physical',
      'wind',
      'lumiflux',
    ] as const
    const accents = new Set(elements.map((el) => resolveElementPalette(el).accent))
    expect(accents.size).toBe(elements.length)
    expect(resolveElementPalette(undefined).accent).toBe('#5945b7')
    expect(resolveElementPalette('unknown').accent).toBe('#5945b7')
  })

  it('summarizes equipped 4-piece and 2-piece drive disc combos for the loadout header', () => {
    const combos = summarizeActiveDiscSets([
      { set: '折枝剑歌', visual: { entityId: 'set-branch-and-blade-song', name: '折枝剑歌' } },
      { set: '折枝剑歌', visual: { entityId: 'set-branch-and-blade-song', name: '折枝剑歌' } },
      { set: '折枝剑歌', visual: { entityId: 'set-branch-and-blade-song', name: '折枝剑歌' } },
      { set: '折枝剑歌', visual: { entityId: 'set-branch-and-blade-song', name: '折枝剑歌' } },
      { set: '啄木鸟电音', visual: { entityId: 'set-woodpecker-electro', name: '啄木鸟电音' } },
      { set: '啄木鸟电音', visual: { entityId: 'set-woodpecker-electro', name: '啄木鸟电音' } },
    ])
    expect(combos).toEqual([
      { name: '折枝剑歌', count: 4, entityId: 'set-branch-and-blade-song' },
      { name: '啄木鸟电音', count: 2, entityId: 'set-woodpecker-electro' },
    ])
  })
})
