import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { identify, service, Denied } from './service.mjs'
import { dynamo } from './dynamo.mjs'
const { AUTH_HOST, CLIENT, ISSUER, TABLE } = process.env
import { directory, verifiedEmail } from './members.mjs'
const db = dynamo(TABLE),
  app = service(db),
  members = directory(db)
const { COMMUNITY_CLIENT, COMMUNITY_HOST, COMMUNITY_ISSUER } = process.env
const enabled = !!(COMMUNITY_CLIENT && COMMUNITY_HOST && COMMUNITY_ISSUER)
const extra = enabled
  ? '<meta name="kw-community" content="' +
    COMMUNITY_CLIENT +
    '"><meta name="kw-community-host" content="' +
    COMMUNITY_HOST +
    '">'
  : ''

const html = readFileSync('app.html', 'utf8').replace(
  '<head>',
  () =>
    '<head><meta name="kw-client" content="' +
    CLIENT +
    '"><meta name="kw-host" content="' +
    AUTH_HOST +
    '">' +
    extra,
)
const hashes = Array.from(
  html.matchAll(/<script[^>]*type="module"[^>]*>([\s\S]*?)<\/script>/g),
  (m) =>
    "'sha256-" +
    createHash('sha256')
      .update(m[1].replaceAll('\r\n', '\n'))
      .digest('base64') +
    "'",
)
function response(statusCode, body, page = false) {
  return {
    statusCode,
    headers: {
      'content-type': page ? 'text/html; charset=utf-8' : 'application/json',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
      'content-security-policy':
        "default-src 'none'; script-src " +
        hashes.join(' ') +
        "; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self' " +
        AUTH_HOST +
        (enabled ? ' ' + COMMUNITY_HOST : '') +
        "; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    },
    body: page ? body : JSON.stringify(body),
  }
}
export async function handler(event) {
  try {
    if (event.routeKey === 'GET /') return response(200, html, true)
    const claims = event.requestContext?.authorizer?.jwt?.claims
    const publicRoute = [
      'GET /community/state',
      'POST /community/commands',
    ].includes(event.routeKey)
    const scopes = claims?.scope?.split(' ') ?? []
    if (
      !claims ||
      !claims.sub ||
      typeof claims.sub !== 'string' ||
      claims.token_use !== 'access' ||
      (publicRoute && (!enabled || !scopes.includes('email'))) ||
      claims.client_id !== (publicRoute ? COMMUNITY_CLIENT : CLIENT) ||
      claims.iss !== (publicRoute ? COMMUNITY_ISSUER : ISSUER) ||
      !scopes.includes('openid') ||
      !(Number(claims.exp) > Date.now() / 1000)
    )
      return response(401, { error: 'Please sign in again.' })
    const user = publicRoute
      ? await members.resolve(claims.sub)
      : identify(claims.sub, claims.username)
    if (['GET /state', 'GET /community/state'].includes(event.routeKey)) {
      if (user.access) return response(200, user)
      if (event.queryStringParameters?.members === '1')
        return response(200, await members.list(user))
      return response(200, await app.read(user))
    }
    if (
      !['POST /commands', 'POST /community/commands'].includes(event.routeKey)
    )
      return response(404, { error: 'Unknown route.' })
    if (
      event.isBase64Encoded ||
      !event.body ||
      event.body.length > 1500 ||
      !event.headers?.['content-type']?.startsWith('application/json')
    )
      return response(400, { error: 'Invalid command.' })
    const payload = JSON.parse(event.body)
    if (publicRoute && payload?.action === 'apply') {
      const email = await verifiedEmail(
        COMMUNITY_HOST,
        event.headers.authorization,
        claims.sub,
      )
      return response(200, await members.apply(claims.sub, payload, email))
    }
    if (user.access)
      return response(403, { error: 'Your role needs approval.' })
    if (['approve', 'deny', 'revoke'].includes(payload?.action))
      return response(200, await members.decide(user, payload))
    return response(200, await app.send(user, payload))
  } catch (e) {
    if (e instanceof Denied) return response(e.status, { error: e.message })
    if (e instanceof SyntaxError)
      return response(400, { error: 'Invalid JSON.' })
    console.error('Request failed', e.name, event.requestContext?.requestId)
    return response(503, {
      error: 'Could not verify this update. Please retry.',
    })
  }
}
