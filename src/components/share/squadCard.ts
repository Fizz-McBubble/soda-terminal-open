import {
  resolveAgentName,
  resolveBangbooName,
  resolveWEngineName,
  resolveDriveDiscSetName,
  resolveDisplayStatLabel,
  type AppLocale,
} from '../../i18n'
import type { DiscFact } from '../../features/agentDevelopmentGolden/types'
import type { Sheet } from './sharePaint'

export type SquadSource = {
  kind: 'squad'
  history?: boolean
  bangbooId?: string | null
  bangbooLabel?: string
  stars?: number | null
  members: () => ReadonlyArray<{
    agentId: string
    agentName: string
    engineId?: string | null
    engineName?: string
    refinement?: number | null
    discs: readonly DiscFact[]
  }>
}

// Keep the value and the damage type visible together in a three-column slot.
function compactStat(name: string) {
  return name
    .replace(/^Anomaly Proficiency$/iu, 'Anomaly Prof.')
    .replace(/^Anomaly Mastery$/iu, 'Anomaly Mast.')
    .replace(/^Energy Regeneration$/iu, 'Energy Regen')
    .replace(/ DMG Bonus$/iu, ' DMG')
}

// Render one snapshot of the displayed team, even when the view only mounts one
// agent's six slots. A missing disc or parameter stays missing on the image.
export function squadCard(root: Element, source: SquadSource, locale: AppLocale) {
  const en = locale === 'en'
  const team = source.members()
  if (team.length !== 3 || new Set(team.map((m) => m.agentId)).size !== 3)
    throw new Error('Invalid team')
  const label = source.history ? (en ? 'Saved loadout' : '已存配装') : en ? 'My team' : '我的配队'
  const portraits = root.querySelectorAll<HTMLButtonElement>(
    '.team-execution__member-strip [role=tab]',
  )
  const displayed = root.querySelector<HTMLImageElement>(
    '.team-execution__bangboo img, img.team-execution__bangboo-visual',
  )
  const avatars = team.map((member, i) => ({
    id: member.agentId,
    portrait:
      portraits[i]?.querySelector<HTMLImageElement>('.team-execution__member-portrait img') ?? null,
  }))
  const companion = { id: source.bangbooId, portrait: displayed }
  return {
    portraits: [companion, ...avatars],
    draw(sheet: Sheet) {
      const { frame, rect, type, portrait, white, fog, ink, violet, grey } = sheet
      frame(label, '04   /   SQUAD', en ? 'ZZZ   /   Team loadout' : '绝区零   /   队伍配装')
      let count = 0
      for (const [i, m] of team.entries()) {
        const y = 211 + i * 298
        const name = resolveAgentName(m.agentId, m.agentName, locale)
        const engine = m.engineId ? resolveWEngineName(m.engineId, m.engineName ?? '', locale) : ''
        rect(30, y, 1020, 281, 24, white, '#dedaed')
        const img = avatars[i].portrait
        portrait(img ?? null, name, 57, y + 68, 146)
        rect(46, y + 24, 61, 42, 13, i === 0 ? violet : ink)
        type('0' + (i + 1), 76, y + 46, 50, 25, white, 850, 'center')
        type(name, 230, y + 45, 360, 33, ink, 850)
        type(
          [engine, engine && m.refinement ? 'P' + m.refinement : '']
            .filter(Boolean)
            .join('  ·  ') || (en ? 'No W-Engine recorded' : '音擎未记录'),
          1014,
          y + 45,
          410,
          25,
          violet,
          750,
          'right',
        )
        for (let slot = 1; slot <= 6; slot++) {
          const col = (slot - 1) % 3,
            x = 228 + col * 266,
            dy = y + 82 + Math.floor((slot - 1) / 3) * 96
          rect(x, dy, 255, 83, 12, fog)
          const discs = m.discs.filter((d) => d.slot === slot)
          const disc = discs.length === 1 ? discs[0] : null
          type(String(slot), x + 23, dy + 24, 26, 21, violet, 850, 'center')
          if (!disc) {
            type(en ? 'No record' : '未记录', x + 46, dy + 43, 193, 24, grey, 500)
            continue
          }
          count++
          const set = disc.visual?.entityId
            ? resolveDriveDiscSetName(disc.visual.entityId, disc.set, locale)
            : disc.set
          const main = en ? resolveDisplayStatLabel(disc.main, { locale }) : disc.main
          type(set, x + 42, dy + 25, 203, 23, ink, 750)
          type(en ? compactStat(main) : main, x + 13, dy + 60, 162, 21, grey, 500)
          type(disc.mainValue, x + 242, dy + 60, 64, 21, violet, 800, 'right')
        }
      }
      const boo = source.bangbooId
        ? resolveBangbooName(source.bangbooId, source.bangbooLabel ?? '', locale)
        : ''
      rect(30, 1106, 1020, 130, 24, white, '#dedaed')
      if (boo) portrait(companion.portrait, boo, 55, 1123, 96)
      type(en ? 'BANGBOO' : '出战邦布', boo ? 176 : 58, 1146, 488, 22, violet, 800)
      type(
        [boo || (en ? 'Not recorded' : '未记录'), boo && source.stars ? source.stars + '★' : '']
          .filter(Boolean)
          .join('   '),
        boo ? 176 : 58,
        1193,
        520,
        32,
        ink,
        850,
      )
      rect(747, 1134, 271, 76, 17, fog)
      type(
        (en ? 'Discs  ' : '驱动盘  ') + count + ' / 18',
        883,
        1172,
        248,
        28,
        violet,
        850,
        'center',
      )
    },
  }
}
