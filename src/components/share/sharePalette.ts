import {
  getAgentSignatureHex,
  paletteFromSignatureHex,
  type SharePalette,
} from './agentSignatureColors'
const DEFAULT_PALETTE: SharePalette = paletteFromSignatureHex('#7c67e8')

const ELEMENT_FALLBACK_HEX: Readonly<Record<string, string>> = {
  ether: '#8e55ff',
  ice: '#22b8e8',
  frost: '#249fe8',
  fire: '#ef5b34',
  blazeforge: '#e5792b',
  electric: '#3f76f6',
  physical: '#d89b34',
  wind: '#24b596',
  lumiflux: '#a869e8',
}

export function resolveElementPalette(element?: string | null): SharePalette {
  if (!element) return DEFAULT_PALETTE
  const hex = ELEMENT_FALLBACK_HEX[element.toLowerCase()]
  return hex ? paletteFromSignatureHex(hex) : DEFAULT_PALETTE
}

/**
 * Resolves a character's official ZZZ signature color palette first (PS5 DualSense / in-game
 * `AccentExtra`), falling back to element palette only for unknown/future identities.
 */
export function resolveAgentSharePalette(
  agentId?: string | null,
  element?: string | null,
): SharePalette {
  const signatureHex = getAgentSignatureHex(agentId)
  if (signatureHex) return paletteFromSignatureHex(signatureHex)
  return resolveElementPalette(element)
}
