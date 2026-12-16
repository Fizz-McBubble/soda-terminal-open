import { sharePortraits, type PortraitState } from './sharePortrait'
import { squadCard } from './squadCard'
import type { AppLocale } from '../../i18n'
import { agentFacts, guideFacts, teamFacts, type ShareSource } from './shareFacts'
import {
  createSheet,
  resolveAgentSharePalette,
  type ShareCardTheme,
  type Sheet,
} from './sharePaint'

function formatSetBonusChip(set: { count: number; name: string }, en: boolean) {
  return en ? `${set.count}pc ${set.name}` : `${set.count}件 · ${set.name}`
}

function team(sheet: Sheet, info: ReturnType<typeof teamFacts>, en: boolean) {
  const {
    frame,
    card,
    portrait,
    rect,
    pill,
    divider,
    type,
    paragraph,
    ink,
    violet,
    grey,
    fog,
    accentSoft,
    accentBorder,
    dark,
  } = sheet
  const label = info.saved
    ? en
      ? 'Saved lineup'
      : '已存阵容'
    : en
      ? 'Suggested lineup'
      : '配队推荐'
  frame(
    label,
    '01   /   TEAM  FILE',
    en ? 'Reference build  ·  Fan-made ZZZ guide' : '成型参考   /   绝区零玩家配队笔记',
    { rightPill: info.grade || undefined },
  )

  info.members.forEach((member, i) => {
    const x = 30 + i * 346
    const memberPal = resolveAgentSharePalette(member.id, member.element)
    const memberAccent = dark ? memberPal.accentDark : memberPal.accent
    const memberBar = dark ? memberPal.accentDark : memberPal.accentBar
    const memberSoft = dark ? memberPal.accentSoftDark : memberPal.accentSoftLight
    const memberBorder = dark ? memberPal.accentBorderDark : memberPal.accentBorderLight

    card(x, 212, 328, 422, 24, { topAccent: memberBar })
    portrait(member.portrait, member.name, x + 81, 244, 166, member.element, member.id)

    // Position index badge (top-left)
    rect(x + 18, 232, 60, 38, 12, i === 0 ? memberAccent : dark ? '#2d2945' : '#1c192b')
    type('0' + (i + 1), x + 48, 252, 48, 23, '#ffffff', 850, 'center')

    // Specialty chip (top-right)
    if (member.specialtyLabel) {
      pill(member.specialtyLabel, x + 310, 235, {
        height: 32,
        size: 16,
        weight: 700,
        padX: 11,
        maxWidth: 112,
        fill: memberSoft,
        border: memberBorder,
        color: memberAccent,
        align: 'right',
      })
    }

    type(member.name, x + 164, 444, 294, 33, ink, 850, 'center')
    type(
      member.role || (en ? 'Squad member' : '队伍成员'),
      x + 164,
      484,
      296,
      22,
      memberAccent,
      750,
      'center',
    )

    // Investment & W-Engine detail box
    const focus = member.target
      ? (en ? 'Ref  ' : '参考  ') + member.target
      : (en ? 'Slot ' : '站位 ') + (i + 1)
    rect(x + 18, 514, 292, 102, 16, fog, dark ? '#343050' : '#e4e0f3', 1.25)
    type(focus, x + 164, 542, 268, 22, memberAccent, 800, 'center')
    divider(x + 34, 566, 260)
    type(
      member.gear || (en ? 'Flexible W-Engine' : '音擎按方案配置'),
      x + 164,
      592,
      268,
      20,
      member.gear ? ink : grey,
      member.gear ? 700 : 550,
      'center',
    )
  })

  // Bangboo strip
  card(30, 654, 1020, 140, 24)
  portrait(info.boo.portrait, info.boo.name, 54, 672, 104)
  type(en ? 'BANGBOO' : '出战邦布', 184, 694, 220, 20, violet, 800)
  type(info.boo.name, 184, 738, 360, 32, ink, 850)
  if (info.boo.detail) {
    pill(info.boo.detail, 558, 706, {
      height: 40,
      size: 19,
      weight: 700,
      padX: 16,
      maxWidth: 232,
      fill: fog,
      border: dark ? '#343050' : '#dfdbf0',
      color: grey,
    })
  }
  rect(808, 684, 214, 80, 18, accentSoft, accentBorder, 1.5)
  type(info.grade || label, 915, 725, 192, 26, violet, 850, 'center')

  // Rotation / Team Roles card with numbered timeline
  card(30, 814, 1020, 424, 24)
  rect(58, 842, 7, 30, 3.5, violet)
  const section = info.steps.length
    ? en
      ? 'How to play'
      : '打法要点'
    : en
      ? 'Team roles'
      : '站位与分工'
  type(section, 80, 858, 285, 32, ink, 900)
  if (info.condition) {
    type(info.condition, 1014, 858, 640, 20, grey, 600, 'right')
  }

  const steps = info.steps.length
    ? info.steps
    : info.members.map((member, i) => ({
        label: '0' + (i + 1),
        body: [member.name, member.role, member.gear].filter(Boolean).join(' · '),
      }))

  const rowSpan = 326 / steps.length
  // Vertical timeline spine connecting step badges
  if (steps.length > 1) {
    const firstCenter = 894 + rowSpan * 0.5
    const lastCenter = 894 + rowSpan * (steps.length - 0.5)
    rect(77, firstCenter, 3, lastCenter - firstCenter, 1.5, accentBorder)
  }

  steps.forEach(({ label: stepLabel, body }, i) => {
    const y = 894 + i * rowSpan
    const cy = y + rowSpan / 2
    divider(58, y, 964)
    // Timeline node dot
    rect(70, cy - 8, 16, 16, 8, i === 0 ? violet : accentSoft, violet, 2.5)
    // Step pill
    rect(
      100,
      cy - 22,
      146,
      44,
      12,
      i === 0 ? accentSoft : fog,
      i === 0 ? accentBorder : undefined,
      1.5,
    )
    type(stepLabel, 173, cy, 134, 21, violet, 850, 'center')
    paragraph(body, 266, cy, 742, Math.min(6, Math.floor((rowSpan - 12) / 30)))
  })
}

