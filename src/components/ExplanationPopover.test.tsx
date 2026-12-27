import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'
import { releases } from '../releaseNotes/data'
import { ExplanationPopover } from './ExplanationPopover'
import { ReleaseNotes } from './ReleaseNotes'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('keeps a compact visible trigger label distinct from its accessible name', () => {
  render(
    <ExplanationPopover label="说明" triggerAriaLabel="队伍建议使用说明">
      帮助正文
    </ExplanationPopover>,
  )
  const trigger = screen.getByRole('button', { name: '队伍建议使用说明' })
  expect(trigger).toHaveTextContent('说明')
})

it('shows the latest entry immediately and loads every earlier entry in the selected language on demand', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  setAppLocale('en', { persist: false })
  const { unmount } = render(<ReleaseNotes />)
  try {
    const panel = screen.getByRole('dialog', { hidden: true })
    const toggle = new Event('toggle')
    Object.defineProperty(toggle, 'newState', { value: 'open' })
    fireEvent(panel, toggle)
    const titles = () =>
      within(panel)
        .getAllByRole('heading', { level: 2, hidden: true })
        .map((heading) => heading.textContent)
    expect(titles()).toEqual([releases[0].english.title])
    const historyButton = within(panel).getByText('View previous updates')
    fireEvent.click(historyButton)
    await within(panel).findByText(releases[1].english.title)
    expect(titles()).toEqual(releases.map((note) => note.english.title))
    expect(panel.textContent).not.toMatch(/\p{Script=Han}/u)
    expect(Array.from(panel.querySelectorAll('time'), (time) => time.dateTime)).toEqual(
      releases.map((note) => note.date),
    )
    act(() => setAppLocale('zh-CN', { persist: false }))
    expect(titles()).toEqual(releases.map((note) => note.title))
    fireEvent.click(within(panel).getByText('收起往期更新'))
    expect(titles()).toEqual([releases[0].title])
  } finally {
    unmount()
    resetAppLocaleForTest()
  }
})

it('keeps the CSS height cap stable across repeated rounded scroll measurements', () => {
  let resize = () => {}
  const onOpenChange = vi.fn()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe() {}
      disconnect() {}
    },
  )
  render(
    <ExplanationPopover label="更新日志" onOpenChange={onOpenChange}>
      可滚动的多条日志
    </ExplanationPopover>,
  )
  const trigger = screen.getByRole('button', { name: '更新日志' })
  const panel = screen.getByRole('dialog', { hidden: true })
  const measuredHeight = () =>
    panel.style.maxHeight ? Math.max(72, Number.parseFloat(panel.style.maxHeight) - 1) : 480
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
    top: 24,
    bottom: 58,
    left: 765,
    right: 848,
  } as DOMRect)
  vi.spyOn(panel, 'getBoundingClientRect').mockImplementation(
    () => ({ width: 448, height: measuredHeight() }) as DOMRect,
  )
  Object.defineProperties(panel, {
    clientHeight: { get: () => measuredHeight() - 2 },
    scrollHeight: { get: () => measuredHeight() - 2 },
  })
  const toggle = new Event('toggle')
  Object.defineProperty(toggle, 'newState', { value: 'open' })
  fireEvent(panel, toggle)
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
  expect(panel.style.maxHeight).toBe('480px')
  expect(onOpenChange).toHaveBeenCalledTimes(1)
  for (let index = 0; index < 8; index += 1) {
    act(() => resize())
    fireEvent.scroll(window)
  }
  expect(panel.style.maxHeight).toBe('480px')
})

it('refits nested disclosures against the CSS cap and preserves native body scrolling', () => {
  const observed: Element[] = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(element: Element) {
        observed.push(element)
      }
      disconnect() {}
    },
  )
  render(
    <ExplanationPopover label="使用说明">
      <dl>
        <dd>
          <details>
            <summary>排查故障</summary>
            <p>完整排查内容</p>
          </details>
        </dd>
      </dl>
    </ExplanationPopover>,
  )
  const trigger = screen.getByRole('button', { name: '使用说明' })
  const panel = screen.getByRole('dialog', { hidden: true })
  const body = panel.querySelector<HTMLElement>('.explanation-popover__body')!
  const details = panel.querySelector('details')!
  let height = 180
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
    top: 30,
    bottom: 60,
    left: 100,
    right: 200,
  } as DOMRect)
  const measure = vi
    .spyOn(panel, 'getBoundingClientRect')
    .mockImplementation(() => ({ width: 400, height }) as DOMRect)
  Object.defineProperty(panel, 'scrollHeight', { get: () => 1600 })
  const toggle = new Event('toggle')
  Object.defineProperty(toggle, 'newState', { value: 'open' })
  fireEvent(panel, toggle)
  expect(panel.style.maxHeight).toBe('180px')
  expect(observed).toContain(body.firstElementChild)

  body.scrollTop = 170
  const measurementsBeforeScroll = measure.mock.calls.length
  fireEvent.scroll(body)
  expect(measure.mock.calls.length).toBe(measurementsBeforeScroll)
  expect(body.scrollTop).toBe(170)

  height = 420
  fireEvent(details, new Event('toggle'))
  expect(panel.style.maxHeight).toBe('420px')
  expect(body.scrollTop).toBe(170)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  fireEvent(details, new Event('toggle'))
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
})

