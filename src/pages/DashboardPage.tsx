import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AppLoadingState } from '../components/AppEntryState'
import { homeHeroImage } from '../assets/homeHeroImage'
import { getVisualAssetInstallErrorMessage } from '../assets/visualAssetCacheRuntimeSupport'
import type { OfficialCatalogInstallStatus } from '../assets/visualAssetInstallCoordinator'
import { HomeAssetDialog } from './HomeAssetDialog'
import { F5HomeGoldenView } from '../components/F5GoldenViews'
import { database } from '../db/databaseCore'
import { useAccountDecisionWorld } from '../application/accountDecisionWorld'
import { isRecommendableDisc } from '../optimizer/recommendableDisc'
import { useI18n } from '../i18n/core'
import {
  deriveDashboardDevelopmentGap,
  deriveDashboardHeadline,
  deriveDashboardJourney,
  deriveDashboardNextAction,
  deriveDashboardNextSignal,
  type PendingStagingRead,
} from './dashboardPresentation'

// Only these six catalog errors are needed on Home. Keep the other page copy lazy.
const installErrorsEn: Record<ReturnType<typeof getVisualAssetInstallErrorMessage>, string> = {
  '浏览器存储空间不足，未能缓存全部素材，已保留已成功图片。请清理空间后重试。':
    'Browser storage is full, so not all artwork could be cached. Already downloaded images were kept; free up space and try again.',
  '素材下载超时，已保留已成功图片。请稍后点击“补齐图片”重试。':
    'Artwork download timed out. Already downloaded images were kept; try “Complete images” later.',
  '已取消素材下载，已保留已成功图片。可随时继续下载。':
    'Artwork download canceled. Already downloaded images were kept; you can resume anytime.',
  '官方图鉴素材内容校验未通过，已保留原有本机素材。请稍后重试。':
    'Official catalog artwork failed verification. Existing local images were kept; please try again later.',
  '无法连接官方图鉴素材，已保留原有本机素材。请检查网络后重试。':
    'Could not reach the official artwork host. Existing local images were kept; check your connection and retry.',
  '官方图鉴素材未能写入本机缓存，已保留原有本机素材。请稍后重试。':
    'Could not write official catalog artwork to local cache. Existing local images were kept; please try again later.',
}

