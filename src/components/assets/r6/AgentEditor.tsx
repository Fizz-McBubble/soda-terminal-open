import { useState } from 'react'
import { ExplanationPopover } from '../../ExplanationPopover'
import {
  applyPublicMindscapeSkillLevelChange as applyMindscapeSkillLevelChange,
  getPublicDefaultAgentSkillLevels as getDefaultAgentSkillLevels,
  getPublicAgentSkillMaxFor as getAgentSkillMaxFor,
} from '../../../application/publicAssetAgentProgression'
import { CatalogReferencePanel } from './CatalogReference'
import { resolveRosterPotentialImage } from '../../../accounts/rosterFacts'
import { getAgentSpecialtyLabel } from '../../../i18n/localizedRosterNames'
import { Field, Identity, Save } from './EditorShared'
import { SelectMenu } from './SelectMenu'
import { WEngineAssignmentField } from './WEngineAssignmentField'
import { useDraft } from './state'
import { legalAscensionsForLevel } from '../../../gameDataPacks/panel/wEngineGrowth'
import { hasObservedAgentField } from '../../../accounts/observedAgentFacts'
import { useEntityLocalization, useI18n } from '../../../i18n'
import type { AgentDraft, AssetGoldenProps, CatalogItem } from './types'
import './AgentEditor.css'

