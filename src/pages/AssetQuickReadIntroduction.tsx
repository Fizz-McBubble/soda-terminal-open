import { Check, Database } from 'lucide-react'
import {
  assetQuickReadRelease,
  assetQuickReadReleaseProtocol,
  assetQuickReadSupportsGameVersion,
} from '../assetQuickRead/distribution'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { AssetQuickReadGuide } from './AssetQuickReadGuide'

export function AssetQuickReadHeading({
  headingId,
  renderParts,
}: {
  headingId: string
  renderParts: boolean
}) {
  return (
    <>
      <div className="asset-quick-read__heading">
        {renderParts ? (
          <h3 id={headingId}>
            <span className="scanner-workbench__guide-mark" aria-hidden="true">
              <Database size={20} />
            </span>
            资产快读
          </h3>
        ) : (
          <h2 id={headingId}>
            <span className="scanner-workbench__guide-mark" aria-hidden="true">
              <Database size={20} />
            </span>
            资产快读
          </h2>
        )}
        {renderParts ? (
          <AssetQuickReadGuide />
        ) : (
          <span className="asset-quick-read__badge">资产快读 · 默认关闭</span>
        )}
      </div>
    </>
  )
}

export function AssetQuickReadProgress({ currentStep }: { currentStep: number }) {
  return (
    <>
      <ol className="scanner-journey-cards asset-quick-read__steps" aria-label="资产快读与导入进度">
        {['准备', '读取', '检查', '完成'].map((label, index) => (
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
          驱动盘 · 代理人养成{' '}
          {needsUpdate ? (
            <span>{`国服 ${gameVersion} 快读适配中，可用画面扫描或导入已保存的快读结果。`}</span>
          ) : (
            <span className="scanner-workbench__metric">一键读取</span>
          )}
        </p>
      ) : (
        <p>
          读取已拥有代理人的真实养成和驱动盘。配装与分析只使用 S 级，A/B
          级记录会保留。当前已装备音擎详情用于现有配装，不建立音擎或邦布库存。
          {bridgeProtocolVersion && ` 已连接本机快读，支持国服 ${bridgeProtocolVersion}。`}
        </p>
      )}
    </>
  )
}
