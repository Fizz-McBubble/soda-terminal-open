import { panelAdviceEnglish } from '../../i18n/panelAdvice'
import { useSecondarySurfaceCopy } from '../../pages/secondarySurfaceCopy'
import { useId, useState, type ReactNode } from 'react'
import { VisualEntityImage } from '../../components/VisualEntityImage'
import { ExplanationPopover } from '../../components/ExplanationPopover'
import { EffectDescription } from '../../components/EffectDescription'
import { playerConditionLines } from '../../application/playerDecisionPresentation'
import { currentDriveDiscRecommendationCatalog } from '../../gameDataPacks/currentDriveDiscRecommendationCatalog'
import { DevelopmentDiscMainStats } from './DevelopmentDiscMainStats'
import { discTextReplacements } from './developmentDiscGuideText'
import { getAppLocale, translate, useEntityLocalization, useI18n } from '../../i18n'
import type { GoldenWorkbenchData } from './types'
import './DevelopmentDiscGuide.css'

type DiscGuide = GoldenWorkbenchData['graduation']['discs']
const playerGuideText = (value: string) => {
  let text = value
  for (const [source, replacement] of discTextReplacements)
    text = text.replaceAll(source, replacement)
  return (playerConditionLines([text])[0]?.text ?? '')
    .replace(/^[；;。\s]+|[；;。\s]+$/gu, '')
    .replace(/[；;]{2,}/gu, '；')
}
const playerDiscPriorityText = (value: string) =>
  playerGuideText(getAppLocale() === 'en' ? panelAdviceEnglish(value) : value)
    .replace(
      /(?:换套后攻击约\s*([\d.]+)[；;]\s*)?(\d+)仅为配装参考值，可优先补攻击，但不作为已验证硬门槛[。.]?/gu,
      (_, projected, target) =>
        `${projected ? `换套后攻击约 ${projected}；` : ''}攻击力可参考 ${target}，优先补攻击。`,
    )
    .replace(
      /接近配装参考值\s*(\d+)\s*后可按缺口补([^；。]+)[；;]不据此判定达标[。.]?/gu,
      '接近 $1 后，可按缺口补$2。',
    )
const discSetAliases = currentDriveDiscRecommendationCatalog
  .flatMap((set) =>
    set.aliases.filter((alias) => alias !== set.name).map((alias) => [alias, set.name] as const),
  )
  .sort(([left], [right]) => right.length - left.length)
