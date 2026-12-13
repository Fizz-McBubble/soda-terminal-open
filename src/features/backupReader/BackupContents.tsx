import {
  enableVisibleCatalogDownloads,
  stopVisibleCatalogDownloads,
} from '../../assets/visibleCatalogDownload'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppLocale } from '../../i18n'
import { indexBackup, type Category } from './backupIndex'
import type { Assets } from './localAssets'
import { BackupDetails, Portrait } from './BackupDetails'

const size = 40
const wide = '(min-width: 740px)'
const tabs: Category[] = ['agents', 'discs', 'engines', 'bangboos', 'plans']

export function BackupContents({ data }: { data: Assets }) {
  const locale = useAppLocale()
  const index = useMemo(() => indexBackup(data, locale), [data, locale])
  const { entries, en } = index
  const titles = en
    ? ['Agents', 'Discs', 'W-Engines', 'Bangboo', 'Plans']
    : ['代理人', '驱动盘', '音擎', '邦布', '方案']
  const [tab, setTab] = useState<Category>(() => tabs.find((t) => entries[t].length) ?? 'agents')
  const [query, setQuery] = useState('')
  const [slot, setSlot] = useState('')
  const [limit, setLimit] = useState(size)
  const [key, setKey] = useState('')
  const pane = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const onPhoneDetail = useRef(false)
  const matches = useMemo(() => {
    const terms = query.trim().toLocaleLowerCase().split(/\s+/)
    return entries[tab].filter(
      (row) =>
        (!slot || row.type !== 'discs' || String(row.disc.slot) === slot) &&
        terms.every((word) => row.search.includes(word)),
    )
  }, [entries, query, slot, tab])
  const active = matches.find((row) => row.key === key)
  const current = active ?? matches[0]
  const reset = () => {
    if (list.current) list.current.scrollTop = 0
    setLimit(size)
    setKey('')
  }
  function close() {
    if (onPhoneDetail.current && window.history.state?.sodaReader) window.history.back()
    else setKey('')
  }
  useEffect(() => {
    // Use the shared, hash-checked public image path only for visible items.
    // Skip the desktop catalog warm-up on metered devices.
    enableVisibleCatalogDownloads()
    const back = () => {
      onPhoneDetail.current = false
      setKey('')
      requestAnimationFrame(() =>
        list.current
          ?.querySelector<HTMLElement>(':focus, [data-last="true"]')
          ?.focus({ preventScroll: true }),
      )
    }
    window.addEventListener('popstate', back)
    return () => {
      stopVisibleCatalogDownloads()
      window.removeEventListener('popstate', back)
    }
  }, [])
  useEffect(() => {
    if (!key) return
    pane.current
      ?.querySelector<HTMLButtonElement>('.br-detail header button')
      ?.focus({ preventScroll: true })
  }, [key])
  return (
    <section className="br-browser" data-detail={!!active} ref={pane}>
      <nav aria-label={en ? 'Asset categories' : '资产分类'}>
        {tabs.map((t, i) => (
          <button
            type="button"
            key={t}
            aria-pressed={t === tab}
            onClick={() => {
              setTab(t)
              setQuery('')
              setSlot('')
              reset()
            }}
          >
            {titles[i]}
            <b>{entries[t].length}</b>
          </button>
        ))}
      </nav>
      <div className="br-split">
        <section className="br-index">
          <div className="br-filters">
            <input
              type="search"
              aria-label={en ? 'Search' : '搜索'}
              placeholder={
                tab === 'discs'
                  ? en
                    ? 'Set, stat or Agent'
                    : '搜索套装、词条或代理人'
                  : en
                    ? 'Search ' + titles[tabs.indexOf(tab)]
                    : '搜索' + titles[tabs.indexOf(tab)]
              }
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                reset()
              }}
            />
            {tab === 'discs' && (
              <select
                aria-label={en ? 'Slot' : '号位'}
                value={slot}
                onChange={(e) => {
                  setSlot(e.target.value)
                  reset()
                }}
              >
                <option value="">{en ? 'All slots' : '全部号位'}</option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {en ? 'Slot ' + n : n + ' 号位'}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="br-rows" ref={list} key={tab}>
            {matches.slice(0, limit).map((row) => (
              <button
                type="button"
                key={row.key}
                className="br-row"
                aria-pressed={current === row}
                onClick={(e) => {
                  if (!window.matchMedia(wide).matches) {
                    if (!window.history.state?.sodaReader)
                      window.history.pushState({ sodaReader: true }, '')
                    onPhoneDetail.current = true
                    list.current?.querySelector('[data-last]')?.removeAttribute('data-last')
                    e.currentTarget.dataset.last = 'true'
                  }
                  setKey(row.key)
                }}
              >
                <Portrait index={index} id={row.icon} />
                <strong>{row.title}</strong>
                <small>{row.meta}</small>
                <span>{row.note}</span>
              </button>
            ))}
            {!matches.length && (
              <p role="status">
                {entries[tab].length
                  ? en
                    ? 'No matches. Try another search.'
                    : '没有匹配项，试试其他关键词。'
                  : en
                    ? 'No entries in this category.'
                    : '暂无这类记录。'}
              </p>
            )}
            {limit < matches.length && (
              <button className="br-more" type="button" onClick={() => setLimit((n) => n + size)}>
                {en ? 'Show more' : '查看更多'} · {limit} / {matches.length}
              </button>
            )}
          </div>
        </section>
        {current && <BackupDetails entry={current} index={index} close={close} />}
      </div>
    </section>
  )
}
