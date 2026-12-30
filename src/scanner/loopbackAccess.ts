// The live status follows changes to this site's settings. A blocked fetch alone
// cannot distinguish a stopped native tool from a browser permission refusal.
let access: PermissionStatus | undefined
let observing: Promise<void> | undefined

async function observe() {
  // Older browsers use one permission for both LAN and loopback. Never infer
  // the status of localhost from the separate LAN-only permission.
  for (const name of ['loopback-network', 'local-network-access']) {
    try {
      access = await navigator.permissions.query({ name: name as PermissionName })
      return
    } catch (error) {
      if (!(error instanceof TypeError)) return
    }
  }
}

// Warm up before the click. The scanner must launch in the original click task.
// Querying status does not prompt or contact either local application.
export function observeLoopbackAccess() {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) return
  return (observing ??= observe())
}

export function awaitingLoopbackPermission() {
  return access?.state === 'prompt'
}

export function loopbackAccessBlocked() {
  return access?.state === 'denied'
}

export function loopbackGuidance(english: boolean) {
  return english
    ? {
        problem: 'Your browser blocked access to local apps.',
        nextAction:
          'Open site settings beside the address bar, allow local network access, then retry here.',
      }
    : {
        problem: '浏览器已阻止本站连接本机工具。',
        nextAction: '请点地址栏旁的网站设置，允许访问本地网络，再回到这里重试。',
      }
}

export function loopbackMessage(english: boolean) {
  const { problem, nextAction } = loopbackGuidance(english)
  return problem + (english ? ' ' : '') + nextAction
}

export class LoopbackAccessDenied extends Error {
  constructor() {
    super('browser_loopback_denied')
  }
}

export function checkLoopbackAccess() {
  if (loopbackAccessBlocked()) throw new LoopbackAccessDenied()
}