it('uses the existing quiet button for a toolbar disclosure while keeping body explanations as text', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  render(
    <>
      <ExplanationPopover label="推荐说明" variant="button">
        工具栏说明
      </ExplanationPopover>
      {['更多', '适用条件', '参考'].map((label) => (
        <ExplanationPopover key={label} label={label}>
          {label}正文
        </ExplanationPopover>
      ))}
    </>,
  )
  const toolbarTrigger = screen.getByRole('button', { name: '推荐说明' })
  expect(toolbarTrigger).toHaveClass('button', 'button--quiet')
  expect(toolbarTrigger.querySelector('[aria-hidden]')).toBeNull()
  expect(toolbarTrigger).toHaveAttribute('aria-haspopup', 'dialog')
  expect(toolbarTrigger).toHaveAttribute('popovertarget')
  for (const label of ['更多', '适用条件', '参考']) {
    const trigger = screen.getByRole('button', { name: label })
    expect(trigger).not.toHaveClass('button')
    expect(trigger.querySelector('.explanation__label')).toHaveTextContent(label)
    expect(trigger.querySelector('svg, [aria-hidden]')).toBeNull()
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
  }
  const panel = document.getElementById(toolbarTrigger.getAttribute('popovertarget')!)!
  const open = new Event('toggle')
  Object.defineProperty(open, 'newState', { value: 'open' })
  fireEvent(panel, open)
  expect(toolbarTrigger).toHaveAttribute('aria-expanded', 'true')
  const close = new Event('toggle')
  Object.defineProperty(close, 'newState', { value: 'closed' })
  fireEvent(panel, close)
  expect(toolbarTrigger).toHaveAttribute('aria-expanded', 'false')
})

it('coalesces resize fitting outside observer delivery and cancels a pending fit when closed', () => {
  let resize = () => {}
  let frame: FrameRequestCallback | undefined
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe() {}
      disconnect() {}
    },
  )
  const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frame = callback
    return 77
  })
  const cancel = vi.spyOn(window, 'cancelAnimationFrame')
  const view = render(<ExplanationPopover label="动态方案说明">方案参数</ExplanationPopover>)
  const panel = screen.getByRole('dialog', { hidden: true })
  const measure = vi
    .spyOn(panel, 'getBoundingClientRect')
    .mockReturnValue({ width: 400, height: 200 } as DOMRect)
  const toggle = new Event('toggle')
  Object.defineProperty(toggle, 'newState', { value: 'open' })
  fireEvent(panel, toggle)
  const before = measure.mock.calls.length
  act(() => {
    resize()
    resize()
  })
  expect(request).toHaveBeenCalledOnce()
  expect(measure).toHaveBeenCalledTimes(before)
  act(() => frame!(0))
  expect(measure).toHaveBeenCalledTimes(before + 1)
  act(() => resize())
  view.unmount()
  expect(cancel).toHaveBeenCalledWith(77)
})

it('fits newly loaded siblings and moving anchors once per frame without measuring on close', async () => {
  const observed = new Set<Element>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(element: Element) {
        observed.add(element)
      }
      unobserve(element: Element) {
        observed.delete(element)
      }
      disconnect() {
        observed.clear()
      }
    },
  )
  let frame: FrameRequestCallback | undefined
  const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frame = callback
    return 38
  })
  const cancel = vi.spyOn(window, 'cancelAnimationFrame')
  const view = (ready: boolean) => (
    <section>
      <ExplanationPopover label="更新日志">
        {ready ? <ol>往期更新</ol> : <p>加载中</p>}
      </ExplanationPopover>
      <aside />
    </section>
  )
  const { container, rerender } = render(view(false))
  const panel = screen.getByRole('dialog', { hidden: true })
  const placeholder = panel.querySelector('p')!
  const measure = vi
    .spyOn(panel, 'getBoundingClientRect')
    .mockReturnValue({ width: 400, height: 120 } as DOMRect)
  const toggle = (newState: string) =>
    fireEvent(panel, Object.defineProperty(new Event('toggle'), 'newState', { value: newState }))
  toggle('open')
  expect(observed.has(placeholder)).toBe(true)
  expect(panel.style.maxHeight).toBe('120px')
  fireEvent.scroll(container.querySelector('aside')!)
  expect(request).not.toHaveBeenCalled()

  measure.mockReturnValue({ width: 400, height: 400 } as DOMRect)
  await act(async () => rerender(view(true)))
  expect(observed.has(placeholder)).toBe(false)
  expect(observed.has(panel.querySelector('ol')!)).toBe(true)
  expect(request).toHaveBeenCalledOnce()
  fireEvent.scroll(container.querySelector('section')!)
  fireEvent.resize(window)
  expect(request).toHaveBeenCalledOnce()
  expect(measure).toHaveBeenCalledOnce()
  act(() => frame!(0))
  expect(panel.style.maxHeight).toBe('400px')
  expect(measure).toHaveBeenCalledTimes(2)

  fireEvent.scroll(window)
  toggle('closed')
  expect(cancel).toHaveBeenCalledWith(38)
  expect(measure).toHaveBeenCalledTimes(2)
  expect(observed.size).toBe(0)
  fireEvent.scroll(window)
  expect(request).toHaveBeenCalledTimes(2)
})
