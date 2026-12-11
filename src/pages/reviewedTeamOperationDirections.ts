import type { AppLocale } from '../i18n/locale'
import { localizedTeamGuideText } from './reviewedTeamGuideEnglish'

const gameVersion = '3.4'

export type ReviewedTeamOperationDirection = {
  gameVersion: string
  memberIds: readonly [string, string, string]
  playId: string
  workbenchSummary: string
  workbenchCaution?: string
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
type TeamOperationInput = Pick<
  ReviewedTeamOperationDirection,
  'memberIds' | 'playId' | 'workbenchSummary' | 'workbenchCaution' | 'descriptions'
> & {
  sources: readonly { label: string; url: string }[]
}

const entries: readonly TeamOperationInput[] = [
  {
    memberIds: ['agent-lycaon', 'agent-miyabi', 'agent-soukaku'],
    playId: 'sha256:c1830a2e6d6f4b1cc29ff4f4ec006b5bda747690003ebdb2becea4b4c5081067',
    workbenchSummary: '莱卡恩推进失衡，苍角把攻击加成交给星见雅，星见雅在失衡时集中输出。',
    descriptions: [
      '星见雅先施加烈霜。莱卡恩蓄力普攻推进失衡，苍角用展旗把攻击力加成交给星见雅。',
      '失衡前分别控好普通冰和烈霜积蓄。用莱卡恩或苍角触发冰异常结算紊乱，再切星见雅攒满六点落霜，把满蓄普攻和终结技留给失衡窗口。',
    ],
    sources: [
      { label: 'Prydwen · 星见雅冻队', url: 'https://www.prydwen.gg/zenless/characters/miyabi' },
      {
        label: 'Prydwen · 莱卡恩的冰队打法',
        url: 'https://www.prydwen.gg/zenless/characters/lycaon',
      },
    ],
  },
  {
    memberIds: ['agent-orphie-magus', 'agent-soldier-0-anby', 'agent-trigger'],
    playId: 'sha256:dedea02f0fa12f4bdfae311a7f4f394999eaa1d1fe90cf97839c9875b433ab8a',
    workbenchSummary: '扳机补失衡，零号·安比在失衡时打追击，奥菲丝终结后快支切回安比。',
    descriptions: [
      '扳机先攒「绝意」，零号·安比贴身积累标记并推进失衡。失衡后接扳机连携，触发山大王四件套增益。',
      '零号·安比至少有 60 点能量时，先用消耗标记的特殊技打满一组追击，再接终结。奥菲丝终结后用快速支援切回零号·安比，以强化特殊技续上追击。',
    ],
    sources: [
      {
        label: 'Prydwen · 零号·安比、扳机、奥菲丝出招',
        url: 'https://www.prydwen.gg/zenless/characters/anby-demara-soldier-0',
      },
    ],
  },
  {
    memberIds: ['agent-koleda', 'agent-robin', 'agent-sunbringer'],
    playId: 'sha256:cc2e0c79bf8f49f0fdfc46e7b236cfddf2f22efff18f163ce564174c3eab621e',
    workbenchSummary: '知更鸟留后台支援，珂蕾妲打失衡，挽昼接连携爆发。',
    workbenchCaution: '珂蕾妲解锁强化后的额外能力后，挽昼可以触发它。',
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
    playId: 'sha256:a51d000c926b7685b3509a9dc9e2d4b01e1281013c9fb1fb71dfd0e0ba4a494c',
    workbenchSummary: '知更鸟留后台支援，丽娜提供穿透率，挽昼靠招架推进失衡并接爆发。',
    workbenchCaution: '敌人快失衡时用丽娜补人偶，让穿透增益覆盖挽昼的爆发。',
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
    playId: 'sha256:0eb85f8783f1f4de3cfb5cfb0f9da1619b078b1569d7f4fb16f17be149ce98b8',
    workbenchSummary: '扳机攒「绝意」后在后台补失衡，知更鸟留后台支援，挽昼在失衡时爆发。',
    workbenchCaution: '这队无法激活扳机的额外能力。',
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
    playId: 'sha256:e47065ec83ff7eb1dfed16e2bb4708870c144290ac504e302e57a2770bf5a5e9',
    workbenchSummary: '洛克茜推进失衡并延长输出窗口，知更鸟留后台支援，挽昼接爆发。',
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
    playId: 'sha256:31b42b016842986bf879e6009ef9d5d4f177d046bb3ed3b806ff853d38e38257',
    workbenchSummary:
      '橘福福攒威风后交给挽昼站场，知更鸟维持护盾，挽昼在「虎啸」期间打连携和终结技。',
    descriptions: [
      '橘福福用「恶虎七式改·下山猛虎」攒 80 点威风，再换挽昼站场。让知更鸟留在后台维持护盾。',
      '橘福福在后台且威风达到 100 点时，「虎威」命中可触发「虎釜震煞」。在随之开启的「虎啸」期间使用挽昼的连携和终结技。',
    ],
    sources: [stunPartnerGuide, releasedSkill(1391, '橘福福 · 下山猛虎、虎釜震煞与虎啸')],
  },
  {
    memberIds: ['agent-dialyn', 'agent-severian', 'agent-yuzuha'],
    playId: 'sha256:f902e68350c94e3a2867e42e89ba0d25c6ada044bf8fbfd9cb8e71028eae8ac9',
    workbenchSummary: '柚叶提供全队增益，琉音用升级连携开窗口，让赛维里安接终结技。',
    descriptions: [
      '柚叶用强化特殊技或终结技命中敌人，可为全队施加持续 40 秒的「狸之愿」。本队能获得攻击力和增伤。',
      '琉音有 90 点好评并打开连携窗口时，可用升级连携让赛维里安接终结技。赛维里安手上有 100 流息时，先用「苍风影猎」消耗，再用终结技补回。',
    ],
    sources: [
      {
        label: 'TL;DR ZZZ · 赛维里安与琉音',
        url: 'https://www.tldrgacha.com/zzz/teams/severian-stun-support',
      },
      releasedSkill(1411, '3.4 技能资料 · 柚叶的狸之愿'),
      releasedSkill(1481, '3.4 技能资料 · 琉音的升级连携'),
      releasedSkill(1631, '3.4 技能资料 · 赛维里安的流息'),
    ],
  },
  {
    memberIds: ['agent-norma', 'agent-severian', 'agent-yuzuha'],
    playId: 'sha256:7f78471ff5d1b0e792adaaa2acf1cf3d6e07a519a94f59e33f6a58e76a5e003b',
    workbenchSummary: '柚叶提供增益，诺姆用炮台提供额外连携，赛维里安接手输出。',
    workbenchCaution: '让赛维里安排在诺姆前一位，才能接这次额外连携。',
    descriptions: [
      '柚叶用强化特殊技或终结技命中后开启「狸之愿」，覆盖赛维里安的站场输出。',
      '诺姆用「嗯呢弹幕」部署炮台。预热膛温满 80% 时，用「帽子把戏」把快速支援替换为额外连携，让站在诺姆前一位的赛维里安接手。',
    ],
    sources: [
      {
        label: '3.3 历史实战 · 同阵容危局',
        url: 'https://www.youtube.com/watch?v=H3Bj36vi_94&t=540s',
      },
      releasedSkill(1571, '3.4 技能资料 · 诺姆的炮台与额外连携'),
      releasedSkill(1411, '3.4 技能资料 · 柚叶的狸之愿'),
    ],
  },
  {
    memberIds: ['agent-dialyn', 'agent-roxy', 'agent-severian'],
    playId: 'sha256:24743d6438b4ddc91d337c04116a58ca701e29588303631fc4ab58ca05972bad',
    workbenchSummary: '洛克茜凑双风并补失衡，琉音用升级连携让赛维里安接终结技。',
    workbenchCaution: '琉音和洛克茜的同类失衡延时不叠加。',
    descriptions: [
      '洛克茜让队里有两名风属性角色，赛维里安获得额外增伤。琉音和洛克茜的同类失衡延时不叠加。',
      '留意琉音的好评和洛克茜的风化状态。琉音攒到 90 点好评，用「送客！」打开连携窗口时，可让赛维里安接终结技。赛维里安有 100 流息时，可先花流息，再用终结技补回。',
    ],
    sources: [
      {
        label: '3.3 历史实战 · 同阵容双击破',
        url: 'https://www.youtube.com/watch?v=C4l81bIYUC4&t=739s',
      },
      releasedSkill(1481, '3.4 技能资料 · 琉音的升级连携'),
      releasedSkill(1621, '3.4 技能资料 · 洛克茜的风化与失衡'),
      releasedSkill(1631, '3.4 技能资料 · 赛维里安的风队增益'),
    ],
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
  playId: string | null,
  version: string,
  locale: AppLocale = 'zh-CN',
): ReviewedTeamOperationDirection | undefined {
  if (!playId || version !== gameVersion || memberIds.length !== 3) return undefined
  const sorted = [...memberIds].sort()
  const direction = reviewedTeamOperationDirections.find(
    (entry) =>
      entry.playId === playId && entry.memberIds.every((id, index) => id === sorted[index]),
  )
  if (!direction || locale !== 'en') return direction
  return {
    ...direction,
    workbenchSummary: localizedTeamGuideText(direction.workbenchSummary, locale),
    workbenchCaution:
      direction.workbenchCaution && localizedTeamGuideText(direction.workbenchCaution, locale),
    descriptions: direction.descriptions.map((text) => localizedTeamGuideText(text, locale)),
    sources: direction.sources.map((source) => ({
      ...source,
      label: localizedTeamGuideText(source.label, locale),
    })),
  }
}
