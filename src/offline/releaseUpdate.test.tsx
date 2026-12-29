import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ReleaseUpdateNotice } from './ReleaseUpdateNotice'
import { registerPublicOfflineShell } from './registerPublicOfflineShell'
import { isIdleHome, waitForIdleHome } from './idleRelease'
import { watchReleaseUpdates } from './releaseUpdate'

const old = 'release-old'
const next = 'release-next'
const confirm = (releaseId: string) => Response.json({ status: 'edge_ready', releaseId })
const fetcher = vi.fn<typeof fetch>()
const stop: Array<(() => void) | undefined> = []

function setup() {
  const update = vi.fn()
  const controller = Object.assign(new EventTarget(), {
    // A browser can revalidate this old URL and activate new bytes.
    scriptURL: location.origin + '/service-worker.js?release=' + old,
    state: 'activated',
    postMessage: vi.fn((_data: unknown, ports: MessagePort[]) =>
      ports[0]!.postMessage({ releaseId: next, ready: true }),
    ),
  })
  const registration = { active: controller, update, installing: null as object | null }
  const service = Object.assign(new EventTarget(), {
    controller,
    getRegistration: vi.fn(async () => registration),
  })
  vi.stubGlobal('navigator', { onLine: true, serviceWorker: service })
  return {
    controller,
    service,
    registration,
    update,
    target: { worker: controller as unknown as ServiceWorker, releaseId: next },
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  // jsdom has the dialog element but does not implement the browser's top layer.
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
  }
  vi.stubEnv('VITE_SODA_RELEASE_ID', old)
  vi.stubGlobal(
    'fetch',
    fetcher.mockReset().mockImplementation(async () => confirm(next)),
  )
  vi.stubGlobal(
    'MessageChannel',
    class {
      port1 = { close: vi.fn(), onmessage: vi.fn() }
      port2 = { postMessage: (data: unknown) => this.port1.onmessage({ data }) }
    },
  )
  document.body.innerHTML = '<main id="main-content"><div data-release-idle="true"></div></main>'
  window.history.replaceState({}, '', '/')
})
afterEach(() => {
  for (const cleanupWatcher of stop.splice(0)) cleanupWatcher?.()
  cleanup()
  sessionStorage.removeItem('soda-release-reload-v1')
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

it('keeps startup quiet, coalesces foreground checks and stops when unmounted', async () => {
  const { service, controller, update } = setup()
  const publish = vi.fn()
  fetcher.mockImplementation(async () => confirm(old))
  const unsubscribe = watchReleaseUpdates(old, publish)!
  stop.push(unsubscribe)
  await vi.advanceTimersByTimeAsync(59999)
  expect(fetcher).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  document.dispatchEvent(new Event('visibilitychange'))
  expect(fetcher).toHaveBeenCalledOnce()
  expect(fetcher).toHaveBeenCalledWith(
    '/_soda/health',
    expect.objectContaining({ credentials: 'omit', cache: 'no-store' }),
  )
  expect(controller.postMessage).not.toHaveBeenCalled()
  expect(update).not.toHaveBeenCalled()
  const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  await vi.advanceTimersByTimeAsync(600_000)
  expect(fetcher).toHaveBeenCalledOnce()
  visible.mockReturnValue('visible')
  document.dispatchEvent(new Event('visibilitychange'))
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(600_000)
  expect(fetcher).toHaveBeenCalledTimes(3)
  unsubscribe()
  window.dispatchEvent(new Event('online'))
  service.dispatchEvent(new Event('controllerchange'))
  await vi.advanceTimersByTimeAsync(600_000)
  expect(fetcher).toHaveBeenCalledTimes(3)
})

it.each([
  () => Response.json({ status: 'edge_ready', releaseId: next }, { status: 206 }),
  () => new Response(JSON.stringify({ status: 'edge_ready', releaseId: next })),
  () => Response.json({ status: 'edge_ready', releaseId: '../invalid' }),
])('never retires the current version on an invalid health response', async (response) => {
  const { update } = setup()
  const publish = vi.fn()
  fetcher.mockResolvedValueOnce(response())
  stop.push(watchReleaseUpdates(old, publish))
  window.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(0)
  expect(publish).not.toHaveBeenCalled()
  expect(update).not.toHaveBeenCalled()
})

it('also locks a page whose first installation never acquired a controller', async () => {
  const { service, controller, target } = setup()
  const register = vi.fn().mockRejectedValueOnce(new Error('incomplete'))
  Object.assign(service, { controller: null, register })
  const publish = vi.fn()
  stop.push(watchReleaseUpdates(old, publish))
  window.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(0)
  expect(register).toHaveBeenCalledWith('/service-worker.js?release=' + next, {
    scope: '/',
    updateViaCache: 'none',
  })
  expect(publish).toHaveBeenLastCalledWith({ releaseId: next, phase: 'failed' })
  expect(publish).not.toHaveBeenCalledWith(target)
  service.controller = controller
  service.dispatchEvent(new Event('controllerchange'))
  await vi.advanceTimersByTimeAsync(0)
  expect(publish).toHaveBeenLastCalledWith(target)
})

it('on reconnect requests the audited install but waits for activation and a matching reply', async () => {
  const { service, controller, registration, update, target } = setup()
  const publish = vi.fn()
  stop.push(watchReleaseUpdates(old, publish))
  controller.postMessage.mockImplementationOnce((_, ports) =>
    ports[0]!.postMessage({ releaseId: old, ready: true }),
  )
  window.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(0)
  expect(update).toHaveBeenCalledOnce()
  expect(publish).not.toHaveBeenCalledWith(target)
  registration.installing = new EventTarget()
  controller.postMessage.mockImplementationOnce((_, ports) =>
    ports[0]!.postMessage({ releaseId: next, ready: false }),
  )
  window.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(0)
  expect(update).toHaveBeenCalledOnce()
  expect(publish).not.toHaveBeenCalledWith(target)
  registration.installing = null
  controller.state = 'activating'
  service.dispatchEvent(new Event('controllerchange'))
  expect(publish).not.toHaveBeenCalledWith(target)
  controller.state = 'activated'
  controller.dispatchEvent(new Event('statechange'))
  await vi.advanceTimersByTimeAsync(0)
  expect(publish).toHaveBeenLastCalledWith(target)
  window.dispatchEvent(new Event('offline'))
  expect(publish).toHaveBeenLastCalledWith({ releaseId: next, phase: 'failed' })
})

it.each([
  '<input value="draft">',
  '<textarea></textarea>',
  '<dialog open></dialog>',
  '<div aria-busy="true"></div>',
  '<div contenteditable="true"></div>',
])('blocks automatic reload with %s', (html) => {
  setup()
  expect(isIdleHome()).toBe(true)
  document.body.insertAdjacentHTML('beforeend', html)
  expect(isIdleHome()).toBe(false)
})

it('locks an editing route until verified reload, without submitting or deferring it', async () => {
  const { service } = setup()
  window.history.replaceState({}, '', '/system/scanner')
  document.body.insertAdjacentHTML('beforeend', '<input value="draft">')
  render(<ReleaseUpdateNotice home={false} />)
  await act(async () => {
    service.dispatchEvent(new Event('controllerchange'))
    await vi.advanceTimersByTimeAsync(8000)
  })
  expect(isIdleHome()).toBe(false)
  const dialog = screen.getByRole('dialog')
  expect(dialog).toHaveAttribute('open')
  expect(screen.getByRole('status')).toHaveTextContent('当前页已停用')
  expect(screen.getByRole('button')).toHaveAccessibleName('更新网页')
  expect(fireEvent(dialog, new Event('cancel', { cancelable: true }))).toBe(false)
  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect(dialog).toHaveAttribute('open')
  expect(screen.getByRole('textbox')).toHaveValue('draft')
  expect(sessionStorage.getItem('soda-release-reload-v1')).toBeNull()
  fetcher.mockResolvedValueOnce(confirm(old))
  await act(async () => fireEvent.click(screen.getByRole('button')))
  expect(screen.getByRole('button')).toHaveAccessibleName('重试更新')
  expect(screen.getByRole('textbox')).toHaveValue('draft')
})

it('keeps the blocking dialog on incomplete install, network loss and retry, ignoring only its own focus on idle home', async () => {
  const { service, controller, registration } = setup()
  const installer = Object.assign(new EventTarget(), { state: 'installing' })
  registration.installing = installer
  controller.postMessage.mockImplementationOnce((_, ports) =>
    ports[0]!.postMessage({ releaseId: old, ready: true }),
  )
  render(<ReleaseUpdateNotice home />)
  await act(async () => {
    service.dispatchEvent(new Event('controllerchange'))
    await vi.advanceTimersByTimeAsync(0)
  })
  expect(screen.getByRole('dialog')).toHaveAccessibleName('正在更新网页')
  expect(screen.queryByRole('button')).toBeNull()
  installer.state = 'redundant'
  act(() => {
    installer.dispatchEvent(new Event('statechange'))
  })
  expect(screen.getByRole('button')).toHaveAccessibleName('重试更新')
  fetcher.mockRejectedValueOnce(new TypeError('offline'))
  await act(async () => fireEvent.click(screen.getByRole('button')))
  expect(screen.getByRole('dialog')).toHaveAttribute('open')
  await act(async () => fireEvent.click(screen.getByRole('button')))
  expect(screen.getByRole('button')).toHaveAccessibleName('更新网页')
  screen.getByRole('button').focus()
  expect(isIdleHome()).toBe(true)
  act(() => {
    window.dispatchEvent(new Event('offline'))
  })
  expect(screen.getByRole('button')).toHaveAccessibleName('重试更新')
})

it('accepts retirement only from the controlling worker and never unlocks on a stale network response', async () => {
  const { service, controller } = setup()
  const publish = vi.fn()
  const notify = (source: object) => {
    const message = new MessageEvent('message', {
      data: { type: 'soda-offline-release-required', releaseId: next },
    })
    Object.defineProperty(message, 'source', { value: source })
    service.dispatchEvent(message)
  }
  stop.push(watchReleaseUpdates(old, publish))
  notify({})
  expect(publish).not.toHaveBeenCalled()
  fetcher.mockResolvedValueOnce(confirm(old))
  notify(controller)
  expect(publish).toHaveBeenCalledWith({ releaseId: next, phase: 'installing' })
  await vi.advanceTimersByTimeAsync(0)
  expect(publish).toHaveBeenLastCalledWith({ releaseId: next, phase: 'failed' })
})

it('resets the quiet period on interaction, rechecks after I/O and reloads only once per target', async () => {
  const { target } = setup()
  const reload = vi.fn()
  const unavailable = vi.fn()
  stop.push(waitForIdleHome(target, unavailable, reload))
  await vi.advanceTimersByTimeAsync(4900)
  document.dispatchEvent(new Event('pointerdown'))
  await vi.advanceTimersByTimeAsync(4900)
  expect(fetcher).not.toHaveBeenCalled()
  fetcher.mockImplementationOnce(async () => {
    document.dispatchEvent(new Event('input'))
    return confirm(next)
  })
  await vi.advanceTimersByTimeAsync(100)
  expect(reload).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(5000)
  expect(reload).toHaveBeenCalledOnce()
  stop.push(waitForIdleHome(target, unavailable, reload))
  await vi.advanceTimersByTimeAsync(5000)
  expect(reload).toHaveBeenCalledOnce()
  expect(unavailable).toHaveBeenCalledOnce()
})

it('reuses a verified reconnect install at the old script URL but never trusts a tab marker alone', async () => {
  vi.stubGlobal('isSecureContext', true)
  const { controller } = setup()
  const register = vi.fn()
  const options = {
    publicBuild: true,
    releaseId: next,
    serviceWorker: { controller: controller as unknown as ServiceWorker, register },
  }
  sessionStorage.setItem('soda-release-reload-v1', next)
  controller.postMessage.mockImplementationOnce((_, ports) =>
    ports[0]!.postMessage({ releaseId: old, ready: true }),
  )
  expect(await registerPublicOfflineShell(options)).toBe(false)
  expect(fetcher).toHaveBeenCalledOnce()
  fetcher.mockClear()
  controller.postMessage.mockImplementationOnce((_, ports) =>
    ports[0]!.postMessage({ releaseId: next, ready: true }),
  )
  controller.postMessage.mockImplementationOnce(() => {})
  expect(await registerPublicOfflineShell(options)).toBe(true)
  expect(fetcher).not.toHaveBeenCalled()
  expect(register).not.toHaveBeenCalled()
  expect(controller.postMessage).toHaveBeenLastCalledWith({
    type: 'soda-offline-release-tag',
    releaseId: next,
  })
  expect(sessionStorage.getItem('soda-release-reload-v1')).toBeNull()
})

it.each(['offline', 'rollback', 'blocked storage', 'replaced controller'])(
  'does not navigate to an unverified target on %s',
  async (scenario) => {
    const { target, controller } = setup()
    const reload = vi.fn()
    if (scenario === 'offline') fetcher.mockRejectedValueOnce(new TypeError('offline'))
    if (scenario === 'rollback') fetcher.mockResolvedValueOnce(confirm(old))
    if (scenario === 'replaced controller') controller.state = 'redundant'
    if (scenario === 'blocked storage')
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw Error()
      })
    stop.push(waitForIdleHome(target, vi.fn(), reload))
    await vi.advanceTimersByTimeAsync(6000)
    expect(reload).not.toHaveBeenCalled()
  },
)
