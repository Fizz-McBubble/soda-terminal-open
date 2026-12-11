const SEALED_RECORD = null
const LOGO_URI =
  'data:image/png;base64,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'
const ALLOWED_TIERS = ['paper', 'soda', 'obsidian']
const COPY = {
  zh: {
    pageTitle: '汽水终端 · 致谢闪卡',
    subtitle: '选一张喜欢的卡面，留作纪念。',
    ctrlHead: '署名与卡面',
    callsignLabel: '卡片上的名字',
    placeholder: '你的昵称',
    mintBtn: '保存署名',
    mintHintOpen: '保存后，这张卡上的署名就固定了。',
    mintHintLocked: '已保存署名「{cs}」。',
    mintHintNumber: '署名「{cs}」 · 原卡编号 {sn}',
    saveSealedBtn: '保存离线卡片',
    depthLabel: '立体深度',
    foilLabel: '闪光强度',
    orbitLabel: '让卡片轻轻摆动',
    hint: '轻移指针查看闪光，点按卡片翻面。',
    flipBtn: '翻转卡片',
    dualBtn: '保存双面图',
    exportBtn: '保存正面图',
    explodeOn: '恢复标准深度',
    explodeOff: '查看立体层次',
    themeBtn: '切换明暗',
    tierLabels: {
      paper: '信笺',
      soda: '气泡',
      obsidian: '星夜',
    },
    dedication: '赠予',
    anon: '每一位支持者',
    serialLabel: '纪念编号',
    preview: '未编号',
    sender: '汽水终端维护组',
    thanksLink: '读一读我们的致谢',
    info: '正面图和双面图可以分享。离线卡片保留翻面和闪光效果。',
    styles: {
      paper: {
        greeting: '谢谢你的支持',
        note: '这封小小的回信送给你。谢谢你让我们有时间，把玩家遇到的问题一件件修好。',
      },
      soda: {
        greeting: '这杯敬你',
        note: '做终端的时候，我们常常只顾盯着屏幕。收到你的支持，我们会停下来，高兴一会儿。',
      },
      obsidian: {
        greeting: '谢谢你一路相伴',
        note: '工具会更新，界面也会变。能和你一起把汽水终端做下去，是我们一直很珍惜的事。',
      },
    },
  },
  en: {
    pageTitle: 'Soda Terminal · Thank-you cards',
    subtitle: 'Choose a card to keep.',
    ctrlHead: 'Your name and card',
    callsignLabel: 'Name on the card',
    placeholder: 'Your nickname',
    mintBtn: 'Save name',
    mintHintOpen: 'Saving fixes the name on this card.',
    mintHintLocked: 'Saved for {cs}.',
    mintHintNumber: 'Saved for {cs} · Original card number {sn}',
    saveSealedBtn: 'Save offline card',
    depthLabel: '3D depth',
    foilLabel: 'Foil shine',
    orbitLabel: 'Let the card sway',
    hint: 'Move your pointer to catch the light. Select the card to turn it over.',
    flipBtn: 'Turn card over',
    dualBtn: 'Save both sides',
    exportBtn: 'Save front image',
    explodeOn: 'Restore depth',
    explodeOff: 'View layers',
    themeBtn: 'Light / dark',
    tierLabels: {
      paper: 'Letter',
      soda: 'Fizz',
      obsidian: 'Starlight',
    },
    dedication: 'For',
    anon: 'Our supporters',
    serialLabel: 'Card number',
    preview: 'Unnumbered',
    sender: 'The Soda Terminal team',
    thanksLink: 'Read our thank-you note',
    info: 'Save one side or both as an image to share. The offline card keeps the flip and foil effects.',
    styles: {
      paper: {
        greeting: 'Thank you',
        note: 'A little note from our desks to yours. Thank you for giving us time to fix the things that get in a player’s way.',
      },
      soda: {
        greeting: 'Cheers to you',
        note: 'We spend a lot of time looking at our screens. Hearing from someone who supports Soda gives us a good reason to pause and smile.',
      },
      obsidian: {
        greeting: 'Thanks for staying',
        note: 'The tools and the interface will change. What we treasure is getting to keep building Soda Terminal with you.',
      },
    },
  },
}

