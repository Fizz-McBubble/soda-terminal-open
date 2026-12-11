import type { ReactNode } from "react";
import {
  assetQuickReadDownloadAvailable,
  assetQuickReadRelease,
} from "../assetQuickRead/distribution";
import { useI18n } from "../i18n";
import { scannerDistributionManifest } from "../scanner/distribution";
import "./tool-block-guidance.css";

export type ToolBlockGuidanceTarget = "asset_quick_read" | "scanner" | "both";

export type ToolBlockGuidanceProps = {
  tool?: ToolBlockGuidanceTarget;
  title?: string;
  className?: string;
  summaryClassName?: string;
  as?: "details" | "section";
  defaultOpen?: boolean;
  children?: ReactNode;
};

export function ToolBlockGuidance({
  tool = "both",
  title,
  className = "",
  summaryClassName = "",
  as = "details",
  defaultOpen = false,
  children,
}: ToolBlockGuidanceProps) {
  const { locale, t } = useI18n();
  const heading = title ?? t("scanner.guide.blockedSub");
  const english = locale === "en";
  const isAsset = tool === "asset_quick_read";
  const isScanner = tool === "scanner";

  const isScannerPublished =
    scannerDistributionManifest.runtime.releaseState === "published";
  const isAssetPublished = assetQuickReadDownloadAvailable(
    assetQuickReadRelease,
  );

  const scannerVersion = t(
    isScannerPublished
      ? "help.toolBlock.officialDownload"
      : "help.toolBlock.downloadUnavailable",
    {
      tool: t("help.scanner.screenScanTitle"),
      version: scannerDistributionManifest.helper.installerVersion,
    },
  );
  const assetVersion = t(
    isAssetPublished
      ? "help.toolBlock.officialDownload"
      : "help.toolBlock.downloadUnavailable",
    {
      tool: t("help.scanner.quickReadTitle"),
      version: assetQuickReadRelease.version,
    },
  );
  const assetVersionDesc = (
    <>
      {assetVersion}
      {isAssetPublished && (
        <>
          {english ? " (" : "（"}
          <code>{assetQuickReadRelease.fileName}</code>
          {english ? ")" : "）"}
        </>
      )}
    </>
  );
  const scannerVersionDesc = (
    <>
      {scannerVersion}
      {isScannerPublished && (
        <>
          {english ? " (" : "（"}
          <code>{scannerDistributionManifest.helper.entry}</code>
          {english ? ")" : "）"}
        </>
      )}
    </>
  );

  const content = (
    <div className="tool-block-guidance__content">
      <p className="tool-block-guidance__versions">
        {!isScanner && assetVersionDesc}
        {!isAsset && !isScanner && (english ? " · " : "；")}
        {!isAsset && scannerVersionDesc}
        {english ? "." : "。"}
      </p>
      {isAssetPublished &&
        !isScanner &&
        assetQuickReadRelease.version === "1.2.0" &&
        assetQuickReadRelease.bridgeVersion === "1.1.0" && (
          <p className="tool-block-guidance__versions">
            {english
              ? "Quick Read 1.2.0 / Bridge 1.1.0 supports the CN 3.2 client. You can still view and recover previously saved results."
              : "当前公开资产快读（1.2.0 / Bridge 1.1.0）支持国服 3.2。已有读取结果仍可查看与恢复。"}
          </p>
        )}
      <ul className="tool-block-guidance__list">
        <li>
          <strong>{t("help.toolBlock.browserWarningTitle")}</strong>
          {english && " "}
          {t("help.toolBlock.browserWarningBody")}
        </li>
        <li>
          <strong>{t("help.toolBlock.securityDetectionTitle")}</strong>
          {english && " "}
          {t("help.toolBlock.securityDetectionBody")}
        </li>
        <li>
          <strong>{t("help.toolBlock.installOrLaunchTitle")}</strong>
          {english && " "}
          {t("help.toolBlock.installOrLaunchBody")}
        </li>
        <li>
          <strong>{t("help.toolBlock.connectionTitle")}</strong>
          {english && " "}
          {t("help.toolBlock.connectionBody")}
        </li>
      </ul>
      {children}
    </div>
  );

  if (as === "section") {
    return (
      <section
        className={`tool-block-guidance ${className}`}
        aria-label={heading}
      >
        <h4 className="tool-block-guidance__heading">{heading}</h4>
        {content}
      </section>
    );
  }

  return (
    <details
      className={`tool-block-guidance ${className}`}
      open={defaultOpen ? true : undefined}
    >
      <summary className={`tool-block-guidance__summary ${summaryClassName}`}>
        {heading}
      </summary>
      {content}
    </details>
  );
}
