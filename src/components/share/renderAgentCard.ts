import { agentFacts } from './shareFacts'
import { type Sheet } from './sharePaint'
function formatSetBonusChip(set: { count: number; name: string }, en: boolean) {
  return en ? `${set.count}pc ${set.name}` : `${set.count}件 · ${set.name}`
}
export function agentCard(sheet: Sheet, info: ReturnType<typeof agentFacts>, en: boolean) {
  const {
    frame,
    card,
    portrait,
    rect,
    pill,
    type,
    ink,
    violet,
    grey,
    fog,
    accentSoft,
    accentBorder,
    gold,
    goldSoft,
    goldBorder,
    dark,
  } = sheet
  const identityBadge = [info.attributeLabel, info.specialtyLabel].filter(Boolean).join(' · ')
  frame(
    info.name,
    '03   /   LOADOUT',
    en ? 'ZZZ  ·  ' + info.title : '绝区零   /   ' + info.title,
    {
      badges: [identityBadge, info.title].filter(Boolean),
    },
  )

  // Top Hero Summary Card
  card(30, 212, 1020, 286, 24, {
    topAccent: dark ? sheet.palette.accentDark : sheet.palette.accentBar,
  })
  const avatar = info.portrait
  const start = avatar ? 236 : 58
  if (avatar) portrait(avatar, info.name, 54, 258, 156, info.element, info.id)

  const caption = info.contribution
    ? en
      ? 'Disc stats only'
      : '仅六盘贡献'
    : info.panelTitle || (en ? 'Static stats' : '静态面板')
  const engineLine = [info.engine, info.engineInfo].filter(Boolean).join(' · ') || caption

  // W-Engine & Stage Header Line
  type(engineLine, start, 258, info.stage ? 520 : 1018 - start, 25, ink, 800)
  if (info.stage) {
    pill(info.stage, 1018, 240, {
      height: 34,
      size: 19,
      weight: 750,
      padX: 14,
      maxWidth: 270,
      align: 'right',
    })
  }

  // 6 Structured Stat Tiles (3 x 2 grid)
  const tileGapX = 14
  const tileGapY = 12
  const tileW = (1022 - start - tileGapX * 2) / 3
  const tileH = 78
  info.stats.forEach(({ key, value }, i) => {
    const x = start + (i % 3) * (tileW + tileGapX)
    const y = 304 + Math.floor(i / 3) * (tileH + tileGapY)
    rect(x, y, tileW, tileH, 14, fog, dark ? '#322e4d' : '#e3e0f2', 1.25)
    type(key, x + 16, y + 24, tileW - 30, 19, grey, 600)
    type(value, x + 16, y + 54, tileW - 30, 28, ink, 850)
  })
  if (!info.stats.length) {
    type(en ? 'No comparable panel' : '暂无可用面板', start, 388, 670, 26, grey, 550)
  }

  // Drive Discs Header + Active 4pc/2pc Set Bonus Pills!
  rect(38, 524, 7, 28, 3.5, violet)
  type(en ? 'Drive Discs' : '驱动盘', 56, 538, 220, 32, ink, 850)
  if (info.activeSets.length) {
    let pillRight = 1044
    for (const set of [...info.activeSets].slice(0, 3).reverse()) {
      const isFour = set.count >= 4
      const usedW = pill(formatSetBonusChip(set, en), pillRight, 520, {
        height: 36,
        size: 18,
        weight: isFour ? 800 : 700,
        padX: 14,
        maxWidth: info.activeSets.length === 3 ? 246 : 320,
        fill: isFour ? accentSoft : fog,
        border: isFour ? accentBorder : dark ? '#343050' : '#dfdbf0',
        color: isFour ? violet : ink,
        align: 'right',
      })
      pillRight -= usedW + 10
    }
  } else {
    type(caption, 1040, 539, 460, 22, violet, 700, 'right')
  }

  // 6 Drive Disc Cards (2 x 3 grid) with Substat Upgrade Roll Badges (+1/+2/+3)
  info.rows.forEach((disc, i) => {
    const x = 30 + (i % 2) * 518
    const y = 576 + Math.floor(i / 2) * 224
    card(x, y, 502, 210, 22)

    // Slot index medallion
    rect(x + 16, y + 14, 52, 38, 12, i < 3 ? (dark ? '#2d2945' : '#1c192b') : violet)
    type('0' + (i + 1), x + 42, y + 34, 44, 22, '#ffffff', 850, 'center')

    if (!disc) {
      type(en ? 'No record' : '未录入', x + 84, y + 34, 340, 25, grey, 550)
      return
    }

    type(disc.name, x + 80, y + 34, 326, 25, ink, 820)
    pill('+' + disc.level, x + 486, y + 17, {
      height: 32,
      size: 19,
      weight: 850,
      padX: 12,
      maxWidth: 74,
      align: 'right',
    })

    // Main Stat highlight bar
    rect(x + 16, y + 62, 470, 50, 12, accentSoft, accentBorder, 1.25)
    rect(x + 24, y + 74, 4, 26, 2, violet)
    type(disc.main, x + 38, y + 88, 286, 22, violet, 750)
    type(disc.value, x + 472, y + 88, 144, 25, violet, 850, 'right')

    // 4 Substat Rows with +1 / +2 / +3 roll-hit pills
    disc.subs.forEach((stat, n) => {
      const left = x + 18 + (n % 2) * 238
      const line = y + 138 + Math.floor(n / 2) * 40
      const hits = stat.hits ?? 0
      const isGodRoll = hits >= 3
      const isStrongRoll = hits === 2

      if (hits > 0) {
        rect(
          left,
          line - 12,
          36,
          24,
          7,
          isGodRoll ? goldSoft : isStrongRoll ? accentSoft : fog,
          isGodRoll ? goldBorder : isStrongRoll ? accentBorder : dark ? '#343050' : '#dfdbf0',
          1.25,
        )
        type(
          '+' + hits,
          left + 18,
          line + 0.5,
          30,
          15,
          isGodRoll ? gold : isStrongRoll ? violet : grey,
          850,
          'center',
        )
      }
      const nameX = hits > 0 ? left + 42 : left + 4
      const nameMaxW = hits > 0 ? 104 : 142
      type(stat.name, nameX, line, nameMaxW, 19, hits >= 2 ? ink : grey, hits >= 2 ? 700 : 600)
      type(
        stat.value,
        left + 224,
        line,
        82,
        21,
        isGodRoll ? gold : isStrongRoll ? violet : ink,
        hits >= 2 ? 850 : 750,
        'right',
      )
    })
  })
}
