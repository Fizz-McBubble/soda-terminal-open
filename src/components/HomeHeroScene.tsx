import { SodaFoam } from './SodaFoam'
import { SodaOrbit } from './SodaOrbit'
import { homeHeroImage } from '../assets/homeHeroImage'
import { useI18n } from '../i18n/core'

export function HomeHeroScene() {
  const { t } = useI18n()
  return (
    <figure className="home-scene" data-art-emphasis="cross-layer-large">
      <SodaOrbit />
      <span className="home-scene__orbit home-scene__orbit--one" aria-hidden="true" />
      <span className="home-scene__orbit home-scene__orbit--two" aria-hidden="true" />
      <img
        className="home-version-hero"
        src={homeHeroImage.src}
        width={1291}
        height={1248}
        fetchPriority="high"
        decoding="async"
        referrerPolicy="no-referrer"
        alt={t('home.view.heroAlt')}
        draggable="false"
        onError={({ currentTarget }) => {
          currentTarget.style.visibility = 'hidden'
        }}
        onLoad={({ currentTarget }) => {
          currentTarget.style.removeProperty('visibility')
        }}
      />
      <SodaFoam />
      <span className="home-scene__spatial-glint" data-spotlight-plane="" aria-hidden="true" />
    </figure>
  )
}
