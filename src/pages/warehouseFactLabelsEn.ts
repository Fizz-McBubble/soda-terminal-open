const knownWarehouseReasonsEn: Readonly<Record<string, string>> = {
  '此盘不纳入 S 级驱动盘分析，记录继续保留。':
    'Excluded from S-Rank analysis; record is preserved.',
  '补齐列出的用途或品质资料后重新分析。':
    'Missing build or quality data; reanalyze after updating.',
  '按列出的字段补齐相关资料后重新分析。': 'Some details are missing. Update them and reanalyze.',
  '先核对列出的用途条件和完整配装中的功能门槛。': 'Verify team and full-build conditions first.',
  '该具名构筑已达到品质保留线。': 'Substat quality meets the keep threshold for this build.',
  '品质已达到保留线；先核对列出的用途条件，再决定投入或装配。':
    'Meets the keep threshold; verify build conditions before equipping or upgrading.',
  '当前版本已审完的支持用途中，没有成立的主词与套装组合。':
    'No verified build uses this main stat and set combination.',
  '所有成立用途的当前品质和合法成长上界均低于清理线。':
    'This disc falls short for every checked build, even with the best possible upgrades.',
  '该目标的合法副词容量无法满足当前投入门槛；补齐具名投入校准后重新分析。':
    'Too few upgrades remain to justify investing in this build. Keep the disc for now.',
  '品质处于清理线与保留线之间，结合具名用途人工复核。':
    'The stats are borderline. Check how the disc fits your build before deciding.',
  '已审阅的阶段政策下，所有成立用途均不满足下一节点投入条件。':
    'No verified build qualifies for the next upgrade step.',
  '穿透强化为主的成品先核对具名用途，当前依据不足以建议清理。':
    'PEN-focused piece; verify specific builds before salvaging.',
  '核对等级、初始词条数和真实强化记录。':
    'Check level, initial substat count, and actual upgrade rolls.',
  '该目标或阶段的投入判断尚未校准。':
    'It is unclear whether upgrading this disc will help the build. Keep it for now.',
  '此盘实体标识重复或引用未闭合；先核对实体身份与使用记录。':
    'Check for duplicate discs and confirm which Agents or plans use this one.',
  '先核对选定队伍的同时用盘范围与实体引用。':
    'Verify shared disc usage across your selected squads.',
  '在已保存的辉映比较条件下，同槽替换可提高该项收益，作为备选盘保留。':
    'Improves Luminize value as a same-slot swap in your saved plan; keep as backup.',
  '已核对完整配装的同槽替换收益，作为该方案的备选盘保留。':
    'Improves a saved loadout as a same-slot replacement; keep as backup.',
  '此盘仍有成长潜力；当前未确认已拥有角色的装备改善需求，先作为储备观察。':
    'Still has upgrade potential with no immediate owned-Agent upgrade need; hold as reserve.',
  '生产品质阈值尚待独立逐盘样本校准，暂不生成清理候选。':
    'There is not enough information to suggest dismantling this type of disc. Keep it for now.',
  '该稀有度尚无独立阈值校准，不生成清理候选。':
    'There is not enough information to suggest dismantling discs of this rank. Keep it for now.',
  '套装资料待确认，暂留核对。': 'Set data pending verification; keep for review.',
  '队伍用盘记录待确认，暂留核对。': 'Keep this disc until you confirm which teams use it.',
  '按已确认的规则，A/B 级盘直接列为清理候选，不再判断品质或强化价值。':
    'Low-rarity (A/B) disc flagged as cleanup candidate.',
  '当前正在装备。': 'Currently equipped.',
  '已保存方案正在使用。': 'Referenced by a saved plan.',
  '选定队伍正在使用。': 'Used by a selected squad.',
  '当前实装、已保存方案、显式多队组合、数据时效或删除后可行性仍保护该实体盘，不建议处理。':
    'This disc may still be in use, or its records need checking. Keep it for now.',
  '按收藏、实装或保存方案等明确保护记录保留此盘。': 'This disc is marked to keep or still in use.',
  '按保留标记、装备或保存方案等记录保留此盘。': 'This disc is marked to keep or still in use.',
  '被当前装备、长期激活方案或显式多队组合引用；不建议拆分。':
    'Used by current gear, an active plan, or selected squads; keep it.',
  '未记录为当前实装，也未被长期激活或保存方案引用；实际装备状态需在游戏内核对':
    'Not recorded as equipped or in saved plans; double-check in-game before salvaging.',
  '强化历史或角色约束不足，缺少可证潜力上限':
    'More upgrade history or build details are needed to estimate the disc’s potential.',
  '即使剩余强化全部命中最有利词条，也无法超过同一张现有替代盘，且至少一个适配方向更弱':
    'Even with optimal remaining rolls, it cannot beat an existing same-kind replacement.',
  '已有等价实体盘覆盖当前角色维度，且本盘没有剩余强化机会':
    'Another disc already meets the same needs. This one has no upgrades left.',
  '即使后续强化全部命中有效词条，也达不到本号位的保留线':
    'Even with ideal upgrades, this disc falls short of the recommended rolls for this slot.',
  '即使把剩余强化全部计作有效命中，也达不到本号位的保留线；仅供人工复核':
    'Even with ideal upgrades, this disc falls short for this slot. Check before dismantling.',
  '同一张同套装、号位与主词条实体替代盘覆盖全部当前角色维度；仅供人工复核':
    'A disc with the same set, slot and main stat already fits these builds. Check before dismantling.',
  '有效词条基础较弱，不建议继续投入。': 'Weak effective substat base; not worth upgrading further.',
  '已有至少两次强化未命中有效词条，当前收益不足，建议止损。':
    'At least two upgrades missed useful substats; consider stopping here.',
  '当前需求和优质备件已由其他盘覆盖。': 'Current build needs and reserves are already covered.',
  '暂无养成需求，词条未达到优质备件的保留标准。':
    'No current build need and below reserve quality standards.',
  '当前账号没有适用需求。': 'No matching build need found for the active account.',
  '用于当前养成或已选队伍的配装。': 'Used in active build or selected squad loadouts.',
  '词条基础较好，作为已拥有角色的优质备件保留。':
    'Strong substat base; worth keeping as a reserve for owned Agents.',
  '适用条件尚未确认，暂留核对。': 'Usage conditions unverified; keep for review.',
  '词条记录不完整或不一致，暂留核对。':
    'Incomplete or inconsistent substat record; keep for review.',
  rarity_outside_analysis_scope: 'Excluded from current analysis scope; record is preserved.',
  explicit_account_reference_protection: 'This disc is still in use on this account.',
  approved_rarity_cleanup_policy: 'Low-rarity disc flagged as cleanup candidate.',
  absolute_quality_pass: 'The substats are good enough to keep for this build.',
  sourced_functional_main_ready: 'Main stat fulfills the required build role.',
  sourced_functional_main_growth: 'Main stat needs further leveling to fulfill its role.',
  substat_ceiling_does_not_limit_main_function:
    'The main stat still does its job even with weaker substats.',
  incomplete_or_stale_evidence: 'Some supporting data needs to be refreshed.',
  functional_target_needs_build_context:
    'Main-stat utility should be confirmed within the full build.',
  cleanup_policy_not_calibrated:
    'It is unclear whether this disc can be dismantled. Keep it for now.',
  rarity_cleanup_threshold_not_calibrated:
    'Keep this disc for now. Its rank alone is not enough to decide.',
  no_supported_use_in_closed_scope: 'No matching pairing found among verified builds.',
  no_verified_use_is_not_proof_of_worthlessness:
    'No verified use found yet, which alone does not justify salvaging.',
  all_verified_uses_below_absolute_quality_line: 'The stats fall short for every checked build.',
  legal_growth_cannot_reach_line: 'Even ideal upgrades would fall short of the recommended stats.',
  next_upgrade_trial_qualified: 'Worth testing the next upgrade, then reanalyzing.',
  not_an_investment_probability: 'Not a roll probability.',
  investment_policy_capacity_not_calibrated:
    'It is unclear whether further upgrades are worthwhile.',
  absolute_quality_borderline: 'Substat quality is borderline between cleanup and keep.',
  reviewed_stage_policy_rejects_investment: 'Does not qualify for the next upgrade step.',
  legal_upside_still_exists: 'Further upgrades still have upside potential.',
  stage_policy_not_closed: 'Keep this disc until you can confirm it is worth upgrading.',
  invalid_record: 'Substat record needs verification.',
  cleanup_calibration_scope_unresolved: 'Cleanup conditions unverified; keep for now.',
}

