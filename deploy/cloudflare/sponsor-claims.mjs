import { shopProducts } from './sponsor-products.mjs'

const idPattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/u
const refPattern = /^[\da-zA-Z][\da-zA-Z._:-]{0,127}$/u
const tokenPattern = /^v1\.([\da-f-]{36})\.([1-9]\d{0,8})\.([\da-f]{64})$/u
const encoder = new TextEncoder()
const orderFields = `
  SELECT orders.id, orders.channel, orders.merchant, orders.amount_minor, orders.currency,
    orders.state, orders.receipt_ref, orders.confirmed_at,
    shop.product_id, cards.serial, cards.claim_revision, cards.callsign, cards.signed_at
  FROM sponsor_orders orders LEFT JOIN sponsor_cards cards ON cards.order_id = orders.id
  LEFT JOIN sponsor_shop_access shop ON shop.order_id = orders.id
`
const orderById = orderFields + ' WHERE orders.id = ?'
const orderByReceipt =
  orderFields + ' WHERE orders.channel = ? AND orders.merchant = ? AND orders.receipt_ref = ?'

function reply(status, body) {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
  })
}

const failure = (status, error) => reply(status, { error })

// Workers and Node both have native comparisons. SHA-256 keeps the two buffers the same size.
async function same(left, right) {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(left)),
    crypto.subtle.digest('SHA-256', encoder.encode(right)),
  ])
  if (typeof crypto.subtle.timingSafeEqual === 'function')
    return crypto.subtle.timingSafeEqual(a, b)
  return globalThis.process.getBuiltinModule('node:crypto').timingSafeEqual(a, b)
}

async function signedValue(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
  return message + '.' + Array.from(mac, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

const claimToken = (secret, id, revision) => signedValue(secret, `v1.${id}.${revision}`)

// Refresh only this history entry. The URL credential never goes into browser
// storage. A short-lived cookie carries a separate, revision-bound proof.
const resumeSeconds = 30 * 60
const cookieName = (visit) => 'soda-claim-' + visit

async function resumeCookie(secret, visit, id, revision) {
  const expires = Math.floor(Date.now() / 1000) + resumeSeconds
  const proof = await signedValue(secret, `r1.${visit}.${id}.${revision}.${expires}`)
  return `${cookieName(visit)}=${proof}; Path=/_soda/sponsor/claim; Max-Age=${resumeSeconds}; Secure; HttpOnly; SameSite=Strict`
}

async function resolveClaim(request, secret, input) {
  if (input.claimCode !== undefined) {
    const match = typeof input.claimCode === 'string' && tokenPattern.exec(input.claimCode)
    if (!match || !idPattern.test(match[1])) return null
    const [, id, version] = match
    if (!(await same(input.claimCode, await claimToken(secret, id, version)))) return null
    return { orderId: id, revision: Number(version) }
  }
  const visit = input.visitId
  if (typeof visit !== 'string' || !idPattern.test(visit)) return null
  const prefix = cookieName(visit) + '='
  const proof = request.headers
    .get('cookie')
    ?.split(/;\s*/u)
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length)
  if (!proof) return null
  const [kind, entry, id, version, expires] = proof.split('.')
  if (
    kind !== 'r1' ||
    entry !== visit ||
    !idPattern.test(id) ||
    !/^[1-9]\d{0,8}$/u.test(version) ||
    !/^\d{10}$/u.test(expires) ||
    Number(expires) * 1000 <= Date.now()
  )
    return null
  if (!(await same(proof, await signedValue(secret, `r1.${visit}.${id}.${version}.${expires}`))))
    return null
  return { orderId: id, revision: Number(version) }
}

async function readInput(request) {
  if (
    request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !==
    'application/json'
  )
    return null
  if (!request.body) return null
  const reader = request.body.getReader()
  const buffer = new Uint8Array(4096)
  let offset = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (offset + value.byteLength > buffer.byteLength) {
      await reader.cancel()
      return null
    }
    buffer.set(value, offset)
    offset += value.byteLength
  }
  try {
    const value = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, offset)),
    )
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch {
    return null
  }
}