function guideCard(
  sheet: Sheet,
  info: ReturnType<typeof agentFacts>,
  guide: ReturnType<typeof guideFacts>,
  en: boolean,
) {
  const {
    frame,
    card,
    portrait,
    rect,
    pill,
    type,
    ink,
    violet,
    fog,
    grey,
    accentSoft,
    accentBorder,
    dark,
    paragraph,
  } = sheet
  const identityBadge = [info.attributeLabel, info.specialtyLabel].filter(Boolean).join(' · ')
  frame(
    info.name,
    '02   /   AGENT  FILE',
    en ? 'ZZZ   /   Build guide' : '绝区零   /   代理人养成建议',
    {
      badges: [identityBadge, info.stage].filter(Boolean),
    },
  )

  const panel = (y: number, height: number, title: string) => {
    card(30, y, 1020, height, 24)
    rect(58, y + 26, 7, 30, 3.5, violet)
    type(title, 80, y + 42, 600, 31, ink, 850)
  }
  const empty = en ? 'No recommendation yet' : '暂无推荐'

  // Top Hero Card: Portrait + Skill Targets
  card(30, 212, 1020, 244, 24, {
    topAccent: dark ? sheet.palette.accentDark : sheet.palette.accentBar,
  })
  portrait(info.portrait, info.name, 56, 246, 176, info.element, info.id)
  type(en ? 'Skill targets' : '推荐技能等级', 262, 258, 420, 30, ink, 850)
  if (info.stage) {
    pill(info.stage, 1018, 240, {
      height: 34,
      size: 19,
      weight: 750,
      padX: 14,
      maxWidth: 320,
      align: 'right',
    })
  }
  const skills = guide.priorities.slice(0, 6)
  skills.forEach(({ key, value, featured }, i) => {
    const x = 262 + i * 127
    rect(
      x,
      298,
      116,
      126,
      16,
      featured ? accentSoft : fog,
      featured ? accentBorder : dark ? '#322e4d' : '#e3e0f2',
      featured ? 2 : 1.25,
    )
    if (featured) {
      rect(x + 28, 306, 60, 4, 2, violet)
    }
    type(key, x + 58, 336, 104, 21, featured ? ink : grey, featured ? 700 : 600, 'center')
    type(value, x + 58, 388, 104, 34, featured ? violet : ink, 850, 'center')
  })
  if (!skills.length) type(empty, 262, 355, 700, 26, grey)

  // W-Engines Panel
  panel(476, 190, en ? 'W-Engines' : '音擎选择')
  guide.recommended.slice(0, 3).forEach((name, i) => {
    const x = 58 + i * 326
    const isTop = i === 0
    rect(
      x,
      550,
      310,
      90,
      16,
      isTop ? accentSoft : fog,
      isTop ? accentBorder : dark ? '#322e4d' : '#e3e0f2',
      isTop ? 2 : 1.25,
    )
    if (isTop) {
      rect(x + 12, 566, 5, 58, 2.5, violet)
    }
    const roleLabel = guide.options.find((r) => r.value === name)?.key || '0' + (i + 1)
    type(roleLabel, x + (isTop ? 28 : 16), 576, 268, 19, isTop ? violet : grey, 700)
    type(name, x + (isTop ? 28 : 16), 614, 268, 25, isTop ? violet : ink, 850)
  })
  if (!guide.recommended.length) type(empty, 58, 595, 860, 26, grey)

  // Drive Discs Panel
  panel(686, 340, en ? 'Drive Discs' : '驱动盘搭配')
  if (guide.primary) {
    pill(guide.primary, 1018, 708, {
      height: 40,
      size: 21,
      weight: 850,
      padX: 18,
      maxWidth: 520,
      align: 'right',
    })
  } else {
    type(empty, 1018, 728, 420, 24, grey, 600, 'right')
  }
  const secondary = guide.pairs.join('  /  ') || guide.condition
  if (secondary) {
    type(secondary, 58, 784, 956, 23, grey, 600)
  }
  guide.mains.slice(0, 3).forEach(({ key, value }, i) => {
    const x = 58 + i * 326
    rect(x, 822, 310, 178, 16, fog, dark ? '#322e4d' : '#e3e0f2', 1.25)
    rect(x + 16, 840, 34, 34, 10, accentSoft, accentBorder, 1.5)
    type(String(i + 4), x + 33, 858, 26, 20, violet, 850, 'center')
    type(key, x + 62, 858, 232, 23, violet, 800)
    paragraph(value, x + 18, 932, 274, 3)
  })
  if (!guide.mains.length) type(empty, 58, 912, 856, 26, grey)

  // Stat Targets Panel
  panel(1046, 192, en ? 'Stat targets' : '培养目标')
  if (guide.targetScope) {
    pill(guide.targetScope, 1018, 1070, {
      height: 34,
      size: 18,
      weight: 700,
      padX: 14,
      maxWidth: 440,
      fill: fog,
      border: dark ? '#343050' : '#dfdbf0',
      color: grey,
      align: 'right',
    })
  }
  const targets = guide.targets.slice(0, 4)
  if (targets.length) {
    const gap = 14
    const tileW = (964 - gap * (targets.length - 1)) / targets.length
    targets.forEach(({ key, value }, i) => {
      const x = 58 + i * (tileW + gap)
      rect(x, 1120, tileW, 92, 16, fog, dark ? '#322e4d' : '#e3e0f2', 1.25)
      type(key, x + 18, 1148, tileW - 34, 20, grey, 600)
      type(value, x + 18, 1186, tileW - 34, 28, violet, 850)
    })
  } else {
    type(empty, 58, 1168, 900, 26, grey)
  }
}