const escapedAlias = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function localizeDiscTerms(value: string) {
  let text = playerGuideText(value)
  if (getAppLocale() === 'en')
    return text
      .replace(/\b(?:Icy Veins|Prydwen|Game8)\b/giu, '')
      .replace(/\s+/gu, ' ')
      .trim()
  for (const [alias, name] of discSetAliases)
    text = text.replace(new RegExp(`\\b${escapedAlias(alias)}\\b`, 'giu'), name)
  return text
    .replace(/\d+\.\d+版攻略参考[：:]/gu, '')
    .replace(/\d+\.\d+版参考/gu, '可选方向')
    .replace(/\b(?:Icy Veins|Prydwen|Game8)\b/giu, '')
    .replace(/\bDPS\b/giu, '输出')
    .replace(/\bEX\b/giu, '强化特殊技')
    .replace(/\s+/gu, ' ')
    .trim()
}
function removeRepeatedSetCombination(value: string) {
  const text = localizeDiscTerms(value)
    .replace(/^(?:游戏内推荐|推荐搭配)\s*[：:]\s*/u, '')
    .replace(/[。.;；]\s*$/u, '')
    .trim()
  const marker = text.search(/[（(；;，,。：:]/u)
  if (marker > 0 && /\d+\s*件/u.test(text.slice(0, marker))) {
    const delimiter = text[marker]
    if (delimiter === '（' || delimiter === '(') {
      const end = text.indexOf(delimiter === '（' ? '）' : ')', marker + 1)
      if (end > marker)
        return `${text.slice(marker + 1, end)}${text.slice(end + 1)}`
          .replace(/^[；;。\s]+/u, '')
          .trim()
    }
    return text.slice(marker + 1).trim()
  }
  return /^[^；;。]*\d+\s*件[^；;。]*$/u.test(text) ? '' : text
}
function informativeExplanation(value: string | undefined) {
  if (!value) return ''
  const text = removeRepeatedSetCombination(value)
  if (getAppLocale() === 'en') return /[A-Za-z]/u.test(text) ? text : ''
  if (!/[\u3400-\u9fff]/u.test(text)) return ''
  return (text.match(/[^；;。]+[；;。]?/gu) ?? [])
    .filter((c) => /[\u3400-\u9fff]/u.test(c))
    .join('')
    .replace(/^[；;。\s]+|[；;。\s]+$/gu, '')
    .replace(/[；;]{2,}/gu, '；')
}
// These source-provenance notes do not describe a choice or condition for the player.
const internalDirectionNotes = [
  /仅沿用已成形的一般培养参考[；;]\s*原来源版本保留，不证明\s*\d+\.\d+\s*meta、运行时、Formal、Import或精确DPS[。.]?/gu,
  /游戏内slot4\/slot2表示4件\/2件套[；;]part4\/part5\/part6按属性合法性映射，不作物理盘位[。.]?/gu,
  /HoyoBuild页面标记Version\s*\d+\.\d+[；;]只采用页面明确列出的4\+2套装分支、件数、主副词与条件[。.]?/gu,
  /页面引用Prydwen、Game8或Icy Veins不另计独立来源[；;]不继承Tier、DPS(?:、使用率)?或最佳队伍声明[。.]?/gu,
  /\d+\.\d+页面的明确构筑与已锁定机制交叉核对[；;]不据此声明全队强度、全局最优或完整循环[。.]?/gu,
  /HoyoBuild页面标记Version\s*\d+\.\d+[；;]主副词与\d+级参考面板只用于攻略候选[。.]?/gu,
]
function playerDirectionNote(note: string | undefined) {
  let text = note ?? ''
  for (const pattern of internalDirectionNotes) text = text.replace(pattern, '')
  text = text.replace(/^[；;。\s]+|[；;。\s]+$/gu, '').replace(/[；;]{2,}/gu, '；')
  return text ? playerGuideText(text) : ''
}
type DiscSet = DiscGuide['sets'][number]
type DiscPiece = {
  entityId: string
  name: string
  effect: string
  count: 2 | 4
}
type DiscOption = Pick<
  DiscSet,
  | 'label'
  | 'warehouseRank'
  | 'recommendationPriority'
  | 'recommendationExplicitlyRanked'
  | 'recommendationPurpose'
  | 'recommendationConditionHint'
  | 'recommendationExplanation'
  | 'twoPiecePriority'
> & {
  pieces: DiscPiece[]
  fourPiece?: DiscPiece
  twoPiece?: DiscPiece
}
const effectKey = (piece: { entityId: string; count: number; effect: string }) =>
  JSON.stringify([piece.entityId, piece.count, piece.effect])

const purposeOrder = (option: DiscOption) =>
  option.recommendationPurpose === 'historical'
    ? 3
    : option.recommendationPurpose === 'conditional'
      ? 2
      : option.recommendationPurpose === 'transition'
        ? 1
        : 0
const sourcePriority = (option: DiscOption) =>
  option.recommendationExplicitlyRanked && Number.isFinite(option.recommendationPriority)
    ? option.recommendationPriority!
    : Infinity
const secondaryOrder = (option: DiscOption) => option.twoPiecePriority?.order ?? Infinity

function optionPriorityLabel(set: DiscOption) {
  const locale = getAppLocale()
  if (set.recommendationPurpose === 'transition')
    return translate('dev.discGuide.priorityTransition', undefined, locale)
  if (set.recommendationPurpose === 'conditional')
    return translate('dev.discGuide.priorityConditional', undefined, locale)
  if (set.recommendationPurpose === 'historical')
    return translate('dev.discGuide.priorityHistorical', undefined, locale)
  if (set.recommendationExplicitlyRanked)
    return translate(
      set.recommendationPriority === 0
        ? 'dev.discGuide.priorityPrimary'
        : 'dev.discGuide.priorityAlt',
      undefined,
      locale,
    )
  return /达标|不足|先核对|来源条件|软参考/u.test(set.twoPiecePriority?.label ?? '')
    ? translate('dev.discGuide.priorityByStats', undefined, locale)
    : ''
}

type PairOption = DiscOption & {
  fourPiece: DiscPiece
  twoPiece: DiscPiece
}
type PrimarySetGroup = {
  key: string
  primary: DiscPiece
  options: PairOption[]
}

const isPairOption = (option: DiscOption): option is PairOption =>
  Boolean(option.fourPiece && option.twoPiece)
const isCompositeOption = (option: DiscOption) => !option.fourPiece && option.pieces.length > 1
/** Keep choices visible and the complete explanation beside the choice it describes. */
export function DevelopmentDiscGuide({
  guide,
  onSelectDirection,
  buildChoices,
}: {
  guide: DiscGuide
  onSelectDirection?: (directionId: string) => void | Promise<void>
  buildChoices?: ReactNode
}) {
  const { t } = useI18n()
  const copy = useSecondarySurfaceCopy()
  const { driveDiscSetName } = useEntityLocalization()
  const choiceId = useId()
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)
  const directionNote = playerDirectionNote(guide.directionNote)
  const rawOptions: DiscOption[] = guide.sets.map((set) => {
    const pieces = set.pieces
      ? set.pieces
      : [
          { ...set.fourPiece, count: 4 as const },
          { ...set.twoPiece, count: 2 as const },
        ]
    return {
      ...set,
      fourPiece: set.fourPiece ? { ...set.fourPiece, count: 4 as const } : undefined,
      twoPiece: set.twoPiece ? { ...set.twoPiece, count: 2 as const } : undefined,
      pieces,
    }
  })
  // Source priority is only a presentation order, never a calculated output ranking.
  rawOptions.sort(
    (left, right) =>
      purposeOrder(left) - purposeOrder(right) ||
      sourcePriority(left) - sourcePriority(right) ||
      secondaryOrder(left) - secondaryOrder(right),
  )
  const pairOptions = rawOptions.filter(isPairOption)
  const compositeOptions = rawOptions.filter(isCompositeOption)
  const groups: PrimarySetGroup[] = []
  for (const option of pairOptions) {
    const key = option.fourPiece.entityId || option.fourPiece.name
    const existing = groups.find((group) => group.key === key)
    if (existing) existing.options.push(option)
    else groups.push({ key, primary: option.fourPiece, options: [option] })
  }
  const choices = [
    ...groups.map((group) => ({
      key: group.key,
      label: t('dev.discGuide.fourPiece', {
        name: driveDiscSetName(group.primary.entityId, group.primary.name),
      }),
    })),
    ...(compositeOptions.length
      ? [{ key: 'composite', label: t('dev.discGuide.compositeLabel') }]
      : []),
  ]
  const activeGroup = choices.find((choice) => choice.key === selectedGroup)?.key ?? choices[0]?.key
  const activePrimary = groups.find((group) => group.key === activeGroup)
  const otherConfigurationAlternatives = (guide.mainStatAlternatives ?? []).filter(
    (alternative) =>
      alternative.scope &&
      !groups.some(
        (group) =>
          alternative.scope!.primarySetIds.includes(group.primary.entityId) &&
          (!alternative.scope!.secondarySetIds ||
            group.options.some((option) =>
              alternative.scope!.secondarySetIds!.includes(option.twoPiece.entityId),
            )),
      ),
  )
  const statAlternatives = (guide.mainStatAlternatives ?? []).filter((alternative) => {
    const scope = alternative.scope
    if (!scope) return true
    return Boolean(
      activePrimary &&
      scope.primarySetIds.includes(activePrimary.primary.entityId) &&
      (!scope.secondarySetIds ||
        activePrimary.options.some((option) =>
          scope.secondarySetIds!.includes(option.twoPiece.entityId),
        )),
    )
  })
  const renderSecondaryCard = (
    set: PairOption,
    commonExplanation: string,
    commonCondition: string,
  ) => {
    const priorityLabel = optionPriorityLabel(set)
    const isTrivialSecondaryNote = (text: string) =>
      /^(?:可选副套|可选方向|备选副套|补攻击|补异常精通)[。.]?$/u.test(text)
    const explanation = informativeExplanation(set.recommendationExplanation)
    const uniqueExplanation =
      explanation === commonExplanation || isTrivialSecondaryNote(explanation) ? '' : explanation
    const rawPriorityExplanation = set.twoPiecePriority
      ? playerDiscPriorityText(set.twoPiecePriority.reason)
      : ''
    const priorityExplanation =
      !rawPriorityExplanation ||
      rawPriorityExplanation === uniqueExplanation ||
      isTrivialSecondaryNote(rawPriorityExplanation)
        ? ''
        : rawPriorityExplanation
    const condition =
      set.recommendationConditionHint !== commonCondition && set.recommendationConditionHint
        ? localizeDiscTerms(set.recommendationConditionHint)
        : ''
    const detailNotes = [uniqueExplanation, priorityExplanation].filter(Boolean)
    const inlineNote =
      detailNotes.length === 1 && detailNotes[0]!.length <= 24 && !/[；;]/u.test(detailNotes[0]!)
        ? detailNotes[0]!
        : ''
    const popoverNotes = inlineNote ? [] : detailNotes
    const fourName = driveDiscSetName(set.fourPiece.entityId, set.fourPiece.name)
    const twoName = driveDiscSetName(set.twoPiece.entityId, set.twoPiece.name)
    return (
      <li
        className="disc-guide__secondary-card"
        data-primary-set={set.fourPiece.entityId}
        data-secondary-set={set.twoPiece.entityId}
        data-purpose={set.recommendationPurpose ?? 'recommended'}
        data-condition={set.recommendationConditionHint ?? ''}
        key={JSON.stringify([
          set.label,
          set.recommendationConditionHint,
          set.recommendationExplanation,
          set.pieces.map(effectKey),
        ])}
      >
        <VisualEntityImage
          className="recommendation-item-icon"
          entityType="drive_disc_set"
          entityId={set.twoPiece.entityId}
          name={twoName}
        />
        <div className="disc-guide__secondary-copy">
          <div className="disc-guide__secondary-heading">
            <b>{t('dev.discGuide.twoPiece', { name: twoName })}</b>
            {priorityLabel ? <small className="disc-priority">{priorityLabel}</small> : null}
            {condition ? <span className="disc-guide__condition">{copy(condition)}</span> : null}
          </div>
          {set.twoPiece.effect ? (
            <p className="disc-guide__secondary-effect">
              <EffectDescription text={copy(set.twoPiece.effect).replace(/[。.]\s*$/, '')} />
            </p>
          ) : null}
          {inlineNote ? (
            <p className="disc-guide__secondary-note">
              <EffectDescription text={copy(inlineNote)} />
            </p>
          ) : null}
        </div>
        {popoverNotes.length > 0 ? (
          <ExplanationPopover
            label={t('dev.discGuide.notesLabel')}
            title={t('dev.discGuide.pairTitle', { four: fourName, two: twoName })}
          >
            {popoverNotes.map((note) => (
              <p key={note}>
                <EffectDescription text={copy(note)} />
              </p>
            ))}
          </ExplanationPopover>
        ) : null}
      </li>
    )
  }
  const renderPrimaryGroup = (group: PrimarySetGroup) => {
    const localizedExplanations = group.options.map((option) =>
      informativeExplanation(option.recommendationExplanation),
    )
    const firstExplanation = localizedExplanations[0] ?? ''
    const commonExplanation =
      firstExplanation &&
      localizedExplanations.every((explanation) => explanation === firstExplanation)
        ? firstExplanation
        : ''
    const firstCondition = group.options[0]?.recommendationConditionHint ?? ''
    const commonCondition =
      firstCondition &&
      group.options.every((option) => option.recommendationConditionHint === firstCondition)
        ? firstCondition
        : ''
    const heading = group.options.every(
      (option) =>
        option.recommendationExplicitlyRanked &&
        option.recommendationPriority === 0 &&
        option.recommendationPurpose !== 'conditional' &&
        option.recommendationPurpose !== 'transition',
    )
      ? t('dev.discGuide.primaryBest')
      : t('dev.discGuide.primaryDefault')
    const primaryName = driveDiscSetName(group.primary.entityId, group.primary.name)
    return (
      <section className="disc-guide__primary-group" data-primary-set={group.key} key={group.key}>
        <header className="disc-guide__primary-heading">
          <VisualEntityImage
            className="recommendation-item-icon"
            entityType="drive_disc_set"
            entityId={group.primary.entityId}
            name={primaryName}
          />
          <div>
            <small>{heading}</small>
            <strong>{t('dev.discGuide.fourPiece', { name: primaryName })}</strong>
          </div>
          {group.primary.effect || commonExplanation ? (
            <ExplanationPopover
              label={t('dev.discGuide.primaryInfoLabel')}
              title={t('dev.discGuide.primaryInfoTitle', { name: primaryName })}
              align="start"
            >
              {group.primary.effect ? (
                <section>
                  <strong>{t('dev.discGuide.fourPieceEffectHeading')}</strong>
                  <p>
                    <EffectDescription text={copy(group.primary.effect)} />
                  </p>
                </section>
              ) : null}
              {commonExplanation ? (
                <section>
                  <strong>{t('dev.discGuide.pairingPointsHeading')}</strong>
                  <p>
                    <EffectDescription text={copy(commonExplanation)} />
                  </p>
                </section>
              ) : null}
            </ExplanationPopover>
          ) : null}
        </header>
        {commonCondition ? (
          <p className="disc-guide__group-condition">{copy(localizeDiscTerms(commonCondition))}</p>
        ) : null}
        <ul className="disc-guide__secondary-list">
          {group.options.map((option) =>
            renderSecondaryCard(option, commonExplanation, commonCondition),
          )}
        </ul>
      </section>
    )
  }
  const renderCompositeCard = (set: DiscOption) => {
    const explanation = set.recommendationExplanation
      ? localizeDiscTerms(set.recommendationExplanation)
      : ''
    const condition = set.recommendationConditionHint
      ? localizeDiscTerms(set.recommendationConditionHint)
      : ''
    return (
      <section
        className="disc-guide__composite-option"
        data-pieces={set.pieces.map((piece) => piece.entityId).join('|')}
        data-purpose={set.recommendationPurpose ?? 'recommended'}
        data-condition={set.recommendationConditionHint ?? ''}
        key={JSON.stringify(set.pieces.map(effectKey))}
      >
        {(set.pieces.length > 3 && compositeOptions.length > 1) ||
        condition ||
        set.recommendationPurpose === 'conditional' ? (
          <div className="disc-guide__secondary-heading">
            {set.recommendationPurpose === 'conditional' ? (
              <small className="disc-priority">{t('dev.discGuide.priorityConditional')}</small>
            ) : null}
            {set.pieces.length > 3 && compositeOptions.length > 1 ? (
              <span>{t('dev.discGuide.pickThree')}</span>
            ) : null}
            {condition ? <span className="disc-guide__condition">{copy(condition)}</span> : null}
          </div>
        ) : null}
        <ul className="disc-guide__secondary-list disc-guide__composite-list">
          {set.pieces.map((piece) => {
            const pieceName = driveDiscSetName(piece.entityId, piece.name)
            return (
              <li className="disc-guide__secondary-card" key={effectKey(piece)}>
                <VisualEntityImage
                  className="recommendation-item-icon"
                  entityType="drive_disc_set"
                  entityId={piece.entityId}
                  name={pieceName}
                />
                <div className="disc-guide__secondary-copy">
                  <div className="disc-guide__secondary-heading">
                    <b>{t('dev.discGuide.twoPiece', { name: pieceName })}</b>
                  </div>
                  {piece.effect ? (
                    <p className="disc-guide__secondary-effect">
                      <EffectDescription text={copy(piece.effect)} />
                    </p>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
        {explanation ? (
          <ExplanationPopover label={t('dev.discGuide.notesLabel')}>
            <p>
              <EffectDescription text={copy(explanation)} />
            </p>
          </ExplanationPopover>
        ) : null}
      </section>
    )
  }
  return (
    <article className="loadout-recommendation-card loadout-recommendation-card--discs disc-guide">
      <header className="disc-guide__heading">
        <h3>{t('dev.discGuide.heading')}</h3>
        <div className="disc-guide__actions">
          {directionNote || otherConfigurationAlternatives.length ? (
            <ExplanationPopover
              label={t('dev.discGuide.notesLabel')}
              title={t('dev.discGuide.notesTitle')}
            >
              {otherConfigurationAlternatives.map((alternative) => (
                <section key={alternative.sourceId} data-main-stat-source={alternative.sourceId}>
                  <strong>{t('dev.discGuide.otherConfig', { label: alternative.label })}</strong>
                  <p>{playerGuideText(alternative.condition)}</p>
                </section>
              ))}
              {directionNote ? (
                <p>
                  <EffectDescription text={directionNote} />
                </p>
              ) : null}
            </ExplanationPopover>
          ) : null}
        </div>
      </header>
      {buildChoices}
      {guide.unavailableReason && <p role="status">{guide.unavailableReason}</p>}
      {choices.length > 1 ? (
        <div
          className="disc-guide__choices"
          role="group"
          aria-label={t('dev.discGuide.primaryChoicesAria')}
        >
          {choices.map((choice, index) => (
            <button
              type="button"
              key={choice.key}
              aria-pressed={choice.key === activeGroup}
              aria-controls={`${choiceId}-${index}`}
              onClick={() => {
                if (choice.key !== activeGroup) setSelectedGroup(choice.key)
              }}
            >
              {choice.label}
            </button>
          ))}
        </div>
      ) : null}
      <DevelopmentDiscMainStats
        mainStats={guide.mainStats}
        alternatives={statAlternatives}
        groupKey={activeGroup}
        onSelectDirection={onSelectDirection}
      />
      <div
        className="disc-guide__groups"
        key={activeGroup}
        data-motion-selection={selectedGroup === activeGroup ? '' : undefined}
      >
        {groups.map((group, index) => (
          <div id={`${choiceId}-${index}`} key={group.key} hidden={activeGroup !== group.key}>
            {renderPrimaryGroup(group)}
          </div>
        ))}
        {compositeOptions.length ? (
          <div id={`${choiceId}-${groups.length}`} hidden={activeGroup !== 'composite'}>
            <section className="disc-guide__primary-group disc-guide__primary-group--composite">
              <header className="disc-guide__primary-heading">
                <div>
                  <strong>{t('dev.discGuide.compositeLabel')}</strong>
                  {compositeOptions.length === 1 && compositeOptions[0]!.pieces.length > 3 ? (
                    <small>{t('dev.discGuide.pickThree')}</small>
                  ) : null}
                </div>
              </header>
              <div className="disc-guide__composite-options">
                {compositeOptions.map(renderCompositeCard)}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </article>
  )
}
