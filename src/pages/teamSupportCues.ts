import type { FiniteTeamPlay } from '../domain/finiteTeamPlayContract'

// Trigger text comes from the 3.4 kit, not from a synthetic action in a support role.
// Keep the effect and receiver tied to the selected play. The cue does not activate it.
type SupportCue = readonly [effect: string, zh: string, en: string]

const supportCues: Readonly<Partial<Record<string, SupportCue>>> = {
  'agent-astra': [
    'core_atk',
    '用特殊技开歌，留能量给快支入场时的震音',
    'start singing with Special and save Energy for the follow-up on a Quick Assist',
  ],
  'agent-rina': [
    'core_pen_',
    '派出人偶后切人打穿透，两只都回来再补',
    'send out the dolls for PEN Ratio and refresh when both return',
  ],
  'agent-cissia': [
    'reviewed_venom_team_crit_damage32',
    '用强化特殊技补毒素，命中后看快速支援提示',
    'use EX Special to refill Venom and watch for Quick Assist on hit',
  ],
  'agent-seed': [
    'core_vanguard_atk',
    '和初始攻击最高的强攻队友各用一次强化特殊技，续上围杀',
    'trade EX Specials with the Attack teammate with the highest initial ATK to renew both buffs',
  ],
  'agent-pan-yinhu': [
    'core_sheerForce',
    '用强化特殊技命中，让输出位接快支或连携拿通窍',
    'land EX Special and pass the Sheer Force buff via Quick Assist or Chain Attack',
  ],
  'agent-yuzuha': [
    'core_atk',
    '用强化特殊技或终结技命中，给全队续狸之愿',
    'land EX Special or Ultimate to refresh the team’s Tanuki Wish',
  ],
  'agent-sunna': [
    'reviewed_angelic_chord_attack32',
    '用泡泡糖轰炸开天使协律，命中挂上猫的凝视',
    'use the first EX Special for the team ATK buff and land it to mark the target',
  ],
  'agent-zhao': [
    'reviewed_wellspring_attack32',
    '霜寒值满时用登场技开涌泉，已在场上就用强化特殊技',
    'at full gauge, use the entry attack for Ether Veil or EX Special if already on field',
  ],
  'agent-nicole': [
    'core_defRed_',
    '用能量场命中减防，立刻切人追击',
    'hit with the Energy Field to lower DEF and switch immediately',
  ],
  'agent-orphie-magus': [
    'core_atk',
    '攒到100点蓄炎，长按特殊技让激光命中再切人',
    'hold Special at 100 Bottled Heat and land the laser before switching',
  ],
  'agent-remielle': [
    'source-bound:attack',
    '用第四段普攻或强化特殊技命中，留下流明积蓄点',
    'land Basic 4 or EX Special to leave Lumiflux buildup points',
  ],
  'agent-lucy': [
    'exSpecial_atk',
    '用强化特殊技击出小猪，爆炸后再接输出',
    'launch a boar with EX Special and attack after the explosion grants Cheer On!',
  ],
  'agent-caesar': [
    'core_atk',
    '用强化特殊技招架反击补盾，趁盾在切人输出',
    'refresh the shield with EX Special and switch while it holds',
  ],
  'agent-soukaku': [
    'core_atk',
    '攒好涡流再展旗，让输出位接快支或连携拿增益',
    'build Vortex, Fly the Flag and pass the buff via Quick Assist or Chain Attack',
  ],
  'agent-lucia': [
    'core_common_dmg_',
    '用随想或合唱把梦境值攒到100，进梦境后接快速支援',
    'fill the Dream gauge to 100 with Special or EX Special and take the Quick Assist',
  ],
  'agent-seth': [
    'core_anomProf',
    '攒到75%意气再长按普攻，收招命中后让前一位接快支拿盾',
    'hold Basic at 75% Resolve and take Quick Assist on the previous slot after the finisher hits',
  ],
  'agent-ben': [
    'ability_crit_',
    '用强化特殊技接追击拿盾，盾破后再补',
    'follow EX Special with its heavy strike for a shield and refresh it when it breaks',
  ],
  'agent-soldier-0-anby': [
    'core_markedWithSilverStar_crit_dmg_',
    '先命中挂上银星，再让队友对同一目标打追加攻击',
    'mark the enemy with Silver Star before an ally lands Aftershocks on that target',
  ],
  'agent-piper': [
    'ability_common_dmg_',
    '用强化特殊技旋转命中，动力到20层再交接',
    'land spinning EX Special hits and switch at 20 Power stacks',
  ],
}

export function supportActionCue(play: FiniteTeamPlay, agentId: string, english: boolean) {
  const cue = supportCues[agentId]
  if (!cue || !play.roles.some((r) => r.agentId === agentId && r.role === 'support')) return
  const bound = play.contributions.some(
    (link) =>
      link.role === 'support' &&
      link.providerAgentId === agentId &&
      link.recipientAgentId === play.primaryOutputAgentId &&
      link.effectKeys.includes(`${agentId}:${cue[0]}`),
  )
  if (bound) return cue[english ? 2 : 1]
}
