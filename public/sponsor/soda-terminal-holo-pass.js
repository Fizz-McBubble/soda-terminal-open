const SEALED_RECORD = null
// Owner-provided bubble-orbit mark, embedded for offline export. Match public/assets/soda-brand-icon.png
// against deploy/public-media-allowlist.v1.json and public-media-clearance.v1.json when replacing it.
const LOGO_URI =
  'data:image/png;base64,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'
const ALLOWED_TIERS = ['paper', 'soda', 'obsidian']
const SIGNAL_PEAKS = [
  18, 32, 54, 82, 45, 24, 37, 67, 96, 62, 35, 18, 24, 43, 77, 100, 59, 32, 22, 42, 67, 35, 21, 13,
]
const BARCODE = [
  3, 1, 2, 1, 4, 1, 1, 2, 3, 1, 2, 2, 1, 1, 3, 2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1,
  1, 2, 2, 3, 1, 1, 2, 4, 1,
]

const COPY = {
  zh: {
    pageTitle: '汽水终端 · 绳匠纪念卡',
    subtitle: '绳匠，辛苦了。挑一张喜欢的卡，带回去吧。',
    ctrlHead: '署名与卡面',
    callsignLabel: '卡片上的名字',
    placeholder: '你的昵称',
    mintBtn: '署名领卡',
    mintHintOpen: '确认后，署名将和你的专属编号一起留在卡上，无法更改。',
    mintHintLocked: '已保存署名「{cs}」。',
    mintHintNumber: '致「{cs}」 · {sn}',
    saveSealedBtn: '保存离线卡片',
    depthLabel: '立体深度',
    foilLabel: '闪光强度',
    hint: '点按卡片或按回车即可翻面。移动指针可以查看卡面光影。',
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
    numberHelp: '赞助确认后，凭领取链接收下你的编号。中英文站共用同一个编号。',
    info: '正面图和双面图可以分享。离线卡片保留翻面和闪光效果。',
    styles: {
      paper: {
        greeting: '六分街来信',
        note: '绳匠，六分街来信。谢谢你惦记汽水终端。下回路过，记得进来坐坐。',
      },
      soda: {
        greeting: '收工，碰个杯',
        note: '今天的委托到这儿。冰柜里给你留了瓶汽水，等你回来一起开。',
      },
      obsidian: {
        greeting: '夜归的灯',
        note: '新艾利都这么大，夜路也长。谢谢你陪我们走了这一程。街角的灯，还给你留着。',
      },
    },
  },
  en: {
    pageTitle: 'Soda Terminal · Proxy Keepsake Cards',
    subtitle: 'Good work out there, Proxy. Pick a card to take home.',
    ctrlHead: 'Your name and card',
    callsignLabel: 'Name on the card',
    placeholder: 'Your nickname',
    mintBtn: 'Sign & claim',
    mintHintOpen: 'Check your name before confirming. It will stay with your card number.',
    mintHintLocked: 'Saved for {cs}.',
    mintHintNumber: 'For {cs} · {sn}',
    saveSealedBtn: 'Save offline card',
    depthLabel: '3D depth',
    foilLabel: 'Foil shine',
    hint: 'Select the card or press Enter to turn it over. Move the pointer to see the light shift.',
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
    numberHelp:
      'Once support is confirmed, open your claim link. Your number stays the same in both languages.',
    info: 'Save one side or both as an image to share. The offline card keeps the flip and foil effects.',
    styles: {
      paper: {
        greeting: 'Sixth Street Mail',
        note: 'A note from Sixth Street, Proxy. Thanks for thinking of Soda Terminal. Drop in next time you’re passing by.',
      },
      soda: {
        greeting: 'Clock Out, Cheers',
        note: 'That’s the last commission for today. There’s a soda in the fridge with your name on it. We’ll crack it open when you’re back.',
      },
      obsidian: {
        greeting: 'A Light on the Corner',
        note: 'New Eridu is a big city, and the nights are long. Thanks for walking this stretch with us. We’ll keep the corner light on.',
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
const cardStage = card.parentElement
const frontEl = document.getElementById('card-front')
const backEl = document.getElementById('card-back')
const pillsEl = document.getElementById('tier-pills')
const callsignInput = document.getElementById('callsign-input')
const depthRange = document.getElementById('depth-range')
const depthVal = document.getElementById('depth-val')
const foilRange = document.getElementById('foil-range')
const foilVal = document.getElementById('foil-val')

const logoImg = new Image()
logoImg.src = LOGO_URI

const STORAGE_KEY = 'soda-terminal-minted-pass-v34'
const issuedCardPattern = /^ST-\d{6,}$/u
const online = !SEALED_RECORD && /^https?:$/u.test(location.protocol)
const fragment = online ? new URLSearchParams(location.hash.slice(1)).get('claim') : null
const visitId = !online ? null : fragment === null
  ? history.state?.sodaClaimVisit ?? null
  : crypto.randomUUID?.() ?? null
const privateVisit = fragment !== null || visitId !== null
let claimPhase = privateVisit ? 'checking' : null
const shopCopy = SEALED_RECORD?.kind === 'shop'
let minted = shopCopy ? null : SEALED_RECORD
if (shopCopy) callsignInput.value = SEALED_RECORD.callsign || ''
// A free share never uses the claim API, an order, or a sponsor number.
// The URL, language switch and downloaded copy must keep the same entitlement.
const freeFizz = !privateVisit && (!SEALED_RECORD || SEALED_RECORD.kind === 'fizz')
let visibleTiers = ['soda']
function applyDesigns(receipt, firstOpen) {
  // Previous numbered copies contained all designs. New ones carry their verified selection.
  const designs = receipt.designs ?? ALLOWED_TIERS
  if (!Array.isArray(designs) || !designs.length || designs.some((design, i) => design !== ALLOWED_TIERS[i]))
    throw Error('Invalid card designs')
  visibleTiers = designs
  if (firstOpen || !visibleTiers.includes(activeTier)) {
    activeTier = visibleTiers.includes(urlTier) ? urlTier : visibleTiers.at(-1)
  }
}
if (SEALED_RECORD && !freeFizz) applyDesigns(SEALED_RECORD, true)
else activeTier = 'soda'
function canSave() {
  return visibleTiers.includes(activeTier) && (issued() || freeFizz || shopCopy)
}
function displayName() {
  return callsign() || (freeFizz ? (lang === 'zh' ? '路过的绳匠' : 'Fellow Proxy') : COPY[lang].anon)
}
function stampLabel() {
  const zh = lang === 'zh'
  return freeFizz || shopCopy ? (zh ? '寄自' : 'FROM') : COPY[lang].serialLabel
}
function fizzMessage() {
  return lang === 'zh' ? '收工啦，绳匠！' : 'Good work, Proxy!'
}
// Existing preview names can be tried again. A browser record is never an
// issued card, and a fresh claim must not pick up a previous visitor's name.
if (online && !privateVisit) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (typeof saved?.callsign === 'string') callsignInput.value = saved.callsign.slice(0, 16)
  } catch {
    // Storage is optional for previews.
  }
}
function issued() {
  return Boolean((SEALED_RECORD || claimPhase === 'signed') && issuedCardPattern.test(minted?.serial))
}

function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
}
function callsign() {
  return minted?.callsign || callsignInput.value.trim()
}

function serialCode() {
  if (freeFizz || shopCopy) return lang === 'zh' ? '六分街' : 'Sixth Street'
  return minted?.serial || COPY[lang].preview
}

function waveBars(main, dim, h) {
  return (
    '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:3px;height:' +
    h +
    'px;width:100%">' +
    SIGNAL_PEAKS.map(
      (p, i) =>
        '<i style="display:block;flex:1;height:' +
        Math.max(18, p) +
        '%;border-radius:999px;transform-origin:bottom center;animation:waveBeat 3.6s ease-in-out ' +
        (-((i * 7) % 24) * 0.11).toFixed(2) +
        's infinite;background:' +
        (i >= 7 && i <= 16 ? main : dim) +
        '"></i>',
    ).join('') +
    '</div>'
  )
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

function barcodeSvg(fill) {
  let x = 0
  const r = BARCODE.map((w, i) => {
    const cx = x
    x += w * 2.2
    return i % 2 === 0
      ? '<rect x="' +
          cx.toFixed(1) +
          '" y="0" width="' +
          (w * 2.2).toFixed(1) +
          '" height="26" fill="' +
          fill +
          '"/>'
      : ''
  }).join('')
  return (
    '<svg viewBox="0 0 ' +
    x.toFixed(1) +
    ' 26" style="width:128px;height:24px" preserveAspectRatio="none">' +
    r +
    '</svg>'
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

function paperFaces(cs) {
  const zh = lang === 'zh'
  const front =
    '<div class="surface-clip grid-paper"><div class="foil"></div><div class="glare"></div><div class="rim"></div></div><div class="notch-l"></div><div class="notch-r"></div>' +
    '<div class="face-inner">' +
    '<div class="l-mid row" style="padding-bottom:12px;border-bottom:2px solid #171622">' +
    '<div style="display:flex;align-items:center;gap:10px">' +
    sculptedLogo(40, false) +
    '<div><div class="mono" style="font-size:12px;font-weight:800;letter-spacing:.08em">' +
    (zh ? '汽水终端 · SODA' : 'SODA TERMINAL') +
    '</div><div class="mono" style="font-size:10px;color:#5849a8;font-weight:700">' +
    (zh ? '致支持者' : 'FOR OUR SUPPORTERS') +
    '</div></div>' +
    '</div>' +
    '<span class="mono" style="background:#171622;color:#f7f7fa;padding:3px 8px;border-radius:6px;font-size:11px;font-weight:700">' +
    (zh ? '致谢' : 'THANKS') +
    '</span>' +
    '</div>' +
    '<div style="margin:auto 0;display:flex;flex-direction:column;gap:14px;transform-style:preserve-3d">' +
    '<div class="l-hero row" style="align-items:flex-end">' +
    '<div><div class="mono" style="font-size:10px;letter-spacing:.14em;color:#64607a">' +
    (zh ? '汽水终端致意' : 'A NOTE FROM SODA') +
    '</div><div class="disp float-shadow card-heading" style="font-size:' +
    (zh ? '34px' : '38px') +
    ';font-weight:900;letter-spacing:-.02em;margin-top:4px">' +
    COPY[lang].styles.paper.greeting +
    '</div></div>' +
    sealSvg(
      zh ? '★ 汽水终端 ★ 谢谢有你 ★ ' : '★ SODA TERMINAL ★ WITH THANKS ★ ',
      '#5849a8',
      '#43358b',
      'sp1',
    ) +
    '</div>' +
    '<div class="l-mid" style="background:rgba(255,255,255,.92);border:1px solid rgba(23,22,34,.2);border-radius:12px;padding:13px;display:flex;flex-direction:column;gap:10px">' +
    '<div class="row mono" style="font-size:10px;color:#4d4a60"><span>' +
    (zh ? '来自终端的问候' : 'A SIGNAL FROM SODA') +
    '</span><span style="color:#5849a8;font-weight:700">' +
    (zh ? '致支持者' : 'WITH THANKS') +
    '</span></div>' +
    waveBars('#5849a8', 'rgba(88,73,168,.16)', 28) +
    '<div class="mono" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding-top:8px;border-top:1px solid rgba(23,22,34,.12);font-size:10px">' +
    '<div><div style="color:#64607a">' +
    (zh ? '寄件人' : 'FROM') +
    '</div><div style="font-weight:800">' +
    (zh ? '维护组' : 'SODA TEAM') +
    '</div></div>' +
    '<div><div style="color:#64607a">' +
    (zh ? '收件人' : 'TO') +
    '</div><div style="font-weight:800">' +
    (zh ? '支持者' : 'SUPPORTERS') +
    '</div></div>' +
    '<div><div style="color:#64607a">' +
    (zh ? '问候' : 'NOTE') +
    '</div><div style="font-weight:800;color:#5849a8">' +
    (zh ? '谢谢你' : 'THANK YOU') +
    '</div></div>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div class="l-top" style="padding-top:12px;border-top:2px dashed rgba(23,22,34,.35);display:flex;flex-direction:column;gap:8px">' +
    '<div class="row" style="align-items:flex-end">' +
    '<div><div class="mono" style="font-size:10px;letter-spacing:.12em;color:#64607a">' +
    (zh ? '赠予' : 'FOR') +
    '</div><div class="mono" style="font-size:18px;font-weight:800;letter-spacing:.08em">' +
    '<span class="pass-name">' +
    cs +
    '</span>' +
    '</div></div>' +
    '<div style="text-align:right"><div class="mono" style="font-size:10px;color:#64607a">' +
    (zh ? '纪念编号' : 'CARD NO.') +
    '</div><div class="mono" style="font-size:12px;font-weight:700;color:#5849a8">' +
    '<span class="pass-serial">' +
    esc(serialCode()) +
    '</span>' +
    '</div></div>' +
    '</div>' +
    '<div class="row">' +
    barcodeSvg('#171622') +
    '<span class="mono" style="font-size:10px;color:#64607a">' +
    (zh ? '汽水终端 敬上' : 'FROM SODA') +
    '</span></div>' +
    '</div>' +
    '</div>'
  const back =
    '<div class="surface-clip tex-cotton"><div class="mag-stripe"></div><div class="back-sheen"></div><div class="rim"></div></div><div class="notch-l"></div><div class="notch-r"></div>' +
    '<div class="face-inner">' +
    '<div class="l-mid row mono" style="font-size:10px;font-weight:700;letter-spacing:.12em;color:#4d4a60"><span>' +
    (zh ? '汽水终端的回信' : 'A NOTE FROM SODA') +
    '</span><span style="color:#5849a8">' +
    (zh ? '谨致谢意' : 'WITH THANKS') +
    '</span></div>' +
    '<div style="margin:auto 0;padding-top:42px;display:flex;flex-direction:column;align-items:center;gap:14px;transform-style:preserve-3d">' +
    '<div style="position:relative;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d">' +
    '<div class="l-deco disc-paper">' +
    sculptedLogo(64, false) +
    '</div>' +
    '<div class="l-hero float-shadow" style="position:absolute;bottom:-8px;right:-20px;transform:translateZ(calc(44px * var(--depth-scale))) rotate(-6deg);padding:6px 12px;border-radius:8px;border:2px solid #5849a8;background:rgba(247,247,250,.96);text-align:center;box-shadow:3px 3px 0 rgba(88,73,168,.28)"><div class="mono" style="font-size:10px;font-weight:900;letter-spacing:.12em;color:#5849a8">' +
    (zh ? '寄自汽水终端' : 'FROM SODA') +
    '</div><div class="mono" style="font-size:9px;font-weight:700;color:#171622">' +
    (zh ? '感谢支持' : 'THANK YOU') +
    '</div></div>' +
    '</div>' +
    '<div class="l-mid paper-deboss" style="width:100%;border-radius:10px;padding:10px 14px;text-align:center"><p style="margin:0;font-size:11px;line-height:1.65;color:#4d4a60">' +
    esc(COPY[lang].styles.paper.note) +
    '</p></div>' +
    '</div>' +
    '<div class="l-top" style="padding-top:12px;border-top:2px dashed rgba(23,22,34,.35);display:flex;flex-direction:column;gap:8px">' +
    '<div class="row" style="align-items:flex-end"><div><div class="mono" style="font-size:9px;letter-spacing:.12em;color:#64607a">' +
    (zh ? '赠予' : 'FOR') +
    '</div><div class="mono" style="font-size:15px;font-weight:900;letter-spacing:.08em">' +
    '<span class="pass-name">' +
    cs +
    '</span>' +
    '</div></div><span class="mono" style="font-size:10px;color:#5849a8;font-weight:700">sodaterminal.com</span></div>' +
    '<div class="row">' +
    barcodeSvg('#171622') +
    '<span class="mono" style="font-size:10px;color:#64607a">' +
    (zh ? '汽水终端维护组' : 'THE SODA TEAM') +
    '</span></div>' +
    '</div>' +
    '</div>'
  return { front, back }
}

function sodaFaces(cs) {
  const zh = lang === 'zh'
  const front =
    '<div class="surface-clip grid-holo"><div class="foil"></div><div class="glare"></div><div class="sparkles"></div><div class="rim"></div></div>' +
    '<div class="l-deco" style="pointer-events:none;position:absolute;inset:0;top:-52px;display:flex;align-items:center;justify-content:center"><div class="orbit-cw" style="width:220px;height:220px;border-radius:999px;border:1px solid rgba(223,241,247,.28);border-style:solid dashed solid dashed"></div><div class="orbit-ccw" style="position:absolute;width:170px;height:170px;border-radius:999px;border:1px dashed rgba(223,241,247,.5)"></div><span class="soda-bub" style="width:8px;height:8px;background:rgba(223,241,247,.8);left:32%;top:42%;--dur:4.2s;--delay:0s"></span><span class="soda-bub" style="width:6px;height:6px;background:rgba(148,255,224,.85);left:66%;top:48%;--dur:5.1s;--delay:-1.4s"></span><span class="soda-bub" style="width:10px;height:10px;border:1px solid rgba(223,241,247,.8);background:rgba(223,241,247,.22);left:58%;top:34%;--dur:5.8s;--delay:-2.6s"></span></div>' +
    '<div class="l-deco" style="pointer-events:none;position:absolute;right:10px;top:64px;bottom:64px;display:flex;align-items:center"><span class="v-rail mono" style="font-size:10px;letter-spacing:.22em;color:rgba(223,241,247,.62)">SODA TERMINAL // A TOAST TO YOU</span></div>' +
    '<div class="face-inner" style="padding-right:32px">' +
    '<div class="l-mid row"><span class="mono" style="font-size:12px;font-weight:800;letter-spacing:.08em">' +
    (zh ? '汽水终端 · SODA' : 'SODA TERMINAL') +
    '</span><span class="mono badge" style="background:rgba(223,241,247,.18);color:#dff1f7;border:1px solid rgba(223,241,247,.5)">' +
    (freeFizz ? (zh ? '绳匠气泡卡' : 'PROXY FIZZ CARD') : zh ? '致我们的支持者' : 'FOR OUR SUPPORTERS') +
    '</span></div>' +
    '<div style="margin:auto 0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;transform-style:preserve-3d">' +
    '<div class="l-hero">' +
    sculptedLogo(94, true) +
    '</div>' +
    '<div class="l-hero"><div class="disp float-shadow card-heading" style="font-size:' +
    (zh ? '34px' : '40px') +
    ';font-weight:900;letter-spacing:-.01em">' +
    COPY[lang].styles.soda.greeting +
    '</div><div class="mono" style="font-size:11px;color:#dff1f7;letter-spacing:.16em;margin-top:6px">' +
    (zh ? '来自汽水终端的问候' : 'A CHEER FROM SODA') +
    '</div></div>' +
    '<div class="l-mid" style="width:100%;border-radius:12px;background:rgba(20,16,48,.46);border:1px solid rgba(223,241,247,.36);padding:12px 14px;display:flex;flex-direction:column;gap:8px">' +
    '<div class="row mono" style="font-size:10px;color:rgba(223,241,247,.82)"><span>' +
    (zh ? '为你举杯' : 'A TOAST TO YOU') +
    '</span><span>' +
    (freeFizz ? (zh ? '致绳匠' : 'FOR YOU') : zh ? '致支持者' : 'WITH THANKS') +
    '</span></div>' +
    waveBars('#dff1f7', 'rgba(223,241,247,.24)', 28) +
    '</div>' +
    '</div>' +
    '<div class="l-top row" style="padding-top:12px;border-top:1px solid rgba(223,241,247,.28);align-items:flex-end">' +
    '<div><div class="mono" style="font-size:10px;letter-spacing:.12em;color:rgba(223,241,247,.75)">' +
    (zh ? '赠予' : 'FOR') +
    '</div><div class="mono" style="font-size:17px;font-weight:800;letter-spacing:.08em;margin-top:2px">' +
    '<span class="pass-name">' +
    cs +
    '</span>' +
    '</div></div>' +
    '<div style="text-align:right"><div class="mono" style="font-size:10px;color:rgba(223,241,247,.78)">' +
    stampLabel() +
    '</div><div class="mono" style="font-size:12px;font-weight:700;color:#dff1f7;margin-top:2px">' +
    '<span class="pass-serial">' +
    esc(serialCode()) +
    '</span>' +
    '</div></div>' +
    '</div>' +
    '</div>'
  const back =
    '<div class="surface-clip tex-acrylic"><div class="back-sheen"></div><div class="sparkles"></div><div class="rim"></div></div>' +
    '<div class="l-deco" style="pointer-events:none;position:absolute;right:10px;top:64px;bottom:64px;display:flex;align-items:center"><span class="v-rail mono" style="font-size:10px;letter-spacing:.22em;color:rgba(223,241,247,.65)">SODA TERMINAL // WITH THANKS</span></div>' +
    '<div class="face-inner" style="padding-right:32px">' +
    '<div class="l-mid row"><span class="mono" style="font-size:11px;font-weight:800;letter-spacing:.12em;color:#dff1f7">' +
    (zh ? '来自汽水终端' : 'FROM SODA TERMINAL') +
    '</span><span class="mono badge acrylic-glass" style="color:#dff1f7">' +
    (freeFizz ? (zh ? '留言' : 'A NOTE') : zh ? '致谢' : 'WITH THANKS') +
    '</span></div>' +
    '<div style="margin:auto 0;display:flex;flex-direction:column;align-items:center;gap:18px;transform-style:preserve-3d">' +
    '<div style="position:relative;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d">' +
    '<div class="l-deco disc-soda"><div style="width:94px;height:94px;border-radius:999px;border:1px solid rgba(255,255,255,.55);background:rgba(27,22,61,.72);display:flex;align-items:center;justify-content:center"><div style="width:64px;height:64px;border-radius:999px;border:1px solid rgba(223,241,247,.75);background:rgba(255,255,255,.14)"></div></div></div>' +
    '<div class="l-hero" style="position:absolute;display:flex;align-items:center;justify-content:center">' +
    sculptedLogo(64, true) +
    '</div>' +
    '</div>' +
    '<div class="l-mid acrylic-glass" style="width:100%;border-radius:12px;padding:12px 14px;text-align:center"><div class="mono" style="font-size:10px;font-weight:700;letter-spacing:.14em;color:#dff1f7;margin-bottom:5px">' +
    (freeFizz ? fizzMessage() : zh ? '谢谢你的支持' : 'THANK YOU FOR YOUR SUPPORT') +
    '</div><p style="margin:0;font-size:11px;line-height:1.65;color:rgba(255,255,255,.9)">' +
    esc(COPY[lang].styles.soda.note) +
    '</p></div>' +
    '</div>' +
    '<div class="l-top row mono" style="padding-top:12px;border-top:1px solid rgba(223,241,247,.3);align-items:flex-end"><div><div style="font-size:9px;color:rgba(223,241,247,.75);letter-spacing:.12em">' +
    (zh ? '赠予' : 'FOR') +
    '</div><div style="font-size:15px;font-weight:800;letter-spacing:.08em">' +
    '<span class="pass-name">' +
    cs +
    '</span>' +
    '</div></div><div style="text-align:right"><div style="font-size:9px;color:rgba(223,241,247,.75)">' +
    '<span class="pass-serial">' +
    esc(serialCode()) +
    '</span>' +
    '</div><div style="font-size:10px;color:#dff1f7;font-weight:700">sodaterminal.com</div></div></div>' +
    '</div>'
  return { front, back }
}

function obsidianFaces(cs) {
  const zh = lang === 'zh'
  const front =
    '<div class="surface-clip grid-obsidian"><div class="foil"></div><div class="glare"></div><div class="sparkles"></div><div class="rim"></div></div>' +
    '<div class="l-deco" style="pointer-events:none;position:absolute;inset:12px;border-radius:14px;border:1px solid rgba(229,199,123,.42)">' +
    '<span style="position:absolute;top:-2px;left:-2px;width:16px;height:16px;border-top:2px solid #f3d98b;border-left:2px solid #f3d98b;border-radius:4px 0 0 0"></span>' +
    '<span style="position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-top:2px solid #f3d98b;border-right:2px solid #f3d98b;border-radius:0 4px 0 0"></span>' +
    '<span style="position:absolute;bottom:-2px;left:-2px;width:16px;height:16px;border-bottom:2px solid #f3d98b;border-left:2px solid #f3d98b;border-radius:0 0 0 4px"></span>' +
    '<span style="position:absolute;bottom:-2px;right:-2px;width:16px;height:16px;border-bottom:2px solid #f3d98b;border-right:2px solid #f3d98b;border-radius:0 0 4px 0"></span>' +
    '</div>' +
    '<div class="l-deco" style="pointer-events:none;position:absolute;inset:0;top:-62px;display:flex;align-items:center;justify-content:center"><div class="orbit-cw">' +
    sunburstSvg() +
    '</div><span class="soda-bub" style="width:6px;height:6px;background:rgba(243,217,139,.85);left:34%;top:44%;--dur:4.8s;--delay:0s"></span><span class="soda-bub" style="width:8px;height:8px;border:1px solid rgba(243,217,139,.8);background:rgba(243,217,139,.2);left:64%;top:38%;--dur:5.6s;--delay:-2.1s"></span></div>' +
    '<div class="face-inner" style="padding:26px">' +
    '<div class="l-mid row"><div><div class="mono" style="font-size:12px;font-weight:800;letter-spacing:.14em;color:#f3d98b">' +
    (zh ? '汽水终端 · SODA' : 'SODA TERMINAL') +
    '</div><div class="mono" style="font-size:10px;color:rgba(246,242,231,.65);letter-spacing:.1em">' +
    (zh ? '致我们的支持者' : 'FOR OUR SUPPORTERS') +
    '</div></div><span class="mono badge" style="background:rgba(229,199,123,.18);color:#f3d98b;border:1px solid rgba(229,199,123,.65)">' +
    (zh ? '致谢' : 'THANKS') +
    '</span></div>' +
    '<div style="margin:auto 0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;transform-style:preserve-3d">' +
    '<div class="l-hero">' +
    sculptedLogo(94, true) +
    '</div>' +
    '<div class="l-hero"><div class="mono" style="font-size:10px;letter-spacing:.22em;color:#e5c77b">' +
    (zh ? '汽水终端致意' : 'WITH THANKS') +
    '</div><div class="disp float-shadow card-heading" style="font-size:' +
    (zh ? '34px' : '40px') +
    ';font-weight:900;background:linear-gradient(180deg,#fff7df 0%,#e5c77b 62%,#b8943c 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent">' +
    COPY[lang].styles.obsidian.greeting +
    '</div></div>' +
    '<div class="l-mid" style="width:100%;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(229,199,123,.36);padding:10px 14px;display:flex;flex-direction:column;gap:6px">' +
    '<div class="row mono" style="font-size:10px;color:rgba(229,199,123,.82);letter-spacing:.1em"><span>' +
    (zh ? '一路相伴' : 'WITH YOU') +
    '</span><span>' +
    (zh ? '由衷感谢' : 'WITH GRATITUDE') +
    '</span></div>' +
    waveBars('#f3d98b', 'rgba(229,199,123,.22)', 26) +
    '</div>' +
    '</div>' +
    '<div class="l-top row" style="padding-top:10px;border-top:1px solid rgba(229,199,123,.28);align-items:flex-end">' +
    '<div><div class="mono" style="font-size:10px;letter-spacing:.12em;color:rgba(229,199,123,.75)">' +
    (zh ? '赠予' : 'FOR') +
    '</div><div class="mono" style="font-size:18px;font-weight:800;letter-spacing:.08em;color:#fff8e6;margin-top:2px">' +
    '<span class="pass-name">' +
    cs +
    '</span>' +
    '</div><div class="mono" style="font-size:10px;color:rgba(246,242,231,.6);margin-top:2px">' +
    '<span class="pass-serial">' +
    esc(serialCode()) +
    '</span>' +
    ' · ' +
    (zh ? '汽水终端' : 'SODA TERMINAL') +
    '</div></div>' +
    sealSvg(
      zh ? '✦ 汽水终端 ✦ 谢谢有你 ✦ ' : '✦ SODA TERMINAL ✦ WITH GRATITUDE ✦ ',
      '#e5c77b',
      '#f3d98b',
      'sp3',
    ) +
    '</div>' +
    '</div>'
  const back =
    '<div class="surface-clip tex-metal"><div class="back-sheen"></div><div class="sparkles"></div><div class="rim"></div></div>' +
    '<div class="l-deco" style="pointer-events:none;position:absolute;inset:12px;border-radius:14px;border:1px solid rgba(229,199,123,.48)">' +
    '<span style="position:absolute;top:-2px;left:-2px;width:16px;height:16px;border-top:2px solid #f3d98b;border-left:2px solid #f3d98b;border-radius:4px 0 0 0"></span>' +
    '<span style="position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-top:2px solid #f3d98b;border-right:2px solid #f3d98b;border-radius:0 4px 0 0"></span>' +
    '<span style="position:absolute;bottom:-2px;left:-2px;width:16px;height:16px;border-bottom:2px solid #f3d98b;border-left:2px solid #f3d98b;border-radius:0 0 0 4px"></span>' +
    '<span style="position:absolute;bottom:-2px;right:-2px;width:16px;height:16px;border-bottom:2px solid #f3d98b;border-right:2px solid #f3d98b;border-radius:0 0 4px 0"></span>' +
    '</div>' +
    '<div class="face-inner" style="padding:26px">' +
    '<div class="l-mid row" style="padding-bottom:10px;border-bottom:1px solid rgba(229,199,123,.35)"><span class="mono gold-text" style="font-size:11px;font-weight:800;letter-spacing:.14em">' +
    (zh ? '来自汽水终端' : 'FROM SODA TERMINAL') +
    '</span><span class="mono" style="font-size:10px;color:rgba(229,199,123,.85)">SODA TERMINAL // WITH GRATITUDE</span></div>' +
    '<div style="margin:auto 0;display:flex;flex-direction:column;align-items:center;gap:16px;transform-style:preserve-3d">' +
    '<div style="position:relative;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d">' +
    '<div class="l-deco disc-obsidian"><div style="width:94px;height:94px;border-radius:999px;border:1px solid rgba(243,217,139,.6);background:rgba(13,12,21,.9)"></div></div>' +
    '<div class="l-hero" style="position:absolute;display:flex;align-items:center;justify-content:center">' +
    sculptedLogo(64, true) +
    '</div>' +
    '</div>' +
    '<div class="l-mid obsidian-well" style="width:100%;border-radius:12px;padding:12px 14px;text-align:center"><div class="mono gold-text" style="font-size:10px;font-weight:800;letter-spacing:.16em;margin-bottom:5px">' +
    (zh ? '谢谢一路相伴' : 'THANKS FOR STAYING') +
    '</div><p style="margin:0;font-size:11px;line-height:1.65;color:rgba(246,242,231,.84)">' +
    esc(COPY[lang].styles.obsidian.note) +
    '</p></div>' +
    '</div>' +
    '<div class="l-top row mono" style="padding-top:10px;border-top:1px solid rgba(229,199,123,.3);align-items:flex-end"><div><div style="font-size:9px;color:rgba(229,199,123,.75);letter-spacing:.12em">' +
    (zh ? '赠予' : 'FOR') +
    '</div><div class="gold-text" style="font-size:15px;font-weight:800;letter-spacing:.08em">' +
    '<span class="pass-name">' +
    cs +
    '</span>' +
    '</div></div><div style="text-align:right"><div style="font-size:9px;color:rgba(229,199,123,.75)">' +
    '<span class="pass-serial">' +
    esc(serialCode()) +
    '</span>' +
    '</div><div style="font-size:10px;color:#f3d98b;font-weight:700">sodaterminal.com</div></div></div>' +
    '</div>'
  return { front, back }
}

function render() {
  const c = COPY[lang]
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  document.title = c.pageTitle
  document.getElementById('ui-title').textContent = c.pageTitle
  callsignInput.placeholder = c.placeholder
  const received = issued()
  const preview = freeFizz
  const zh = lang === 'zh'
  document.getElementById('ui-subtitle').textContent = received
    ? zh ? '绳匠，感谢应援。中英文卡面共用你的纪念编号。' : 'Thanks, Proxy. Your number stays the same in both languages.'
    : shopCopy ? (zh ? '绳匠，来信收到了。六分街见！' : 'Message received, Proxy. See you on Sixth Street!')
    : preview ? (zh ? '收工啦，绳匠。给你留了瓶汽水。' : 'Good work, Proxy. There’s a soda waiting for you.')
    : c.subtitle
  document.getElementById('mint-box').toggleAttribute('data-received', received)
  for (const id of ['btn-save-sealed', 'btn-export', 'btn-export-dual']) {
    document.getElementById(id).hidden = !canSave()
  }
  document.getElementById('ui-ctrl-head').textContent = received
    ? zh ? '你的纪念卡' : 'Your keepsake'
    : preview ? (zh ? '绳匠气泡卡' : 'Proxy Fizz Card') : c.ctrlHead
  document.getElementById('ui-callsign-label').textContent = c.callsignLabel
  document.getElementById('ui-depth-label').textContent = c.depthLabel
  document.getElementById('ui-foil-label').textContent = c.foilLabel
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
    mintBtn.style.display = preview || shopCopy ? 'none' : 'inline-block'
    mintBtn.disabled = preview || !callsign()
    mintStatus.textContent = shopCopy ? (zh ? '离线署名只留在这份卡片里。' : 'This name stays on your offline copy.') : freeFizz ? (zh ? '昵称会印在卡片上，留空也能下载。' : 'Your nickname is optional. Download your card anytime.') : c.mintHintOpen
  }
  if (claimPhase === 'checking' || claimPhase === 'signing') {
    callsignInput.disabled = true
    mintBtn.disabled = true
    mintBtn.textContent = claimPhase === 'checking' ? (zh ? '核对中…' : 'Checking…') : (zh ? '署名中…' : 'Signing…')
    mintStatus.textContent = claimPhase === 'checking'
      ? zh ? '正在核对专属链接…' : 'Checking your private link…'
      : zh ? '正在为你写下署名…' : 'Signing your card…'
  } else if (claimPhase === 'eligible' || claimPhase === 'retry') {
    mintStatus.textContent =
      claimPhase === 'retry'
        ? lang === 'zh'
          ? '暂时无法领取，请再试一次。'
          : 'Claim failed. Please try again.'
        : lang === 'zh'
          ? '应援已确认。署名只写一次，确认后不能修改。'
          : 'Support confirmed. Your name is permanent once you sign.'
  } else if (claimPhase === 'lookup-retry') {
    callsignInput.disabled = true
    mintBtn.disabled = false
    mintBtn.textContent = lang === 'zh' ? '重试核对' : 'Retry'
    mintStatus.textContent =
      lang === 'zh'
        ? '未能接通终端，请重新核对领取资格。'
        : 'Could not reach the terminal. Check your claim again.'
  } else if (claimPhase === 'invalid-name') {
    mintStatus.textContent =
      lang === 'zh'
        ? '请换一个署名，避开尖括号和控制字符。'
        : 'Try a name without angle brackets or control characters.'
  } else if (claimPhase === 'unavailable') {
    callsignInput.disabled = true
    mintBtn.disabled = true
    mintBtn.style.display = 'none'
    mintStatus.textContent =
      lang === 'zh'
        ? '链接已失效。请重新打开最新收到的专属链接，仍无法领取时请联系原赞助渠道。'
        : 'This link is unavailable. Reopen your latest private link or contact the channel you used to support us.'
  }
  document.getElementById('btn-explode').textContent = isExploded ? c.explodeOn : c.explodeOff
  document.getElementById('btn-theme').textContent = c.themeBtn
  const info = document.getElementById('ui-info-box')
  const numberHelp = document.createElement('p')
  numberHelp.textContent =
    received
      ? lang === 'zh'
        ? '这张卡已送达。请妥善保管领取链接，也可以把卡片离线保存。'
        : 'Your card has arrived. Keep your claim link private or save the card offline.'
      : preview ? c.info
      : shopCopy ? (zh ? '核款后，请在 Patreon 私信中查收带编号的纪念卡链接。' : 'Once your payment is verified, look for a private link to your numbered card in your Patreon inbox.')
      : zh ? '中英文共用一个纪念编号。' : 'One card number in both languages.'
  if (freeFizz && SEALED_RECORD) mintStatus.textContent = displayName()
  info.replaceChildren(numberHelp)
  if (received) {
    const sharingHelp = document.createElement('p')
    sharingHelp.textContent = c.info
    info.append(sharingHelp)
  }
  if (!SEALED_RECORD && location.protocol !== 'file:') {
    const thanks = document.createElement('a')
    thanks.className = 'gift-thanks-link'
    thanks.href = './thanks.html?lang=' + (lang === 'en' ? 'en' : 'zh-CN')
    thanks.textContent = c.thanksLink
    info.append(thanks)
  }

  pillsEl.style.display = visibleTiers.length > 1 ? 'flex' : 'none'
  pillsEl.innerHTML = (freeFizz ? [] : visibleTiers).map(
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
      if (activeTier === b.dataset.t && !isFlipped) return
      const frontWasHidden = isFlipped
      activeTier = b.dataset.t
      if (frontWasHidden) flip()
      render()
      if (!frontWasHidden) revealSignature()
      pillsEl.querySelector('.is-active')?.focus({ preventScroll: true })
    }),
  )
  for (const pill of pillsEl.children) {
    pill.setAttribute('aria-pressed', String(pill.dataset.t === activeTier))
  }

  card.classList.remove('tier-paper', 'tier-soda', 'tier-obsidian')
  card.classList.add('tier-' + activeTier)
  const cs = esc(displayName())
  const f =
    activeTier === 'paper'
      ? paperFaces(cs)
      : activeTier === 'soda'
        ? sodaFaces(cs)
        : obsidianFaces(cs)
  frontEl.innerHTML = f.front
  backEl.innerHTML = f.back
  updateCardSide()
}

function updateCardSide() {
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

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let flipTimer
let pointerFrame
let pointerX
let pointerY
let inView = true

// Work against the unrotated stage. Measuring the tilted face itself feeds
// its perspective back into the next sample, especially near the edges.
function drawPointer() {
  pointerFrame = undefined
  if (!isPointer || card.classList.contains('is-flipping')) return
  const stage = cardStage.getBoundingClientRect()
  const width = card.offsetWidth
  const height = card.offsetHeight
  if (!width || !height) return
  tilt(
    Math.max(0, Math.min(1, 0.5 + (pointerX - stage.left - stage.width / 2) / width)),
    Math.max(0, Math.min(1, 0.5 + (pointerY - stage.top - stage.height / 2) / height)),
    1,
  )
}
function followPointer(event) {
  if (!event.isPrimary || reducedMotion.matches || document.hidden || !inView) return
  if (!isPointer) {
    isPointer = true
    updateOrbit()
  }
  pointerX = event.clientX
  pointerY = event.clientY
  if (card.classList.contains('is-flipping')) return
  card.classList.add('is-dragging')
  if (pointerFrame === undefined) pointerFrame = requestAnimationFrame(drawPointer)
}
function releasePointer() {
  if (pointerFrame !== undefined) cancelAnimationFrame(pointerFrame)
  pointerFrame = undefined
  isPointer = false
  card.classList.remove('is-dragging')
  updateOrbit()
}
card.addEventListener('pointerenter', followPointer)
card.addEventListener('pointermove', followPointer)
card.addEventListener('pointerleave', releasePointer)
card.addEventListener('pointercancel', releasePointer)
window.addEventListener('blur', releasePointer)

function revealSignature() {
  if (reducedMotion.matches) return
  const face = isFlipped ? backEl : frontEl
  face.querySelectorAll('.pass-name, .pass-serial').forEach((node) => {
    node.classList.add('is-revealed')
  })
}
function flip() {
  isFlipped = !isFlipped
  updateCardSide()
  card.classList.remove('is-dragging')
  clearTimeout(flipTimer)
  card.classList.add('is-flipping')
  updateOrbit()
  card.style.setProperty('--flip', isFlipped ? '180deg' : '0deg')
  flipTimer = setTimeout(
    () => {
      card.classList.remove('is-flipping')
      if (isPointer) {
        card.classList.add('is-dragging')
        drawPointer()
      }
      updateOrbit()
    },
    reducedMotion.matches ? 0 : 680,
  )
}
card.addEventListener('click', flip)
card.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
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
function displaySliderPercent(slider, output) {
  const value = slider.value + '%'
  output.textContent = value
  slider.setAttribute('aria-valuetext', value)
}
document.getElementById('btn-explode').addEventListener('click', () => {
  isExploded = !isExploded
  const v = isExploded ? 220 : 100
  depthRange.value = v
  displaySliderPercent(depthRange, depthVal)
  card.style.setProperty('--depth-scale', (v / 100).toFixed(2))
  render()
})
depthRange.addEventListener('input', () => {
  const v = +depthRange.value
  isExploded = v >= 200
  displaySliderPercent(depthRange, depthVal)
  card.style.setProperty('--depth-scale', (v / 100).toFixed(2))
  document.getElementById('btn-explode').textContent = isExploded
    ? COPY[lang].explodeOn
    : COPY[lang].explodeOff
})
foilRange.addEventListener('input', () => {
  const v = +foilRange.value
  displaySliderPercent(foilRange, foilVal)
  card.style.setProperty('--foil-boost', (v / 100).toFixed(2))
})
callsignInput.addEventListener('input', () => {
  if (minted || callsignInput.disabled) return
  for (const node of card.querySelectorAll('.pass-name')) {
    node.textContent = displayName()
  }
  document.getElementById('btn-mint').disabled = !privateVisit || !callsign()
})
async function requestClaim(action, name) {
  const response = await fetch('/_soda/sponsor/claim', {
    method: 'POST',
    credentials: 'same-origin',
    signal: AbortSignal.timeout(15000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, visitId, claimCode: fragment ?? undefined, callsign: name }),
  })
  if (!response.ok) {
    if (response.status === 404) {
      visibleTiers = ['soda']
      activeTier = 'soda'
      return 'unavailable'
    }
    if (response.status === 400 && action === 'sign') return 'invalid-name'
    throw Error('Claim unavailable')
  }
  const card = await response.json()
  if (card.status === 'eligible' && action === 'lookup') {
    applyDesigns(card, true)
    minted = null
    return 'eligible'
  }
  if (
    card.status !== 'signed' ||
    typeof card.callsign !== 'string' ||
    typeof card.date !== 'string' ||
    !issuedCardPattern.test(card.cardNumber)
  )
    throw Error('Invalid card receipt')
  applyDesigns(card, action === 'lookup')
  minted = { callsign: card.callsign, serial: card.cardNumber, date: card.date }
  return 'signed'
}

async function loadClaim() {
  if (!privateVisit) return
  // Only the entry identifier survives refresh. The URL credential stays
  // in this document, never in a query, browser storage or an offline file.
  history.replaceState({ sodaClaimVisit: visitId }, '', location.pathname + location.search)
  claimPhase = 'checking'
  render()
  try {
    claimPhase = fragment === '' ? 'unavailable' : await requestClaim('lookup')
  } catch {
    claimPhase = 'lookup-retry'
  }
  render()
}

async function saveInscription() {
  if (claimPhase === 'lookup-retry') return loadClaim()
  if (!privateVisit || minted || !callsign() || !['eligible', 'retry', 'invalid-name'].includes(claimPhase)) return
  const name = callsign()
  claimPhase = 'signing'
  render()
  try {
    claimPhase = await requestClaim('sign', name)
  } catch {
    claimPhase = 'retry'
  }
  render()
  if (claimPhase === 'signed') revealSignature()
}
document.getElementById('btn-mint').addEventListener('click', saveInscription)
// Only an explicit press on the sign button commits a permanent name.
// A second link opened in this tab can differ only by fragment.
if (online) {
  window.addEventListener('hashchange', () => {
    if (new URLSearchParams(location.hash.slice(1)).has('claim')) location.reload()
  })
}

async function sealedPassSource() {
  let runtime = runtimeScript.textContent
  if (runtimeScript.src) {
    const response = await fetch(runtimeScript.src, { credentials: 'omit' })
    if (!response.ok) throw new Error('Unable to load the keepsake card')
    runtime = await response.text()
  }
  const sealLine = /^const SEALED_RECORD = [^\n]+$/mu
  if (!sealLine.test(runtime)) throw new Error('Missing keepsake export information')
  const seal = JSON.stringify({
    callsign: callsign(),
    kind: freeFizz ? 'fizz' : shopCopy ? 'shop' : 'issued',
    designs: visibleTiers,
    serial: freeFizz ? null : minted?.serial ?? null,
    date: minted?.date ?? '',
    tier: activeTier,
    language: lang,
  }).replaceAll('<', '\\u003c')
  const page = passTemplate.cloneNode(true)
  page.querySelector('[data-screen-font]')?.remove()
  const inlineRuntime = page.querySelector('#supporter-pass-runtime')
  inlineRuntime.removeAttribute('src')
  inlineRuntime.textContent = runtime.replace(sealLine, () => 'const SEALED_RECORD = ' + seal + ';')
  return '<!DOCTYPE html>\n' + page.outerHTML
}

const saveSealedButton = document.getElementById('btn-save-sealed')
const downloadError = document.getElementById('pass-download-error')
saveSealedButton.addEventListener('click', async () => {
  if (!canSave()) return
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

function drawFront(ctx, W, H, cs) {
  const zh = lang === 'zh'
  ctx.clearRect(0, 0, W, H)
  if (activeTier === 'paper') {
    ctx.fillStyle = '#f7f7fa'
    ctx.fillRect(0, 0, W, H)
  } else if (activeTier === 'soda') {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#241d4d')
    g.addColorStop(0.5, '#5849a8')
    g.addColorStop(1, '#1a1638')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#0b0a11')
    g.addColorStop(0.52, '#171622')
    g.addColorStop(1, '#100e1a')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  ctx.strokeStyle =
    activeTier === 'paper'
      ? 'rgba(23,22,34,.055)'
      : activeTier === 'obsidian'
        ? 'rgba(229,199,123,.075)'
        : 'rgba(223,241,247,.085)'
  ctx.lineWidth = 2
  for (let x = 0; x < W; x += 54) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y < H; y += 54) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }
  ctx.strokeStyle =
    activeTier === 'paper' ? '#171622' : activeTier === 'obsidian' ? '#e5c77b' : '#dff1f7'
  ctx.lineWidth = 10
  ctx.strokeRect(22, 22, W - 44, H - 44)
  if (activeTier === 'obsidian') {
    ctx.strokeStyle = 'rgba(229,199,123,.42)'
    ctx.lineWidth = 3
    ctx.strokeRect(48, 48, W - 96, H - 96)
    for (let i = 0; i < 36; i++) {
      const a = (i * 10 * Math.PI) / 180,
        r1 = i % 3 === 0 ? 110 : 140,
        r2 = i % 3 === 0 ? 310 : 255
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(229,199,123,.32)' : 'rgba(229,199,123,.14)'
      ctx.lineWidth = i % 3 === 0 ? 3 : 2
      ctx.beginPath()
      ctx.moveTo(W / 2 + Math.cos(a) * r1, 560 + Math.sin(a) * r1)
      ctx.lineTo(W / 2 + Math.cos(a) * r2, 560 + Math.sin(a) * r2)
      ctx.stroke()
    }
  } else if (activeTier === 'soda') {
    ctx.strokeStyle = 'rgba(223,241,247,.28)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(W / 2, 540, 250, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([12, 10])
    ctx.beginPath()
    ctx.arc(W / 2, 540, 185, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
  }
  const fg = activeTier === 'paper' ? '#171622' : '#f7f7fa',
    ac = activeTier === 'paper' ? '#5849a8' : activeTier === 'obsidian' ? '#f3d98b' : '#dff1f7',
    mu = activeTier === 'paper' ? '#64607a' : 'rgba(247,247,250,.72)'
  ctx.fillStyle = fg
  ctx.font = 'bold 34px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(zh ? '汽水终端 · SODA TERMINAL' : 'SODA TERMINAL', 82, 126)
  ctx.fillStyle = ac
  ctx.font = 'bold 26px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(COPY[lang].tierLabels[activeTier], 82, 168)
  if (logoImg.complete && logoImg.naturalWidth > 0) {
    if (activeTier === 'paper') ctx.drawImage(logoImg, 82, 230, 120, 120)
    else {
      ctx.save()
      ctx.shadowColor = 'rgba(10,8,24,.45)'
      ctx.shadowBlur = 24
      ctx.shadowOffsetY = 14
      ctx.drawImage(logoImg, W / 2 - 110, 430, 220, 220)
      ctx.restore()
    }
  }
  ctx.textAlign = activeTier === 'paper' ? 'left' : 'center'
  ctx.fillStyle = activeTier === 'obsidian' ? '#f3d98b' : fg
  ctx.font = zh
    ? 'bold 88px "Microsoft YaHei UI",sans-serif'
    : 'bold 104px Bahnschrift,Segoe UI,sans-serif'
  ctx.fillText(
    COPY[lang].styles[activeTier].greeting,
    activeTier === 'paper' ? 82 : W / 2,
    activeTier === 'paper' ? 490 : 785,
    W - 164,
  )
  ctx.textAlign = 'left'
  const bx = 110,
    bw = W - 220,
    st = bw / SIGNAL_PEAKS.length,
    by = activeTier === 'paper' ? 760 : 1030
  SIGNAL_PEAKS.forEach((p, i) => {
    const bh = (p / 100) * 120
    ctx.fillStyle =
      i >= 7 && i <= 16
        ? ac
        : activeTier === 'paper'
          ? 'rgba(88,73,168,.18)'
          : 'rgba(255,255,255,.22)'
    ctx.fillRect(bx + i * st, by - bh, st * 0.56, bh)
  })
  ctx.strokeStyle = mu
  ctx.setLineDash([12, 10])
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(82, 1245)
  ctx.lineTo(W - 82, 1245)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = mu
  ctx.font = '24px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(zh ? '赠予' : 'FOR', 82, 1315)
  ctx.fillStyle = fg
  ctx.font = 'bold 58px "Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif'
  ctx.fillText(cs, 82, 1388, W * 0.55)
  ctx.textAlign = 'right'
  ctx.fillStyle = mu
  ctx.font = '24px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(stampLabel(), W - 82, 1315)
  ctx.fillStyle = ac
  ctx.font = 'bold 34px "Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif'
  ctx.fillText(serialCode(), W - 82, 1384)
  ctx.textAlign = 'left'
  ctx.fillStyle = mu
  ctx.font = '22px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(
    zh ? '汽水终端维护组 · sodaterminal.com' : 'THE SODA TERMINAL TEAM · sodaterminal.com',
    82,
    1485,
  )
}

function drawBack(ctx, W, H, cs) {
  const zh = lang === 'zh'
  ctx.clearRect(0, 0, W, H)
  if (activeTier === 'paper') {
    ctx.fillStyle = '#f7f7fa'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#171622'
    ctx.fillRect(0, 145, W, 105)
  } else if (activeTier === 'soda') {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#241d4d')
    g.addColorStop(0.5, '#5849a8')
    g.addColorStop(1, '#1a1638')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#0b0a11')
    g.addColorStop(0.52, '#171622')
    g.addColorStop(1, '#100e1a')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  const fg = activeTier === 'paper' ? '#171622' : '#f7f7fa',
    ac = activeTier === 'paper' ? '#5849a8' : activeTier === 'obsidian' ? '#f3d98b' : '#dff1f7',
    mu = activeTier === 'paper' ? '#64607a' : 'rgba(247,247,250,.72)'
  ctx.strokeStyle =
    activeTier === 'paper' ? '#171622' : activeTier === 'obsidian' ? '#e5c77b' : '#dff1f7'
  ctx.lineWidth = 10
  ctx.strokeRect(22, 22, W - 44, H - 44)
  if (activeTier === 'obsidian') {
    ctx.strokeStyle = 'rgba(229,199,123,.42)'
    ctx.lineWidth = 3
    ctx.strokeRect(48, 48, W - 96, H - 96)
  }
  const cx = W / 2,
    cy = 650
  for (let r = 130; r <= 315; r += 14) {
    ctx.strokeStyle =
      activeTier === 'paper'
        ? 'rgba(23,22,34,.12)'
        : activeTier === 'obsidian'
          ? 'rgba(243,217,139,.22)'
          : 'rgba(223,241,247,.22)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  const dg = ctx.createLinearGradient(cx - 315, cy - 315, cx + 315, cy + 315)
  if (activeTier === 'soda') {
    dg.addColorStop(0, 'rgba(104,234,255,.35)')
    dg.addColorStop(0.5, 'rgba(255,168,224,.28)')
    dg.addColorStop(1, 'rgba(148,255,224,.35)')
  } else if (activeTier === 'obsidian') {
    dg.addColorStop(0, 'rgba(248,223,148,.34)')
    dg.addColorStop(0.5, 'rgba(146,128,245,.22)')
    dg.addColorStop(1, 'rgba(248,223,148,.34)')
  } else {
    dg.addColorStop(0, 'rgba(88,73,168,.12)')
    dg.addColorStop(1, 'rgba(223,241,247,.24)')
  }
  ctx.fillStyle = dg
  ctx.beginPath()
  ctx.arc(cx, cy, 315, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle =
    activeTier === 'paper' ? '#f7f7fa' : activeTier === 'obsidian' ? '#0e0c18' : '#1b163d'
  ctx.beginPath()
  ctx.arc(cx, cy, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = ac
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(cx, cy, 120, 0, Math.PI * 2)
  ctx.stroke()
  if (logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.drawImage(logoImg, cx - 76, cy - 76, 152, 152)
  }
  ctx.fillStyle = ac
  ctx.font = 'bold 28px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(
    activeTier === 'paper'
      ? zh
        ? '汽水终端的回信'
        : 'A NOTE FROM SODA'
      : activeTier === 'soda'
        ? zh
          ? '来自汽水终端'
          : 'FROM SODA TERMINAL'
        : zh
          ? '来自汽水终端'
          : 'FROM SODA TERMINAL',
    82,
    108,
  )
  ctx.textAlign = 'center'
  ctx.fillStyle = ac
  ctx.font = 'bold 30px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(freeFizz ? fizzMessage() : zh ? '谢谢你的支持' : 'THANK YOU FOR YOUR SUPPORT', cx, 1085)
  ctx.fillStyle = mu
  ctx.font = '25px "Microsoft YaHei UI",Segoe UI,sans-serif'
  // The six short notes fit in two or three sentences. Keep punctuation on its line.
  const note = COPY[lang].styles[activeTier].note
  const lines = note.match(/[^。！？.!?]+[。！？.!?]*/gu) ?? [note]
  for (const [index, line] of lines.entries())
    ctx.fillText(line.trim(), cx, 1148 + 33 * index, W - 164)
  ctx.textAlign = 'left'
  ctx.fillStyle = mu
  ctx.font = '24px "Microsoft YaHei UI",Consolas,sans-serif'
  ctx.fillText(zh ? '赠予' : 'FOR', 82, 1315)
  ctx.fillStyle = activeTier === 'obsidian' ? '#f3d98b' : fg
  ctx.font = 'bold 54px "Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif'
  ctx.fillText(cs, 82, 1385, W - 164)
  ctx.fillStyle = mu
  ctx.font = '22px "Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif'
  ctx.fillText('sodaterminal.com', 82, 1485)
}

document.getElementById('btn-export').addEventListener('click', () => {
  if (!canSave()) return
  const cs = displayName(),
    cv = document.getElementById('export-canvas')
  drawFront(cv.getContext('2d'), cv.width, cv.height, cs)
  const a = document.createElement('a')
  a.download = 'Soda-Terminal-' + activeTier.toUpperCase() + '-' + cs + '.png'
  a.href = cv.toDataURL('image/png')
  a.click()
})

document.getElementById('btn-export-dual').addEventListener('click', () => {
  if (!canSave()) return
  const cs = displayName(),
    dcv = document.getElementById('dual-canvas'),
    dctx = dcv.getContext('2d')
  const fcv = document.getElementById('export-canvas')
  dctx.fillStyle = activeTier === 'paper' ? '#eff0f5' : '#100f18'
  dctx.fillRect(0, 0, dcv.width, dcv.height)
  drawFront(fcv.getContext('2d'), fcv.width, fcv.height, cs)
  dctx.drawImage(fcv, 64, 48)
  drawBack(fcv.getContext('2d'), fcv.width, fcv.height, cs)
  dctx.drawImage(fcv, 1172, 48)
  const a = document.createElement('a')
  a.download = 'Soda-Terminal-' + activeTier.toUpperCase() + '-DUAL-' + cs + '.png'
  a.href = dcv.toDataURL('image/png')
  a.click()
})

let orbitFrame
function orbit(ts) {
  if (!canOrbit()) {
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
function canOrbit() {
  return (
    !reducedMotion.matches &&
    !document.hidden &&
    inView &&
    !isPointer &&
    !card.classList.contains('is-flipping')
  )
}
function updateOrbit() {
  if (orbitFrame !== undefined) cancelAnimationFrame(orbitFrame)
  orbitFrame = undefined
  if (canOrbit()) orbitFrame = requestAnimationFrame(orbit)
  else if (!isPointer) tilt(0.5, 0.5, 0.25)
}
reducedMotion.addEventListener('change', releasePointer)
function syncVisibility() {
  card.classList.toggle('is-offstage', !inView || document.hidden)
  releasePointer()
}
document.addEventListener('visibilitychange', syncVisibility)
if ('IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    const visible = entries[entries.length - 1].isIntersecting
    if (inView === visible) return
    inView = visible
    syncVisibility()
  }).observe(cardStage)
}
if (!privateVisit) render()
else void loadClaim()
syncVisibility()
