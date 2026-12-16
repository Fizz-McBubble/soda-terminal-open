import { sharePortraits, type PortraitState } from './sharePortrait'
import { squadCard } from './squadCard'
import type { AppLocale } from '../../i18n'
import { agentFacts, guideFacts, teamFacts, type ShareSource } from './shareFacts'
import { createSheet, type Sheet } from './sharePaint'

function team(sheet: Sheet, info: ReturnType<typeof teamFacts>, en: boolean) {
  const { frame, portrait, rect, type, paragraph, ink, violet, grey, white, fog } = sheet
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
  )
  info.members.forEach((member, i) => {
    const x = 30 + i * 346
    rect(x, 214, 328, 416, 25, white, '#dedbea')
    portrait(member.portrait, member.name, x + 73, 242, 182)
    rect(x + 17, 233, 67, 43, 13, i === 0 ? violet : ink)
    type('0' + (i + 1), x + 50, 256, 56, 27, white, 850, 'center')
    type(member.name, x + 164, 465, 296, 35, ink, 850, 'center')
    type(member.role, x + 164, 513, 308, 25, violet, 750, 'center')
    const focus = member.target
      ? (en ? 'Target  ' : '参考  ') + member.target
      : (en ? 'Position ' : '站位 ') + (i + 1)
    rect(x + 18, 543, 292, 55, 15, fog)
    type(focus, x + 164, 571, 268, 25, violet, 800, 'center')
  })
  rect(30, 652, 1020, 146, 26, white, '#dedbea')
  portrait(info.boo.portrait, info.boo.name, 55, 672, 106)
  type(en ? 'BANGBOO' : '出战邦布', 186, 692, 200, 22, violet, 800)
  type(info.boo.name, 186, 745, 324, 34, ink, 850)
  type(info.boo.detail, 528, 745, 246, 23, grey, 650)
  rect(796, 682, 223, 84, 18, '#eae6ff')
  type(info.grade || label, 907, 726, 202, 27, violet, 850, 'center')
  rect(30, 818, 1020, 419, 26, white, '#dedbea')
  const section = info.steps.length
    ? en
      ? 'How to play'
      : '打法要点'
    : en
      ? 'Team roles'
      : '站位与分工'
  type(section, 61, 866, 285, 34, ink, 900)
  const gear = info.members.flatMap((m) => (m.gear ? [m.gear] : []))
  const focus = gear.length === 3 ? gear.join('  /  ') : info.condition
  if (focus) type(focus, 1011, 867, 678, 22, grey, 550, 'right')
  const steps = info.steps.length
    ? info.steps
    : info.members.map((member, i) => ({
        label: '0' + (i + 1),
        body: [member.name, member.role, member.gear].filter(Boolean).join(' · '),
      }))
  steps.forEach(({ label, body }, i) => {
    const y = 896 + i * (326 / steps.length),
      height = 326 / steps.length
    rect(58, y, 965, 2, 1, '#eae6f7')
    rect(60, y + height / 2 - 24, 158, 47, 12, fog)
    type(label, 139, y + height / 2, 148, 24, violet, 850, 'center')
    paragraph(body, 240, y + height / 2, 764, Math.min(6, Math.floor((height - 10) / 30)))
  })
}
function guideCard(
  sheet: Sheet,
  info: ReturnType<typeof agentFacts>,
  guide: ReturnType<typeof guideFacts>,
  en: boolean,
) {
  const { frame, portrait, rect, type, ink, violet, white, fog, grey, paragraph } = sheet
  frame(
    info.name,
    '02   /   AGENT  FILE',
    en ? 'ZZZ   /   Build guide' : '绝区零   /   代理人养成建议',
  )
  const panel = (y: number, height: number, title: string) => {
    rect(30, y, 1020, height, 26, white, '#dedbea')
    rect(60, y + 29, 8, 32, 4, violet)
    type(title, 86, y + 46, 660, 34, ink, 850)
  }
  const empty = en ? 'No recommendation yet' : '暂无推荐'
  rect(30, 213, 1020, 244, 26, white, '#dedbea')
  portrait(info.portrait, info.name, 55, 245, 176)
  type(en ? 'Skill targets' : '推荐技能等级', 264, 260, 440, 32, ink, 850)
  if (info.stage) type(info.stage, 1016, 261, 386, 24, violet, 750, 'right')
  const skills = guide.priorities.slice(0, 6)
  skills.forEach(({ key, value }, i) => {
    const x = 264 + i * 127
    rect(x, 301, 116, 119, 16, fog)
    type(key, x + 58, 335, 108, 23, grey, 600, 'center')
    type(value, x + 58, 387, 110, 35, violet, 850, 'center')
  })
  if (!skills.length) type(empty, 264, 355, 700, 27, grey)
  panel(477, 189, en ? 'W-Engines' : '音擎选择')
  guide.recommended.slice(0, 3).forEach((name, i) => {
    const x = 60 + i * 324
    rect(x, 557, 310, 82, 16, i === 0 ? '#eae6ff' : fog)
    type(
      guide.options.find((r) => r.value === name)?.key || '0' + (i + 1),
      x + 16,
      580,
      280,
      20,
      grey,
      600,
    )
    type(name, x + 16, 615, 278, 26, i === 0 ? violet : ink, 800)
  })
  if (!guide.recommended.length) type(empty, 60, 595, 860, 27, grey)
  panel(686, 338, en ? 'Drive Discs' : '驱动盘搭配')
  type(guide.primary || empty, 1018, 732, 550, 29, violet, 850, 'right')
  const secondary = guide.pairs.join('   /   ') || guide.condition
  if (secondary) type(secondary, 60, 792, 946, 26, grey, 600)
  guide.mains.slice(0, 3).forEach(({ key, value }, i) => {
    const x = 60 + i * 324
    rect(x, 830, 310, 166, 16, fog)
    type(key, x + 18, 864, 269, 26, violet, 850)
    paragraph(value, x + 18, 932, 274, 3)
  })
  if (!guide.mains.length) type(empty, 60, 912, 856, 27, grey)
  panel(1044, 193, en ? 'Stat targets' : '培养目标')
  type(guide.targetScope, 1018, 1090, 478, 24, grey, 600, 'right')
  const targets = guide.targets.slice(0, 4)
  targets.forEach(({ key, value }, i) => {
    const step = 962 / targets.length,
      x = 64 + step * i
    type(key, x, 1148, step - 10, 24, grey, 600)
    type(value, x, 1190, step - 10, 31, violet, 850)
  })
  if (!targets.length) type(empty, 60, 1169, 900, 27, grey)
}
function agentCard(sheet: Sheet, info: ReturnType<typeof agentFacts>, en: boolean) {
  const { frame, portrait, rect, type, ink, violet, grey, white, fog } = sheet
  frame(info.name, '03   /   LOADOUT', en ? 'ZZZ  ·  ' + info.title : '绝区零   /   ' + info.title)
  rect(30, 213, 1020, 280, 26, white, '#dedbea')
  const avatar = info.portrait
  const start = avatar ? 231 : 60
  if (avatar) portrait(avatar, info.name, 55, 258, 150)
  type(info.title, start, 252, 346, 29, violet, 850)
  if (info.stage) type(info.stage, 1016, 252, 529, 27, ink, 700, 'right')
  const caption = info.contribution
    ? en
      ? 'Disc stats only'
      : '仅六盘贡献'
    : info.panelTitle || (en ? 'Static stats' : '静态面板')
  type(
    [info.engine, info.engineInfo].filter(Boolean).join('   ·   ') || caption,
    start,
    300,
    1016 - start,
    27,
    ink,
    700,
  )
  const col = (1024 - start) / 3
  info.stats.forEach(({ key, value }, i) => {
    const x = start + (i % 3) * col,
      y = 327 + Math.floor(i / 3) * 74
    type(key, x, y + 14, col - 15, 21, grey, 550)
    type(value, x, y + 48, col - 15, 31, ink, 850)
  })
  if (!info.stats.length)
    type(en ? 'No comparable panel' : '暂无可用面板', start, 395, 670, 27, grey, 550)
  type(en ? 'Drive Discs' : '驱动盘', 40, 539, 517, 35, ink, 850)
  type(caption, 1030, 541, 461, 24, violet, 700, 'right')
  info.rows.forEach((disc, i) => {
    const x = 30 + (i % 2) * 517,
      y = 579 + Math.floor(i / 2) * 222
    rect(x, y, 503, 209, 22, white, '#dad6ec')
    rect(x + 17, y + 14, 56, 41, 13, i % 2 === 0 ? ink : violet)
    type('0' + (i + 1), x + 45, y + 36, 49, 24, white, 850, 'center')
    if (!disc) {
      type(en ? 'No record' : '未录入', x + 94, y + 39, 340, 27, grey)
      return
    }
    type(disc.name, x + 85, y + 36, 317, 27, ink, 820)
    type('+' + disc.level, x + 480, y + 36, 65, 24, violet, 850, 'right')
    rect(x + 16, y + 64, 471, 54, 12, fog)
    type(disc.main, x + 27, y + 92, 294, 24, violet, 750)
    type(disc.value, x + 470, y + 92, 143, 27, violet, 850, 'right')
    disc.subs.forEach((stat, n) => {
      const left = x + 23 + (n % 2) * 234,
        line = y + 143 + Math.floor(n / 2) * 38
      type(stat.name, left, line, 138, 21, grey, 600)
      type(stat.value, left + 215, line, 83, 22, ink, 820, 'right')
    })
  })
}
function snapshot(root: Element, source: ShareSource, locale: AppLocale, guide: boolean) {
  if (source.kind === 'squad') return squadCard(root, source, locale)
  if (source.kind === 'team') {
    const info = teamFacts(root, source.team, locale)
    return {
      portraits: [info.boo, ...info.members],
      draw: (sheet: Sheet) => team(sheet, info, locale === 'en'),
    }
  }
  const info = agentFacts(root, source, locale)
  const direction = guide && source.kind === 'agent' ? guideFacts(root, locale) : null
  return {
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
) {
  const { portraits, draw } = snapshot(root, source, locale, guide)
  await sharePortraits(portraits, signal, async (state) => {
    const sheet = createSheet()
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
