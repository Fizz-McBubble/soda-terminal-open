import { renderQuickReadWorkbench } from "./renderQuickReadWorkbench";

import { AssetQuickReadUnavailableError } from "../assetQuickRead/launcher";
import { useQuickReadConnection, useQuickReadOperations, useQuickReadPairing } from "./useQuickReadOperations";

import { useQuickReadRecovery } from "./useQuickReadRecovery";
import { useAppLocale } from "../i18n/translate";
import { useAssetQuickReadPolling } from "./useAssetQuickReadPolling";
import { useAssetQuickReadDiagnostics } from "./useAssetQuickReadDiagnostics";
import { downloadAssetQuickReadSnapshot } from "./assetQuickReadSnapshotDownload";
import { useQuickReadTask } from "./useQuickReadTask";
import { useFeedbackDelivery } from "../scanner/automaticFeedback";
import {
  QuickReadAuxiliaryViews,
  QuickReadFilePicker,
  QuickReadRecoverySpace,
} from "./AssetQuickReadController.auxiliaryViews";
import { assetFailureGuidance } from "../assetQuickRead/diagnosticGuidance";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { inspectAssetQuickReadFile } from "../assetQuickRead/fileInspection";
import {
  AssetQuickReadEntry,
  type AssetQuickReadState,
} from "./AssetQuickReadEntry";
import { useQuickReadClientEdition } from "./useQuickReadClientEdition";
import { quickReadClientUnavailable } from "../assetQuickRead/gameRegion";
import {
  AssetQuickReadBridgeClient,
  type AssetBridgeJob,
} from "../assetQuickRead/bridgeClient";
import { useQuickReadInspection } from "./useQuickReadInspection";
import {
  prepareAssetSnapshotExport,
  assetCompatibilityMessage,
  isUnverifiedPendingAssetSnapshot,
  restorePendingSnapshotByOriginalDigest,
} from "../assetQuickRead/snapshotRecovery";
import {
  confirmAssetQuickReadImport,
  restoreAssetQuickReadImport,
  type AssetQuickReadSyncMode,
} from "../assetQuickRead/accountImport";
import { previewOf, type Reviewed } from "./assetQuickReadControllerPreview";
import { PendingAssetResultChangedError } from "../assetQuickRead/importErrors";
import { AssetQuickReadPendingResult } from "./AssetQuickReadPendingResult";
import { ImportIncrementalRecap } from "../components/ImportIncrementalRecap";
import type { ImportIncrementalRecap as ImportIncrementalRecapData } from "../application/importIncrementalRecap";
import { usePendingAssetResult } from "./usePendingAssetResult";
import { clearPendingAssetResult } from "../assetQuickRead/pendingResult";
import { AssetQuickReadInstallerAction } from "./AssetQuickReadInstallerAction";
import { assetQuickReadDownloadAvailable } from "../assetQuickRead/distribution";
import { setPublicScannerActiveAccount } from "../accounts/publicScannerAccountCreation";
import {
  readAssetQuickReadDirectory,
  saveAssetQuickReadDirectory,
} from "../assetQuickRead/directoryPreference";
import {
  assetQuickReadErrorMessage as message,
  assetQuickReadConnectionErrorMessage,
  assetQuickReadConnectionStatus,
  assetQuickReadJobActive as active,
  expiredQuickReadConnection,
  quickReadStartUnconfirmed,
  quickReadStopUnconfirmed,
  type Bridge,
  type AssetQuickReadControllerProps as Props,
} from "./assetQuickReadControllerContract";
export type { AssetQuickReadWorkbenchView } from "./assetQuickReadControllerContract";
// Keep the workbench DOM stable; the account binding below invalidates owned work synchronously.
export function AssetQuickReadController(props: Props) {
  return <AccountBoundQuickRead {...props} />;
}
function AccountBoundQuickRead({
  targetAccountId,
  targetAccountName,
  targetRegion,
  activeAccountId,
  onImported,
  onTaskStart,
  client: suppliedClient,
  blocked = false,
  liveReadAvailable: supportedVersion = true,
  preparationCondensed = false,
  onViewAssets,
  riskNoticeHref,
  workbench,
}: Props) {
  const locale = useAppLocale();
  const isEn = locale === "en";
  const [client] = useState<Bridge>(
    () => suppliedClient ?? new AssetQuickReadBridgeClient(),
  );
  const [supportsConfirmedStop, setSupportsConfirmedStop] = useState(false);
  const [reportedState, setState] = useState<AssetQuickReadState>("idle");
  const [job, setJob] = useState<AssetBridgeJob | null>(null);
  // Older tools may acknowledge cancellation before the reader exits.
  const unconfirmedStop =
    !supportsConfirmedStop &&
    (reportedState === "stopped" ||
      (reportedState === "error" && job?.state === "stopped"));
  const state = unconfirmedStop ? "error" : reportedState;
  const { connected, setConnected, pairedWith, releaseCompletedPairing } = useQuickReadPairing(state, job);
  const [toolVersion, setToolVersion] = useState<string | undefined>();
  const [directory, setDirectory] = useState(readAssetQuickReadDirectory);
  const [supportsEdition, setSupportsEdition] = useState(false);
  const [supportsGlobalRegions, setSupportsGlobalRegions] = useState(false);
  const liveReadAvailable = supportedVersion;
  const probedClientInfo = useQuickReadClientEdition(
    client,
    directory,
    liveReadAvailable && connected && supportsEdition,
  );
  const clientInfo =
    connected &&
    !supportsGlobalRegions &&
    (probedClientInfo?.edition === "global" || Boolean(targetRegion))
      ? {
          edition: "global" as const,
          liveSupported: false,
          pending: probedClientInfo?.pending ?? false,
        }
      : probedClientInfo;
  const canReadClient =
    liveReadAvailable &&
    !quickReadClientUnavailable(clientInfo) &&
    !clientInfo?.pending;
  const changeDirectory = (value: string) => {
    setDirectory(value);
    saveAssetQuickReadDirectory(value);
  };
  const [review, setReview] = useState<Reviewed | null>(null);
  const canVerifyOriginal =
    state === "received" && isUnverifiedPendingAssetSnapshot(review?.raw);
  const safeExport = useMemo(
    () => (review ? prepareAssetSnapshotExport(review.raw) : null),
    [review],
  );
  const [readError, setError] = useState("");
  const error = unconfirmedStop ? quickReadStopUnconfirmed(isEn) : readError;
  const {
    diagnostic,
    setDiagnostic,
    currentStatusDiagnostic,
    recordFailure,
    beginAction,
  } = useAssetQuickReadDiagnostics(state, job, toolVersion, targetAccountId, activeAccountId);
  const delivery = useFeedbackDelivery(diagnostic);
  const [completion, setCompletion] = useState("");
  const [importRecap, setImportRecap] =
    useState<ImportIncrementalRecapData | null>(null);
  const [pendingSaveNotice, setPendingSaveNotice] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [recoveryNotice, setRecoveryNotice] = useState("");
  const [recoveryAvailable, setRecoveryAvailable] = useState(false);
  const [restoreArmed, setRestoreArmed] = useState(false);
  const [restoreFailure, setRestoreFailure] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const accountReady = Boolean(
    targetAccountId && targetAccountId === activeAccountId,
  );
  const pending = usePendingAssetResult(targetAccountId, accountReady);
  const pendingStatus =
    pending.state.status === "damaged" ? "none" : pending.state.status;
  const pendingBlocksReplacement =
    Boolean(targetAccountId) && pendingStatus !== "none";
  const recoveryBusy =
    state === "starting" || state === "capturing" || active(job);
  const generation = useRef(0);
  const { inspect, readStartedAt, pendingRevision } = useQuickReadInspection({
    targetAccountId,
    generation,
    isEn,
    recordFailure,
    setPendingSaveNotice,
    setReview,
    setState,
  });
  const { ownedJob, starting, startBound, disconnected, performStop } = useQuickReadTask({
    client,
    targetAccountId,
    generation,
    isEn,
    setJob,
    setConnected,
    setState,
    setError,
    recordFailure,
    setDiagnostic,
  });
  const { resetConnection, connectWithinScope, cancelConnection } = useQuickReadConnection(
    generation,
    () => setConnected(false),
  );
  const { operation, runOperation, runStop, resetOperation } =
    useQuickReadOperations(generation, blocked || recoveryBusy || downloading);
  const fileInput = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    generation.current++;
    pendingRevision.current = undefined;
    resetConnection();
    starting.current = null;
    const owned = ownedJob.current;
    ownedJob.current = null;
    if (active(owned)) void client.cancel(owned!.jobId).catch(() => undefined);
    resetOperation();
    // Account-bound state must reset before paint without remounting the workbench.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setJob(null);
    setConnected(false);
    setReview(null);
    setState("idle");
    setError("");
    setPendingSaveNotice("");
    setCompletion("");
    setImportRecap(null);
    setRecoveryKey("");
    setRecoveryAvailable(false);
    setRecoveryNotice("");
    setRestoreArmed(false);
    setRestoreFailure("");
    setRestoring(false);
    setSelecting(false);
  }, [targetAccountId, client, resetOperation, setConnected, resetConnection, ownedJob, starting, pendingRevision]);
  useEffect(() => {
    const guard = generation;
    return () => {
      guard.current++;
      resetConnection();
      const owned = ownedJob.current;
      if (active(owned))
        void client.cancel(owned!.jobId).catch(() => undefined);
    };
  }, [client, resetConnection, ownedJob]);

  useQuickReadRecovery(
    targetAccountId,
    accountReady && !recoveryBusy && !(state === "completed" && recoveryKey),
    setRecoveryKey,
    setRecoveryAvailable,
    setRecoveryNotice,
  );
  useAssetQuickReadPolling({
    client,
    job: state === "error" ? null : job,
    targetAccountId,
    generation,
    ownedJob,
    inspect: (snapshot, hash, scope) =>
      inspect(snapshot, hash, scope, "start", true, "live"),
    recordFailure,
    setJob,
    setState,
    setError,
    disconnected,
  });
  function connectionFailed(
    failure: unknown,
    action: "connect" | "start",
    feedbackScope?: number,
  ) {
    setConnected(false);
    recordFailure("connection", failure, null, action, feedbackScope);
    setError(assetQuickReadConnectionErrorMessage(failure));
  }
  async function performConnect(launchIfMissing = true) {
    const scope = generation.current;
    if (launchIfMissing) beginAction("connect", scope);
    setError("");
    await connectWithinScope(
      (signal) => client.connect({ launchIfMissing, signal }),
      (health) => {
        setToolVersion(health.version);
        setSupportsConfirmedStop(health.capabilities?.includes("confirmed_cancel") ?? false);
        setSupportsEdition(health.capabilities?.includes("client_edition") ?? false);
        setSupportsGlobalRegions(health.capabilities?.includes("global_regions") ?? false);
        pairedWith(health);
        setState("idle");
      },
      (failure) =>
        connectionFailed(failure, "connect", launchIfMissing ? scope : undefined),
    );
  }
  async function performStart() {
    if (!canReadClient) return;
    if (pendingBlocksReplacement) return;
    if (!targetAccountId || !directory.trim())
      throw new Error(
        isEn
          ? "Select an account and enter the game installation directory."
          : "请先选择账户并填写游戏安装目录。",
      );
    const scope = ++generation.current;
    beginAction("start", scope);
    let feedbackScope: number | undefined = scope;
    readStartedAt.current = Date.now();
    pendingRevision.current = undefined;
    onTaskStart?.();
    setError("");
    setReview(null);
    setRecoveryKey("");
    setRecoveryAvailable(false);
    setRecoveryNotice("");
    setRestoreArmed(false);
    setCompletion("");
    setDiagnostic(null);
    setState("starting");
    try {
      const started = await startBound(directory, targetAccountId, scope);
      if (!started || generation.current !== scope) return;
      if (started.targetAccountId !== targetAccountId) {
        feedbackScope = undefined;
        throw new Error(
          isEn
            ? 'Quick Read could not confirm the selected account. Select the account again before starting.'
            : '无法确认所选账户，读取未开始。请重新选择账户后再试。',
        )
      }
      ownedJob.current = started;
      setJob(started);
      setState(started.state);
      if (started.state === "error" || started.state === "timed_out") {
        recordFailure(
          started.state === "timed_out" ? "waiting" : "startup",
          undefined,
          started,
          "start",
          scope,
        );
        if (started.state === "error")
          setError(
            assetCompatibilityMessage(started.code) ??
              assetFailureGuidance(started.code, started.diagnostics)
                ?.problem ??
              (isEn
                ? "Quick Read could not finish this read. Check the tool status and retry."
                : "资产快读未完成本次读取，请核对准备状态后再试。"),
          );
      }
    } catch (failure) {
      if (scope === generation.current) {
        if (expiredQuickReadConnection(failure)) {
          // The bridge rejected the request before creating a job. Reconnect without replaying it.
          ownedJob.current = null;
          setJob(null);
          connectionFailed(failure, "start", feedbackScope);
          setState("idle");
        } else {
          recordFailure("startup", failure, null, "start", feedbackScope);
          const offline = failure instanceof AssetQuickReadUnavailableError;
          if (offline) setConnected(false);
          setError(offline ? quickReadStartUnconfirmed() : message(failure));
          setState(offline ? "idle" : "error");
        }
      }
      throw failure;
    }
  }
  async function performInspectFile(file: File) {
    if (pending.state.status === "error") return;
    const scope = ++generation.current;
    readStartedAt.current = Date.now();
    onTaskStart?.();
    setError("");
    const verifyingOriginal = canVerifyOriginal;
    setPendingSaveNotice("");
    try {
      if (!targetAccountId || !accountReady)
        throw new Error(
          isEn ? "Select the target account first." : "请先选择当前接收账户。",
        );
      const result = await inspectAssetQuickReadFile(
        file,
        targetAccountId,
        () => generation.current === scope,
        verifyingOriginal ? review?.candidate.snapshotSha256 : undefined,
        verifyingOriginal ? pendingRevision.current : undefined,
      );
      if (!result || generation.current !== scope) return;
      if (result.kind === "blocked") {
        if (result.refreshPending) pending.retry();
        if (verifyingOriginal) setPendingSaveNotice(result.message);
        else {
          setReview(null);
          setError(result.message);
          setState("idle");
        }
        return;
      }
      if (!result.fromPending) {
        setReview(null);
        setRecoveryKey("");
        setRecoveryAvailable(false);
        setRecoveryNotice("");
        setRestoreArmed(false);
        setCompletion("");
        setImportRecap(null);
      }
      pendingRevision.current = result.revision;
      await inspect(
        result.raw,
        result.sha256,
        scope,
        "inspect_file",
        !result.fromPending,
      );
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure("result", failure, null, "inspect_file");
        const fileError =
          failure instanceof SyntaxError
            ? isEn
              ? "This file is not valid JSON and could not be read."
              : "文件不是有效的 JSON，未读取。"
            : message(failure);
        if (verifyingOriginal) setPendingSaveNotice(fileError);
        else {
          setError(fileError);
          setState("error");
        }
      }
    }
  }
  async function performImportResult() {
    if (!review?.plan || !targetAccountId) return;
    const scope = generation.current;
    let feedbackScope = review.live && accountReady ? scope : undefined;
    if (feedbackScope !== undefined) beginAction("import", feedbackScope);
    try {
      const receipt = await confirmAssetQuickReadImport(
        review.candidate,
        review.plan,
        {
          accountId: targetAccountId,
          snapshotSha256: review.candidate.snapshotSha256,
          sameGameAccountAndCounts: true,
          observedDiscCount: review.candidate.counts.discs,
          ...(pendingRevision.current
            ? { pendingRevision: pendingRevision.current }
            : {}),
          ...(review.plan.syncMode ? { syncMode: review.plan.syncMode } : {}),
          ...(review.candidate.gameRegion && review.live
            ? { liveCapture: true }
            : {}),
        },
      );
      if (scope !== generation.current) return;
      feedbackScope = undefined;
      setRecoveryKey(receipt.recoveryKey);
      setRecoveryAvailable(true);
      setRecoveryNotice(
        isEn
          ? "The pre-import recovery copy is saved on this device. You can reopen this page to view it."
          : "本次导入前的恢复副本已保存在本机，重新进入本页仍可查看。",
      );
      setCompletion(
        isEn
          ? `Processed ${receipt.observedAgents} ${receipt.observedAgents === 1 ? 'Agent' : 'Agents'} and ${receipt.observedDiscs} ${receipt.observedDiscs === 1 ? 'Drive Disc' : 'Drive Discs'}. Your account now has ${receipt.totalDiscs} ${receipt.totalDiscs === 1 ? 'disc' : 'discs'}. The pre-import recovery copy is saved locally.`
          : `已处理 ${receipt.observedAgents} 位代理人和 ${receipt.observedDiscs} 张驱动盘。账户盘库共 ${receipt.totalDiscs} 张；本次导入前的恢复副本已保存在本机。`,
      );
      setImportRecap(receipt.recap ?? null);
      setState("completed");
      onImported?.();
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure("import", failure, null, "import", feedbackScope);
        if (failure instanceof PendingAssetResultChangedError) {
          resetOperation();
          returnToIdle();
          setError(
            isEn
              ? "The saved result changed. Review the latest result. Your account is unchanged."
              : failure.message,
          );
          return;
        }
        setError(message(failure));
        await inspect(
          review.raw,
          review.candidate.snapshotSha256,
          scope,
          'import',
          false,
          'merge_only',
          review.live,
        )

      }
      throw failure;
    }
  }
  const exportResult = () => downloadAssetQuickReadSnapshot(safeExport);
  async function performRestore() {
    const scope = generation.current;
    if (
      !restoreArmed ||
      !accountReady ||
      recoveryBusy ||
      !targetAccountId ||
      !recoveryKey ||
      !recoveryAvailable ||
      restoring
    )
      return;
    setRestoring(true);
    setError("");
    setRestoreFailure("");
    try {
      await restoreAssetQuickReadImport(
        targetAccountId,
        recoveryKey,
        "restore_asset_quick_read",
      );
      if (scope !== generation.current) return;
      setCompletion(
        isEn
          ? "Your pre-import data was restored. The recovery copy is still available."
          : "已恢复到本次导入前，恢复副本继续保留。",
      );
      setImportRecap(null);
      setRecoveryKey("");
      setRecoveryAvailable(false);
      setRecoveryNotice(
        isEn
          ? "Your data from before the Quick Read import was restored. The recovery copy is still available."
          : "已恢复到这次资产快读导入前，恢复副本继续保留。",
      );
      setRestoreArmed(false);
      setState("idle");
      onImported?.();
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure("import", failure, null, "restore");
        setRestoreFailure(message(failure));
      }
    } finally {
      if (scope === generation.current) setRestoring(false);
    }
  }
  async function performSelectTarget() {
    if (!targetAccountId || selecting || active(ownedJob.current)) return;
    const scope = generation.current;
    setSelecting(true);
    setError("");
    try {
      await setPublicScannerActiveAccount(targetAccountId)
      if (scope !== generation.current) return
      onImported?.()
      if (review)
        await inspect(
          review.raw,
          review.candidate.snapshotSha256,
          scope,
          'start',
          true,
          'merge_only',
          review.live,
        )

    } catch (failure) {
      if (scope === generation.current) setError(message(failure));
    } finally {
      if (scope === generation.current) setSelecting(false);
    }
  }
  const busy =
    recoveryBusy || operation !== null || restoring || selecting || downloading;
  const hasTask = state !== "idle" || Boolean(review) || operation === "file";

  function previewMode(
    item: Reviewed,
    mode: AssetQuickReadSyncMode | "live",
    action: "start" | "import",
  ) {
    const { raw, candidate } = item
    const live = Boolean(item.live || mode === 'live')
    void runOperation('preview', () =>
      inspect(raw, candidate.snapshotSha256, generation.current, action, false, mode, live),
    )

  }
  const connect = () => runOperation("connect", () => performConnect(true));
  const connectAfterInstallation = () =>
    runOperation("connect", () => performConnect(false));
  const start = () => runOperation("start", performStart);
  const inspectFile = (file: File) =>
    runOperation("file", () => performInspectFile(file));
  const importResult = () => runOperation("import", performImportResult);
  const restore = () => runOperation("restore", performRestore);
  const selectTarget = () => runOperation("select", performSelectTarget);
  function returnToIdle() {
    generation.current++;
    releaseCompletedPairing();
    pendingRevision.current = undefined;
    setPendingSaveNotice("");
    ownedJob.current = null;
    setJob(null);
    setReview(null);
    setError("");
    setCompletion("");
    pending.retry();
    setState("idle");
  }
  const discardResult = () =>
    runOperation("discard", async () => {
      if (state !== "received") return;
      const scope = generation.current;
      if (
        targetAccountId &&
        review &&
        (pendingRevision.current || !pendingSaveNotice)
      ) {
        if (pendingRevision.current)
          await clearPendingAssetResult(
            targetAccountId,
            review.candidate.snapshotSha256,
            undefined,
            {
              revision: pendingRevision.current,
            },
          );
        else
          await clearPendingAssetResult(
            targetAccountId,
            review.candidate.snapshotSha256,
          );
      }
      if (scope !== generation.current) return;
      returnToIdle();
    });
  const prepareAgain = () =>
    runOperation("restart", async () => {
      if (
        !["completed", "error", "stopped", "timed_out"].includes(state) ||
        active(job)
      )
        return;
      setRestoreArmed(false);
      returnToIdle();
    });
  const stop = () => runStop(performStop);
  const filePicker = (
    <QuickReadFilePicker
      isEn={isEn}
      fileInput={fileInput}
      inspectFile={inspectFile}
    />
  );
  const auxiliaryViews = {
    isEn,
    state,
    error,
    review,
    workbench: Boolean(workbench),
    diagnostic,
    currentStatusDiagnostic,
    activeJob: active(job),
    stop,
    targetAccountId,
    targetAccountName,
    accountReady,
    blocked: Boolean(blocked),
    busy,
    selectTarget,
    selecting,
    recoveryNotice,
    recoveryBusy,
    recoveryKey,
    recoveryAvailable,
    restoreArmed,
    restoring,
    restoreFailure,
    onRestoreToggle: (armed: boolean) => {
      setRestoreFailure("");
      setRestoreArmed(armed);
    },
    restore,
  };
  const viewDiscs =
    importRecap?.lowerRankChanges.length &&
    !importRecap.newAgents.length &&
    !importRecap.upgradedAgents.length
  const preview = useMemo(
    () => (review ? previewOf(review, locale) : undefined),
    [review, locale],
  );
  return (
    <QuickReadAuxiliaryViews {...auxiliaryViews}>
      {({ diagnosticFeedback, taskExtras, recovery }) => (
        <>
          {(!workbench || canVerifyOriginal) && filePicker}
          <AssetQuickReadEntry
            targetRequired
            liveReadAvailable={liveReadAvailable}
            clientInfo={clientInfo}
            targetRegion={targetRegion}
            preparationCondensed={preparationCondensed}
            resumeAvailable={pending.state.status === "available"}
            pendingResultStatus={targetAccountId ? pendingStatus : "none"}
            onViewAssets={
              onViewAssets &&
              (() => onViewAssets(viewDiscs ? "discs" : "agents"))
            }
            downloadAvailable={assetQuickReadDownloadAvailable()}
            diagnosticAction={workbench ? diagnosticFeedback : undefined}
            installer={
              workbench && liveReadAvailable ? (
                <AssetQuickReadInstallerAction
                  connected={connected}
                  toolVersion={connected && canReadClient ? toolVersion : null}
                  blocked={
                    blocked ||
                    recoveryBusy ||
                    state === "received" ||
                    operation !== null ||
                    restoring ||
                    selecting
                  }
                  onConnect={connect}
                  onReturnConnect={connectAfterInstallation}
                  onBusyChange={setDownloading}
                />
              ) : undefined
            }
            riskNoticeHref={riskNoticeHref}
            blocked={
              blocked ||
              operation !== null ||
              restoring ||
              selecting ||
              downloading
            }
            capability={connected ? "ready" : "unavailable"}
            state={state}
            installationDirectory={directory}
            onDirectoryChange={changeDirectory}
            onConnect={liveReadAvailable && !active(job) ? connect : undefined}
            onCancelConnect={operation === "connect" ? cancelConnection : undefined}
            targetAccountId={targetAccountId}
            targetAccountName={targetAccountName}
            onStart={
              canReadClient &&
              accountReady &&
              !pendingBlocksReplacement &&
              directory.trim() &&
              !active(job)
                ? start
                : undefined
            }
            onStop={stop}
            onInspectFile={() => fileInput.current?.click()}
            onVerifyOriginalFile={
              canVerifyOriginal ? () => fileInput.current?.click() : undefined
            }
            preview={preview}
            recoveryManagement={
              review?.recoveryFull && targetAccountId ? (
                <QuickReadRecoverySpace
                  key={targetAccountId}
                  accountId={targetAccountId}
                  onSpaceAvailable={() => {
                    if (busy) return;
                    setError("");
                    setDiagnostic(null);
                    previewMode(
                      review,
                      review.live ? "live" : "merge_only",
                      "import",
                    );
                  }}
                />
              ) : null
            }
            syncMode={review?.plan?.syncMode ?? "merge_only"}
            onSyncModeChange={(next) => {
              if (review) previewMode(review, next, "start");
            }}
            canImport={accountReady && Boolean(review?.plan?.importable)}
            onImport={importResult}
            onDiscard={discardResult}
            onPrepareAgain={active(job) ? undefined : prepareAgain}
            onExport={safeExport ? exportResult : undefined}
            elapsedSeconds={
              job?.readyAt && job.remainingSeconds !== null
                ? Math.max(0, 180 - job.remainingSeconds)
                : undefined
            }
            remainingSeconds={
              job?.readyAt ? (job.remainingSeconds ?? undefined) : undefined
            }
            resultSaveNotice={pendingSaveNotice}
            onReviewSaved={
              pending.state.status === "available" &&
              pending.state.result.alternatives?.length &&
              !pendingSaveNotice &&
              [pending.state.result, ...pending.state.result.alternatives].some(
                (item) =>
                  item.snapshotSha256 === review?.candidate.snapshotSha256,
              )
                ? returnToIdle
                : undefined
            }
            transactionNotice={
              isEn
                ? "Import updates the observed Agent progress and Drive Discs. A recovery copy is saved first. Unobserved assets and disc tags are kept. You can edit your data afterwards."
                : "导入会更新本次读到的代理人养成与驱动盘，之后仍可自行修改。导入前自动保存恢复副本；未读取的资产与盘标签保留。"
            }
            errorMessage={
              (workbench && !unconfirmedStop
                ? assetQuickReadConnectionStatus(
                    error,
                    diagnostic,
                    Boolean(delivery?.receivedAt || delivery?.pending),
                  )
                : error) ||
              (connected && !targetAccountId
                ? isEn
                  ? "Select a target account at the top of the page."
                  : "请先在页面顶部选择目标账户。"
                : connected && !directory.trim() && state === "idle"
                  ? isEn
                    ? "Enter the game installation directory to prepare Quick Read."
                    : "请填写游戏安装目录后准备资产快读。"
                  : "")
            }
            completionMessage={completion}
            completionRecap={
              state === "completed" && importRecap ? (
                <ImportIncrementalRecap
                  recap={importRecap}
                  liveSDiscs={Boolean(
                    review?.live && review.candidate.counts.sDiscs > 0,
                  )}
                />
              ) : undefined
            }
            completionActions={
              workbench && state === "completed" ? recovery : undefined
            }
            preparationRecovery={
              state === "idle" && accountReady && targetAccountId ? (
                <AssetQuickReadPendingResult
                  key={targetAccountId}
                  state={pending.state}
                  onRetry={pending.retry}
                  disabled={blocked || busy}
                  onContinue={(saved) => {
                    const scope = generation.current;
                    void runOperation("continue", async () => {
                      pendingRevision.current = saved.revision;
                      onTaskStart?.();
                      const snapshot = restorePendingSnapshotByOriginalDigest(
                        saved.snapshot,
                        saved.snapshotSha256,
                      );
                      await inspect(
                        snapshot,
                        saved.snapshotSha256,
                        scope,
                        "start",
                        false,
                      );
                    }).catch(() => {
                      if (scope === generation.current)
                        setError(
                          isEn
                            ? "The previous result could not be checked. It is still saved. Please retry."
                            : "上次结果暂时无法检查，原记录保留，请重试。",
                        );
                    });
                  }}
                />
              ) : undefined
            }
            workbenchExtras={workbench ? taskExtras : undefined}
            pendingInspection={Boolean(workbench && operation === "file")}
            renderParts={renderQuickReadWorkbench({
              workbench,
              hasTask,
              operation,
              isEn,
              recoveryNotice,
              recovery,
              state,
              busy,
              inspectFile,
            })}
          />
          {!workbench && (
            <>
              {taskExtras({ message: "", role: "status" })}
              {recovery}
            </>
          )}
        </>
      )}
    </QuickReadAuxiliaryViews>
  );
}