function ref(value) {
  return typeof value === 'string' && refPattern.test(value)
}

function checkedCallsign(value) {
  if (typeof value !== 'string') return null
  const name = value.normalize('NFC').trim()
  return name && Array.from(name).length <= 24 && !/[\p{Cc}\p{Cf}<>]/u.test(name) ? name : null
}

function cardNumber(serial) {
  return 'ST-' + String(serial).padStart(6, '0')
}

function cardAccess(row) {
  // Unmapped, already confirmed orders retain the designs previously granted.
  if (!row.product_id) return {}
  if (!Object.hasOwn(shopProducts, row.product_id)) throw Error('Unknown shop item')
  return { designs: shopProducts[row.product_id] }
}

function shopEntry(db, input, id) {
  if (input.channel !== 'patreon') return []
  return [
    db
      .prepare(
        `
    INSERT INTO sponsor_shop_access (order_id, product_id)
    SELECT id, ? FROM sponsor_orders
    WHERE id = ? AND channel = 'patreon' AND merchant = ? AND currency = ?
      AND amount_minor = ? AND state = ?
    ON CONFLICT(order_id) DO NOTHING
  `,
      )
      .bind(
        input.productId,
        id,
        input.merchant,
        input.currency,
        input.amountMinor,
        input.action === 'settle' ? 'confirmed' : 'pending',
      ),
  ]
}

function validPayment({ channel, merchant, currency, amountMinor, productId }) {
  return (
    ['alipay', 'wechat', 'patreon'].includes(channel) &&
    (channel === 'patreon'
      ? typeof productId === 'string' && Object.hasOwn(shopProducts, productId)
      : productId == null) &&
    ref(merchant) &&
    typeof currency === 'string' &&
    /^[A-Z]{3}$/u.test(currency) &&
    (channel === 'patreon' || currency === 'CNY') &&
    Number.isSafeInteger(amountMinor) &&
    amountMinor > 0
  )
}

async function issueReceipt(key, row) {
  if (row?.state !== 'confirmed' || !row.serial) return failure(409, 'order-conflict')
  return reply(200, {
    orderId: row.id,
    ...(row.product_id ? { productId: row.product_id } : {}),
    ...cardAccess(row),
    state: row.state,
    cardNumber: cardNumber(row.serial),
    revision: row.claim_revision,
    claimCode: await claimToken(key, row.id, row.claim_revision),
  })
}

// Static QR and Shop receipts may arrive without a pre-created site order.
// Only a verified operator can settle one. A retry uses the original order,
// including after manual confirmation, and cannot revive a refunded card.
async function settleReceipt(db, key, input, now) {
  const { channel, merchant, currency, amountMinor, receiptRef } = input
  if (
    !validPayment(input) ||
    !ref(receiptRef) ||
    input.paymentState !== 'paid' ||
    input.orderId !== undefined
  )
    return failure(400, 'invalid-receipt')
  const id = crypto.randomUUID()
  const results = await db.batch([
    db
      .prepare(
        `
      INSERT INTO sponsor_orders (id, channel, merchant, currency, amount_minor,
        receipt_ref, state, created_at, confirmed_at)
      VALUES (?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)
      ON CONFLICT(channel, merchant, receipt_ref) DO NOTHING
    `,
      )
      .bind(id, channel, merchant, currency, amountMinor, receiptRef, now, now),
    ...shopEntry(db, input, id),
    db
      .prepare(
        `
      INSERT INTO sponsor_cards (order_id)
      SELECT id FROM sponsor_orders WHERE id = ? AND state = 'confirmed'
    `,
      )
      .bind(id),
    db.prepare(orderByReceipt).bind(channel, merchant, receiptRef),
  ])
  const row = results.at(-1).results[0]
  if (
    row?.amount_minor !== amountMinor ||
    row.currency !== currency ||
    row.product_id !== (input.productId ?? null)
  )
    return failure(409, 'order-conflict')
  return issueReceipt(key, row)
}

