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

// Sorted IDs identify a complete trio independent of the display or formation order.
type TeamOperationInput = Pick<ReviewedTeamOperationDirection, 'memberIds' | 'descriptions'> & {
  sources: readonly { label: string; url: string }[]
}

const entries: readonly TeamOperationInput[] = [
  {
    memberIds: ['agent-koleda', 'agent-robin', 'agent-sunbringer'],
    descriptions: [
      '知更鸟留在后台，让珂蕾妲先打失衡。珂蕾妲能量足够时，在普攻第二或第四段后点按「沸腾熔炉」可以直接引爆，再让挽昼接失衡连携。',
      '珂蕾妲解锁强化后的额外能力后，挽昼的锋御身份可触发该能力。',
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
      '丽娜有能量时用「笨蛋消失魔法」派出两个人偶，再换挽昼利用穿透率增益输出。留意人偶位置，两只都回来后再派出。',
      '这队由知更鸟和丽娜双辅助。遇到能招架的攻击时，让挽昼接招架支援和支援突击来积累失衡。',
    ],
    sources: [sunbringerGuide, releasedSkill(1211, '丽娜 · 笨蛋消失魔法与迷你毁灭拍档')],
  },
  {
    memberIds: ['agent-robin', 'agent-sunbringer', 'agent-trigger'],
    descriptions: [
      '长按扳机普攻进入狙击姿态，射击命中积攒「绝意」后换挽昼。挽昼普攻或特殊技命中时，后台的扳机会消耗「绝意」发动「协奏狙杀」。',
      '扳机的额外能力要求队友为强攻或电属性，这组成员只使用她的后台追加攻击和失衡能力。',
    ],
    sources: [sunbringerGuide, releasedSkill(1361, '扳机 · 无音狙杀与协奏狙杀')],
  },
  {
    memberIds: ['agent-robin', 'agent-roxy', 'agent-sunbringer'],
    descriptions: [
      '知更鸟开「万籁与我同歌」后换人进入幕后协奏。洛克茜长按「小心风寒」接「敬请安息」。',
      '场上的风眼与洛克茜的风能合计至少 3 个时，「敬请安息」会自动接「恕不远送」。敌人失衡后换挽昼集中输出。',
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
