import type { AssetBridgeJob } from '../assetQuickRead/bridgeClient'
import type { AssetQuickReadEntryProps } from './assetQuickReadEntryContract'

const waitSeconds = 180

// Only the running tool owns the deadline. Never count setup time or infer a timeout locally.
export function quickReadWaitProps(job: AssetBridgeJob | null) {
  if (job?.state !== 'capturing' || !job.readyAt) return {}
  const { gameRunning, remainingSeconds } = job
  if (
    remainingSeconds === null ||
    !Number.isInteger(remainingSeconds) ||
    remainingSeconds < 0 ||
    remainingSeconds > waitSeconds
  )
    return { gameRunning }
  return { gameRunning, remainingSeconds, elapsedSeconds: waitSeconds - remainingSeconds }
}

export function quickReadWaitMessage(
  isEn: boolean,
  {
    state,
    gameRunning,
    remainingSeconds,
    capability,
  }: Pick<AssetQuickReadEntryProps, 'state' | 'gameRunning' | 'remainingSeconds' | 'capability'>,
) {
  if (state === 'timed_out') {
    const reconnect = capability !== 'ready'
    return isEn
      ? `Quick Read did not receive all the data within ${waitSeconds} seconds. Nothing was imported. Exit the game and leave the launcher open. ${reconnect ? 'Reconnect Quick Read, then start a new read.' : 'Start a new read.'} Once Quick Read is ready, launch the game, sign in and enter the game. If this happens again, try Screen Scan.`
      : `${waitSeconds} 秒内未收齐数据，本次未导入。请完全退出游戏，保持启动器打开。${reconnect ? '重新连接资产快读，再开始读取。' : '重新开始读取。'}看到“已就绪”后立即启动游戏，登录并进入游戏。若仍超时，可改用画面扫描。`
  }
  if (state !== 'capturing') return
  if (remainingSeconds === 0)
    return isEn
      ? 'Waiting for Quick Read to confirm the result. Keep this page open.'
      : '正在等待资产快读确认结果，请保持本页打开。'
  if (gameRunning === true)
    return isEn
      ? 'Quick Read is ready and the game is running. Sign in and enter the game. If you’re already in, wait for the result.'
      : '资产快读已就绪，已检测到游戏进程。请登录并进入游戏。如已进入，请等待读取结果。'
  if (gameRunning === false)
    return isEn
      ? 'Quick Read is ready. No game detected yet. Launch the game now, sign in and enter the game.'
      : '资产快读已就绪，暂未检测到游戏。请立即从启动器启动游戏，登录并进入游戏。'
  return isEn
    ? 'Quick Read is ready. Launch the game, sign in and enter the game. If you’re already in, wait for the result. This may take up to 3 minutes.'
    : '资产快读已就绪，请启动游戏、登录并进入游戏。如已进入，请等待结果，最长等待 3 分钟。'
}