/** Orders are confirmed by an authenticated operator using a settled provider receipt. */
async function operate(db, key, input, now) {
  const { action, orderId, channel, merchant, currency, amountMinor, receiptRef, revision } = input
  if (action === 'settle') return settleReceipt(db, key, input, now)
  if (typeof orderId !== 'string' || !idPattern.test(orderId)) return failure(400, 'invalid-order')
  const statement = () => db.prepare(orderById).bind(orderId)
  if (action === 'create') {
    if (!validPayment(input)) return failure(400, 'invalid-order')
    const results = await db.batch([
      db
        .prepare(
          `
      INSERT INTO sponsor_orders (id, channel, merchant, amount_minor, currency, created_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
    `,
        )
        .bind(orderId, channel, merchant, amountMinor, currency, now),
      ...shopEntry(db, input, orderId),
      statement(),
    ])
    const row = results.at(-1).results[0]
    if (
      row.product_id !== (input.productId ?? null) ||
      row.channel !== channel ||
      row.merchant !== merchant ||
      row.currency !== currency ||
      row.amount_minor !== amountMinor
    )
      return failure(409, 'order-conflict')
    return reply(200, { orderId, state: row.state })
  }

  const original = await statement().first()
  if (!original) return failure(404, 'unknown-order')
  if (
    !['confirm', 'refund', 'reissue'].includes(action) ||
    (action !== 'reissue' &&
      (!ref(receiptRef) ||
        (action === 'confirm' && original.channel === 'patreon' && !original.product_id) ||
        original.product_id !== (input.productId ?? null) ||
        original.amount_minor !== amountMinor ||
        original.currency !== currency ||
        original.channel !== channel ||
        original.merchant !== merchant))
  )
    return failure(400, 'invalid-receipt')

  if (action === 'confirm') {
    // A unique provider receipt and the card serial commit in the same transaction.
    const [, , lookup] = await db.batch([
      db
        .prepare(
          `
        UPDATE sponsor_orders SET state = 'confirmed', confirmed_at = ?, receipt_ref = ?
        WHERE id = ? AND state = 'pending'
      `,
        )
        .bind(now, receiptRef, orderId),
      db
        .prepare(
          `
        INSERT INTO sponsor_cards (order_id)
        SELECT id FROM sponsor_orders WHERE id = ? AND state = 'confirmed' AND receipt_ref = ?
          AND NOT EXISTS (SELECT 1 FROM sponsor_cards WHERE order_id = sponsor_orders.id)
      `,
        )
        .bind(orderId, receiptRef),
      statement(),
    ])
    const row = lookup.results[0]
    if (row.state !== 'confirmed' || row.receipt_ref !== receiptRef)
      return failure(409, 'order-conflict')
    return issueReceipt(key, row)
  }

  if (action === 'refund') {
    if (original.receipt_ref !== receiptRef || original.state === 'pending')
      return failure(409, 'order-conflict')
    await db
      .prepare(
        `
      UPDATE sponsor_orders SET state = 'refunded', refunded_at = ?
      WHERE id = ? AND state = 'confirmed' AND receipt_ref = ?
    `,
      )
      .bind(now, orderId, receiptRef)
      .run()
    return reply(200, { orderId, state: 'refunded' })
  }

  if (!Number.isSafeInteger(revision) || revision < 1 || revision >= 999_999_999)
    return failure(400, 'invalid-revision')
  const [, lookup] = await db.batch([
    db
      .prepare(
        `
      UPDATE sponsor_cards SET claim_revision = claim_revision + 1
      WHERE order_id = ? AND claim_revision = ?
        AND EXISTS (SELECT 1 FROM sponsor_orders WHERE id = ? AND state = 'confirmed')
    `,
      )
      .bind(orderId, revision, orderId),
    statement(),
  ])
  const row = lookup.results[0]
  if (row.state !== 'confirmed' || row.claim_revision !== revision + 1)
    return failure(409, 'order-conflict')
  return issueReceipt(key, row)
}

