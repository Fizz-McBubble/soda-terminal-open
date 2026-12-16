/**
 * Official Zenless Zone Zero per-agent signature colors (`AvatarBaseTemplate.Colors.AccentExtra`),
 * matching each agent's in-game UI accent & PS5 DualSense lightbar hue.
 * Verified 64/64 active 3.4 agents + scheduled `agent-kafka` via EnkaNetwork ZZZ `avatars.json`.
 */
export const AGENT_SIGNATURE_HEX: Readonly<Record<string, string>> = {
  'agent-alice': '#f43638',
  'agent-anby': '#dcfa22',
  'agent-anton': '#fe6600',
  'agent-aria': '#21b79c',
  'agent-astra': '#de184f',
  'agent-banyue': '#daaf67',
  'agent-ben': '#fa951c',
  'agent-billy': '#ff263b',
  'agent-burnice': '#dfa337',
  'agent-caesar': '#d2ac47',
  'agent-cissia': '#eb348e',
  'agent-claret': '#e6224d',
  'agent-corin': '#b642ff',
  'agent-dialyn': '#6efceb',
  'agent-ellen': '#fd3576',
  'agent-evelyn': '#a76efa',
  'agent-grace': '#e46035',
  'agent-harumasa': '#ffcc00',
  'agent-hugo': '#f76662',
  'agent-jane': '#fd3576',
  'agent-ju-fufu': '#efd050',
  'agent-kafka': '#fe1daa',
  'agent-koleda': '#ff5a00',
  'agent-lighter': '#c72b22',
  'agent-lucia': '#2eaac7',
  'agent-lucy': '#f5b635',
  'agent-lycaon': '#a7acc7',
  'agent-manato': '#d7291d',
  'agent-miyabi': '#0fa4c4',
  'agent-nangong': '#d158e3',
  'agent-nekomata': '#f7553b',
  'agent-nicole': '#ff7ca4',
  'agent-norma': '#4a82e7',
  'agent-orphie-magus': '#e72d50',
  'agent-pan-yinhu': '#fdcb7a',
  'agent-phoenix': '#ff618a',
  'agent-piper': '#ffbc00',
  'agent-promeia': '#854aed',
  'agent-pulchra': '#ee8c23',
  'agent-pyrois': '#324ae8',
  'agent-qingyi': '#2ee0bc',
  'agent-remielle': '#ff88b4',
  'agent-rina': '#ee404f',
  'agent-robin': '#6e96fd',
  'agent-roxy': '#e5214a',
  'agent-seed': '#f3c728',
  'agent-seth': '#4b9ce4',
  'agent-severian': '#3458fd',
  'agent-sigrid': '#0d59d0',
  'agent-soldier-0-anby': '#ffbc25',
  'agent-soldier-11': '#ffc91c',
  'agent-soukaku': '#00e4ff',
  'agent-starlight-billy': '#ff263b',
  'agent-sunbringer': '#4263d2',
  'agent-sunna': '#fc9ab7',
  'agent-trigger': '#ffbe00',
  'agent-velina': '#908aff',
  'agent-vivian': '#a656f9',
  'agent-yanagi': '#ff7289',
  'agent-ye-shunguang': '#d84620',
  'agent-yidhari': '#bb98e2',
  'agent-yixuan': '#fac53b',
  'agent-yuzuha': '#f43638',
  'agent-zhao': '#ff6993',
  'agent-zhu-yuan': '#0076d4',
}

export type SharePalette = {
  signature: string
  accent: string
  accentBar: string
  accentDark: string
  accentSoftLight: string
  accentSoftDark: string
  accentBorderLight: string
  accentBorderDark: string
  headerEnd: string
  glow: string
  waveHi: string
  waveLo: string
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const value = Number.parseInt(clean, 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l * 100]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) h = ((bn - rn) / d + 2) / 6
  else h = ((rn - gn) / d + 4) / 6
  return [h * 360, s * 100, l * 100]
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360
  const sat = Math.max(0, Math.min(100, s)) / 100
  const lig = Math.max(0, Math.min(100, l)) / 100
  const c = (1 - Math.abs(2 * lig - 1)) * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = lig - c / 2
  let r: number
  let g: number
  let b: number
  if (hue < 60) [r, g, b] = [c, x, 0]
  else if (hue < 120) [r, g, b] = [x, c, 0]
  else if (hue < 180) [r, g, b] = [0, c, x]
  else if (hue < 240) [r, g, b] = [0, x, c]
  else if (hue < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const derivedCache = new Map<string, SharePalette>()

/**
 * Derives a complete Dual-Theme (Light Editorial + Dark Terminal) palette from any official
 * ZZZ character signature hex while preserving the unmistakable DualSense hue and ensuring
 * crisp WCAG-readable contrast on both light paper and dark terminal surfaces.
 */
export function paletteFromSignatureHex(hex: string): SharePalette {
  const key = hex.toLowerCase()
  const cached = derivedCache.get(key)
  if (cached) return cached

  const [r, g, b] = hexToRgb(key)
  const [h, s, l] = rgbToHsl(r, g, b)

  // Yellow, lime, and bright cyan hues have high perceived luminance and need slightly lower L
  // to remain razor-sharp as text on white paper.
  const isBrightLuminanceHue = (h >= 42 && h <= 192) || s < 25
  const textLightnessMax = isBrightLuminanceHue ? 34 : 43
  const lightTextS = s < 20 ? Math.max(s, 18) : Math.min(86, Math.max(s * 0.9, 52))
  const lightTextL = Math.min(l, textLightnessMax)

  // Top/left accent strip stays as close to the pure official DualSense hex as possible.
  const barL = l > 78 ? 64 : l
  const darkTextS = s < 20 ? Math.max(s, 22) : Math.min(96, Math.max(s, 70))
  const darkTextL = Math.max(66, Math.min(78, l < 52 ? 70 : l))

  const palette: SharePalette = {
    signature: key,
    accent: hslToHex(h, lightTextS, lightTextL),
    accentBar: hslToHex(h, Math.min(96, s), barL),
    accentDark: hslToHex(h, darkTextS, darkTextL),
    accentSoftLight: hslToHex(h, Math.min(82, Math.max(s * 0.65, 22)), 95),
    accentSoftDark: hslToHex(h, Math.min(54, Math.max(s * 0.48, 16)), 18),
    accentBorderLight: hslToHex(h, Math.min(72, Math.max(s * 0.62, 24)), 83),
    accentBorderDark: hslToHex(h, Math.min(62, Math.max(s * 0.56, 22)), 38),
    headerEnd: hslToHex(h, Math.min(56, Math.max(s * 0.52, 20)), 21),
    glow: hslToHex(h, Math.min(98, Math.max(s, 45)), Math.max(54, Math.min(68, l))),
    waveHi: hslToHex((h + 18) % 360, Math.min(96, Math.max(s, 55)), 78),
    waveLo: hslToHex(h, Math.min(90, Math.max(s * 0.85, 45)), 66),
  }
  derivedCache.set(key, palette)
  return palette
}

export function getAgentSignatureHex(agentId?: string | null): string | undefined {
  if (!agentId) return undefined
  return AGENT_SIGNATURE_HEX[agentId]
}
