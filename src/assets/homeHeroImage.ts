import hero from './home-hero.json'

// Both the preload and the image must use the identical same-origin cache key.
export const homeHeroImage = {
  src: '/official-catalog-cache?source=' + encodeURIComponent(hero.url),
}

export function recoverHomeHeroImage(image: HTMLImageElement) {
  image.style.visibility = 'hidden'
  if (image.dataset.retried) return
  image.dataset.retried = 'true'
  // The image service asks for a one-second pause when its slots are busy.
  window.setTimeout(() => {
    if (image.isConnected && !image.naturalWidth && image.getAttribute('src') === homeHeroImage.src)
      image.src = homeHeroImage.src
  }, 1100)
}

export function preloadHomeHeroImage() {
  if (window.location.pathname !== '/' || document.getElementById('soda-home-hero-preload')) return
  const link = document.createElement('link')
  link.id = 'soda-home-hero-preload'
  link.rel = 'preload'
  link.as = 'image'
  link.href = homeHeroImage.src
  link.referrerPolicy = 'no-referrer'
  link.setAttribute('fetchpriority', 'high')
  document.head.append(link)
}
