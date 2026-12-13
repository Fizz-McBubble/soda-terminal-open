import { useI18n } from '../i18n'

export function ScannerWindowModeGuidance() {
  const { locale } = useI18n()
  if (locale === 'en') {
    return (
      <>
        Use <strong>Windowed or Large Window mode</strong> for Cloud ZZZ on Windows, or{' '}
        <strong>1080p Windowed mode</strong> on local PC. Close the cloud overlay before scanning.
      </>
    )
  }
  return (
    <>
      Windows 云绝推荐<strong>窗口模式或大窗口模式</strong>，请收起云端面板。本地版推荐{' '}
      <strong>1080p 窗口模式</strong>。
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
            ? 'Set in-game text to English or Simplified Chinese. Only S-Rank Drive Discs are scanned.'
            : '请将游戏内文字设为简体中文或英文。只扫描 S 级驱动盘，跳过 A/B 级。'}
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