async function claim(db, key, input, now, request) {
  const grant = await resolveClaim(request, key, input)
  if (!grant) return failure(404, 'claim-unavailable')
  const { orderId, revision } = grant
  const statement = () => db.prepare(orderById).bind(orderId)
  if (input.action === 'lookup') {
    const row = await statement().first()
    if (row?.state !== 'confirmed' || row.claim_revision !== revision)
      return failure(404, 'claim-unavailable')
    const response = reply(
      200,
      row.callsign
        ? {
            status: 'signed',
            ...cardAccess(row),
            cardNumber: cardNumber(row.serial),
            callsign: row.callsign,
            date: row.signed_at,
          }
        : { status: 'eligible', ...cardAccess(row) },
    )
    if (input.claimCode && typeof input.visitId === 'string' && idPattern.test(input.visitId)) {
      response.headers.set('set-cookie', await resumeCookie(key, input.visitId, orderId, revision))
    }
    return response
  }
  const name = checkedCallsign(input.callsign)
  if (input.action !== 'sign' || !name) return failure(400, 'invalid-callsign')
  const [, lookup] = await db.batch([
    db
      .prepare(
        `
      UPDATE sponsor_cards SET callsign = ?, signed_at = ?
      WHERE order_id = ? AND claim_revision = ? AND callsign IS NULL
        AND EXISTS (SELECT 1 FROM sponsor_orders WHERE id = ? AND state = 'confirmed')
    `,
      )
      .bind(name, now, orderId, revision, orderId),
    statement(),
  ])
  const row = lookup.results[0]
  if (row?.state !== 'confirmed' || row.claim_revision !== revision)
    return failure(404, 'claim-unavailable')
  return reply(200, {
    status: 'signed',
    ...cardAccess(row),
    cardNumber: cardNumber(row.serial),
    callsign: row.callsign,
    date: row.signed_at,
  })
}

export async function sponsorClaims(request, env) {
  const key = env.SODA_SPONSOR_CLAIM_KEY
  const operator = env.SODA_SPONSOR_OPERATOR_KEY
  if (
    env.SODA_SPONSOR_CLAIMS !== 'enabled' ||
    !env.SODA_SPONSOR_DB ||
    typeof key !== 'string' ||
    key.length < 32
  )
    return failure(404, 'claim-unavailable')
  if (request.method !== 'POST') return failure(405, 'method-not-allowed')
  const { pathname, origin } = new URL(request.url)
  const requestOrigin = request.headers.get('origin')
  if (requestOrigin && requestOrigin !== origin) return failure(403, 'origin-forbidden')
  const operations = pathname === '/_soda/sponsor/operations'
  try {
    if (operations) {
      if (typeof operator !== 'string' || operator.length < 32)
        return failure(401, 'operator-required')
      const [reused, authorized] = await Promise.all([
        same(key, operator),
        same(request.headers.get('authorization') ?? '', 'Bearer ' + operator),
      ])
      if (reused || !authorized) return failure(401, 'operator-required')
    }
    const input = await readInput(request)
    if (!input) return failure(400, 'invalid-input')
    const now = new Date().toISOString()
    if (operations) return await operate(env.SODA_SPONSOR_DB, key, input, now)
    return await claim(env.SODA_SPONSOR_DB, key, input, now, request)
  } catch (error) {
    if (operations && /UNIQUE constraint failed/u.test(String(error)))
      return failure(409, 'receipt-in-use')
    return failure(503, 'claim-temporarily-unavailable')
  }
}
