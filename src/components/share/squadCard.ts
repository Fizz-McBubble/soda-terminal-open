import {
  resolveAgentElement,
  summarizeActiveDiscSets,
} from '../../application/agentElementAtmosphere'
import {
  resolveAgentName,
  resolveBangbooName,
  resolveWEngineName,
  resolveDriveDiscSetName,
  resolveDisplayStatLabel,
  type AppLocale,
} from '../../i18n'
import type { DiscFact } from '../../features/agentDevelopmentGolden/types'
import { resolveAgentSharePalette, type Sheet } from './sharePaint'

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
  const leadElement = resolveAgentElement(team[0]?.agentId, team[0]?.agentName)

  return {
    agentId: team[0]?.agentId,
    element: leadElement,
    portraits: [companion, ...avatars],
    draw(sheet: Sheet) {
      const {
        frame,
        card,
        rect,
        pill,
        progressBar,
        type,
        portrait,
        fog,
        ink,
        violet,
        grey,
        accentSoft,
        accentBorder,
        dark,
      } = sheet
      frame(label, '04   /   SQUAD', en ? 'ZZZ   /   Team loadout' : '绝区零   /   队伍配装')
      let count = 0

      for (const [i, m] of team.entries()) {
        const y = 210 + i * 298
        const name = resolveAgentName(m.agentId, m.agentName, locale)
        const engine = m.engineId ? resolveWEngineName(m.engineId, m.engineName ?? '', locale) : ''
        const memberElement = resolveAgentElement(m.agentId, m.agentName)
        const memberPal = resolveAgentSharePalette(m.agentId, memberElement)
        const memberAccent = dark ? memberPal.accentDark : memberPal.accent
        const memberBar = dark ? memberPal.accentDark : memberPal.accentBar
        const memberSoft = dark ? memberPal.accentSoftDark : memberPal.accentSoftLight
        const memberBorder = dark ? memberPal.accentBorderDark : memberPal.accentBorderLight

        card(30, y, 1020, 282, 24, { leftAccent: memberBar })
        const img = avatars[i]!.portrait
        portrait(img ?? null, name, 58, y + 72, 146, memberElement, m.agentId)
        rect(48, y + 22, 56, 38, 12, i === 0 ? memberAccent : dark ? '#2d2945' : '#1c192b')
        type('0' + (i + 1), 76, y + 42, 46, 22, '#ffffff', 850, 'center')

        type(name, 228, y + 43, 250, 31, ink, 850)

        // Compact active set-bonus chip next to agent name (e.g., 4+2 / 2+2+2)
        const activeSets = summarizeActiveDiscSets(m.discs)
        if (activeSets.length) {
          // The six slots below already identify each set. Three names do not fit
          // between the Agent and W-Engine labels, so keep the complete pattern.
          const setSummary =
            activeSets.length === 3
              ? '2 + 2 + 2'
              : activeSets
                  .map((set) => {
                    const setName = set.entityId
                      ? resolveDriveDiscSetName(set.entityId, set.name, locale)
                      : set.name
                    return `${set.count}×${setName}`
                  })
                  .join(' + ')
          pill(setSummary, 490, y + 27, {
            height: 32,
            size: 16,
            weight: 700,
            padX: 12,
            maxWidth: 230,
            fill: memberSoft,
            border: memberBorder,
            color: memberAccent,
          })
        }

        // Right-aligned W-Engine & Refinement badge
        const engineLabel =
          [engine, engine && m.refinement ? 'P' + m.refinement : ''].filter(Boolean).join(' · ') ||
          (en ? 'No W-Engine' : '音擎未记录')
        pill(engineLabel, 1022, y + 26, {
          height: 34,
          size: 18,
          weight: 750,
          padX: 14,
          maxWidth: 286,
          fill: engine ? fog : dark ? '#201d32' : '#f5f4fa',
          border: dark ? '#343050' : '#dfdbf0',
          color: engine ? memberAccent : grey,
          align: 'right',
        })

        // 6 Drive Disc Slots (3 x 2)
        for (let slot = 1; slot <= 6; slot++) {
          const col = (slot - 1) % 3
          const x = 228 + col * 268
          const dy = y + 80 + Math.floor((slot - 1) / 3) * 96
          const discs = m.discs.filter((d) => d.slot === slot)
          const disc = discs.length === 1 ? discs[0] : null
          rect(
            x,
            dy,
            256,
            84,
            13,
            fog,
            disc ? (dark ? '#383358' : '#dfdbee') : dark ? '#2a2640' : '#eceaf5',
            1.25,
          )
          // Slot index chip
          rect(x + 10, dy + 11, 26, 26, 8, disc ? memberSoft : dark ? '#2c2844' : '#e6e3f4')
          type(String(slot), x + 23, dy + 25, 22, 17, disc ? memberAccent : grey, 850, 'center')

          if (!disc) {
            type(en ? 'No record' : '未记录', x + 46, dy + 44, 194, 21, grey, 500)
            continue
          }
          count++
          const set = disc.visual?.entityId
            ? resolveDriveDiscSetName(disc.visual.entityId, disc.set, locale)
            : disc.set
          const main = en ? resolveDisplayStatLabel(disc.main, { locale }) : disc.main
          type(set, x + 43, dy + 25, 160, 20, ink, 750)
          type('+' + disc.level, x + 244, dy + 25, 42, 17, grey, 750, 'right')
          type(en ? compactStat(main) : main, x + 12, dy + 61, 158, 19, grey, 550)
          type(disc.mainValue, x + 244, dy + 61, 74, 20, memberAccent, 820, 'right')
        }
      }

      // Bottom Bangboo + 18-Disc Completeness Strip
      const boo = source.bangbooId
        ? resolveBangbooName(source.bangbooId, source.bangbooLabel ?? '', locale)
        : ''
      card(30, 1106, 1020, 132, 24)
      if (boo) portrait(companion.portrait, boo, 54, 1124, 96)
      type(en ? 'BANGBOO' : '出战邦布', boo ? 174 : 58, 1144, 440, 20, violet, 800)
      type(boo || (en ? 'Not recorded' : '未记录'), boo ? 174 : 58, 1188, 420, 30, ink, 850)
      if (boo && source.stars) {
        pill(source.stars + '★', 610, 1170, {
          height: 36,
          size: 20,
          weight: 850,
          padX: 14,
          maxWidth: 96,
          fill: accentSoft,
          border: accentBorder,
          color: violet,
        })
      }

      // 18-Disc completeness telemetry card with progress bar
      rect(734, 1130, 288, 84, 18, fog, dark ? '#343050' : '#dfdbf0', 1.25)
      type(en ? 'DISCS EQUIPPED' : '驱动盘完整度', 754, 1152, 160, 16, grey, 700)
      type(`${count} / 18`, 1002, 1152, 92, 22, violet, 850, 'right')
      progressBar(754, 1180, 248, 12, count / 18, violet)
    },
  }
}