export function readableWarehouseReasonEn(normalized: string): string {
  const actualProtection = [
    ['已收藏，按明确保留意图保护。', 'flagged to keep'],
    ['已收藏，按你的保留选择保护。', 'flagged to keep'],
    ['当前正在装备。', 'currently equipped'],
    ['已保存方案正在使用。', 'used in a saved plan'],
    ['选定队伍正在使用。', 'used by a selected squad'],
  ]
    .filter(([marker]) => normalized.includes(marker))
    .map(([, label]) => label)
  if (actualProtection.length) return `This disc is ${actualProtection.join(', ')}.`

  const remaining = normalized.match(
    /^剩余 (\d+) 个强化节点（(\d+) 个用于补第4词条，(\d+) 次可继续强化）$/,
  )
  if (remaining) {
    if (Number(remaining[1]) === 0) return 'Max level reached.'
    return Number(remaining[2]) > 0
      ? `${remaining[1]} upgrade(s) left (${remaining[2]} to unlock the 4th substat, ${remaining[3]} roll(s)).`
      : `${remaining[3]} substat roll(s) remaining.`
  }
  const misses = normalized.match(/^已记录 (\d+) 次强化未落在当前维度最有利词条$/)
  if (misses) return `${misses[1]} recorded roll(s) missed this build's best substats.`
  const viability = normalized.match(
    /^按当前角色有效词条计算，最乐观可达 (\d+(?:\.\d+)?)，本号位保留线为 (\d+(?:\.\d+)?)$/,
  )
  if (viability)
    return `At most ${viability[1]} useful rolls. At least ${viability[2]} are recommended for this slot.`
  const functionalGrowth = normalized.match(
    /^已证实的单盘主词功能尚需强化；先到 \+(\d+) 后重新分析。$/,
  )
  if (functionalGrowth) {
    return `Main-stat utility still needs leveling; upgrade to +${functionalGrowth[1]} and reanalyze.`
  }
  const trial = normalized.match(/^仅建议试到 \+(\d+)，记录结果后重新分析。$/)
  if (trial) return `Test upgrade to +${trial[1]}, record results, and reanalyze.`
  const conditionalTrial = normalized.match(/^先核对列出的用途条件，成立后才试到 \+(\d+)。$/)
  if (conditionalTrial) {
    return `Confirm build conditions first, then test upgrade to +${conditionalTrial[1]}.`
  }
  const planReferences = normalized.match(/^已被 (\d+) 份当前方案引用$/)
  if (planReferences) return `Referenced by ${planReferences[1]} active plan(s).`
  const compatibleAgents = normalized.match(
    /^仍适合当前账号 (\d+) 名代理人，现有替代盘不能完全覆盖这些用途$/,
  )
  if (compatibleAgents) return `Still fits ${compatibleAgents[1]} Agent(s) on this account.`

  return knownWarehouseReasonsEn[normalized] ?? ''
}
