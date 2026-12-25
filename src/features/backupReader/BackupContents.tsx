import { PreviousPlans } from '../scheduledTraining/PreviousPlans'
import { previousPreviews } from '../scheduledTraining/previewValues'
import { ScheduledAgentCard } from '../scheduledTraining/ScheduledAgentCard'
import { scheduledAgents, matchPrevious } from '../scheduledTraining/scheduledAgents'
import {
  enableVisibleCatalogDownloads,
  stopVisibleCatalogDownloads,
} from '../../assets/visibleCatalogDownload'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAppLocale } from '../../i18n/useAppLocale'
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
  const saved = useRef(
    new Map<Category, { query: string; slot: string; limit: number; top: number }>(),
  )
  const pane = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const onPhoneDetail = useRef(false)
  const matches = useMemo(() => {
    const terms = query.trim().toLocaleLowerCase().split(/\s+/)
    return entries[tab].filter(
      (row) =>
        (!slot || row.type !== 'discs' || String(row.disc.slot) === slot) &&
        terms.every((word) =>
          row.type === 'discs' && /^[sab]$/.test(word)
            ? row.disc.rarity === word.toUpperCase()
            : row.search.includes(word),
        ),
    )
  }, [entries, query, slot, tab])
  const active = matches.find((row) => row.key === key)
  const current = active ?? matches[0]
  const upcoming = tab === 'agents' ? scheduledAgents({ query }) : []
  const history = useMemo(() => previousPreviews(data.preferences ?? []), [data])
  const previousPlans = tab === 'agents' ? history.filter((row) => matchPrevious(row, query)) : []
  const reset = () => {
    if (list.current) list.current.scrollTop = 0
    setLimit(size)
    setKey('')
  }
  function selectTab(next: Category) {
    if (next === tab) return
    saved.current.set(tab, { query, slot, limit, top: list.current?.scrollTop ?? 0 })
    const previous = saved.current.get(next)
    setQuery(previous?.query ?? '')
    setSlot(previous?.slot ?? '')
    setLimit(previous?.limit ?? size)
    setKey('')
    setTab(next)
  }
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = saved.current.get(tab)?.top ?? 0
  }, [tab])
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
    const media = window.matchMedia(wide)
    function syncWidth() {
      if (media.matches) return
      if (!window.history.state?.sodaReader) window.history.pushState({ sodaReader: true }, '')
      onPhoneDetail.current = true
      pane.current
        ?.querySelector<HTMLButtonElement>('.br-detail header button')
        ?.focus({ preventScroll: true })
    }
    syncWidth()
    media.addEventListener?.('change', syncWidth)
    return () => media.removeEventListener?.('change', syncWidth)
  }, [key])
  return (
    <section className="br-browser" data-detail={!!active} ref={pane}>
      <nav aria-label={en ? 'Asset categories' : '资产分类'}>
        {tabs.map((t, i) => (
          <button type="button" key={t} aria-pressed={t === tab} onClick={() => selectTab(t)}>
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
              autoComplete="off"
              enterKeyHint="search"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur()
              }}
              aria-label={en ? 'Search' : '搜索'}
              placeholder={
                tab === 'discs'
                  ? en
                    ? 'Set, stat, Agent or rank'
                    : '套装、词条、代理人或 S/A/B'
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
          {(query || slot) && (
            <div className="br-results">
              <span role="status">
                {upcoming.length || previousPlans.length
                  ? en
                    ? 'In backup'
                    : '备份内'
                  : en
                    ? 'Matches'
                    : '筛选结果'}{' '}
                · {matches.length} / {entries[tab].length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setSlot('')
                  reset()
                }}
              >
                {en ? 'Clear filters' : '清空筛选'}
              </button>
            </div>
          )}
          <div className="br-rows" ref={list} key={tab}>
            <PreviousPlans plans={previousPlans} en={en} />
            {matches.slice(0, limit).map((row) => (
              <button
                type="button"
                key={row.key}
                className="br-row"
                aria-pressed={current === row}
                onClick={(e) => {
                  list.current?.querySelector('[data-last]')?.removeAttribute('data-last')
                  e.currentTarget.dataset.last = 'true'
                  setKey(row.key)
                }}
              >
                <Portrait index={index} entry={row} />
                <strong>{row.title}</strong>
                <small>{row.meta}</small>
                <span>{row.note}</span>
              </button>
            ))}
            {limit >= matches.length &&
              upcoming.map((agent) => (
                <ScheduledAgentCard key={agent.stableId} agent={agent} backup={data} />
              ))}
            {!matches.length && !upcoming.length && !previousPlans.length && (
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
