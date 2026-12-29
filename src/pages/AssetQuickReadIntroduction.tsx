import { Check } from "lucide-react";
import { SodaPlatter } from "../components/SodaPlatter";
import { CaptureMark } from "./CaptureMark";
import {
  assetQuickReadRelease,
  assetQuickReadReleaseProtocol,
  assetQuickReadSupportsGameVersion,
} from "../assetQuickRead/distribution";
import { currentGameDataSelection } from "../gameDataPacks/currentGameDataSelection";
import { useI18n } from "../i18n";
import { AssetQuickReadGuide } from "./AssetQuickReadGuide";

export function AssetQuickReadHeading({
  headingId,
  renderParts,
  showGuide,
}: {
  headingId: string;
  renderParts: boolean;
  showGuide: boolean;
}) {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const title = isEn ? "Asset Quick Read" : "资产快读";
  return (
    <>
      <div className="asset-quick-read__heading">
        {renderParts ? (
          <h3 id={headingId}>
            <CaptureMark mode="read" />
            {title}
          </h3>
        ) : (
          <h2 id={headingId}>
            <CaptureMark mode="read" />
            {title}
          </h2>
        )}
        {renderParts ? (
          showGuide && (
            <>
              <SodaPlatter scene="read" />
              <AssetQuickReadGuide />
            </>
          )
        ) : (
          <span className="asset-quick-read__badge">
            {isEn ? "Asset Quick Read · Off by default" : "资产快读 · 默认关闭"}
          </span>
        )}
      </div>
    </>
  );
}

export function AssetQuickReadProgress({
  currentStep,
}: {
  currentStep: number;
}) {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const steps = isEn
    ? ["Prepare", "Capture", "Review", "Done"]
    : ["准备", "读取", "检查", "完成"];
  return (
    <>
      <ol
        className="scanner-journey-cards asset-quick-read__steps"
        aria-label={
          isEn ? "Asset Quick Read & import progress" : "资产快读与导入进度"
        }
      >
        {steps.map((label, index) => (
          <li
            key={label}
            className={`scanner-journey-card is-${index < currentStep ? "complete" : index === currentStep ? "current" : "pending"}`}
            aria-current={index === currentStep ? "step" : undefined}
          >
            <span aria-hidden="true">
              {index < currentStep ? <Check size={14} /> : index + 1}
            </span>
            <div>
              <strong>{label}</strong>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

export function AssetQuickReadScope({
  renderParts,
  connectedBridgeVersion,
  regionalFile = false,
  clientEdition,
  unsupportedClient = false,
  targetRegionLabel,
}: {
  renderParts: boolean;
  connectedBridgeVersion?: string;
  regionalFile?: boolean;
  targetRegionLabel?: string;
  clientEdition?: "cn" | "global" | "unknown";
  unsupportedClient?: boolean;
}) {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const bridgeProtocolVersion =
    connectedBridgeVersion &&
    connectedBridgeVersion === assetQuickReadRelease.bridgeVersion
      ? assetQuickReadReleaseProtocol
      : connectedBridgeVersion === "1.1.3" || connectedBridgeVersion === "1.1.2"
        ? "3.4"
        : connectedBridgeVersion === "1.1.1"
          ? "3.3"
          : connectedBridgeVersion === "1.1.0"
            ? "3.2"
            : undefined;
  const protocolVersion =
    bridgeProtocolVersion ?? assetQuickReadReleaseProtocol;
  const gameVersion = currentGameDataSelection.gameVersion;
  const needsUpdate = bridgeProtocolVersion
    ? protocolVersion !== gameVersion
    : !assetQuickReadSupportsGameVersion(gameVersion);
  return (
    <>
      {renderParts ? (
        <p className="scanner-workbench__scope">
          {isEn
            ? "Agents, equipped gear and S/A/B Discs "
            : "代理人养成、已穿装备与 S/A/B 级驱动盘 "}
          {regionalFile ? (
            <span className="scanner-workbench__metric">
              {isEn ? "Local file" : "本机文件"}
            </span>
          ) : targetRegionLabel ? (
            <span className="scanner-workbench__metric">
              {isEn
                ? "Account · " + targetRegionLabel
                : targetRegionLabel + "账户"}
            </span>
          ) : clientEdition === "global" ? (
            <span className="scanner-workbench__metric">
              {unsupportedClient
                ? isEn
                  ? "Global client · update required"
                  : "国际服客户端 · 需更新工具"
                : isEn
                  ? "Global client detected"
                  : "已识别国际服客户端"}
            </span>
          ) : needsUpdate ? (
            <span>
              {isEn
                ? `Quick Read does not yet support game version ${gameVersion}. Use Screen Scan or import a saved Quick Read result.`
                : `资产快读暂不支持游戏 ${gameVersion} 版，可用画面扫描或导入已保存的快读结果。`}
            </span>
          ) : clientEdition === 'cn' ? (
            <span className="scanner-workbench__metric">
              {isEn ? 'CN client detected' : '已识别国服客户端'}
            </span>
          ) : (
            <span>{isEn ? '· Sign in again' : '· 需重新登录'}</span>
          )}
        </p>
      ) : (
        <p>
          {targetRegionLabel && !regionalFile
            ? unsupportedClient
              ? isEn
                ? `This account is linked to ${targetRegionLabel}. Update Quick Read to use live reading for Global accounts, or import ZOD JSON.`
                : `此账户已绑定${targetRegionLabel}。请更新至新版资产快读以支持国际服一键读取，或导入 ZOD 文件。`
              : isEn
                ? `This account is linked to ${targetRegionLabel}. Quick Read verifies the server automatically when you sign in.`
                : `此账户已绑定${targetRegionLabel}，登录时将自动核对区服。`
            : clientEdition === "global" && !regionalFile
              ? isEn
                ? "Global client detected. Your server (America, Asia, Europe, or TW/HK/MO) is identified automatically on login."
                : "已识别国际服客户端，登录时将自动识别美/亚/欧/台港澳对应区服。"
              : regionalFile
                ? isEn
                  ? "Review the file region and target account before importing."
                  : "导入前请核对文件区服和目标账户。"
                : isEn
                  ? 'Supports CN and Global Windows clients and detects your region at sign-in. Reads your Agents’ progression, equipped gear and Drive Discs. Builds and analysis use S-Rank discs. A/B-Rank discs stay in your inventory. Equipped W-Engines are shown in current builds. Quick Read does not create a W-Engine or Bangboo inventory.'
                  : '支持国服与国际服 Windows 客户端（登录时自动识别区服）。读取已拥有代理人的养成和驱动盘。配装与分析只使用 S 级，A/B 级记录会保留。当前已装备音擎详情用于现有配装，不建立音擎或邦布库存。'}
          {!regionalFile && bridgeProtocolVersion
            ? isEn
              ? ` Connected to local Quick Read. v${bridgeProtocolVersion} supported.`
              : ` 已连接本机快读，支持 ${bridgeProtocolVersion}。`
            : null}
        </p>
      )}
    </>
  );
}
