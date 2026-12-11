import { Check, Database } from 'lucide-react'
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
}: {
  headingId: string
  renderParts: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const title = isEn ? 'Asset Quick Read' : '资产快读'
  return (
    <>
      <div className="asset-quick-read__heading">
        {renderParts ? (
          <h3 id={headingId}>
            <span className="scanner-workbench__guide-mark" aria-hidden="true">
              <Database size={20} />
            </span>
            {title}
          </h3>
        ) : (
          <h2 id={headingId}>
            <span className="scanner-workbench__guide-mark" aria-hidden="true">
              <Database size={20} />
            </span>
            {title}
          </h2>
        )}
        {renderParts ? (
          <AssetQuickReadGuide />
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
}: {
  renderParts: boolean
  connectedBridgeVersion?: string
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
          {needsUpdate ? (
            <span>
              {isEn
                ? `CN v${gameVersion} update in progress — use Screen Scan or import JSON.`
                : `国服 ${gameVersion} 快读适配中，可用画面扫描或导入已保存的快读结果。`}
            </span>
          ) : (
            <span className="scanner-workbench__metric">{isEn ? 'One-Click' : '一键读取'}</span>
          )}
        </p>
      ) : (
        <p>
          {isEn
            ? 'Captures owned Agent builds, equipped gear, and Drive Disc inventory. Analysis uses S-Rank discs while keeping A/B-Rank discs in inventory.'
            : '读取已拥有代理人的真实养成和驱动盘。配装与分析只使用 S 级，A/B 级记录会保留。当前已装备音擎详情用于现有配装，不建立音擎或邦布库存。'}
          {bridgeProtocolVersion
            ? isEn
              ? ` Connected to local Quick Read. CN client v${bridgeProtocolVersion} supported.`
              : ` 已连接本机快读，支持国服 ${bridgeProtocolVersion}。`
            : null}
        </p>
      )}
    </>
  )
}
