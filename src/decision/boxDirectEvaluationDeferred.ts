import { BoxDirectEvaluationRequired } from './boxDirectEvaluationRequired'

type Direct = typeof import('./boxDirectEvaluation')
let loaded: Direct | undefined
let loading: Promise<void> | undefined
function load() {
  loading ??= import('./boxDirectEvaluation')
    .then((module) => {
      loaded = module
    })
    .catch((error: unknown) => {
      loading = undefined
      throw error
    })
  return loading
}

function defer<K extends keyof Direct>(name: K): Direct[K] {
  return ((...args: unknown[]) => {
    if (!loaded) throw new BoxDirectEvaluationRequired(load)
    return Reflect.apply(loaded[name], undefined, args)
  }) as Direct[K]
}

export const evaluateCurrent31TeamRating = defer('evaluateCurrent31TeamRating')
export const getCandidateWarehouseProfiles = defer('getCandidateWarehouseProfiles')
export const extractTeamStrengthMechanicFeatures = defer('extractTeamStrengthMechanicFeatures')
export const inspectCurrent31FormationMechanicState = defer(
  'inspectCurrent31FormationMechanicState',
)
export const projectCurrent31TeamStrength = defer('projectCurrent31TeamStrength')
export const resolveTeamMechanismDirection = defer('resolveTeamMechanismDirection')
export const evaluateTeamRating = defer('evaluateTeamRating')
export const extractTeamFeatureVector = defer('extractTeamFeatureVector')
export const projectAgentRulesToTeamFeatureSignals = defer('projectAgentRulesToTeamFeatureSignals')
