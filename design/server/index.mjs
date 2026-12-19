import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { identify, service, Denied } from './service.mjs'
import { dynamo } from './dynamo.mjs'
const { AUTH_HOST, CLIENT, ISSUER, TABLE } = process.env
const app = service(dynamo(TABLE))
const html = readFileSync('app.html', 'utf8').replace(
  '<head>',
  () =>
    '<head><meta name="kw-client" content="' +
    CLIENT +
    '"><meta name="kw-host" content="' +
    AUTH_HOST +
    '">',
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
        "; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    },
    body: page ? body : JSON.stringify(body),
  }
}
export async function handler(event) {
  try {
    if (event.routeKey === 'GET /') return response(200, html, true)
    const claims = event.requestContext?.authorizer?.jwt?.claims
    if (
      !claims ||
      claims.token_use !== 'access' ||
      claims.client_id !== CLIENT ||
      claims.iss !== ISSUER ||
      !claims.scope?.split(' ').includes('openid') ||
      Number(claims.exp) <= Date.now() / 1000
    )
      return response(401, { error: 'Please sign in again.' })
    const user = identify(claims.sub, claims.username)
    if (event.routeKey === 'GET /state')
      return response(200, await app.read(user))
    if (event.routeKey !== 'POST /commands')
      return response(404, { error: 'Unknown route.' })
    if (
      event.isBase64Encoded ||
      !event.body ||
      event.body.length > 1500 ||
      !event.headers?.['content-type']?.startsWith('application/json')
    )
      return response(400, { error: 'Invalid command.' })
    return response(200, await app.send(user, JSON.parse(event.body)))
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