const runtimeScript = document.currentScript
const passTemplate = document.documentElement.cloneNode(true)
const passParams = new URLSearchParams(window.location.search)
let lang = (SEALED_RECORD?.language ?? passParams.get('lang')) === 'en' ? 'en' : 'zh'
const urlTier = SEALED_RECORD?.tier ?? passParams.get('tier')
let activeTier = urlTier && ALLOWED_TIERS.includes(urlTier) ? urlTier : 'soda'
let isFlipped = false,
  isPointer = false,
  isExploded = false

const card = document.getElementById('holo-card')
const frontEl = document.getElementById('card-front')
const backEl = document.getElementById('card-back')
const pillsEl = document.getElementById('tier-pills')
const callsignInput = document.getElementById('callsign-input')
const depthRange = document.getElementById('depth-range')
const depthVal = document.getElementById('depth-val')
const foilRange = document.getElementById('foil-range')
const foilVal = document.getElementById('foil-val')
const orbitCheck = document.getElementById('auto-orbit')

const logoImg = new Image()
logoImg.src = LOGO_URI

const STORAGE_KEY = 'soda-terminal-minted-pass-v34'
function loadMinted() {
  if (SEALED_RECORD) return SEALED_RECORD
  try {
    const record = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return typeof record?.callsign === 'string' &&
      (typeof record.serial === 'string' || record.serial === null) &&
      typeof record.date === 'string'
      ? record
      : null
  } catch {
    return null
  }
}
let minted = loadMinted()

function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
}
function callsign() {
  return minted?.callsign || callsignInput.value.trim()
}

function sculptedLogo(px, prism) {
  const m = "-webkit-mask-image:url('" + LOGO_URI + "');mask-image:url('" + LOGO_URI + "');"
  return (
    '<span class="logo-3d" style="width:' +
    px +
    'px;height:' +
    px +
    'px">' +
    '<img class="ld-sh" src="' +
    LOGO_URI +
    '" alt=""/>' +
    (prism
      ? '<img class="ld-pa" src="' +
        LOGO_URI +
        '" alt=""/><img class="ld-pb" src="' +
        LOGO_URI +
        '" alt=""/>'
      : '') +
    '<img class="ld-main" src="' +
    LOGO_URI +
    '" alt="Soda Terminal"/>' +
    '<span class="ld-sheen" style="' +
    m +
    '"></span></span>'
  )
}

function sealSvg(txt, stroke, fill, id) {
  return (
    '<svg viewBox="0 0 100 100" class="spin-seal" style="width:62px;height:62px"><defs><path id="' +
    id +
    '" d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"/></defs>' +
    '<circle cx="50" cy="50" r="46" fill="none" stroke="' +
    stroke +
    '" stroke-width="1" stroke-dasharray="3 2.5"/>' +
    '<circle cx="50" cy="50" r="26" fill="none" stroke="' +
    stroke +
    '" stroke-width=".9" opacity=".65"/>' +
    '<text fill="' +
    fill +
    '" font-size="8.6" font-family="Consolas,monospace" font-weight="700" letter-spacing="1.5"><textPath href="#' +
    id +
    '">' +
    txt +
    '</textPath></text></svg>'
  )
}

