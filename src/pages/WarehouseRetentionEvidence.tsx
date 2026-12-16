import { resolveDriveDiscSetName } from '../i18n/entityDictionary'
import { Link, useInRouterContext } from 'react-router-dom'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { fitFloatingLayer, getEffectiveZoom } from '../components/floatingLayerGeometry'
import type { DriveDisc } from '../domain/schemas'
import type { RetentionBlocker } from '../warehouse/absoluteDiscRetentionContract'
import type { WarehouseAbsoluteRetentionEvidence } from '../warehouse/discWarehouseEvidence'
import { retentionUseMatchesRecommendedSet } from '../warehouse/warehouseRetentionSetRelation'
import { readableAgentName } from './warehouseFactLabels'
import {
  blockerText,
  branchLabel,
  playerRetentionCopy,
  retentionMatch,
  readableDetail,
} from './warehouseRetentionCopy'
import { RetentionScoreDetails, RetentionSourceDetails } from './WarehouseRetentionDetails'
import { WarehouseRetentionUse } from './WarehouseRetentionUse'
import { getAppLocale, translate, useI18n } from '../i18n'

type Use = WarehouseAbsoluteRetentionEvidence['leadingUses'][number]
const useStateOrder: Record<NonNullable<Use['useState']>, number> = {
  valid: 0,
  conditional: 1,
  missing_fact: 2,
  incompatible: 3,
}

function retentionUseCount(uses: Use[]) {
  const locale = getAppLocale()
  const pending = uses.filter((use) => use.useState === 'missing_fact').length
  if (pending === uses.length)
    return translate('warehouse.retention.pendingUsesAll', { count: pending }, locale)
  if (pending > 0)
    return translate('warehouse.retention.pendingUsesSome', { total: uses.length, pending }, locale)
  return translate('warehouse.retention.recommendedUses', { count: uses.length }, locale)
}

function retentionUseLabel(use: Use) {
  return readableDetail(
    use.profileLabel ??
      use.guidance?.profileLabel ??
      use.profileDimensions?.[0] ??
      branchLabel(use.profileId) ??
      '相关构筑',
  )
}

function branchDescription(use: Use) {
  const plan = use.guidance?.branchSetPlan
  const english = getAppLocale() === 'en'
  if (
    plan &&
    (english || /[◆●»【】]/u.test(use.profileLabel ?? use.guidance?.profileLabel ?? ''))
  ) {
    const names = (sets: typeof plan.primarySets) =>
      sets
        .map((set) => resolveDriveDiscSetName(set.id, set.name ?? ''))
        .filter(Boolean)
        .join(' / ')
    const primary = names(plan.primarySets),
      secondary = names(plan.secondarySets)
    const pieces = plan.pattern === '2+2+2' ? 2 : 4
    const part = (qty: number, sets: string) =>
      english ? qty + '× ' + sets : sets + (qty === 2 ? '二件套' : '四件套')
    if (primary)
      return [part(pieces, primary), secondary && part(2, secondary)].filter(Boolean).join(' + ')
  }
  if (english) return branchLabel(use.profileId) ?? 'Build'
  const label = retentionUseLabel(use)
  const distinction = [...(use.profileDimensions ?? []), ...(use.guidance?.profileDimensions ?? [])]
    .map(readableDetail)
    .find((detail) => detail && !label.includes(detail))
  return distinction ? `${label} · ${distinction}` : label
}

function blockerKey(blocker: RetentionBlocker) {
  return `${blocker.profileId ?? ''}|${blocker.field}|${blocker.predicateId}`
}