function agentCard(sheet: Sheet, info: ReturnType<typeof agentFacts>, en: boolean) {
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
        maxWidth: 320,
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

function snapshot(root: Element, source: ShareSource, locale: AppLocale, guide: boolean) {
  if (source.kind === 'squad') return squadCard(root, source, locale)
  if (source.kind === 'team') {
    const info = teamFacts(root, source.team, locale)
    return {
      agentId: info.members[0]?.id,
      element: info.members[0]?.element,
      portraits: [info.boo, ...info.members],
      draw: (sheet: Sheet) => team(sheet, info, locale === 'en'),
    }
  }
  const info = agentFacts(root, source, locale)
  const direction = guide && source.kind === 'agent' ? guideFacts(root, locale) : null
  return {
    agentId: info.id,
    element: info.element,
    portraits: [info],
    draw: (sheet: Sheet) => {
      if (direction) guideCard(sheet, info, direction, locale === 'en')
      else agentCard(sheet, info, locale === 'en')
    },
  }
}

export async function renderShareCard(
  root: Element,
  source: ShareSource,
  locale: AppLocale,
  guide: boolean,
  signal: AbortSignal,
  publish: (blob: Blob, state: PortraitState) => void,
  theme: ShareCardTheme = 'light',
) {
  const { portraits, draw, element, agentId } = snapshot(root, source, locale, guide)
  await sharePortraits(portraits, signal, async (state) => {
    const sheet = createSheet(theme, element, agentId)
    draw(sheet)
    const blob = await new Promise<Blob>((resolve, reject) =>
      sheet.canvas.toBlob((file) => {
        if (file) resolve(file)
        else reject(new Error('PNG'))
      }, 'image/png'),
    )
    if (!signal.aborted) publish(blob, state)
  })
}