function sunburstSvg() {
  let lines = ''
  for (let i = 0; i < 36; i++) {
    const a = (i * 10 * Math.PI) / 180,
      r1 = i % 3 === 0 ? 44 : 54,
      r2 = i % 3 === 0 ? 116 : 96
    lines +=
      '<line x1="' +
      (120 + Math.cos(a) * r1).toFixed(1) +
      '" y1="' +
      (120 + Math.sin(a) * r1).toFixed(1) +
      '" x2="' +
      (120 + Math.cos(a) * r2).toFixed(1) +
      '" y2="' +
      (120 + Math.sin(a) * r2).toFixed(1) +
      '" stroke="rgba(229,199,123,' +
      (i % 3 === 0 ? 0.34 : 0.14) +
      ')" stroke-width="' +
      (i % 3 === 0 ? 1.1 : 0.7) +
      '"/>'
  }
  return (
    '<svg viewBox="0 0 240 240" style="width:224px;height:224px"><circle cx="120" cy="120" r="108" fill="none" stroke="rgba(229,199,123,.22)" stroke-dasharray="4 4"/><circle cx="120" cy="120" r="78" fill="none" stroke="rgba(139,124,232,.35)"/><circle cx="120" cy="120" r="52" fill="none" stroke="rgba(229,199,123,.45)" stroke-width="1.2"/>' +
    lines +
    '</svg>'
  )
}

function cardFaces() {
  const copy = COPY[lang]
  const style = copy.styles[activeTier]
  const name = esc(callsign() || copy.anon)
  const serial = minted?.serial
  const color = activeTier === 'paper' ? '#5849a8' : activeTier === 'soda' ? '#dff1f7' : '#e5c77b'
  const surface = {
    paper: ['grid-paper', 'tex-cotton'],
    soda: ['grid-holo', 'tex-acrylic'],
    obsidian: ['grid-obsidian', 'tex-metal'],
  }[activeTier]
  const edges =
    activeTier === 'paper' ? '<div class="notch-l"></div><div class="notch-r"></div>' : ''
  const header =
    '<div class="gift-brand">' + sculptedLogo(30, false) + '<span>Soda Terminal</span></div>'
  const footer =
    '<footer class="gift-foot"><span>' +
    copy.sender +
    '</span><span class="gift-number">' +
    (serial ? copy.serialLabel + ' <b>' + esc(serial) + '</b>' : copy.preview) +
    '</span></footer>'
  const background = (texture) =>
    '<div class="surface-clip ' +
    texture +
    '" aria-hidden="true"><div class="foil"></div><div class="glare"></div><div class="rim"></div></div>' +
    edges
  const art =
    activeTier === 'paper'
      ? '<div class="gift-envelope">' + sculptedLogo(43, false) + '</div>'
      : activeTier === 'soda'
        ? '<div class="gift-fizz"><i></i><i></i><i></i><i></i>' + sculptedLogo(57, true) + '</div>'
        : '<div class="gift-starlight">' + sunburstSvg() + sculptedLogo(48, false) + '</div>'
  const front =
    background(surface[0]) +
    '<div class="face-inner gift-face">' +
    header +
    '<div class="gift-center"><div class="gift-art l-deco" aria-hidden="true">' +
    art +
    '</div><h2 class="gift-title">' +
    style.greeting +
    '</h2><p class="gift-recipient"><span>' +
    copy.dedication +
    '</span> <strong class="gift-recipient-name">' +
    name +
    '</strong></p></div>' +
    footer +
    '</div>'
  const back =
    background(surface[1]) +
    '<div class="face-inner gift-face gift-back">' +
    header +
    '<div class="gift-message"><p class="gift-salutation"><span>' +
    copy.dedication +
    '</span> <strong class="gift-recipient-name">' +
    name +
    '</strong></p>' +
    '<p class="gift-note">' +
    style.note +
    '</p><div class="gift-stamp" aria-hidden="true">' +
    sealSvg('SODA TERMINAL', color, color, 'soda-thanks-seal') +
    '</div></div>' +
    footer +
    '</div>'
  return { front, back }
}