export function DashboardPage() {
  const { locale, t } = useI18n()
  const decisionWorld = useAccountDecisionWorld()
  const accountInput = decisionWorld.liveInput
  const home = accountInput
    ? {
        account: accountInput.warehouse.account,
        roster: accountInput.warehouse.roster,
        discs: accountInput.warehouse.discs,
        drafts: accountInput.drafts,
      }
    : accountInput === undefined && decisionWorld.status !== 'error'
      ? undefined
      : { account: null, roster: null, discs: [], drafts: [] }
  const [investmentRules, setInvestmentRules] =
    useState<typeof import('./dashboardInvestmentCheck')>()
  const { ownedAgents, developmentGap } = useMemo(() => {
    const warehouse = accountInput?.warehouse
    const ownedAgents = warehouse?.roster?.agents.filter((agent) => agent.owned) ?? []
    const developmentGap = warehouse
      ? deriveDashboardDevelopmentGap(warehouse, ownedAgents, investmentRules?.hasInvestmentGap)
      : false
    return { ownedAgents, developmentGap }
  }, [accountInput?.warehouse, investmentRules])
  useEffect(() => {
    if (developmentGap !== undefined) return
    let active = true
    void import('./dashboardInvestmentCheck').then(
      (rules) => {
        if (active) setInvestmentRules(rules)
      },
      () => {
        /* Keep the direct link to Agent Builds without claiming readiness. */
      },
    )
    return () => {
      active = false
    }
  }, [developmentGap])
  const [pendingStagingRetry, setPendingStagingRetry] = useState(0)
  const pendingStagingRead = useLiveQuery(async (): Promise<PendingStagingRead> => {
    const accountId = accountInput?.warehouse.accountId
    if (!accountId) return { status: 'ready', accountId: null, count: 0 }
    try {
      const staging = await database.accountScanImportBatches
        .where('accountId')
        .equals(accountId)
        .toArray()
      return {
        status: 'ready',
        accountId,
        count: staging.filter((batch) => batch.importHistory.at(-1)?.action !== 'imported').length,
      }
    } catch {
      return {
        status: 'error',
        accountId,
        message: t('home.staging.readFailed'),
      }
    }
  }, [accountInput?.warehouse.accountId, pendingStagingRetry, locale])
  const currentAccountId = accountInput?.warehouse.accountId
  const pendingStagingStatus =
    !currentAccountId || pendingStagingRead?.accountId !== currentAccountId
      ? ('loading' as const)
      : pendingStagingRead.status === 'error'
        ? ('error' as const)
        : pendingStagingRead.count > 0
          ? ('pending' as const)
          : ('none' as const)
  const pendingStagingCount =
    pendingStagingRead?.status === 'ready' && pendingStagingRead.accountId === currentAccountId
      ? pendingStagingRead.count
      : null
  const homeReady = home !== undefined
  const [installer, setInstaller] =
    useState<typeof import('../assets/visualAssetInstallCoordinator')>()
  const [assetCacheStatus, setAssetCacheStatus] = useState<OfficialCatalogInstallStatus>({
    kind: 'loading',
    completed: 0,
    total: 0,
    failed: 0,
  })
  const [discArtUrls, setDiscArtUrls] = useState<string[]>([])
  const [retryingAccountRead, setRetryingAccountRead] = useState(false)
  const [removingImages, setRemovingImages] = useState(false)
  const [assetFailure, setAssetFailure] = useState<
    ReturnType<typeof getVisualAssetInstallErrorMessage> | 'remove' | null
  >(null)
  const assetManagementError =
    assetFailure === 'remove'
      ? t('home.assets.removeError')
      : assetFailure && locale === 'en'
        ? installErrorsEn[assetFailure]
        : assetFailure
  const assetDialog = useRef<HTMLDialogElement>(null)
  const assetOperationPending = assetCacheStatus.kind === 'loading' || removingImages

  useEffect(() => {
    if (!homeReady || installer) return
    let active = true
    const connect = () => {
      void import('../assets/visualAssetInstallCoordinator').then(
        (module) => {
          if (active) setInstaller(module)
        },
        () => {
          if (active) setAssetCacheStatus((status) => ({ ...status, kind: 'error' }))
        },
      )
    }
    connect()
    window.addEventListener('online', connect)
    return () => {
      active = false
      window.removeEventListener('online', connect)
    }
  }, [homeReady, installer])

  useEffect(() => {
    if (!installer) return
    let active = true
    const unsubscribe = installer.subscribeOfficialCatalogInstallStatus(setAssetCacheStatus)
    // The shell can finish a fast cache check before the home page subscribes.
    queueMicrotask(() => active && setAssetCacheStatus(installer.getOfficialCatalogInstallStatus()))
    return () => {
      active = false
      unsubscribe()
    }
  }, [installer])

  async function downloadVisualAssets() {
    if (assetOperationPending) return
    setAssetFailure(null)
    try {
      const catalog = installer ?? (await import('../assets/visualAssetInstallCoordinator'))
      setInstaller(catalog)
      await catalog.ensureOfficialCatalogInstalled({ verifyCache: true })
    } catch (error) {
      setAssetFailure(getVisualAssetInstallErrorMessage(error))
    }
  }

  async function removeVisualAssets() {
    if (assetOperationPending) return
    setRemovingImages(true)
    setAssetFailure(null)
    try {
      const catalog = installer ?? (await import('../assets/visualAssetInstallCoordinator'))
      setInstaller(catalog)
      await catalog.removeOfficialCatalogImages()
      setAssetCacheStatus(catalog.getOfficialCatalogInstallStatus())
    } catch {
      setAssetFailure('remove')
    } finally {
      setDiscArtUrls([])
      setRemovingImages(false)
    }
  }

  useEffect(() => {
    if (assetCacheStatus.kind !== 'ready' && assetCacheStatus.kind !== 'partial') return
    let active = true
    let resolvedUrls: string[] = []
    void import('../assets/visualAssets')
      .then(async ({ officialCatalogAssets, resolveCachedVisualAsset }) => {
        if (!active) return
        const discAssets = officialCatalogAssets
          .filter((asset) => asset.entityType === 'drive_disc_set')
          .slice(0, 2)
        const urls = await Promise.all(
          discAssets.map((asset) => resolveCachedVisualAsset(asset).catch(() => null)),
        )
        resolvedUrls = urls.filter((url): url is string => Boolean(url))
        if (active) setDiscArtUrls(resolvedUrls)
        else resolvedUrls.forEach((url) => URL.revokeObjectURL(url))
      })
      .catch(() => undefined)
    return () => {
      active = false
      resolvedUrls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [assetCacheStatus.kind])

  if (home === undefined)
    return (
      <AppLoadingState heading={t('home.loading.title')} title={t('home.loading.desc')} compact />
    )

  if (decisionWorld.status === 'error' && !home.account)
    return (
      <section className="panel status-card is-warning" role="alert">
        <h1>{t('home.error.title')}</h1>
        <p>{decisionWorld.message}</p>
        {decisionWorld.canRepairApplicationData ? (
          <button
            className="button button--primary"
            type="button"
            disabled={retryingAccountRead}
            onClick={() => {
              setRetryingAccountRead(true)
              void decisionWorld
                .repairApplicationData()
                .finally(() => setRetryingAccountRead(false))
            }}
          >
            {retryingAccountRead ? t('home.error.repairing') : t('home.error.repairAction')}
          </button>
        ) : (
          <button
            className="button button--primary"
            type="button"
            disabled={retryingAccountRead}
            onClick={() => {
              setRetryingAccountRead(true)
              void decisionWorld.refresh().finally(() => setRetryingAccountRead(false))
            }}
          >
            {retryingAccountRead ? t('home.error.reloading') : t('home.error.reloadAction')}
          </button>
        )}
      </section>
    )

  const savedTeamPlans = home.drafts.filter(
    (draft) => draft.kind === 'team' && draft.state === 'saved',
  )
  const nextAction = deriveDashboardNextAction({
    home,
    pendingStagingStatus,
    pendingStagingCount,
    pendingStagingRead,
    ownedAgents,
    savedTeamPlans,
    decisionWorld,
    locale,
  })

  const journey = deriveDashboardJourney({
    home,
    developmentGap,
    ownedAgents,
    savedTeamPlans,
    nextActionPath: nextAction.path,
    decisionWorldStatus: decisionWorld.status,
    locale,
  })
  const hasRecommendableDiscs = home.discs.some(isRecommendableDisc)
  const localStatus = !home.account
    ? t('home.status.noAccount')
    : !hasRecommendableDiscs
      ? pendingStagingStatus === 'loading'
        ? t('home.status.stagingLoading')
        : pendingStagingStatus === 'error'
          ? t('home.status.stagingError')
          : pendingStagingStatus === 'pending'
            ? t('home.status.stagingPending')
            : home.discs.length
              ? locale === 'en'
                ? 'Waiting for S-Rank Drive Discs'
                : '等待录入 S 级驱动盘'
              : t('home.status.awaitingFirstScan')
      : decisionWorld.status === 'stale'
        ? t('home.status.stale')
        : t('home.status.usable')
  const homeStageLabel = !home.account
    ? t('home.stage.firstUse')
    : decisionWorld.calculation
      ? t('home.stage.recorded')
      : pendingStagingStatus === 'loading'
        ? t('home.stage.stagingLoading')
        : pendingStagingStatus === 'error'
          ? t('home.stage.stagingError')
          : pendingStagingStatus === 'pending'
            ? t('home.stage.stagingPending')
            : decisionWorld.status === 'stale'
              ? t('home.stage.stale')
              : savedTeamPlans.length
                ? t('home.stage.planContinuable')
                : t('home.stage.accountReady')
  const headline = deriveDashboardHeadline(nextAction.title, locale)
  const retryAnalysis = () => {
    if (retryingAccountRead) return
    setRetryingAccountRead(true)
    const retry =
      decisionWorld.status === 'error' && decisionWorld.canRepairApplicationData
        ? decisionWorld.repairApplicationData()
        : decisionWorld.refresh()
    void retry.catch(() => undefined).finally(() => setRetryingAccountRead(false))
  }
  const nextSignal: React.ComponentProps<typeof F5HomeGoldenView>['nextSignal'] =
    deriveDashboardNextSignal({
      hasAccount: Boolean(home.account),
      hasDiscs: hasRecommendableDiscs,
      decisionWorld,
      retryingAccountRead,
      pendingStagingStatus,
      pendingStagingRead,
      savedTeamPlansLength: savedTeamPlans.length,
      retryAnalysis,
      setPendingStagingRetry,
      locale,
    })
  const assetCacheLabel =
    assetManagementError ??
    (assetCacheStatus.kind === 'loading'
      ? assetCacheStatus.total > 0
        ? t('home.assets.loading', {
            completed: assetCacheStatus.completed,
            total: assetCacheStatus.total,
          })
        : t('home.assets.actionLoading')
      : assetCacheStatus.kind === 'ready'
        ? t('home.assets.ready')
        : assetCacheStatus.kind === 'idle'
          ? t('home.assets.idle')
          : assetCacheStatus.kind === 'partial'
            ? t('home.assets.partial', { failed: assetCacheStatus.failed })
            : t('home.assets.error'))
  const assetCacheDetail =
    assetCacheStatus.kind === 'error' || assetCacheStatus.kind === 'partial'
      ? t('home.assets.detailRetry')
      : assetCacheStatus.kind === 'loading'
        ? t('home.assets.detailLoading')
        : t('home.assets.detailDefault')
  const assetDownloadLabel =
    assetCacheStatus.kind === 'loading'
      ? t('home.assets.actionLoading')
      : assetCacheStatus.kind === 'ready'
        ? t('home.assets.actionCheckUpdate')
        : assetCacheStatus.kind === 'idle'
          ? t('home.assets.actionReload')
          : t('home.assets.actionFill')
  return (
    <>
      <F5HomeGoldenView
        releaseIdle={!nextSignal.busy && !retryingAccountRead && !assetOperationPending}
        statusLabel={homeStageLabel}
        headline={headline as [string, string]}
        headlineLabel={nextAction.title}
        supportingCopy={nextAction.description}
        primaryAction={{ label: nextAction.label, route: nextAction.path }}
        nextSignal={nextSignal}
        recoveryAction={
          home.account
            ? undefined
            : {
                label: t('home.recovery.restoreBackup'),
                route: '/assets/account#restore-backup',
              }
        }
        discArtUrls={discArtUrls}
        readiness={{
          stateLabel: home.account ? t('home.readiness.stateLabel') : '',
          stateTitle: localStatus,
          accountName: home.account?.displayName ?? t('home.readiness.accountEmpty'),
          agentCount: ownedAgents.length,
          discCount: home.discs.length,
          assetLabel: assetCacheLabel,
          assetDetail: assetCacheDetail,
        }}
        assetAction={{
          label:
            assetCacheStatus.kind === 'ready' && !assetManagementError
              ? t('home.assets.actionUpdated')
              : assetDownloadLabel,
          disabled:
            assetOperationPending || (assetCacheStatus.kind === 'ready' && !assetManagementError),
          onClick: () => void downloadVisualAssets(),
        }}
        onManageImages={() => assetDialog.current?.showModal()}
        journey={journey}
      />
      <HomeAssetDialog
        assetDialog={assetDialog}
        assetCacheLabel={assetCacheLabel}
        assetOperationPending={assetOperationPending}
        removeVisualAssets={removeVisualAssets}
        removingImages={removingImages}
        downloadVisualAssets={downloadVisualAssets}
        assetDownloadLabel={assetDownloadLabel}
        isDownloading={Boolean(installer) && assetCacheStatus.kind === 'loading'}
        cancelDownloadVisualAssets={() => {
          if (installer?.cancelOfficialCatalogInstall())
            setAssetCacheStatus(installer.getOfficialCatalogInstallStatus())
        }}
      />
    </>
  )
}
