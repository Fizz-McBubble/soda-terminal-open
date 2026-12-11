import { getTeamPrimaryOutputKindLabel } from '../i18n/localizedRosterNames'
import type {
  TeamExecutionChannel,
  TeamOutputModule,
  TeamReactionMechanism,
} from '../gameDataPacks/teamOutputModuleContract'
import { getAppLocale } from '../i18n'

const reactionLabels: Record<TeamReactionMechanism, string> = {
  disorder: '紊乱',
  abloom: '异放',
  polarity: '极性',
  penetration: '贯穿',
  laceration: '毁伤',
  luminize: '耀变',
}

const reactionLabelsEn: Record<TeamReactionMechanism, string> = {
  disorder: 'Disorder',
  abloom: 'Abloom',
  polarity: 'Polarity',
  penetration: 'Sheer',
  laceration: 'Laceration',
  luminize: 'Luminize',
}

const executionLabels: Record<TeamExecutionChannel, string> = {
  stun_window: '失衡窗口',
  chain: '连携',
  ultimate: '终结技',
  off_field: '后台',
  quick_swap: '速切',
}

const executionLabelsEn: Record<TeamExecutionChannel, string> = {
  stun_window: 'Stun Window',
  chain: 'Chain',
  ultimate: 'Ultimate',
  off_field: 'Off-Field',
  quick_swap: 'Quick-Swap',
}

export function teamOutputModuleLabel(module: TeamOutputModule) {
  const en = getAppLocale() === 'en'
  const characteristic = module.reactionMechanisms[0] ?? module.executionChannels[0]
  const qualifier = characteristic
    ? ((en ? reactionLabelsEn : reactionLabels)[characteristic as TeamReactionMechanism] ??
      (en ? executionLabelsEn : executionLabels)[characteristic as TeamExecutionChannel])
    : null
  return [getTeamPrimaryOutputKindLabel(module.primaryOutputKind), qualifier]
    .filter(Boolean)
    .join(' · ')
}
