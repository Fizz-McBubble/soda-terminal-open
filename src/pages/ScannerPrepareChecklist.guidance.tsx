import { useI18n } from '../i18n'

export function ScannerWindowModeGuidance() {
  const { locale } = useI18n()
  if (locale === 'en') {
    return (
      <>
        Use <strong>Windowed mode (not fullscreen)</strong> for Cloud ZZZ, or{' '}
        <strong>1080p Windowed mode</strong> on local PC.
      </>
    )
  }
  return (
    <>
      云绝建议使用<strong>窗口模式或大窗口模式（非全屏）</strong>，
      <strong>全屏模式可能不稳定</strong>；本地建议使用 <strong>1080p 窗口模式</strong>。
    </>
  )
}

export function ScannerPrepareGuidance({ isEn }: { isEn: boolean }) {
  return (
    <div className="scanner-prepare__guide-card">
      <div className="scanner-prepare__guide-item">
        <span className="scanner-prepare__guide-label">{isEn ? 'Game window' : '画面环境'}</span>
        <p>
          <ScannerWindowModeGuidance />
        </p>
      </div>
      <div className="scanner-prepare__guide-item">
        <span className="scanner-prepare__guide-label">{isEn ? 'Scanning' : '扫描'}</span>
        <p>
          {isEn
            ? 'Screen Scan reads S-Rank Drive Discs on the local Windows client and skips A and B-Rank discs.'
            : 'Windows 本地版扫描 S 级驱动盘，跳过 A/B 级。'}
        </p>
      </div>
      <div className="scanner-prepare__guide-item">
        <span className="scanner-prepare__guide-label">
          {isEn ? 'During the scan' : '扫描期间'}
        </span>
        <p>
          {isEn
            ? 'Keep the game fully visible. Leave the window in place and avoid interacting with the game during the scan.'
            : '保持游戏画面完整可见；勿移动、缩放、切换窗口或操作游戏。'}
        </p>
      </div>
    </div>
  )
}
