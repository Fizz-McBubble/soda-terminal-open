import { describe, expect, it } from 'vitest'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { AGENT_SIGNATURE_HEX, getAgentSignatureHex } from './agentSignatureColors'
import { resolveAgentSharePalette, resolveElementPalette } from './sharePaint'
import { summarizeActiveDiscSets } from '../../application/agentElementAtmosphere'

describe('Share Card signature colors, element fallback, and set summaries', () => {
  it('covers all active agents with official ZZZ signature colors', () => {
    const missing = publicAssetCatalog.agents
      .map((agent) => agent.stableId)
      .filter((id) => !getAgentSignatureHex(id))
    expect(missing).toEqual([])
    expect(Object.keys(AGENT_SIGNATURE_HEX).length).toBeGreaterThanOrEqual(65)
    expect(resolveAgentSharePalette('agent-kafka', 'electric').signature).toBe('#fe1daa')
    expect(resolveAgentSharePalette('agent-remielle', 'ether').signature).toBe('#ff88b4')
    expect(resolveAgentSharePalette('agent-phoenix', 'fire').signature).toBe('#ff618a')
    expect(resolveAgentSharePalette('agent-velina', 'wind').signature).toBe('#908aff')
    expect(resolveAgentSharePalette('agent-ellen', 'ice').signature).toBe('#fd3576')
    expect(resolveAgentSharePalette('agent-anby', 'electric').signature).toBe('#dcfa22')
  })

  it('falls back cleanly to element palettes for unknown agent IDs', () => {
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
    const signatures = new Set(elements.map((el) => resolveElementPalette(el).signature))
    expect(signatures.size).toBe(elements.length)
    expect(resolveAgentSharePalette('agent-future-unknown', 'ice').signature).toBe(
      resolveElementPalette('ice').signature,
    )
    expect(resolveElementPalette(undefined).signature).toBe('#7c67e8')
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
