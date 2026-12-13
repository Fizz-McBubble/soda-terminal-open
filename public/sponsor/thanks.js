const params = new URLSearchParams(location.search)
let preferred
try {
  preferred = localStorage.getItem('soda-terminal-locale-v1')
} catch {
  // Direct links also work when storage is unavailable.
}
const requested = params.get('lang') ?? params.get('locale')
const locale = /^(en|zh)(?:[-_].*)?$/i.test(requested ?? '') ? requested : preferred
const english = /^en(?:[-_]|$)/i.test(locale ?? '')
document.documentElement.lang = english ? 'en' : 'zh-CN'
document.title = english ? 'Acknowledgements · Soda Terminal' : '致谢 · Soda Terminal'
document.addEventListener('DOMContentLoaded', () => {
  const current = document.querySelector(english ? '[hreflang="en"]' : '[hreflang="zh-CN"]')
  current?.setAttribute('aria-current', 'page')
  for (const home of document.querySelectorAll('[data-home]')) {
    home.href = english ? '/?lang=en' : '/?lang=zh-CN'
  }
})
