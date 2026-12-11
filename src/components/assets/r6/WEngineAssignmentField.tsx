import { agentCatalog, getAgentSpecialtyLabel } from '../../../i18n/localizedRosterNames'
import { legalAscensionsForLevel } from '../../../gameDataPacks/panel/wEngineGrowth'
import { useEntityLocalization, useI18n } from '../../../i18n'
import { SelectMenu, type SelectMenuOption } from './SelectMenu'
import type { AgentWEngineDraft } from '../../../accounts/wEngineAssignment'
import type { AccountRoster } from '../../../assault/types'
import type { CatalogItem } from './types'

const currentSignatureWEngineByAgentId: Readonly<Record<string, string>> = {
  'agent-remielle': 'wengine-14158',
}
const catalogWEngineOptionPrefix = 'catalog-wengine:'
function ascensionsForLevel(level: number | null | undefined): number[] {
  return level == null ? [] : legalAscensionsForLevel(level, true)
}
function signatureWEngineId(agentId: string) {
  const agent = agentCatalog.find(([stableId]) => stableId === agentId)
  if (!agent) return currentSignatureWEngineByAgentId[agentId]
  const externalStem = agent[3].slice(0, 3)
  return `wengine-${agent[4] === 'S' ? '14' : '13'}${externalStem}`
}
function normalizedSpecialty(value: string | null | undefined) {
  return value === 'attack' ? 'damage' : value
}
function specialtyMatches(agentSpecialty: string | null, engineSpecialty: string | null) {
  const agent = normalizedSpecialty(agentSpecialty)
  return agent != null && agent === normalizedSpecialty(engineSpecialty)
}

export function WEngineAssignmentField({
  agent,
  catalog,
  draft,
  onChange,
}: {
  agent: CatalogItem
  roster: AccountRoster
  catalog: CatalogItem[]
  draft: AgentWEngineDraft
  onChange: (next: AgentWEngineDraft) => void
}) {
  const { locale, t } = useI18n()
  const { wEngineName, specialtyLabel } = useEntityLocalization()
  const formatSpecialty = (specialty: string | null | undefined) =>
    locale === 'en' ? specialtyLabel(specialty) : getAgentSpecialtyLabel(specialty)
  const engineById = new Map(catalog.map((engine) => [engine.stableId, engine]))
  const signatureId = signatureWEngineId(agent.stableId)
  const recordableEngines = [...catalog].sort((left, right) => {
    const category = (engine: CatalogItem) =>
      engine.stableId === signatureId
        ? 0
        : engine.rarity === 'S'
          ? 1
          : engine.rarity === 'A'
            ? 2
            : 3
    return category(left) - category(right) || catalog.indexOf(left) - catalog.indexOf(right)
  })
  const groupFor = (engine: CatalogItem) =>
    engine.stableId === signatureId
      ? t('assets.editor.wengineSignatureGroup')
      : t('assets.card.rarityRank', { rarity: engine.rarity ?? '?' })
  const defaultRefinement = (engine: CatalogItem) => (engine.rarity === 'S' ? 1 : 5)
  const options: SelectMenuOption[] = [
    { value: '', label: t('assets.editor.wengineNoneOption') },
    ...recordableEngines.map((engine) => {
      const displayName = wEngineName(engine.stableId, engine.playerName)
      return {
        value: `${catalogWEngineOptionPrefix}${engine.stableId}`,
        label: `${t('assets.editor.wengineOptionSummary', {
          name: displayName,
          rarity: engine.rarity ?? '',
          refinement: defaultRefinement(engine),
        })}${
          specialtyMatches(agent.specialty, engine.specialty)
            ? ''
            : t('assets.editor.wengineMismatchOption', {
                specialty: formatSpecialty(engine.specialty),
              })
        }`,
        group: groupFor(engine),
        visual: {
          entityId: engine.stableId,
          name: displayName,
        },
      }
    }),
  ]
  const selected = draft.wEngineCatalogId
    ? `${catalogWEngineOptionPrefix}${draft.wEngineCatalogId}`
    : ''
  const selectedEngine = draft.wEngineCatalogId ? engineById.get(draft.wEngineCatalogId) : undefined
  const selectedEngineName = selectedEngine
    ? wEngineName(selectedEngine.stableId, selectedEngine.playerName)
    : undefined
  const selectedSpecialtyMismatch = Boolean(
    selectedEngine && !specialtyMatches(agent.specialty, selectedEngine.specialty),
  )
  return (
    <div className="relation-row relation-row--engine wengine-assignment-field f5v-wengine-assignment">
      <label className="field wengine-assignment-field__selector">
        <span>{t('assets.editor.wengineCurrentLabel')}</span>
        <SelectMenu
          label={t('assets.editor.wengineSelectAria')}
          value={selected}
          selectedLabel={
            selectedEngineName
              ? `${selectedEngineName}${
                  selectedSpecialtyMismatch ? t('assets.editor.wengineMismatchShort') : ''
                }`
              : undefined
          }
          options={options}
          onChange={(selection) => {
            const catalogId = selection.startsWith(catalogWEngineOptionPrefix)
              ? selection.slice(catalogWEngineOptionPrefix.length)
              : null
            const engine = catalogId ? engineById.get(catalogId) : null
            onChange({
              wEngineCopyId: null,
              wEngineCatalogId: catalogId,
              wEngineLevel: catalogId ? 60 : null,
              // Selecting this option explicitly accepts its displayed Lv60/refinement.
              wEngineLevelManuallySet: Boolean(engine),
              wEngineAscension: engine ? 5 : null,
              wEngineAscensionManuallySet: Boolean(engine),
              wEngineRefinement: engine ? defaultRefinement(engine) : null,
              wEngineRefinementManuallySet: Boolean(engine),
            })
          }}
        />
        {selectedSpecialtyMismatch ? (
          <small>
            {t('assets.editor.wengineMismatchHint', {
              specialty: formatSpecialty(selectedEngine?.specialty),
            })}
          </small>
        ) : null}
      </label>
      {draft.wEngineCatalogId && (
        <div className="wengine-assignment-field__levels">
          <label className="field">
            <span>{t('assets.editor.wengineLevel')}</span>
            <input
              aria-label={t('assets.editor.wengineLevel')}
              type="number"
              min="0"
              max="60"
              value={draft.wEngineLevel ?? ''}
              onChange={(event) => {
                const level = event.target.value === '' ? null : Number(event.target.value)
                const stages = ascensionsForLevel(level)
                const ascension =
                  draft.wEngineAscension != null && stages.includes(draft.wEngineAscension)
                    ? draft.wEngineAscension
                    : stages.length === 1
                      ? stages[0]
                      : null
                onChange({
                  ...draft,
                  wEngineLevel: level,
                  wEngineLevelManuallySet: true,
                  wEngineAscension: ascension,
                  wEngineAscensionManuallySet: ascension !== draft.wEngineAscension,
                })
              }}
            />
          </label>
          <label className="field">
            <span>{t('assets.editor.wengineRefinement')}</span>
            <input
              aria-label={t('assets.editor.wengineRefinement')}
              type="number"
              min="1"
              max="5"
              value={draft.wEngineRefinement ?? ''}
              onChange={(event) =>
                onChange({
                  ...draft,
                  wEngineRefinement: event.target.value === '' ? null : Number(event.target.value),
                  wEngineRefinementManuallySet: true,
                })
              }
            />
          </label>
        </div>
      )}
    </div>
  )
}
