import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import {
  AudioLines,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import tracks from '../assets/terminal-radio.json'
import { useI18n } from '../i18n/core'
import { getEffectiveZoom } from './floatingLayerGeometry'
import { connectRadio, followRadio } from './radioWave'
import {
  playRadioOnEntry,
  RADIO_ACTION_FADE_MS,
  RADIO_ENTRY_FADE_MS,
  RADIO_MUTE_FADE_MS,
  radioMuted,
  radioPerceptualGain,
  radioVolumeLevel,
  rampRadioOutputGain,
  rememberRadioMute,
  rememberRadioVolume,
} from './radioEntry'
import './TerminalRadio.css'

const clock = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')

export function TerminalRadio({
  signalRef,
  palette,
}: {
  signalRef: RefObject<HTMLSpanElement | null>
  palette: 'light' | 'dark'
}) {
  const { t } = useI18n()
  const id = useId()
  const element = useRef<HTMLAudioElement>(null)
  const graph = useRef<ReturnType<typeof connectRadio>>(null)
  const wave = useRef<HTMLCanvasElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [index, select] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(radioMuted)
  const [volumeLevel, setVolumeLevel] = useState(radioVolumeLevel)
  const mutedRef = useRef(muted)
  const volumeLevelRef = useRef(volumeLevel)
  const nextFadeMsRef = useRef(RADIO_ENTRY_FADE_MS)
  const cancelFadeRef = useRef<() => void>(() => {})
  const cancelEntry = useRef<() => void>(() => {})
  const [failed, setFailed] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [duration, setDuration] = useState(0)
  const track = tracks[index]!
  const attempt = useRef(0)

  useEffect(() => {
    const audio = element.current!
    audio.disableRemotePlayback = true
    audio.muted = radioMuted()
    // Start silent so entry autoplay always fades in gently instead of blasting at 100%.
    audio.volume = 0
    nextFadeMsRef.current = RADIO_ENTRY_FADE_MS
    cancelEntry.current = playRadioOnEntry(audio, '/_soda/radio/' + tracks[0]!.id, () =>
      setFailed(true),
    )
    return () => {
      cancelEntry.current()
      cancelFadeRef.current()
      if (!audio.paused) audio.pause()
      void graph.current?.context.close()
      graph.current = null
    }
  }, [])
  useEffect(() => {
    return followRadio(
      wave.current!,
      element.current!,
      track.envelope,
      playing ? (graph.current?.analyser ?? null) : null,
      palette,
    )
  }, [playing, track, palette])

  function applyOutputGain(targetGain: number, durationMs: number, from?: number) {
    const audio = element.current
    if (!audio) return
    cancelFadeRef.current()
    cancelFadeRef.current = rampRadioOutputGain({
      audio,
      gainNode: graph.current?.volume ?? null,
      context: graph.current?.context ?? null,
      from,
      to: targetGain,
      durationMs,
    })
  }

  function volume(mute: boolean) {
    const audio = element.current!
    cancelEntry.current()
    mutedRef.current = mute
    rememberRadioMute(mute)
    const targetGain = mute ? 0 : radioPerceptualGain(volumeLevelRef.current)
    audio.muted = !graph.current && mute
    applyOutputGain(
      targetGain,
      mute ? RADIO_MUTE_FADE_MS : RADIO_ACTION_FADE_MS,
      mute ? undefined : 0,
    )
    setMuted(mute)
  }

  function updateVolumeLevel(nextLevel: number) {
    const clamped = Math.max(0, Math.min(1, nextLevel))
    const audio = element.current!
    volumeLevelRef.current = clamped
    setVolumeLevel(clamped)
    rememberRadioVolume(clamped)
    const nextMuted = clamped <= 0
    if (nextMuted !== mutedRef.current) {
      mutedRef.current = nextMuted
      rememberRadioMute(nextMuted)
      setMuted(nextMuted)
    }
    audio.muted = !graph.current && nextMuted
    applyOutputGain(nextMuted ? 0 : radioPerceptualGain(clamped), 0)
  }

  function start(next: number) {
    const audio = element.current!
    cancelEntry.current()
    const ticket = ++attempt.current
    setFailed(false)
    nextFadeMsRef.current = RADIO_ACTION_FADE_MS
    if (!audio.hasAttribute('src') || next !== index || audio.error) {
      const selected = (next + tracks.length) % tracks.length
      select(selected)
      setElapsed(0)
      setDuration(0)
      audio.src = '/_soda/radio/' + tracks[selected]!.id
    }
    // Prepare silent start before audio.play() so track switches & resumes fade in cleanly.
    applyOutputGain(0, 0, 0)
    // A pending Web Audio resume must not hide a rejected play request.
    void graph.current?.context.resume().catch(() => {})
    void audio.play().catch(() => {
      if (element.current !== audio || attempt.current !== ticket) return
      audio.pause()
      setFailed(true)
    })
  }
  function toggle() {
    cancelEntry.current()
    const audio = element.current!
    if (audio.paused) start(index)
    else {
      attempt.current++
      audio.pause()
    }
  }
  const playLabel = t(playing ? 'radio.pause' : 'radio.play')
  const muteLabel = t(muted ? 'radio.unmute' : 'radio.mute')
  const play = (
    <button
      type="button"
      className="radio-play"
      onClick={toggle}
      title={playLabel}
      aria-label={playLabel}
    >
      {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
    </button>
  )
  const previous = (
    <button
      type="button"
      className="radio-previous"
      onClick={() => start(index - 1)}
      title={t('radio.previous')}
      aria-label={t('radio.previous')}
    >
      <SkipBack size={15} fill="currentColor" />
    </button>
  )
  const next = (
    <button
      type="button"
      className="radio-next"
      onClick={() => start(index + 1)}
      title={t('radio.next')}
      aria-label={t('radio.next')}
    >
      <SkipForward size={15} fill="currentColor" />
    </button>
  )
  const mute = (
    <button type="button" onClick={() => volume(!muted)} aria-label={muteLabel} title={muteLabel}>
      {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
    </button>
  )
  const seek = (
    <input
      type="range"
      aria-label={t('radio.seek')}
      min="0"
      max={duration || 1}
      step="0.1"
      aria-valuetext={clock(elapsed)}
      value={elapsed}
      disabled={!duration}
      onChange={(e) => {
        element.current!.currentTime = e.currentTarget.valueAsNumber
        setElapsed(e.currentTarget.valueAsNumber)
      }}
    />
  )
  return (
    <span
      className="f5v-terminal-signal soda-radio"
      ref={signalRef}
      role="group"
      data-playing={playing}
      aria-label={t('radio.player')}
    >
      <audio
        ref={element}
        preload="none"
        controlsList="nodownload noplaybackrate"
        onPlaying={({ currentTarget }) => {
          if (currentTarget.paused) return
          cancelEntry.current()
          const hadGraph = Boolean(graph.current)
          graph.current ??= connectRadio(currentTarget)
          if (graph.current && !hadGraph) {
            // Immediately clamp newly attached GainNode to 0 before ramping up so frame 0 never spikes.
            graph.current.volume.gain.value = 0
            currentTarget.muted = false
          }
          const targetGain = mutedRef.current ? 0 : radioPerceptualGain(volumeLevelRef.current)
          const fadeMs = nextFadeMsRef.current
          nextFadeMsRef.current = RADIO_ACTION_FADE_MS
          applyOutputGain(targetGain, targetGain > 0 ? fadeMs : 0, 0)
          setPlaying(true)
        }}
        onWaiting={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onEnded={() => start(index + 1)}
        crossOrigin="anonymous"
        onError={() => {
          setPlaying(false)
          setFailed(true)
        }}
        onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
        onDurationChange={(e) =>
          setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)
        }
      />
      <span className="f5v-terminal-track">
        <span className="radio-inline">
          <span className="radio-transport-inline">
            {previous}
            {play}
            {next}
          </span>
          <button
            type="button"
            popoverTarget={id}
            className="radio-dial"
            aria-label={t('radio.list') + ' · ' + track.title}
            title={failed ? t('radio.unavailable') : track.title}
          >
            <AudioLines size={17} className="radio-compact" />
            <span className="radio-caption">
              <span className="radio-meta">
                <b>SODA FM</b> {String(index + 1).padStart(2, '0')} /{' '}
                {String(tracks.length).padStart(2, '0')}
              </span>
              <span className="radio-title" key={track.id}>
                {failed ? t('radio.offlineLabel') : track.title}
              </span>
            </span>
          </button>
          <span className="radio-timeline">
            <canvas className="f5v-terminal-wave" ref={wave} aria-hidden="true" />
            {seek}
          </span>
          <span className="radio-time" aria-hidden="true">
            <time>{clock(elapsed)}</time>
            {duration > 0 && <span> / {clock(duration)}</span>}
          </span>
          <button
            type="button"
            popoverTarget={id}
            className="radio-list"
            aria-label={t('radio.list')}
            title={t('radio.list')}
          >
            <ListMusic size={17} />
          </button>
          {mute}
        </span>
      </span>
      <div
        id={id}
        ref={panel}
        popover="auto"
        className="radio-panel"
        role="dialog"
        aria-label={t('radio.player')}
        onBeforeToggle={(e) => {
          if (e.newState !== 'open') return
          const source = e.nativeEvent.source
          const scale = getEffectiveZoom(e.currentTarget)
          const at = (source ?? signalRef.current!).getBoundingClientRect()
          e.currentTarget.style.setProperty(
            '--radio-anchor',
            (at.left + at.width / 2) / scale + 'px',
          )
          e.currentTarget.style.top = Math.max(58, (at.bottom + 10) / scale) + 'px'
        }}
      >
        <div className="radio-panel__heading">
          <AudioLines size={18} />
          <strong>{t('radio.player')}</strong>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={() => panel.current?.hidePopover()}
          >
            <X size={16} />
          </button>
        </div>
        {tracks.map((song, i) => (
          <button
            type="button"
            className="radio-song"
            key={song.id}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => (i === index ? toggle() : start(i))}
          >
            <span>{String(i + 1).padStart(2, '0')}</span>
            {song.title}
            {i === index && playing ? <AudioLines size={16} /> : <Play size={12} />}
          </button>
        ))}
        {failed && <span role="status">{t('radio.unavailable')}</span>}
        <label className="radio-position">
          {clock(elapsed)}
          {seek}
          {clock(duration)}
        </label>
        <div className="radio-transport">
          {previous}
          {play}
          {next}
          {mute}
        </div>
        <label className="radio-volume">
          <span>{t('radio.volume')}</span>
          <input
            type="range"
            aria-label={t('radio.volume')}
            min="0"
            max="1"
            step="0.01"
            aria-valuetext={`${Math.round((muted ? 0 : volumeLevel) * 100)}%`}
            value={muted ? 0 : volumeLevel}
            onChange={(e) => updateVolumeLevel(e.currentTarget.valueAsNumber)}
          />
          <output>{Math.round((muted ? 0 : volumeLevel) * 100)}%</output>
        </label>
        <small>{t('radio.credit')}</small>
      </div>
    </span>
  )
}
