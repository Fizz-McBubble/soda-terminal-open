import type { ReactNode, RefObject } from 'react'
import { AlertTriangle } from 'lucide-react'
import { AssetCaptureRiskDetails } from './AssetCaptureMethodsNotice'
import type { AssetQuickReadEntryProps as Props } from './assetQuickReadEntryContract'

export function AssetQuickReadDisclosure({
  isEn,
  renderParts,
  disclosureOpen,
  disclosureId,
  beginButton,
  onContinueScanning,
  riskNoticeHref,
  acknowledged,
  preparationBlocked,
  available,
  onAcknowledge,
  onStart,
  closeDisclosure,
  capability,
  targetMissing,
  connectionButton,
  startTriggerRef,
  startLabel,
  stageActive,
  installer,
  resumeAvailable,
  preparationRecovery,
  diagnostic,
  onPrepareAgain,
  actionBlocked,
}: {
  isEn: boolean
  renderParts: boolean
  disclosureOpen: boolean
  disclosureId: string
  beginButton: ReactNode
  onContinueScanning: Props['onContinueScanning']
  riskNoticeHref: Props['riskNoticeHref']
  acknowledged: boolean
  preparationBlocked: boolean
  available: boolean
  onAcknowledge: (checked: boolean) => void
  onStart: () => void
  closeDisclosure: () => void
  capability: Props['capability']
  targetMissing: boolean
  connectionButton: ReactNode
  startTriggerRef: RefObject<HTMLButtonElement | null>
  startLabel: string
  stageActive: boolean
  installer: ReactNode
  resumeAvailable: boolean
  preparationRecovery: ReactNode
  diagnostic: ReactNode
  onPrepareAgain: (() => void) | undefined
  actionBlocked: boolean
}) {
  return (
    <div
      className={disclosureOpen || renderParts ? 'asset-quick-read__disclosure' : undefined}
      id={disclosureId}
    >
      {!renderParts && !disclosureOpen && (
        <div className="asset-quick-read__actions">
          {beginButton}
          {onContinueScanning && (
            <button className="button button--quiet" type="button" onClick={onContinueScanning}>
              {isEn ? 'Use Screen Scan' : '改用画面扫描'}
            </button>
          )}
        </div>
      )}
      {disclosureOpen && !renderParts && (
        <div>
          <h3>
            <AlertTriangle aria-hidden="true" size={20} />
            {isEn ? 'Before you read' : '读取前确认'}
          </h3>
          {riskNoticeHref ? (
            <>
              <p>
                {isEn
                  ? 'Quick Read requires administrator access and a network driver. Review the result and confirm import to update the account.'
                  : '读取需管理员权限和网络驱动；数据先供检查，确认导入后才更新账户。'}
              </p>
              <AssetCaptureRiskDetails label={isEn ? 'Full risk disclosure' : '完整风险说明'} />
            </>
          ) : (
            <>
              <p>
                {isEn
                  ? 'Quick Read is an unofficial experimental feature. HoYoverse has not provided written authorization or endorsed this method.'
                  : '这是非官方实验功能，未取得米哈游对该读取方式的书面授权，也不代表官方认可或推荐。'}
              </p>
              <p>
                <strong>
                  {isEn
                    ? 'Reading network data from a normal login may conflict with game rules and can lead to service restrictions or an account ban. The likelihood is unknown.'
                    : '读取正常登录产生的网络数据可能与游戏规则冲突，存在服务受限或账号封禁风险。处罚概率未知，不能保证账号安全。'}
                </strong>
                {isEn
                  ? 'The absence of public ban reports does not establish account safety.'
                  : '缺少公开封号报告也不能证明安全。'}
              </p>
              <p>
                {isEn
                  ? 'Quick Read needs administrator access, a local network driver and an online configuration check. It reads copies of network data. It does not change game files, inject into the game or modify or replay game traffic.'
                  : '资产快读需要管理员权限和本地网络驱动；配置查询需要联网。采集只接收网络数据副本，不修改游戏文件、不注入游戏进程，不修改或重放游戏通信。'}
              </p>
              <p>
                {isEn
                  ? 'Quick Read keeps the result on your device. It never uploads your asset data, sign-in details, raw traffic or keys. It does not equip, upgrade or dismantle items. Your selected Soda account changes only after you review and confirm a verified import.'
                  : '读取结果保存在本机，不上传资产资料、登录凭据、原始流量或密钥，也不会装备、升级或拆解物品。读取本身不会改动 Soda 账户。只有通过检查并由你确认导入的资料才会更新到所选账户。'}
              </p>
              <p>
                {isEn
                  ? 'If Quick Read cannot read an Agent’s Potential, it keeps the saved value. It does not read in-game stat panels. Game updates or read errors may cause missing or incorrect results.'
                  : '未读到的潜能保留原值，游戏面板不采集。游戏更新或识别出错可能导致读取失败、资料缺失或数值有误。'}
              </p>
              <p>
                {isEn
                  ? 'You can stop a read. Configuration requests already sent cannot be recalled. Saved results remain on your device, and closing the tool leaves the network driver installed.'
                  : '采集可停止，但已发出的配置请求不能撤回；已保存的本地结果不会自动删除，退出工具不等于卸载网络驱动。'}
              </p>
              <p>
                {isEn
                  ? 'This disclosure explains the scope and risks. It grants no official permission or guarantee of account safety. Statutory developer responsibilities still apply.'
                  : '本声明仅用于告知边界与风险，不构成官方许可或账号安全保证，也不排除开发者依法应承担、不能免除的责任。'}
              </p>
            </>
          )}
          <label className="asset-quick-read__confirmation">
            <input
              type="checkbox"
              checked={acknowledged}
              disabled={preparationBlocked || !available}
              onChange={(event) => onAcknowledge(event.target.checked)}
            />
            <span>
              {isEn
                ? 'I have read the risks and choose to start this Quick Read.'
                : '我已阅读上述风险，自主选择开始本次资产快读'}
            </span>
          </label>
          {!renderParts && (
            <div className="asset-quick-read__actions">
              <button
                className="button button--primary"
                type="button"
                disabled={!available || !acknowledged || preparationBlocked}
                onClick={onStart}
              >
                {isEn ? 'Start this read' : '开始本次资产快读'}
              </button>
              <button className="button button--quiet" type="button" onClick={closeDisclosure}>
                {isEn ? 'Close risk disclosure' : '关闭风险告知'}
              </button>
              {onContinueScanning && (
                <button
                  className="button button--quiet"
                  type="button"
                  onClick={() => {
                    closeDisclosure()
                    onContinueScanning()
                  }}
                >
                  {isEn ? 'Use Screen Scan or Manual Entry' : '改用画面扫描或手动录入'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {renderParts && (
        <>
          <div className="asset-quick-read__actions">
            {capability !== 'ready' ? (
              connectionButton
            ) : targetMissing ? (
              <a className="button button--primary" href="#scanner-target">
                {isEn ? 'Select a target account' : '选择目标账户'}
              </a>
            ) : (
              <button
                ref={startTriggerRef}
                data-quick-read-action="read"
                className="button button--primary"
                type="button"
                disabled={!available || preparationBlocked}
                onClick={onStart}
              >
                {startLabel}
              </button>
            )}
            {!stageActive && installer}
            {!stageActive && !resumeAvailable && preparationRecovery}
            {diagnostic}
            {stageActive && onPrepareAgain && (
              <button
                className="button button--quiet"
                type="button"
                disabled={actionBlocked}
                onClick={onPrepareAgain}
              >
                {isEn ? 'Back' : '返回'}
              </button>
            )}
            {onContinueScanning && (
              <button
                className="button button--quiet"
                type="button"
                onClick={() => {
                  closeDisclosure()
                  onContinueScanning()
                }}
              >
                {isEn ? 'Use Screen Scan or Manual Entry' : '改用画面扫描或手动录入'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export function QuickReadDetail({
  compact,
  label,
  className,
  children,
}: {
  compact: boolean
  label: string
  className: string
  children: ReactNode
}) {
  return compact ? (
    <section className={`asset-quick-read__detail-entry ${className ?? ''}`} aria-label={label}>
      <p>{label}</p>
      {children}
    </section>
  ) : (
    <details className={className}>
      <summary>{label}</summary>
      {children}
    </details>
  )
}
