import type { AgentSummary } from './types'

import { getAppLocale, translate } from '../../i18n'
export function getSkillProgress(agent: AgentSummary) {
  const locale = getAppLocale()
  const gaps = agent.nextTrainingSteps?.length ?? 0
  switch (agent.skillStatus) {
    case 'pending':
      return translate('dev.skillProgress.pending', undefined, locale)
    case 'stale':
      return translate('dev.skillProgress.stale', undefined, locale)
    case 'unknown':
      return gaps
        ? translate('dev.skillProgress.unknownWithGaps', { gaps }, locale)
        : translate('dev.skillProgress.unknown', undefined, locale)
    case 'target-unknown':
      return gaps
        ? translate('dev.skillProgress.targetUnknownWithGaps', { gaps }, locale)
        : translate('dev.skillProgress.targetUnknown', undefined, locale)
    case 'complete':
      return translate('dev.skillProgress.complete', undefined, locale)
    case 'has-gaps':
      return translate('dev.skillProgress.hasGaps', { gaps }, locale)
    case 'no-target':
      return translate('dev.skillProgress.noTarget', undefined, locale)
    default:
      return gaps
        ? translate('dev.skillProgress.hasGaps', { gaps }, locale)
        : translate('dev.skillProgress.fallback', undefined, locale)
  }
}