function render() {
  const c = COPY[lang]
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  document.title = c.pageTitle
  document.getElementById('ui-title').textContent = c.pageTitle
  callsignInput.placeholder = c.placeholder
  document.getElementById('ui-subtitle').textContent = c.subtitle
  document.getElementById('ui-ctrl-head').textContent = c.ctrlHead
  document.getElementById('ui-callsign-label').textContent = c.callsignLabel
  document.getElementById('ui-depth-label').textContent = c.depthLabel
  document.getElementById('ui-foil-label').textContent = c.foilLabel
  document.getElementById('ui-orbit-label').textContent = c.orbitLabel
  document.getElementById('ui-hint').textContent = c.hint
  document.getElementById('btn-flip').textContent = c.flipBtn
  document.getElementById('btn-save-sealed').textContent = c.saveSealedBtn
  document.getElementById('btn-export-dual').textContent = c.dualBtn
  document.getElementById('btn-export').textContent = c.exportBtn
  const mintBtn = document.getElementById('btn-mint')
  const mintStatus = document.getElementById('ui-mint-status')
  mintBtn.textContent = c.mintBtn
  if (minted) {
    callsignInput.value = minted.callsign
    callsignInput.disabled = true
    mintBtn.style.display = 'none'
    mintStatus.textContent = (
      !minted.callsign
        ? lang === 'zh'
          ? '这张留念卡尚未署名。'
          : 'This keepsake is unsigned.'
        : minted.serial
          ? c.mintHintNumber
          : c.mintHintLocked
    )
      .replace('{cs}', () => minted.callsign)
      .replace('{sn}', () => minted.serial ?? '')
  } else {
    callsignInput.disabled = false
    mintBtn.style.display = 'inline-block'
    mintBtn.disabled = !callsign()
    mintStatus.textContent = c.mintHintOpen
  }
  document.getElementById('btn-explode').textContent = isExploded ? c.explodeOn : c.explodeOff
  document.getElementById('btn-theme').textContent = c.themeBtn
  const info = document.getElementById('ui-info-box')
  info.textContent = c.info
  if (!SEALED_RECORD && location.protocol !== 'file:') {
    const thanks = document.createElement('a')
    thanks.className = 'gift-thanks-link'
    thanks.href = './thanks.html?lang=' + (lang === 'en' ? 'en' : 'zh-CN')
    thanks.textContent = c.thanksLink
    info.append(thanks)
  }

  pillsEl.style.display = ALLOWED_TIERS.length > 1 ? 'flex' : 'none'
  pillsEl.innerHTML = ALLOWED_TIERS.map(
    (t) =>
      '<button type="button" class="tier-pill' +
      (t === activeTier ? ' is-active' : '') +
      '" data-t="' +
      t +
      '">' +
      c.tierLabels[t] +
      '</button>',
  ).join('')
  pillsEl.querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => {
      activeTier = b.dataset.t
      isFlipped = false
      card.style.setProperty('--flip', '0deg')
      render()
    }),
  )

  card.classList.remove('tier-paper', 'tier-soda', 'tier-obsidian')
  card.classList.add('tier-' + activeTier)
  const faces = cardFaces()
  frontEl.innerHTML = faces.front
  backEl.innerHTML = faces.back
  syncCardSide()
}

function syncCardSide() {
  card.setAttribute('aria-label', COPY[lang].flipBtn)
  card.setAttribute('aria-pressed', String(isFlipped))
  frontEl.setAttribute('aria-hidden', String(isFlipped))
  backEl.setAttribute('aria-hidden', String(!isFlipped))
}

function tilt(nx, ny, op) {
  const max = isExploded ? 26 : 20,
    dx = nx - 0.5,
    dy = ny - 0.5
  const lx = isFlipped ? 1 - nx : nx,
    sx = isFlipped ? -dx : dx
  card.style.setProperty('--rx', (-dy * max * 2).toFixed(2) + 'deg')
  card.style.setProperty('--ry', (dx * max * 2).toFixed(2) + 'deg')
  card.style.setProperty('--nx', (sx * 2).toFixed(3))
  card.style.setProperty('--ny', (dy * 2).toFixed(3))
  card.style.setProperty('--px', (lx * 100).toFixed(1) + '%')
  card.style.setProperty('--py', (ny * 100).toFixed(1) + '%')
  card.style.setProperty('--bg-x', (lx * 100).toFixed(1) + '%')
  card.style.setProperty('--bg-y', (ny * 100).toFixed(1) + '%')
  card.style.setProperty('--sx', (-sx * 28).toFixed(1) + 'px')
  card.style.setProperty('--sy', (-dy * 24).toFixed(1) + 'px')
  card.style.setProperty('--foil-opacity', op.toFixed(2))
}

