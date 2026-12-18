import { useEffect, useState, type ReactNode } from "react";
import { useAppHealth } from "../appHealthContext";
import { useI18n } from "../i18n";
import { HomeLoading } from "./HomeHeroScene";
import { useLocation, useRouteError } from "react-router-dom";
import {
  attemptStaleChunkReload,
  isStaleChunkError,
} from "../utils/staleChunkRecovery";
import "./AppEntryState.css";
import { useDelayedFeedback } from "./useDelayedFeedback";

/** Shared empty workbench: one explanation and one compact next action. */
export function WorkbenchEmptyState({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="workbench-empty-state" role="status">
      <h1 tabIndex={-1}>{title}</h1>
      <p>{description}</p>
      {children}
      <div className="workbench-empty-state__actions app-recovery-actions">
        {action}
      </div>
    </section>
  );
}

/** Brief reads should resolve without introducing a separate page into the visual journey. */
export function AppLoadingState({
  title,
  heading,
  compact = false,
  delayMs,
}: {
  title: string;
  heading?: string;
  compact?: boolean;
  delayMs?: number;
}) {
  const visible = useDelayedFeedback(delayMs);
  if (!visible && !heading) return <span hidden data-route-content-loading />;
  // Keep an accessible heading across a slow read without painting a temporary empty card.
  return (
    <section
      className={
        visible ? (compact ? "panel" : "app-loading-status") : "sr-only"
      }
      data-route-content-loading
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {heading && <h1>{heading}</h1>}
      {visible && <p>{title}</p>}
    </section>
  );
}

function EntryError({
  title,
  description,
  hasPrimaryAction = false,
  children,
}: {
  title: string;
  description: string;
  hasPrimaryAction?: boolean;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <main className="app-entry-state" role="alert">
      <span>SODA TERMINAL</span>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="app-entry-state__actions app-recovery-actions">
        {children}
        <button
          className={hasPrimaryAction ? "button" : "button button--primary"}
          onClick={() => window.location.reload()}
        >
          {t("ui.entry.reload")}
        </button>
        <a className="button" href="/">
          {t("ui.entry.backHome")}
        </a>
      </div>
    </main>
  );
}

/** The router may download modules concurrently, but no business page mounts before storage is ready. */
export function AppInitializationGate({
  children,
  loadingFallback,
}: {
  children: ReactNode;
  loadingFallback?: ReactNode;
}) {
  const { t } = useI18n();
  const {
    databaseStatus,
    retryDatabaseInitialization,
    dataStatus,
    canRepairApplicationData,
    repairApplicationData,
    currentVersion,
  } = useAppHealth();
  const [repairing, setRepairing] = useState(false);
  const [repairError, setRepairError] = useState<string | null>(null);

  const repair = async () => {
    if (!repairApplicationData) return;
    setRepairing(true);
    setRepairError(null);
    try {
      await repairApplicationData();
    } catch {
      setRepairError(t("ui.entry.repairError"));
    } finally {
      setRepairing(false);
    }
  };
  if (databaseStatus === "error")
    return (
      <EntryError
        title={t("ui.entry.dbErrorTitle")}
        description={t("ui.entry.dbErrorDesc")}
        hasPrimaryAction={Boolean(retryDatabaseInitialization)}
      >
        {retryDatabaseInitialization ? (
          <button
            className="button button--primary"
            type="button"
            onClick={retryDatabaseInitialization}
          >
            {t("ui.entry.retryDb")}
          </button>
        ) : null}
      </EntryError>
    );
  if (dataStatus === "error")
    return (
      <EntryError
        title={t("ui.entry.dataErrorTitle")}
        description={t("ui.entry.dataErrorDesc")}
        hasPrimaryAction={Boolean(
          canRepairApplicationData && repairApplicationData,
        )}
      >
        {canRepairApplicationData && repairApplicationData ? (
          <button
            className="button button--primary"
            onClick={repair}
            disabled={repairing}
          >
            {repairing
              ? t("ui.entry.repairingData")
              : t("ui.entry.repairData", {
                  version: currentVersion.gameVersion,
                })}
          </button>
        ) : null}
        {repairError ? <p role="alert">{repairError}</p> : null}
      </EntryError>
    );
  if (databaseStatus !== "ready")
    return (
      loadingFallback ?? <AppLoadingState title={t("ui.entry.readingLocal")} />
    );
  return children;
}

export function AppRouteLoading() {
  const { locale, t } = useI18n();
  const atHome = useLocation().pathname === "/";
  return (
    <>
      {atHome ? (
        <HomeLoading
          title={locale === "en" ? "Opening Home" : "正在打开首页"}
        />
      ) : (
        <AppLoadingState title={t("ui.entry.openingPage")} delayMs={300} />
      )}
    </>
  );
}

export function AppRouteError() {
  const { locale, t } = useI18n();
  const routeError = useRouteError();
  const staleChunk = isStaleChunkError(routeError);
  const [reloading, setReloading] = useState(staleChunk);
  useEffect(() => {
    if (!staleChunk) return;
    let active = true;
    if (!attemptStaleChunkReload()) {
      queueMicrotask(() => {
        if (active) setReloading(false);
      });
    }
    return () => {
      active = false;
    };
  }, [staleChunk]);
  if (reloading) {
    return (
      <AppLoadingState
        title={
          locale === "en"
            ? "Syncing latest update…"
            : "检测到版本更新，正在自动同步…"
        }
        delayMs={0}
      />
    );
  }
  return (
    <EntryError
      title={t("ui.entry.routeErrorTitle")}
      description={t("ui.entry.routeErrorDesc")}
    />
  );
}