function RetentionAgentDialog({
  id,
  evidence,
  agentUses,
  owned,
  disc,
  discLevel,
  trigger,
  onClose,
}: {
  id: string
  evidence: WarehouseAbsoluteRetentionEvidence
  agentUses: Use[]
  owned: boolean
  disc?: DriveDisc
  discLevel: number
  trigger: HTMLElement | null
  onClose: () => void
}) {
  const { t } = useI18n()
  const canNavigate = useInRouterContext()
  const panelRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])
  const [selectedProfileId, setSelectedProfileId] = useState(agentUses[0]!.profileId)
  const selected = agentUses.find((use) => use.profileId === selectedProfileId) ?? agentUses[0]!
  const agentName = readableAgentName(selected.agentId)
  const allBlockers = [...(evidence.blockedBy ?? [])]
  const blockers = [
    ...new Map(
      [...allBlockers, ...(selected.blockers ?? [])]
        .filter(
          (blocker) =>
            blockerText(blocker) !== null &&
            (!blocker.profileId || blocker.profileId === selected.profileId),
        )
        .map((blocker) => [blockerKey(blocker), blocker]),
    ).values(),
  ]

  useEffect(() => {
    const previouslyFocused = trigger
    closeRef.current?.focus()
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((node) => node.offsetParent !== null)
        if (!focusable.length) return
        const first = focusable[0]!
        const last = focusable[focusable.length - 1]!
        if (
          event.shiftKey &&
          (document.activeElement === first || !panelRef.current.contains(document.activeElement))
        ) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    const handleOutside = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !panelRef.current?.contains(event.target) &&
        !trigger?.contains(event.target)
      )
        onCloseRef.current()
    }
    document.addEventListener('mousedown', handleOutside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleOutside)
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [trigger])

  useLayoutEffect(() => {
    const position = () => {
      const panel = panelRef.current
      if (!panel || !trigger?.isConnected) return
      const scale = getEffectiveZoom(panel)
      const scrollTop = panel.scrollTop
      const scrollLeft = panel.scrollLeft
      panel.style.maxHeight = ''
      const bounds = panel.getBoundingClientRect()
      const fitted = fitFloatingLayer({
        anchor: trigger.getBoundingClientRect(),
        width: bounds.width,
        height: bounds.height,
        scale,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        align: 'start',
      })
      panel.style.left = `${fitted.left}px`
      panel.style.top = `${fitted.top}px`
      panel.style.maxHeight = `${fitted.maxHeight}px`
      panel.style.visibility = 'visible'
      panel.scrollTop = scrollTop
      panel.scrollLeft = scrollLeft
    }
    position()
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && panelRef.current?.contains(event.target)) return
      position()
    }
    window.addEventListener('resize', position)
    window.addEventListener('scroll', onScroll, true)
    panelRef.current?.addEventListener('toggle', position, true)
    let resizeFrame: number | undefined
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            if (resizeFrame !== undefined) return
            resizeFrame = window.requestAnimationFrame(() => {
              resizeFrame = undefined
              position()
            })
          })
    if (panelRef.current && observer) {
      observer.observe(panelRef.current)
      Array.from(panelRef.current.children).forEach((child) => observer.observe(child))
    }
    if (trigger) observer?.observe(trigger)
    const currentPanel = panelRef.current
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', onScroll, true)
      currentPanel?.removeEventListener('toggle', position, true)
      observer?.disconnect()
      if (resizeFrame !== undefined) window.cancelAnimationFrame(resizeFrame)
    }
  }, [trigger, selectedProfileId])

  return createPortal(
    <div className="f5v-shell warehouse-retention__floating-host">
      <section
        id={id}
        ref={panelRef}
        role="dialog"
        aria-label={t('warehouse.retention.dialogAria', { agent: agentName })}
        className="warehouse-retention__agent-popover"
      >
        <header className="warehouse-retention__agent-popover-header">
          <div>
            <strong>{agentName}</strong>
            {agentUses.length > 1 ? <span>{retentionUseCount(agentUses)}</span> : null}
          </div>
          <button ref={closeRef} className="button button--quiet" type="button" onClick={onClose}>
            {t('warehouse.retention.close')}
          </button>
        </header>
        {agentUses.length > 1 ? (
          <label className="warehouse-retention__branch-select">
            <span>{t('warehouse.retention.recommendedUseLabel')}</span>
            <select
              value={selected.profileId}
              onChange={(event) => setSelectedProfileId(event.currentTarget.value)}
            >
              {agentUses.map((use, index) => (
                <option key={use.profileId} value={use.profileId}>
                  {branchDescription(use)}
                  {index ? ` · ${index + 1}` : ''}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="warehouse-action-drawer__section-heading">
          <h3>{t('warehouse.retention.statMatchHeading')}</h3>
        </div>
        <RetentionScoreDetails evidence={evidence} use={selected} />
        <WarehouseRetentionUse use={selected} disc={disc} discLevel={discLevel} />
        {canNavigate && disc && selected.useState === 'valid' && (
          <div className="warehouse-role-actions">
            <Link
              className="button button--quiet"
              to={'/development/' + encodeURIComponent(selected.agentId)}
            >
              {t('warehouse.review.build', { agent: agentName })}
            </Link>
            {owned && (
              <Link
                className="button button--quiet"
                to={
                  '/loadouts/team?' +
                  new URLSearchParams({ agent: selected.agentId, discId: disc.id })
                }
              >
                {t('warehouse.review.teams')}
              </Link>
            )}
          </div>
        )}
        {blockers.length ? (
          <details className="warehouse-retention__details">
            <summary>{t('warehouse.retention.viewConditions')}</summary>
            <RetentionSourceDetails evidence={evidence} blockers={blockers} use={selected} />
          </details>
        ) : null}
      </section>
    </div>,
    document.body,
  )
}

/** Read-only player guidance; the underlying policy and provenance stay available. */
export function WarehouseRetentionEvidence({
  evidence,
  discLevel,
  disc,
  ownedAgentIds,
  showRecommendation = true,
  showSecondaryReason = false,
  showRoles = true,
}: {
  evidence: WarehouseAbsoluteRetentionEvidence
  discLevel: number
  disc?: DriveDisc
  ownedAgentIds: ReadonlySet<string>
  showRecommendation?: boolean
  showSecondaryReason?: boolean
  showRoles?: boolean
}) {
  const { t } = useI18n()
  const dialogId = useId()
  const [openAgentTrigger, setOpenAgentTrigger] = useState<HTMLElement | null>(null)
  const [openAgentId, setOpenAgentId] = useState<string | null>(null)
  const copy = playerRetentionCopy(evidence, discLevel)
  const witnesses = new Set(evidence.witnessProfileIds ?? [])
  const rankedUses = [
    ...new Map(
      evidence.leadingUses
        .filter(
          (use) =>
            retentionUseMatchesRecommendedSet(disc?.setId ?? use.guidance?.currentSet?.id, use) &&
            use.setFit !== 'incompatible' &&
            use.mainFit !== 'incompatible',
        )
        .map((use) => [use.profileId, use] as const),
    ).values(),
  ].sort(
    (left, right) =>
      Number(witnesses.has(right.profileId)) - Number(witnesses.has(left.profileId)) ||
      Number(ownedAgentIds.has(right.agentId)) - Number(ownedAgentIds.has(left.agentId)) ||
      (useStateOrder[left.useState ?? 'valid'] ?? 4) -
        (useStateOrder[right.useState ?? 'valid'] ?? 4),
  )
  const agentIds = [...new Set(rankedUses.map((use) => use.agentId))]
  const openAgentUses = openAgentId ? rankedUses.filter((use) => use.agentId === openAgentId) : []
  const recordIssues = [
    ...new Set(
      (evidence.blockedBy ?? [])
        .filter((blocker) => blocker.kind === 'record')
        .map((blocker) => readableDetail(blocker.detail))
        .filter((detail) =>
          getAppLocale() === 'en' ? !/[\u3400-\u9fff_]/u.test(detail) : !/[a-z_]/i.test(detail),
        ),
    ),
  ]

  return (
    <section
      className="warehouse-retention warehouse-action-drawer__section"
      aria-label={
        showRoles ? t('warehouse.drawer.compatFitLabel') : t('warehouse.guidance.currentLabel')
      }
    >
      {showRecommendation ? (
        <>
          <p role="status" className="warehouse-retention__action">
            <span>{t('warehouse.retention.currentPrefix')}</span>
            <strong>{copy.title}</strong>
          </p>
          <p className="warehouse-retention__reason">{copy.explanation}</p>
          {copy.stop ? <p className="warehouse-retention__stop">{copy.stop}</p> : null}
        </>
      ) : null}
      {showSecondaryReason &&
      copy.explanation !== '这张盘正在装备。' &&
      copy.explanation !== 'This disc is currently equipped.' ? (
        <details className="warehouse-retention__details">
          <summary>{t('warehouse.retention.viewAnalysisDetails')}</summary>
          <p>{copy.explanation}</p>
        </details>
      ) : null}
      {showRoles &&
        recordIssues.map((issue) => (
          <p className="warehouse-retention__record-issue" key={issue}>
            {issue}
          </p>
        ))}
      {showRoles ? (
        <div className="warehouse-retention__uses">
          <div className="warehouse-action-drawer__section-heading">
            <h3>{t('warehouse.drawer.compatFitLabel')}</h3>
            <span>{t('warehouse.retention.agentCount', { count: agentIds.length })}</span>
          </div>
          {agentIds.length ? (
            <ul
              className="warehouse-retention__agent-grid"
              aria-label={t('warehouse.drawer.compatFitLabel')}
            >
              {agentIds.map((agentId) => {
                const agentUses = rankedUses.filter((use) => use.agentId === agentId)
                const match = retentionMatch(agentUses[0]!)
                const open = openAgentId === agentId
                const owned = ownedAgentIds.has(agentId)
                const pending = agentUses.every((use) => use.useState === 'missing_fact')
                const ownership = owned
                  ? t('warehouse.retention.owned')
                  : t('warehouse.retention.unowned')
                return (
                  <li key={agentId}>
                    <button
                      className="button button--quiet warehouse-retention__agent"
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={open}
                      aria-description={
                        match.label
                          ? t('warehouse.retention.rowScore') + ' · ' + match.label
                          : undefined
                      }
                      aria-controls={dialogId}
                      aria-label={t('warehouse.retention.openAgentAria', {
                        agent: readableAgentName(agentId),
                        uses: retentionUseCount(agentUses),
                      })}
                      onClick={(event) => {
                        setOpenAgentTrigger(event.currentTarget)
                        setOpenAgentId((current) => (current === agentId ? null : agentId))
                      }}
                    >
                      <VisualEntityImage
                        className="warehouse-retention__agent-image"
                        entityType="agent"
                        entityId={agentId}
                        name={readableAgentName(agentId)}
                        slotId="agent.square-avatar"
                        consumer="warehouse.action-list"
                      />
                      <span className="warehouse-retention__agent-name">
                        {readableAgentName(agentId)}
                      </span>
                      {match.label && (
                        <span
                          className="warehouse-retention__match"
                          data-kind={match.kind}
                          title={
                            match.kind === 'score' ? t('warehouse.retention.rowScore') : undefined
                          }
                        >
                          {match.label}
                        </span>
                      )}
                      <span
                        className="warehouse-retention__role-state"
                        data-state={pending ? 'pending' : owned ? 'owned' : 'reserve'}
                      >
                        {pending ? t('warehouse.retention.pendingRole', { ownership }) : ownership}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p>{t('warehouse.retention.noFitAgents')}</p>
          )}
        </div>
      ) : null}
      {showRoles && openAgentId && openAgentUses.length ? (
        <RetentionAgentDialog
          id={dialogId}
          evidence={evidence}
          agentUses={openAgentUses}
          owned={ownedAgentIds.has(openAgentId)}
          disc={disc}
          discLevel={discLevel}
          trigger={openAgentTrigger}
          onClose={() => setOpenAgentId(null)}
        />
      ) : null}
    </section>
  )
}
