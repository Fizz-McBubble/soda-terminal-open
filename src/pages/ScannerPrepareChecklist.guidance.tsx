import { useI18n } from '../i18n'

export function ScannerWindowModeGuidance() {
  const { locale } = useI18n()
  if (locale === 'en') {
    return (
      <>
        Local PC requires 16:9. We recommend <strong>1920×1080 windowed</strong> on PC and{' '}
        <strong>Large Window</strong> with the cloud panel hidden for Cloud ZZZ.
      </>
    )
  }
  return (
    <>
      本地版限 16:9，推荐 <strong>1920×1080 窗口</strong>。云绝推荐<strong>大尺寸窗口</strong>
      ，收起云端面板。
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
            ? 'Screen Scan brings the game to the front and restores it if minimized. Keep it fully visible. Avoid moving or resizing the window or using the mouse or keyboard.'
            : '扫描会将游戏置于前台，若已最小化会先恢复。保持画面完整可见，勿移动或缩放窗口、操作键鼠。'}
        </p>
      </div>
    </div>
  )
}
