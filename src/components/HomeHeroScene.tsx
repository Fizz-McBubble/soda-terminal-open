import { SodaFoam } from './SodaFoam'
import { SodaOrbit } from './SodaOrbit'
import { homeHeroImage, recoverHomeHeroImage } from '../assets/homeHeroImage'
import { useI18n } from '../i18n/core'

// The visible pass occupies the first 27% of soda-portrait-pass. Only
// shorten its idle interval, so re-entry cannot cut a moving highlight.
function sweepPortrait({ currentTarget, pointerType }: React.PointerEvent<HTMLImageElement>) {
  if (pointerType !== 'mouse') return
  const layer = currentTarget.parentElement?.querySelector('.home-scene__spatial-glint')
  const pass = layer
    ?.getAnimations?.({ subtree: true })
    .find(
      (animation) =>
        'animationName' in animation && animation.animationName === 'soda-portrait-pass',
    )
  if (pass?.playState !== 'running') return
  const duration = pass.effect?.getTiming().duration
  const time = pass.currentTime
  if (
    typeof duration === 'number' &&
    typeof time === 'number' &&
    time % duration >= duration * 0.27
  ) {
    pass.currentTime = 0
  }
}

export function HomeHeroScene() {
  const { t } = useI18n()
  return (
    <figure className="home-scene" data-art-emphasis="cross-layer-large">
      <SodaOrbit />
      <span className="home-scene__orbit home-scene__orbit--one" aria-hidden="true" />
      <span className="home-scene__orbit home-scene__orbit--two" aria-hidden="true" />
      <img
        className="home-version-hero"
        onPointerEnter={sweepPortrait}
        src={homeHeroImage.src}
        width={1291}
        height={1248}
        fetchPriority="high"
        decoding="async"
        referrerPolicy="no-referrer"
        alt={t('home.view.heroAlt')}
        draggable="false"
        onError={({ currentTarget }) => {
          recoverHomeHeroImage(currentTarget)
        }}
        onLoad={({ currentTarget }) => {
          currentTarget.style.removeProperty('visibility')
        }}
      />
      <SodaFoam />
      <span className="home-scene__spatial-glint" aria-hidden="true" />
    </figure>
  )
}
