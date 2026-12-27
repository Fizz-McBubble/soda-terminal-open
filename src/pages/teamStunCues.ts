import type { FiniteTeamPlay } from '../domain/finiteTeamPlayContract'

// 3.4 skill inputs for the specific hit family. This cannot grant a Stun or Chain.
type StunCue = readonly [family: string, zh: string, en: string]

const stunCues: Readonly<Partial<Record<string, StunCue>>> = {
  'agent-dialyn': [
    'special.EXSpecialAttackPaper',
    '把强化特殊技从石头接到剪刀、布，趁失衡前让布命中',
    'chain EX Specials from Rock to Scissors to Paper and land Paper before Stun',
  ],
  'agent-norma': [
    'special.EXSpecialAttackEnNahBarrage',
    '用强化特殊技架炮台，预热膛温到80%再用帽子把戏转连携',
    'set up turrets with EX Special and use Hat Trick at 80% heat to open a Chain',
  ],
  'agent-nangong': [
    'basic.BasicAttackAdorableExplosiveImpact',
    '长按普攻，踩准蓄力时机松手提高失衡值',
    'hold Basic and time the release for a precise charge and extra Daze',
  ],
  'agent-roxy': [
    'assist.AssistMoreOvertime',
    '有招架机会时接招架支援，再按一次支援键留在前场追击',
    'take a Defensive Assist when possible, then press Assist again to keep attacking on field',
  ],
  'agent-ju-fufu': [
    'special.EXSpecialAttackTigerSevenFormsAltMountainDescendingSavageTiger',
    '用强化特殊技攒威风后退场，威风满100时让虎威命中接连携',
    'use EX Special and switch out so Hu Wei can trigger a Chain on hit at 100 Might',
  ],
  'agent-lycaon': [
    'basic.BasicAttackMoonHunter',
    '普攻蓄满力再松手，多打失衡值',
    'fully charge each Basic before releasing for extra Daze',
  ],
  'agent-lighter': [
    'special.EXSpecialAttackVFormSunriseUppercutFullDistance',
    '用强化特殊技的升拳接普攻第四段，士气到80再打第五段连拳',
    'follow the EX uppercut with Basic 4 and start the fifth-hit barrage at 80 Morale',
  ],
  'agent-qingyi': [
    'basic.BasicAttackEnchantedMoonlitBlossoms',
    '进入闪络后长按普攻，让终结一击命中叠羁服',
    'hold Basic in Flash Connect and land the finisher to stack Subjugation',
  ],
  'agent-pulchra': [
    'assist.AssistFollowUpIndependentPricing',
    '回避支援后按普攻进入猎步，换队友用特殊技重击触发追击',
    'tap Basic after an Evasive Assist, then switch and land a Special finisher for an Aftershock',
  ],
  'agent-anby': [
    'special.EXSpecialAttackLightningBolt',
    '普攻第三段后接强化特殊技打失衡，能量不足就接落雷',
    'follow Basic 3 with EX Special for Daze, or use Thunderbolt if Energy is low',
  ],
}

export function stunActionCue(play: FiniteTeamPlay, agentId: string, english: boolean) {
  const cue = stunCues[agentId]
  const events = play.roles.find((r) => r.agentId === agentId && r.role === 'stun')?.eventIds
  if (cue && events?.length && events.every((id) => id.startsWith(cue[0] + '.hit-'))) {
    return cue[english ? 2 : 1]
  }
}
