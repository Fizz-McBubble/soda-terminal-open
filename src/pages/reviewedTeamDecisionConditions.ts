import { resolveReviewedTeamOutputModule } from '../gameDataPacks/reviewedTeamOutputModuleEvidence'

export function reviewedTeamCondition(text: string, agentIds: readonly string[] = []) {
  if ([...agentIds].sort().join('|') === 'agent-lycaon|agent-miyabi|agent-soukaku') {
    if (text === '莱卡恩通过招架入场速切减冰抗、打失衡，苍角消耗涡流后切雅输出。')
      return '莱卡恩招架入场，速切降低冰抗并积累失衡；苍角消耗涡流后切星见雅输出。'
    if (text === '霜寒、霜灼期间切其他属性异常队友打异常可消除霜灼，1影三段蓄力可主动消除。')
      return '星见雅1影时，可用三段蓄力主动消除霜灼。'
    if (
      text === '莱卡恩提供冰抗降低与失衡易伤，苍角触发队友额外能力；常规冰异常与烈霜可以触发紊乱。'
    )
      return '常规冰异常与烈霜可以触发紊乱。'
  }
  if (text === '保留猫又潜能至少1级的来源条件，不将个人潜能收益写成无条件三人强度。')
    return '猫又需要至少1级潜能。'
  if (
    text ===
    '南宫羽/柚叶方向保留作者成员；缺其他异常或同阵营队友，不能宣称激活菲欧妮额外能力，暂不分档。'
  )
    return '这组队伍缺少额外的异常或同阵营队友，菲欧妮的额外能力不能视为已激活。'
  if (text === '菲欧妮按1影、核心7、初始异常掌控255.36成型参考；需维持20秒灼蚀，重复异常命中刷新。')
    return '维持灼蚀状态，重复异常命中可刷新20秒持续时间。'
  if (
    text ===
    '另一位异常或同阵营队友激活黑枝王牌；支援效果按实际切人顺序维持，站场分配是玩法条件，未完成数值循环验证。'
  )
    return '另一名异常或同阵营队友可激活黑枝王牌；按实际切人顺序维持支援效果。'
  if (
    text ===
    '莱卡恩潜能解锁（Potential Unlock）为搭配克拉蕾的前提，使其增益与锋御特性兼容；莱卡恩前台与后台均可积攒失衡，并可提供快速支援触发星声。'
  )
    return '莱卡恩需要解锁潜能以配合克拉蕾；他可在前台或后台积攒失衡，也可用快速支援触发星声。'
  if (
    text ===
    '核心协同依赖扳机装备专武提供减防（DEF Shred），且依赖站场时间与增减益覆盖管理；该前提默认不自动开启，不能由扳机改为追加攻击主输出，克拉蕾仍为主输出。'
  )
    return '扳机需要装备专属音擎才能提供这项减防；注意切人时间与增减益覆盖，由克拉蕾负责主要输出。'
  return null
}

/** Exact-team source statements; taxonomy and generic role labels do not establish a rotation. */
export function reviewedTeamPlay(agentIds: readonly string[]) {
  if (agentIds.length !== 3 || new Set(agentIds).size !== 3) return ''
  const ids = [...agentIds].sort() as [string, string, string]
  const source = resolveReviewedTeamOutputModule(ids)
  if (
    source?.status !== 'classified' ||
    source.classification !== 'current_exact_team_review' ||
    !source.sourceEvidence?.length
  )
    return ''
  const text = source.sourceEvidence.map((entry) => entry.text)
  const key = ids.join('|')
  if (
    key === 'agent-nicole|agent-promeia|agent-soukaku' &&
    text.some((s) => s.startsWith("Nicole's DEF Shred is easy"))
  )
    return '妮可的减防可配合普罗米娅的绽放爆发；苍角提供攻击与冰伤增益。'
  if (
    key === 'agent-anby|agent-aria|agent-nicole' &&
    text.some((s) => s.startsWith('Anby provides the Stuns'))
  )
    return '安比积累失衡，妮可提供减防。'
  if (
    key === 'agent-alice|agent-corin|agent-nicole' &&
    text.some((s) => s.startsWith('Corin adds Physical damage'))
  )
    return '可琳补充物理伤害，帮助打出强击；妮可提供减防。'
  if (
    key === 'agent-jane|agent-seth|agent-yuzuha' &&
    text.some((s) => s.startsWith('Game8’s Assault team. Seth'))
  )
    return '赛斯为简提供护盾与异常精通；他的额外能力可降低异常积蓄抗性。'
  if (
    key === 'agent-grace|agent-nangong|agent-yuzuha' &&
    text.some((s) => s.startsWith("Nangong's reliable Stuns"))
  )
    return '南宫羽积累失衡后，格莉丝可在爆发窗口使用终结技与绽放；柚叶协助触发紊乱。'
  if (
    key === 'agent-anton|agent-grace|agent-qingyi' &&
    text.some((s) => s.startsWith('Grace keeps enemies Shocked'))
  )
    return '格莉丝让敌人保持感电，以满足安东的额外能力；青衣积累失衡并提高失衡伤害倍率。'
  if (
    key === 'agent-ben|agent-lighter|agent-lucy' &&
    text.some((s) => s.startsWith('An all-Fire team with Ben'))
  )
    return '莱特延长失衡窗口后，本可在其中使用两次强化特殊技；露西提供攻击增益与连携配合。'
  return ''
}