export function AgentEditor({
  props,
  item,
  purpose = 'assets',
  onCancel,
}: {
  props: Pick<AssetGoldenProps, 'accountId' | 'roster' | 'catalog' | 'onSave'>
  item: CatalogItem
  purpose?: 'assets' | 'current'
  onCancel?: () => void
}) {
  const { locale, t } = useI18n()
  const { specialtyLabel } = useEntityLocalization()
  const source = props.roster.agents.find((x) => x.agentId === item.stableId)!
  const [view, setView] = useState<'edit' | 'reference'>('edit')
  const revision = JSON.stringify({ source })
  const current = {
    ...source,
    skillLevels: { ...source.skillLevels },
    wEngineRefinement: source.wEngineDetails.refinement,
    wEngineLevel: source.wEngineDetails.level,
    wEngineLevelManuallySet: false,
    wEngineAscensionManuallySet: false,
    ...('ascension' in source.wEngineDetails
      ? { wEngineAscension: source.wEngineDetails.ascension }
      : {}),
    wEngineCatalogId: source.wEngineDetails.id,
    wEngineRefinementManuallySet: false,
  }
  const { draft, dirty, setDraft, baseRevision, stale, rebase } = useDraft<AgentDraft>(
    current,
    revision,
    JSON.stringify([props.accountId, item.stableId]),
    { retainOnUnmount: purpose === 'assets' },
  )
  const showPotentialImage = Boolean(item.supportsPotentialImage && draft.owned)
  const potentialImage = draft.potentialImage
  const skillMax = (field: 'basic' | 'dodge' | 'assist' | 'special' | 'chain') =>
    getAgentSkillMaxFor(field, draft.mindscape)
  const resolvedSpecialty =
    locale === 'en' ? specialtyLabel(item.specialty) : getAgentSpecialtyLabel(item.specialty)
  const agentMeta = `${t('assets.card.rarityRank', { rarity: item.rarity ?? '' })} · ${resolvedSpecialty}`
  if (props.accountId === 'no-account') {
    return (
      <div className="agent-editor" data-purpose={purpose}>
        <div className="agent-editor__content">
          <div className="asset-editor-heading">
            {Identity(item, agentMeta, t('assets.editor.scopeCatalogPreview'))}
          </div>
          <CatalogReferencePanel item={item} />
          <p className="selection-context">{t('assets.editor.agentNoAccountHint')}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="agent-editor" data-purpose={purpose}>
      <div className="agent-editor__content">
        <div className="asset-editor-heading">{Identity(item, agentMeta)}</div>
        {view === 'edit' ? (
          <>
            {dirty ? (
              <p
                className="agent-editor-state"
                data-state="dirty"
                role="status"
                aria-live="polite"
              >
                <span>{t('assets.editor.agentDirty')}</span>
              </p>
            ) : null}
            {stale && (
              <p className="draft-stale" role="alert">
                {t('assets.editor.agentStale')}
              </p>
            )}
            <section className="editor-section agent-editor-progress">
              <div className="agent-editor-section-head">
                <h3>{t('assets.editor.agentProgressHeading')}</h3>
                {item.rarity === 'A' && draft.owned ? (
                  <ExplanationPopover
                    className="agent-editor-baseline-popover"
                    label={t('assets.editor.agentARankBaselineLabel')}
                    title={t('assets.editor.agentARankBaselineTitle')}
                    align="end"
                  >
                    <p>{t('assets.editor.agentARankBaseline')}</p>
                  </ExplanationPopover>
                ) : null}
              </div>
              <div className={`fields${showPotentialImage ? '' : ' three'}`}>
                <label className="field">
                  <span>{t('assets.editor.agentOwnedLabel')}</span>
                  <SelectMenu
                    label={t('assets.editor.agentOwnedLabel')}
                    value={draft.owned ? 'yes' : 'no'}
                    options={[
                      { value: 'yes', label: t('assets.filter.owned') },
                      { value: 'no', label: t('assets.filter.unowned') },
                    ]}
                    onChange={(value) => {
                      const owned = value === 'yes'
                      if (!owned || draft.owned) {
                        setDraft({ ...draft, owned })
                        return
                      }
                      const preserveProgression =
                        source.progressionManuallySet === true ||
                        source.manualSource === 'manual_override' ||
                        source.source === 'showcase' ||
                        source.source === 'roster_snapshot' ||
                        source.source === 'external_export'
                      const mindscape =
                        item.rarity === 'A' &&
                        !preserveProgression &&
                        !hasObservedAgentField(source, 'mindscape')
                          ? 6
                          : draft.mindscape
                      const defaults = getDefaultAgentSkillLevels(item.rarity, mindscape)
                      const skillLevels = Object.fromEntries(
                        Object.entries(defaults).map(([field, value]) => [
                          field,
                          preserveProgression ||
                          hasObservedAgentField(
                            source,
                            `skillLevels.${field as keyof typeof defaults}`,
                          )
                            ? (draft.skillLevels[field as keyof typeof defaults] ?? value)
                            : value,
                        ]),
                      ) as typeof defaults
                      setDraft({
                        ...draft,
                        owned,
                        mindscape,
                        progressionManuallySet:
                          preserveProgression && source.progressionManuallySet === true,
                        ...(item.supportsPotentialImage
                          ? {
                              potentialImage:
                                preserveProgression ||
                                hasObservedAgentField(source, 'potentialImage')
                                  ? draft.potentialImage
                                  : resolveRosterPotentialImage(
                                      item.stableId,
                                      draft.potentialImage,
                                    ),
                            }
                          : {}),
                        skillLevels: {
                          ...skillLevels,
                          core:
                            preserveProgression || hasObservedAgentField(source, 'skillLevels.core')
                              ? (draft.skillLevels.core ?? 7)
                              : 7,
                        },
                      })
                    }}
                  />
                </label>
                <Field
                  label={t('assets.editor.agentLevelLabel')}
                  value={draft.level}
                  min={1}
                  max={60}
                  onChange={(level) => {
                    const stages = legalAscensionsForLevel(level)
                    setDraft({
                      ...draft,
                      level,
                      ascension:
                        draft.ascension != null && stages.includes(draft.ascension)
                          ? draft.ascension
                          : stages.length === 1
                            ? stages[0]
                            : null,
                    })
                  }}
                />
                <label className="field">
                  <span>{t('assets.editor.agentMindscapeLabel')}</span>
                  <SelectMenu
                    label={t('assets.editor.agentMindscapeLabel')}
                    value={String(draft.mindscape)}
                    options={Array.from({ length: 7 }, (_, index) => ({
                      value: String(index),
                      label: String(index),
                    }))}
                    onChange={(value) => {
                      const mindscape = Number(value)
                      const skillLevels = applyMindscapeSkillLevelChange(
                        draft.skillLevels,
                        draft.mindscape,
                        mindscape,
                      )
                      setDraft({
                        ...draft,
                        mindscape,
                        skillLevels,
                        progressionManuallySet: true,
                        manualProgression: { ...draft.manualProgression, mindscape },
                      })
                    }}
                  />
                </label>
                {showPotentialImage && (
                  <label className="field">
                    <span>{t('assets.editor.agentPotentialLabel')}</span>
                    <SelectMenu
                      label={t('assets.editor.agentPotentialLabel')}
                      value={potentialImage == null ? 'unknown' : String(potentialImage)}
                      options={[
                        { value: 'unknown', label: t('assets.editor.agentPotentialUnknown') },
                        { value: '0', label: t('assets.editor.agentPotentialZero') },
                        ...Array.from({ length: 6 }, (_, index) => ({
                          value: String(index + 1),
                          label: String(index + 1),
                        })),
                      ]}
                      onChange={(value) => {
                        const potentialImage = value === 'unknown' ? undefined : Number(value)
                        const manualProgression = { ...draft.manualProgression }
                        if (potentialImage === undefined) delete manualProgression.potentialImage
                        else manualProgression.potentialImage = potentialImage
                        setDraft({ ...draft, potentialImage, manualProgression })
                      }}
                    />
                  </label>
                )}
              </div>
            </section>
            <section className="editor-section agent-editor-skills">
              <h3>{t('assets.editor.agentSkillsHeading')}</h3>
              <div className="fields three">
                <Field
                  label={t('assets.editor.skillBasic')}
                  value={draft.skillLevels.basic ?? 1}
                  min={1}
                  max={skillMax('basic')}
                  onChange={(basic) =>
                    setDraft({
                      ...draft,
                      skillLevels: { ...draft.skillLevels, basic },
                      progressionManuallySet: true,
                    })
                  }
                />
                <Field
                  label={t('assets.editor.skillDodge')}
                  value={draft.skillLevels.dodge ?? 1}
                  min={1}
                  max={skillMax('dodge')}
                  onChange={(dodge) =>
                    setDraft({
                      ...draft,
                      skillLevels: { ...draft.skillLevels, dodge },
                      progressionManuallySet: true,
                    })
                  }
                />
                <Field
                  label={t('assets.editor.skillAssist')}
                  value={draft.skillLevels.assist ?? 1}
                  min={1}
                  max={skillMax('assist')}
                  onChange={(assist) =>
                    setDraft({
                      ...draft,
                      skillLevels: { ...draft.skillLevels, assist },
                      progressionManuallySet: true,
                    })
                  }
                />
                <Field
                  label={t('assets.editor.skillSpecial')}
                  value={draft.skillLevels.special ?? 1}
                  min={1}
                  max={skillMax('special')}
                  onChange={(special) =>
                    setDraft({
                      ...draft,
                      skillLevels: { ...draft.skillLevels, special },
                      progressionManuallySet: true,
                    })
                  }
                />
                <Field
                  label={t('assets.editor.skillChain')}
                  value={draft.skillLevels.chain ?? 1}
                  min={1}
                  max={skillMax('chain')}
                  onChange={(chain) =>
                    setDraft({
                      ...draft,
                      skillLevels: { ...draft.skillLevels, chain },
                      progressionManuallySet: true,
                    })
                  }
                />
                <Field
                  label={t('assets.editor.skillCore')}
                  value={draft.skillLevels.core ?? 1}
                  min={1}
                  max={7}
                  onChange={(core) =>
                    setDraft({
                      ...draft,
                      skillLevels: { ...draft.skillLevels, core },
                      progressionManuallySet: true,
                    })
                  }
                />
              </div>
            </section>
            <section className="editor-section">
              <h3>{t('assets.editor.agentWEngineHeading')}</h3>
              <div className="relation">
                <WEngineAssignmentField
                  agent={item}
                  roster={props.roster}
                  catalog={props.catalog.wengines}
                  draft={draft}
                  onChange={(next) => setDraft({ ...draft, ...next })}
                />
              </div>
            </section>
          </>
        ) : (
          <CatalogReferencePanel
            item={item}
            agentView={purpose === 'current' ? 'skills' : 'full'}
            agentProgress={draft}
          />
        )}
      </div>
      <div className="agent-editor__actions">
        {import.meta.env.VITE_SODA_PUBLIC_BUILD !== 'true' && (
          <button
            className="button button--quiet agent-editor__view-toggle"
            type="button"
            onClick={() => setView(view === 'edit' ? 'reference' : 'edit')}
          >
            {view === 'reference'
              ? t('assets.editor.agentBackToEdit')
              : purpose === 'current' && import.meta.env.VITE_SODA_COMMUNITY_BUILD !== 'true'
                ? t('assets.editor.agentViewSkillsAndPotential')
                : t('assets.editor.agentViewReference')}
          </button>
        )}
        <div className="agent-editor__save-actions">
          {onCancel && (
            <button className="button" type="button" onClick={onCancel}>
              {t('assets.editor.agentCancelEdit')}
            </button>
          )}
          <div hidden={view !== 'edit'}>
            <Save
              disabled={view !== 'edit'}
              label={t('assets.editor.agentSave')}
              onSave={async () => {
                const savedRevision = await props.onSave({
                  kind: 'agents',
                  stableId: item.stableId,
                  baseRevision,
                  draft,
                })
                if (typeof savedRevision === 'string') rebase(draft, savedRevision)
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
