import { renderQuickReadWorkbench } from "./renderQuickReadWorkbench";

import { useQuickReadOperations } from "./useQuickReadOperations";

import { useQuickReadRecovery } from "./useQuickReadRecovery";
import { useAppLocale } from "../i18n/translate";
import { useAssetQuickReadPolling } from "./useAssetQuickReadPolling";
import { downloadAssetQuickReadSnapshot } from "./assetQuickReadSnapshotDownload";
import {
  AssetQuickReadRequestError,
  assetFailureDiagnostic,
  assetQuickReadStatusDiagnostic,
  type AssetDiagnosticAction,
  type AssetDiagnosticReport,
} from "../assetQuickRead/diagnostics";
import {
  readAssetDiagnostic,
  saveAssetDiagnostic,
} from "../assetQuickRead/feedback";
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
import { convertAssetSnapshot } from "../assetQuickRead/snapshotAdapter";
import {
  prepareAssetSnapshotExport,
  assetCompatibilityMessage,
  isUnverifiedPendingAssetSnapshot,
  restorePendingSnapshotByOriginalDigest,
} from "../assetQuickRead/snapshotRecovery";
import {
  confirmAssetQuickReadImport,
  prepareAssetQuickReadImport,
  restoreAssetQuickReadImport,
  type AssetQuickReadImportPlan,
  type AssetQuickReadSyncMode,
} from "../assetQuickRead/accountImport";
import { previewOf, type Reviewed } from "./assetQuickReadControllerPreview";
import {
  AssetQuickReadImportError,
  AssetQuickReadRegionError,
  AssetReviewError,
} from "../assetQuickRead/importErrors";
import { AssetQuickReadPendingResult } from "./AssetQuickReadPendingResult";
import { ImportIncrementalRecap } from "../components/ImportIncrementalRecap";
import type { ImportIncrementalRecap as ImportIncrementalRecapData } from "../application/importIncrementalRecap";
import { usePendingAssetResult } from "./usePendingAssetResult";
import {
  savePendingAssetResult,
  clearPendingAssetResult,
} from "../assetQuickRead/pendingResult";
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
  const [connected, setConnected] = useState(false);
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
  const [state, setState] = useState<AssetQuickReadState>("idle");
  const [job, setJob] = useState<AssetBridgeJob | null>(null);
  const [review, setReview] = useState<Reviewed | null>(null);
  const canVerifyOriginal =
    state === "received" && isUnverifiedPendingAssetSnapshot(review?.raw);
  const safeExport = useMemo(
    () => (review ? prepareAssetSnapshotExport(review.raw) : null),
    [review],
  );
  const [error, setError] = useState("");
  const [diagnostic, setDiagnostic] = useState<AssetDiagnosticReport | null>(
    readAssetDiagnostic,
  );
  const recordFailure = (
    stage: Parameters<typeof assetFailureDiagnostic>[0],
    failure?: unknown,
    failedJob?: AssetBridgeJob | null,
    action: AssetDiagnosticAction = "status_feedback",
  ) => {
    const report = assetFailureDiagnostic(
      stage,
      failure,
      failedJob,
      toolVersion,
      Date.now(),
      action,
      failure instanceof AssetReviewError ? "received" : state,
    );
    saveAssetDiagnostic(report);
    setDiagnostic(report);
  };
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
  const pendingBlocksReplacement =
    Boolean(targetAccountId) && pending.state.status !== "none";
  const recoveryBusy =
    state === "starting" || state === "capturing" || active(job);
  const generation = useRef(0);
  const ownedJob = useRef<AssetBridgeJob | null>(null);
  const connectionAbort = useRef<AbortController | null>(null);
  const [cancellable, setCancellable] = useState(false);
  const { operation, runOperation, runStop, resetOperation } =
    useQuickReadOperations(generation, blocked || recoveryBusy || downloading);
  const fileInput = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    generation.current++;
    connectionAbort.current?.abort();
    connectionAbort.current = null;
    const owned = ownedJob.current;
    ownedJob.current = null;
    if (active(owned)) void client.cancel(owned!.jobId).catch(() => undefined);
    resetOperation();
    // Account-bound state must reset before paint without remounting the workbench.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConnected(false);
    setJob(null);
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
  }, [targetAccountId, client, resetOperation]);
  useEffect(() => {
    const guard = generation;
    return () => {
      guard.current++;
      connectionAbort.current?.abort();
      const owned = ownedJob.current;
      if (active(owned))
        void client.cancel(owned!.jobId).catch(() => undefined);
    };
  }, [client]);

  useQuickReadRecovery(
    targetAccountId,
    accountReady && !recoveryBusy && !(state === "completed" && recoveryKey),
    setRecoveryKey,
    setRecoveryAvailable,
    setRecoveryNotice,
  );
  async function inspect(
    raw: unknown,
    sha256: string,
    scope: number,
    action: AssetDiagnosticAction = "start",
    persistPending = true,
    requestedSyncMode: AssetQuickReadSyncMode | 'live' = 'merge_only',
    liveCapture = requestedSyncMode === 'live',

  ) {
    if (generation.current !== scope) return;
    const candidate = convertAssetSnapshot(raw, { snapshotSha256: sha256 });
    if (
      !candidate.importable &&
      prepareAssetSnapshotExport(raw)?.pendingUpdate
    ) {
      candidate.issues = [
        {
          code: "snapshot_update_required",
          kind: "snapshot",
          message:
            "这份结果的版本与当前资产快读适配不一致，请等待适配更新后重新检查。可先导出待适配资产文件；账户未修改。",
        },
      ];
    }
    let plan: AssetQuickReadImportPlan | null = null
    let issue: string | undefined, issueFailure: unknown

    if (candidate.importable && targetAccountId) {
      const liveGlobal = Boolean(
        candidate.gameRegion && liveCapture && requestedSyncMode !== 'live',
      )
      try {
        plan = await prepareAssetQuickReadImport(targetAccountId, candidate, undefined, {
          syncMode: requestedSyncMode,
          ...(liveGlobal ? { liveCapture: true } : {}),
        })

      } catch (failure) {
        issue = message(failure);
        issueFailure = failure;
      }
    } else if (!targetAccountId)
      issue = isEn
        ? "Select a target account at the top of the page before reviewing this file."
        : "请先在页面顶部选择目标账户，再检查这份文件。";
    if (generation.current !== scope) return;
    if (issue || !candidate.importable)
      recordFailure(
        "import",
        issueFailure ??
          (!targetAccountId
            ? new AssetQuickReadImportError("import_scope_changed", issue ?? "")
            : candidate.issues.some(
                  (item) => item.code === "snapshot_update_required",
                )
              ? new AssetQuickReadImportError(
                  "import_snapshot_update_required",
                  issue ?? "",
                )
              : new AssetReviewError(candidate.issues)),
        null,
        action,
      )
    const recoveryFull =
      issueFailure instanceof AssetQuickReadImportError &&
      issueFailure.diagnosticCode === 'import_recovery_limit_reached'
    setReview({ raw, candidate, plan, issue, live: liveCapture, recoveryFull })
    setState('received')

    // A file for another server must not become this account's resumable read.
    if (
      targetAccountId &&
      persistPending &&
      !(issueFailure instanceof AssetQuickReadRegionError)
    ) {
      try {
        const saved = await savePendingAssetResult(
          targetAccountId,
          raw,
          sha256,
        );
        if (generation.current === scope)
          setPendingSaveNotice(
            saved
              ? ""
              : isEn
                ? "The result could not be saved locally. Export it before refreshing or you may need to run another read."
                : "结果未能自动保存在本机，请先导出；刷新后可能需要重新读取。",
          );
      } catch {
        if (generation.current === scope)
          setPendingSaveNotice(
            isEn
              ? "The result could not be saved locally. Export it before refreshing or you may need to run another read."
              : "结果未能自动保存在本机，请先导出；刷新后可能需要重新读取。",
          );
      }
    }
  }
  useAssetQuickReadPolling({
    client,
    job,
    targetAccountId,
    generation,
    ownedJob,
    inspect: (snapshot, hash, scope) =>
      inspect(snapshot, hash, scope, "start", true, "live"),
    recordFailure,
    setJob,
    setState,
    setError,
  });
  function connectionFailed(failure: unknown, action: "connect" | "start") {
    setConnected(false);
    recordFailure("connection", failure, null, action);
    setError(assetQuickReadConnectionErrorMessage(failure));
  }
  async function performConnect(launchIfMissing = true) {
    const scope = generation.current;
    const controller = new AbortController();
    connectionAbort.current = controller;
    setCancellable(false);
    const delay = window.setTimeout(() => {
      if (scope === generation.current && !controller.signal.aborted) setCancellable(true);
    }, 1200);
    setError("");
    try {
      const health = await client.connect({
        launchIfMissing,
        signal: controller.signal,
      });
      if (scope === generation.current && !controller.signal.aborted) {
        setToolVersion(health.version);
        setSupportsEdition(
          health.capabilities?.includes("client_edition") ?? false,
        );
        setSupportsGlobalRegions(
          health.capabilities?.includes("global_regions") ?? false,
        );
        setConnected(true);
        setState("idle");
      }
    } catch (failure) {
      if (controller.signal.aborted) return;
      if (scope === generation.current) connectionFailed(failure, "connect");
      throw failure;
    } finally {
      window.clearTimeout(delay);
      if (connectionAbort.current === controller) {
        connectionAbort.current = null;
        if (scope === generation.current) setCancellable(false);
      }
    }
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
      const started = await client.start(directory, targetAccountId);
      if (scope !== generation.current) {
        if (active(started)) await client.cancel(started.jobId);
        return;
      }
      if (started.targetAccountId !== targetAccountId)
        throw new Error(
          isEn
            ? "The tool is not connected to the selected account. The read did not start."
            : "工具未绑定到所选账户，未开始本次读取。",
        );
      ownedJob.current = started;
      setJob(started);
      setState(started.state);
      if (started.state === "error" || started.state === "timed_out") {
        recordFailure(
          started.state === "timed_out" ? "waiting" : "startup",
          undefined,
          started,
          "start",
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
        if (
          failure instanceof AssetQuickReadRequestError &&
          failure.diagnosticCode === "session_invalid"
        ) {
          // The bridge rejected the request before creating a job. Reconnect without replaying it.
          ownedJob.current = null;
          setJob(null);
          connectionFailed(failure, "start");
          setState("idle");
        } else {
          recordFailure("startup", failure, null, "start");
          setError(message(failure));
          setState("error");
        }
      }
      throw failure;
    }
  }
  async function performStop() {
    const scope = ++generation.current;
    const owned = ownedJob.current;
    try {
      if (active(owned)) {
        const stopped = await client.cancel(owned!.jobId);
        if (scope !== generation.current) return;
        ownedJob.current = stopped;
        setJob(stopped);
      }
      if (scope === generation.current) setState("stopped");
    } catch (failure) {
      if (scope === generation.current) {
        setError(message(failure));
        setState("error");
      }
      throw failure;
    }
  }
  async function performInspectFile(file: File) {
    if (pending.state.status === "error") return;
    const scope = ++generation.current;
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
    try {
      const receipt = await confirmAssetQuickReadImport(review.candidate, review.plan, {
        accountId: targetAccountId,
        snapshotSha256: review.candidate.snapshotSha256,
        sameGameAccountAndCounts: true,
        observedDiscCount: review.candidate.counts.discs,
        ...(review.plan.syncMode ? { syncMode: review.plan.syncMode } : {}),
        ...(review.candidate.gameRegion && review.live ? { liveCapture: true } : {}),
      })
      if (scope !== generation.current) return
      setRecoveryKey(receipt.recoveryKey)
      setRecoveryAvailable(true)

      setRecoveryNotice(
        isEn
          ? "The pre-import recovery copy is saved on this device. You can reopen this page to view it."
          : "本次导入前的恢复副本已保存在本机，重新进入本页仍可查看。",
      );
      setCompletion(
        isEn
          ? `Processed ${receipt.observedAgents} Agents and ${receipt.observedDiscs} Drive Discs. Your account now has ${receipt.totalDiscs} discs. The pre-import recovery copy is saved locally.`
          : `已处理 ${receipt.observedAgents} 位代理人和 ${receipt.observedDiscs} 张驱动盘。账户盘库共 ${receipt.totalDiscs} 张；本次导入前的恢复副本已保存在本机。`,
      );
      setImportRecap(receipt.recap ?? null);
      setState("completed");
      void clearPendingAssetResult(
        targetAccountId,
        review.candidate.snapshotSha256,
      ).catch(() => undefined);
      onImported?.();
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure('import', failure, null, 'import')
        setError(message(failure))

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
      if (targetAccountId && review)
        await clearPendingAssetResult(
          targetAccountId,
          review.candidate.snapshotSha256,
        );
      if (scope !== generation.current) return;
      setPendingSaveNotice("");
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
  const currentStatusDiagnostic = useMemo(
    () => assetQuickReadStatusDiagnostic(state, job, toolVersion),
    [state, job, toolVersion],
  );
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
            pendingResultStatus={
              targetAccountId ? pending.state.status : "none"
            }
            onViewAssets={onViewAssets}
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
            onCancelConnect={
              operation === "connect" && cancellable
                ? () => {
                    connectionAbort.current?.abort();
                    setConnected(false);
                  }
                : undefined
            }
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
            transactionNotice={
              isEn
                ? "Import updates the observed Agent progress and Drive Discs. A recovery copy is saved first. Unobserved assets and disc tags are kept. You can edit your data afterwards."
                : "导入会更新本次读到的代理人养成与驱动盘，之后仍可自行修改。导入前自动保存恢复副本；未读取的资产与盘标签保留。"
            }
            errorMessage={
              (workbench
                ? assetQuickReadConnectionStatus(error, diagnostic)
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
                <ImportIncrementalRecap recap={importRecap} />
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