card.addEventListener('pointerenter', () => {
  isPointer = true
  card.classList.add('is-dragging')
})
card.addEventListener('pointermove', (e) => {
  const r = card.getBoundingClientRect()
  tilt(
    Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
    Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    1,
  )
})
card.addEventListener('pointerleave', () => {
  isPointer = false
  card.classList.remove('is-dragging')
  if (!orbitCheck.checked) tilt(0.5, 0.5, 0.25)
})
function flip() {
  isFlipped = !isFlipped
  syncCardSide()
  card.classList.remove('is-dragging')
  card.classList.add('is-flipping')
  card.style.setProperty('--flip', isFlipped ? '180deg' : '0deg')
  setTimeout(() => card.classList.remove('is-flipping'), 680)
}
card.addEventListener('click', flip)
card.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
    event.preventDefault()
    flip()
  }
})
document.getElementById('btn-flip').addEventListener('click', flip)
document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'en' ? 'zh' : 'en'
  render()
})
document
  .getElementById('btn-theme')
  .addEventListener('click', () => document.body.classList.toggle('theme-dark'))
document.getElementById('btn-explode').addEventListener('click', () => {
  isExploded = !isExploded
  const v = isExploded ? 220 : 100
  depthRange.value = v
  depthVal.textContent = v + '%'
  card.style.setProperty('--depth-scale', (v / 100).toFixed(2))
  render()
})
depthRange.addEventListener('input', () => {
  const v = +depthRange.value
  isExploded = v >= 200
  depthVal.textContent = v + '%'
  card.style.setProperty('--depth-scale', (v / 100).toFixed(2))
  document.getElementById('btn-explode').textContent = isExploded
    ? COPY[lang].explodeOn
    : COPY[lang].explodeOff
})
foilRange.addEventListener('input', () => {
  const v = +foilRange.value
  foilVal.textContent = v + '%'
  card.style.setProperty('--foil-boost', (v / 100).toFixed(2))
})
callsignInput.addEventListener('input', () => {
  if (minted) return
  const name = callsign()
  for (const label of card.querySelectorAll('.gift-recipient-name'))
    label.textContent = name || COPY[lang].anon
  document.getElementById('btn-mint').disabled = !name
})
function saveInscription() {
  if (minted || !callsign()) return
  minted = { callsign: callsign(), serial: null, date: new Date().toISOString().slice(0, 10) }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(minted))
  } catch {
    // The same inscription remains available to the offline export.
  }
  render()
}
document.getElementById('btn-mint').addEventListener('click', saveInscription)

async function sealedPassSource() {
  let runtime = runtimeScript.textContent
  if (runtimeScript.src) {
    const response = await fetch(runtimeScript.src, { credentials: 'omit' })
    if (!response.ok) throw new Error('Unable to read supporter pass runtime')
    runtime = await response.text()
  }
  const sealLine = /^const SEALED_RECORD = [^\n]+$/mu
  if (!sealLine.test(runtime)) throw new Error('Missing supporter pass seal')
  const seal = JSON.stringify({
    callsign: callsign(),
    serial: minted?.serial ?? null,
    date: minted?.date ?? '',
    tier: activeTier,
    language: lang,
  }).replaceAll('<', '\\u003c')
  const page = passTemplate.cloneNode(true)
  const inlineRuntime = page.querySelector('#supporter-pass-runtime')
  inlineRuntime.removeAttribute('src')
  inlineRuntime.textContent = runtime.replace(sealLine, () => 'const SEALED_RECORD = ' + seal + ';')
  return '<!DOCTYPE html>\n' + page.outerHTML
}

