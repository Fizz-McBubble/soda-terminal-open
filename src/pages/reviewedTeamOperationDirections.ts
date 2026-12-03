const gameVersion = '3.4'

export type ReviewedTeamOperationDirection = {
  gameVersion: string
  memberIds: readonly [string, string, string]
  descriptions: readonly string[]
  sources: readonly { label: string; url: string; gameVersion: string }[]
}

function releasedSkill(characterId: number, label: string) {
  return { label, url: `https://static.nanoka.cc/zzz/3.4/zh/character/${characterId}.json` }
}

const sunbringerGuide = {
  label: '米游社 · 挽昼配队攻略',
  url: 'https://www.miyoushe.com/sr/article/79904588',
}
const stunPartnerGuide = {
  label: '指玩 · 挽昼击破位选择',
  url: 'https://www.zw148.com/news/7949.html',
}
const robinOpening = '知更鸟用「万籁与我同歌」，接快速支援转入幕后协奏。'
const sunbringerBurst =
  '挽昼有 120 愿火且手上没有链齿、旗令和愿核时，可长按普攻打「执旌·聚锋」。一段终结花 3,000 喧响，把已有的旗令转成愿核。若一段命中失衡敌人时手上没有旗令，下一次获得旗令时再转成愿核。有愿核即可放二段。'

// Sorted IDs identify a complete trio independent of the display or formation order.
type TeamOperationInput = Pick<ReviewedTeamOperationDirection, 'memberIds' | 'descriptions'> & {
  sources: readonly { label: string; url: string }[]
}

const entries: readonly TeamOperationInput[] = [
  {
    memberIds: ['agent-koleda', 'agent-robin', 'agent-sunbringer'],
    descriptions: [
      `${robinOpening}让珂蕾妲接战。她有能量时，普攻第二或第四段后接强化特殊技「沸腾熔炉」直接引爆。`,
      '珂蕾妲解锁强化后的额外能力后，挽昼的锋御身份可触发该能力。',
      '失衡前让挽昼攒愿火，珂蕾妲打出失衡后再让挽昼接连携。',
      sunbringerBurst,
    ],
    sources: [
      { label: '米游社 · 挽昼与珂蕾妲配队', url: 'https://www.miyoushe.com/wd/article/79814434' },
      stunPartnerGuide,
      releasedSkill(1101, '珂蕾妲 · 沸腾熔炉'),
    ],
  },
  {
    memberIds: ['agent-rina', 'agent-robin', 'agent-sunbringer'],
    descriptions: [
      `${robinOpening}丽娜有能量时开「笨蛋消失魔法」派出人偶，再切挽昼吃穿透率增益。`,
      '挽昼主要靠招架支援接支援突击积累失衡。等敌人快失衡时，用丽娜补人偶，把穿透增益留给挽昼的爆发。',
      sunbringerBurst,
    ],
    sources: [
      sunbringerGuide,
      { label: '米游社 · 挽昼与丽娜双辅助', url: 'https://www.miyoushe.com/dby/article/79908356' },
      releasedSkill(1211, '丽娜 · 笨蛋消失魔法与迷你毁灭拍档'),
    ],
  },
  {
    memberIds: ['agent-robin', 'agent-sunbringer', 'agent-trigger'],
    descriptions: [
      `${robinOpening}长按扳机普攻进入狙击姿态，射击命中攒「绝意」后切挽昼。`,
      '让挽昼普攻或特殊技命中，触发后台「协奏狙杀」积累失衡。扳机的「绝意」见底时再短暂回场补充。这队的扳机额外能力不会激活。',
      '敌人快失衡时，挽昼留住愿火和终结资源，等扳机的追加攻击或挽昼的招架推入失衡后接爆发。',
      sunbringerBurst,
    ],
    sources: [sunbringerGuide, releasedSkill(1361, '扳机 · 无音狙杀与协奏狙杀')],
  },
  {
    memberIds: ['agent-robin', 'agent-roxy', 'agent-sunbringer'],
    descriptions: [
      `${robinOpening}洛克茜有能量时长按「小心风寒」进入自旋，退出自旋时自动接「敬请安息」。`,
      '风眼与风能合计至少 3 个时，「敬请安息」会接「恕不远送」。洛克茜随后退场交给挽昼攒愿火，留意能量再回场。',
      '挽昼能启用洛克茜的失衡易伤与延长效果。洛克茜打出失衡后，把延长出的窗口留给挽昼爆发。',
      sunbringerBurst,
    ],
    sources: [
      {
        label: 'UU TOP · 挽昼、知更鸟、洛克茜',
        url: 'https://uu-top.com/zh-hant/blog/zzz-robin-build-guide',
      },
      {
        label: 'Enjoygm · 知更鸟队伍循环',
        url: 'https://www.enjoygm.com/zh-TW/blog/zenless-zone-zero/zzz-robin-best-teams',
      },
      releasedSkill(1621, '洛克茜 · 小心风寒、敬请安息与恕不远送'),
    ],
  },
  {
    memberIds: ['agent-ju-fufu', 'agent-robin', 'agent-sunbringer'],
    descriptions: [
      '橘福福用「恶虎七式改·下山猛虎」攒 80 点威风，再换挽昼站场。让知更鸟留在后台维持护盾。',
      '橘福福在后台且威风达到 100 点时，「虎威」命中可触发「虎釜震煞」。在随之开启的「虎啸」期间使用挽昼的连携和终结技。',
    ],
    sources: [stunPartnerGuide, releasedSkill(1391, '橘福福 · 下山猛虎、虎釜震煞与虎啸')],
  },
]

export const reviewedTeamOperationDirections: readonly ReviewedTeamOperationDirection[] =
  entries.map((entry) => ({
    ...entry,
    gameVersion,
    sources: entry.sources.map((source) => ({ ...source, gameVersion })),
  }))

export function getReviewedTeamOperationDirection(
  memberIds: readonly string[],
  version: string = gameVersion,
): ReviewedTeamOperationDirection | undefined {
  if (version !== gameVersion || memberIds.length !== 3) return undefined
  const sorted = [...memberIds].sort()
  return reviewedTeamOperationDirections.find((entry) =>
    entry.memberIds.every((id, index) => id === sorted[index]),
  )
}
