import type { DriveDisc } from '../domain/schemas'
import type { WarehouseAbsoluteRetentionEvidence } from '../warehouse/discWarehouseEvidence'
import {
  retentionDiscSetRelationship,
  type RetentionDiscSetRelationship,
} from '../warehouse/warehouseRetentionSetRelation'
import { useEntityLocalization, useI18n } from '../i18n'
import { discSubStatLabel } from './publicDiscFacts'
import { playerCondition, readableDetail } from './warehouseRetentionCopy'

type Use = WarehouseAbsoluteRetentionEvidence['leadingUses'][number]
type SetPlan = NonNullable<Use['guidance']>['branchSetPlan']

export function WarehouseRetentionUse({
  use,
  disc,
  discLevel,
}: {
  use: Use
  disc?: DriveDisc
  discLevel: number
}) {
  const { locale, t } = useI18n()
  const { driveDiscSetName, displayStatLabel } = useEntityLocalization()
  const info = use.guidance
  if (!info) return null
  const statJoiner = locale === 'en' ? ', ' : '、'
  const stats = (keys: string[]) =>
    keys
      .map((key) => {
        const zh = discSubStatLabel(key as DriveDisc['mainStat'])
        return locale === 'en' ? displayStatLabel(zh, { statKey: key }) : zh
      })
      .join(statJoiner)
  const setNames = (sets: Array<{ id?: string; name: string | null }>) =>
    sets
      .flatMap((set) => {
        if (!set.name) return []
        return [set.id ? driveDiscSetName(set.id, set.name) : set.name]
      })
      .join(' / ')
  const setRoleCopy = (
    role: RetentionDiscSetRelationship,
    plan: SetPlan | undefined,
    setName: string,
    fourPieceFit: Use['fourPieceFit'],
  ): { title: string; detail: string } | null => {
    if (role === 'primary') {
      const isPrimary4 = plan?.pattern === '4+2' || plan?.pattern === '4+unconfirmed'
      return {
        title: isPrimary4 ? t('warehouse.use.rolePrimary4') : t('warehouse.use.rolePrimary2'),
        detail:
          isPrimary4 && fourPieceFit !== 'incompatible'
            ? t('warehouse.use.rolePrimary4Detail', { set: setName })
            : t('warehouse.use.rolePrimary2Detail', { set: setName }),
      }
    }
    if (role === 'secondary') {
      return {
        title: t('warehouse.use.roleSecondary'),
        detail: t('warehouse.use.rolePrimary2Detail', { set: setName }),
      }
    }
    if (role === 'potential') {
      return {
        title: t('warehouse.use.rolePotential'),
        detail: t('warehouse.use.rolePotentialDetail', { set: setName }),
      }
    }
    if (role === 'conditional') return null
    if (role === 'mismatch') {
      return {
        title: t('warehouse.use.roleMismatch'),
        detail: t('warehouse.use.roleMismatchDetail'),
      }
    }
    return null
  }
  const investmentReason = () => {
    const { investment: value, guidance } = use
    if (
      !value ||
      !guidance ||
      value.qualified !== false ||
      !value.remainingNodes ||
      discLevel >= 15 ||
      (use.functionalState && use.functionalState !== 'none')
    )
      return null
    if (guidance.minimumLines !== null && value.meaningfulStats.length < guidance.minimumLines)
      return t('warehouse.use.investMinLines', {
        actual: value.meaningfulStats.length,
        min: guidance.minimumLines,
      })
    if (guidance.minimumCoreLines !== null && value.coreStats.length < guidance.minimumCoreLines)
      return t('warehouse.use.investMissingCore')
    if (value.potentialTarget !== null && use.possibleFinalScore.upper < value.potentialTarget)
      return t('warehouse.use.investLowCeiling')
    if (value.progressFloor !== null && use.currentScore < value.progressFloor)
      return t('warehouse.use.investLowProgress')
    return null
  }
  const investment = investmentReason()
  const branchSetPlan = info.branchSetPlan
  const setRole = retentionDiscSetRelationship(disc?.setId, use)
  const isPlanMember = setRole === 'primary' || setRole === 'secondary'
  const setName = info.currentSet?.name
    ? driveDiscSetName(info.currentSet.id, info.currentSet.name)
    : t('warehouse.use.defaultSetName')
  const roleCopy = setRoleCopy(setRole, branchSetPlan, setName, use.fourPieceFit)
  const conditions = [
    ...new Set(
      isPlanMember
        ? (branchSetPlan?.conditionDetails
            .map((detail) => playerCondition(detail, use.profileId))
            .filter((value): value is string => !!value) ?? [])
        : [],
    ),
  ]
  return (
    <div className="warehouse-retention__fit" aria-label={t('warehouse.use.aria')}>
      <p className="warehouse-retention__current-match">
        <span>{t('warehouse.use.matchHeading')}</span>
        <strong>
          {info.matchedStats.length
            ? t('warehouse.use.matchedStats', { stats: stats(info.matchedStats) })
            : t('warehouse.use.noMatchedStats')}
        </strong>
      </p>
      <dl className="warehouse-retention__facts">
        {roleCopy ? (
          <div>
            <dt>{t('warehouse.use.setPairing')}</dt>
            <dd>
              <strong>{roleCopy.title}</strong>
              {!isPlanMember || !branchSetPlan ? <p>{roleCopy.detail}</p> : null}
              {isPlanMember && branchSetPlan ? (
                <section className="warehouse-retention__set-plan">
                  <h4>{t('warehouse.use.recommendedSets')}</h4>
                  {branchSetPlan.pattern === '4+2' || branchSetPlan.pattern === '4+unconfirmed' ? (
                    <>
                      <p>
                        {t('warehouse.use.fourPieceLine', {
                          sets: setNames(branchSetPlan.primarySets),
                        })}
                      </p>
                      {branchSetPlan.secondarySets.some((set) => set.name) ? (
                        <p>
                          {t('warehouse.use.twoPieceLine', {
                            sets: setNames(branchSetPlan.secondarySets),
                          })}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <p>
                      {t('warehouse.use.threeTwoPieceLine', {
                        sets: setNames(branchSetPlan.primarySets),
                      })}
                    </p>
                  )}
                </section>
              ) : null}
            </dd>
          </div>
        ) : null}
        {conditions.length ? (
          <div>
            <dt>{t('warehouse.use.conditions')}</dt>
            <dd>
              <ul>
                {conditions.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{t('warehouse.use.statRequirements')}</dt>
          <dd>
            {(disc && disc.slot <= 3) || info.mainStats.length ? (
              <p>
                {disc && disc.slot <= 3
                  ? t('warehouse.use.fixedMainStat', {
                      slot: disc.slot,
                      stat: stats([disc.mainStat]),
                    })
                  : disc
                    ? t('warehouse.use.slotMainStats', {
                        slot: disc.slot,
                        stats: stats(info.mainStats),
                      })
                    : t('warehouse.use.mainStatsOnly', { stats: stats(info.mainStats) })}
              </p>
            ) : null}
            {info.subStats.length || use.functionalMain ? (
              <p>
                {stats(info.subStats) || t('warehouse.use.mainFunctionFocus')}
                {info.minorStats.length
                  ? t('warehouse.use.minorStatsSuffix', { stats: stats(info.minorStats) })
                  : ''}
                {locale === 'en' ? '.' : '。'}
              </p>
            ) : null}
          </dd>
        </div>
      </dl>
      <div className="warehouse-retention__notes">
        {investment ? <p className="warehouse-retention__reason">{investment}</p> : null}
        {use.agentId === 'agent-claret' ? (
          <p className="warehouse-retention__hint">{t('warehouse.use.claretHint')}</p>
        ) : null}
        {use.functionalState === 'ready' && use.functionDetail ? (
          <p>
            {locale === 'en'
              ? t(
                  use.functionDetail.includes('护盾')
                    ? 'warehouse.use.shield'
                    : 'warehouse.use.utility',
                  { stat: disc ? stats([disc.mainStat]) : t('warehouse.use.defaultSetName') },
                )
              : readableDetail(use.functionDetail)}
          </p>
        ) : null}
      </div>
    </div>
  )
}
