import { Check } from 'lucide-react'
import { CaptureMark } from './CaptureMark'
import {
  assetQuickReadRelease,
  assetQuickReadReleaseProtocol,
  assetQuickReadSupportsGameVersion,
} from '../assetQuickRead/distribution'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { useI18n } from '../i18n'
import { AssetQuickReadGuide } from './AssetQuickReadGuide'

export function AssetQuickReadHeading({
  headingId,
  renderParts,
  showGuide,
}: {
  headingId: string
  renderParts: boolean
  showGuide: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const title = isEn ? 'Asset Quick Read' : '资产快读'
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
          showGuide && <AssetQuickReadGuide />
        ) : (
          <span className="asset-quick-read__badge">
            {isEn ? 'Asset Quick Read · Off by default' : '资产快读 · 默认关闭'}
          </span>
        )}
      </div>
    </>
  )
}

export function AssetQuickReadProgress({ currentStep }: { currentStep: number }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const steps = isEn ? ['Prepare', 'Capture', 'Review', 'Done'] : ['准备', '读取', '检查', '完成']
  return (
    <>
      <ol
        className="scanner-journey-cards asset-quick-read__steps"
        aria-label={isEn ? 'Asset Quick Read & import progress' : '资产快读与导入进度'}
      >
        {steps.map((label, index) => (
          <li
            key={label}
            className={`scanner-journey-card is-${index < currentStep ? 'complete' : index === currentStep ? 'current' : 'pending'}`}
            aria-current={index === currentStep ? 'step' : undefined}
          >
            <span aria-hidden="true">{index < currentStep ? <Check size={14} /> : index + 1}</span>
            <div>
              <strong>{label}</strong>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

export function AssetQuickReadScope({
  renderParts,
  connectedBridgeVersion,
  regionalFile = false,
  clientEdition,
  targetRegionLabel,
}: {
  renderParts: boolean
  connectedBridgeVersion?: string
  regionalFile?: boolean
  targetRegionLabel?: string
  clientEdition?: 'cn' | 'global' | 'unknown'
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const bridgeProtocolVersion =
    connectedBridgeVersion && connectedBridgeVersion === assetQuickReadRelease.bridgeVersion
      ? assetQuickReadReleaseProtocol
      : connectedBridgeVersion === '1.1.1'
        ? '3.3'
        : connectedBridgeVersion === '1.1.0'
          ? '3.2'
          : undefined
  const protocolVersion = bridgeProtocolVersion ?? assetQuickReadReleaseProtocol
  const gameVersion = currentGameDataSelection.gameVersion
  const needsUpdate = bridgeProtocolVersion
    ? protocolVersion !== gameVersion
    : !assetQuickReadSupportsGameVersion(gameVersion)
  return (
    <>
      {renderParts ? (
        <p className="scanner-workbench__scope">
          {isEn ? 'Drive Discs · Agent Builds ' : '驱动盘 · 代理人养成 '}
          {regionalFile ? (
            <span className="scanner-workbench__metric">{isEn ? 'Local file' : '本机文件'}</span>
          ) : targetRegionLabel ? (
            <span className="scanner-workbench__metric">
              {isEn ? 'Account · ' + targetRegionLabel : targetRegionLabel + '账户'}
            </span>
          ) : clientEdition === 'global' ? (
            <span className="scanner-workbench__metric">
              {isEn ? 'Global client' : '国际服客户端'}
            </span>
          ) : needsUpdate ? (
            <span>
              {isEn
                ? `CN v${gameVersion} update in progress — use Screen Scan or import JSON.`
                : `国服 ${gameVersion} 快读适配中，可用画面扫描或导入已保存的快读结果。`}
            </span>
          ) : (
            <span className="scanner-workbench__metric">
              {isEn ? 'Live read · ' : '一键读取'}
              <span>
                {clientEdition === 'cn'
                  ? isEn
                    ? 'CN detected'
                    : '已识别国服'
                  : isEn
                    ? 'CN only'
                    : '仅限国服'}
              </span>
            </span>
          )}
        </p>
      ) : (
        <p>
          {targetRegionLabel && !regionalFile
            ? isEn
              ? `This account is linked to ${targetRegionLabel}. Live reading is currently limited to mainland China.`
              : `此账户已绑定${targetRegionLabel}，一键读取目前仅限国服。`
            : clientEdition === 'global' && !regionalFile
              ? isEn
                ? 'Global client detected.'
                : '已识别国际服客户端。'
              : regionalFile
                ? isEn
                  ? 'Review the file region and target account before importing.'
                  : '导入前请核对文件区服和目标账户。'
                : isEn
                  ? 'Quick Read requires the mainland China Windows client. It reads Agent builds, equipped gear and Drive Discs. Analysis uses S-Rank discs while keeping A/B-Rank discs in inventory.'
                  : '仅限国服 Windows 客户端。读取已拥有代理人的养成和驱动盘。配装与分析只使用 S 级，A/B 级记录会保留。当前已装备音擎详情用于现有配装，不建立音擎或邦布库存。'}
          {!regionalFile && bridgeProtocolVersion
            ? isEn
              ? ` Connected to local Quick Read. CN client v${bridgeProtocolVersion} supported.`
              : ` 已连接本机快读，支持国服 ${bridgeProtocolVersion}。`
            : null}
        </p>
      )}
    </>
  )
}