const saveSealedButton = document.getElementById('btn-save-sealed')
const downloadError = document.getElementById('pass-download-error')
saveSealedButton.addEventListener('click', async () => {
  saveSealedButton.disabled = true
  downloadError.hidden = true
  try {
    const source = await sealedPassSource()
    const blob = new Blob([source], { type: 'text/html;charset=utf-8' })
    const a = document.createElement('a')
    a.download =
      'Soda-Terminal-' +
      (minted?.serial || activeTier) +
      (callsign() ? '-' + callsign() : '') +
      '.html'
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  } catch {
    downloadError.textContent =
      lang === 'zh' ? '暂时无法导出，请重试。' : 'Unable to export. Please try again.'
    downloadError.hidden = false
  } finally {
    saveSealedButton.disabled = false
  }
})

function drawCard(ctx, width, height, name, back = false) {
  const copy = COPY[lang]
  const words = copy.styles[activeTier]
  const paper = activeTier === 'paper'
  const night = activeTier === 'obsidian'
  const ink = paper ? '#30293c' : night ? '#fff3cf' : '#fff8ff'
  const accent = paper ? '#7765a3' : night ? '#dfbd73' : '#c7f3f2'
  const font = '"Microsoft YaHei UI","PingFang SC","Segoe UI",sans-serif'
  const serif = '"Songti SC",SimSun,Georgia,serif'
  ctx.save()
  ctx.setTransform(width / 348, 0, 0, height / 528, 0, 0)
  const wash = ctx.createLinearGradient(0, 0, 348, 460)
  for (const [offset, color] of paper
    ? [
        [0, '#fbf8f2'],
        [1, '#eae6f3'],
      ]
    : night
      ? [
          [0, '#171422'],
          [0.55, '#241e31'],
          [1, '#120f1c'],
        ]
      : [
          [0, '#29234e'],
          [0.52, '#514386'],
          [1, '#292747'],
        ])
    wash.addColorStop(offset, color)
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, 348, 528)
  ctx.strokeStyle = accent
  ctx.lineWidth = 1
  ctx.globalAlpha = 0.68
  ctx.strokeRect(8.5, 8.5, 331, 511)
  ctx.globalAlpha = 1
  const canDrawLogo = logoImg.complete && logoImg.naturalWidth > 0
  if (canDrawLogo) ctx.drawImage(logoImg, 28, 28, 27, 27)
  ctx.fillStyle = ink
  ctx.font = '650 14px ' + font
  ctx.fillText('Soda Terminal', 64, 47)
  if (!back) {
    ctx.save()
    ctx.translate(174, 189)
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.3
    if (paper) {
      ctx.strokeRect(-46, -30, 92, 60)
      ctx.beginPath()
      ctx.moveTo(-46, -30)
      ctx.lineTo(0, 5)
      ctx.lineTo(46, -30)
      ctx.stroke()
    } else if (night) {
      for (let i = 0; i < 36; i++) {
        ctx.rotate(Math.PI / 18)
        ctx.beginPath()
        ctx.moveTo(0, 35)
        ctx.lineTo(0, i % 3 === 0 ? 68 : 53)
        ctx.stroke()
      }
    } else {
      for (const [x, y, r] of [
        [0, 0, 41],
        [-47, 16, 13],
        [40, -36, 9],
        [49, 19, 5],
        [-30, -51, 6],
      ]) {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    const size = paper ? 33 : 49
    if (canDrawLogo) ctx.drawImage(logoImg, -size / 2, -size / 2, size, size)
    ctx.restore()
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    ctx.font = '700 ' + (lang === 'zh' ? 34 : 32) + 'px ' + (paper ? serif : font)
    ctx.fillText(words.greeting, 174, 310, 288)
    ctx.font = '500 13px ' + font
    ctx.fillText(copy.dedication, 174, 350)
    ctx.font = '650 20px ' + font
    canvasTextLines(ctx, name || copy.anon, 278).forEach((line, i) =>
      ctx.fillText(line, 174, 380 + i * 25),
    )
  } else {
    ctx.fillStyle = accent
    ctx.font = '500 15px ' + font
    ctx.fillText(copy.dedication, 30, 157)
    ctx.fillStyle = ink
    ctx.font = '650 22px ' + (paper ? serif : font)
    const recipientLines = canvasTextLines(ctx, name || copy.anon, 285)
    recipientLines.forEach((line, i) => ctx.fillText(line, 30, 190 + i * 26))
    ctx.font = '500 17px ' + font
    canvasTextLines(ctx, words.note, 285).forEach((line, i) =>
      ctx.fillText(line, 30, 225 + (recipientLines.length - 1) * 26 + i * 28),
    )
    ctx.strokeStyle = accent
    ctx.globalAlpha = 0.7
    for (const r of [22, 17]) {
      ctx.beginPath()
      ctx.arc(286, 405, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    if (canDrawLogo) ctx.drawImage(logoImg, 273, 392, 26, 26)
    ctx.globalAlpha = 1
  }
  ctx.textAlign = 'left'
  ctx.strokeStyle = accent
  ctx.globalAlpha = 0.5
  ctx.beginPath()
  ctx.moveTo(28, 452)
  ctx.lineTo(320, 452)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = ink
  ctx.font = '600 13px ' + font
  ctx.fillText(copy.sender, 28, 482)
  ctx.font = '500 11px ' + font
  ctx.fillText(
    minted?.serial ? copy.serialLabel + '  ' + minted.serial : copy.preview,
    28,
    502,
    290,
  )
  ctx.restore()
}

function canvasTextLines(ctx, text, maxWidth) {
  const parts = new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)
  const lines = []
  let line = ''
  for (const { segment } of parts) {
    if (line && ctx.measureText(line + segment).width > maxWidth) {
      lines.push(line.trimEnd())
      line = ''
    }
    for (const character of segment) {
      if (line && ctx.measureText(line + character).width > maxWidth) {
        lines.push(line.trimEnd())
        line = ''
      }
      if (line || character.trim()) line += character
    }
  }
  if (line) lines.push(line.trimEnd())
  return lines
}

document.getElementById('btn-export').addEventListener('click', () => {
  const cs = callsign(),
    cv = document.getElementById('export-canvas')
  drawCard(cv.getContext('2d'), cv.width, cv.height, cs)
  const a = document.createElement('a')
  a.download = 'Soda-Terminal-' + activeTier.toUpperCase() + '-' + cs + '.png'
  a.href = cv.toDataURL('image/png')
  a.click()
})

document.getElementById('btn-export-dual').addEventListener('click', () => {
  const cs = callsign(),
    dcv = document.getElementById('dual-canvas'),
    dctx = dcv.getContext('2d')
  const fcv = document.getElementById('export-canvas')
  dctx.fillStyle = activeTier === 'paper' ? '#eff0f5' : '#100f18'
  dctx.fillRect(0, 0, dcv.width, dcv.height)
  drawCard(fcv.getContext('2d'), fcv.width, fcv.height, cs)
  dctx.drawImage(fcv, 64, 48)
  drawCard(fcv.getContext('2d'), fcv.width, fcv.height, cs, true)
  dctx.drawImage(fcv, 1172, 48)
  const a = document.createElement('a')
  a.download = 'Soda-Terminal-' + activeTier.toUpperCase() + '-DUAL-' + cs + '.png'
  a.href = dcv.toDataURL('image/png')
  a.click()
})

let orbitFrame
function orbit(ts) {
  if (!orbitCheck.checked || document.hidden) {
    orbitFrame = undefined
    return
  }
  if (!isPointer) {
    const t = ts * 0.0008
    tilt(
      0.5 + Math.sin(t) * (isExploded ? 0.34 : 0.13),
      0.5 + Math.cos(t * 0.85) * (isExploded ? 0.24 : 0.09),
      0.62,
    )
  }
  orbitFrame = requestAnimationFrame(orbit)
}
function updateOrbit() {
  if (orbitFrame !== undefined) cancelAnimationFrame(orbitFrame)
  orbitFrame = undefined
  if (orbitCheck.checked && !document.hidden) orbitFrame = requestAnimationFrame(orbit)
  else if (!isPointer) tilt(0.5, 0.5, 0.25)
}
orbitCheck.checked = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
orbitCheck.addEventListener('change', updateOrbit)
document.addEventListener('visibilitychange', updateOrbit)
render()
updateOrbit()
