import { useState, useEffect, useRef, type ComponentType } from 'react'
import { Entry, RequestAccess, Members, type Access } from './Accounts'
import { Welcome } from './Guided'
import { Mark } from './Art'
import { LogIn, RefreshCcw, ShieldCheck } from 'lucide-react'
import type { State, Role, Action } from './model'

const meta = (k: string) =>
  document.querySelector<HTMLMetaElement>('meta[name="kw-' + k + '"]')
    ?.content || ''
const client = meta('client'),
  auth = meta('host')
const community = meta('community'),
  joinHost = meta('community-host')
const isMember = () =>
  !!community && sessionStorage.getItem('kw.pool') === 'community'
export const connected = !!client
type Snapshot = {
  me: { name: string; role: Role; sessionKey?: string }
  driver: string
  mine: boolean
  v: number
  round: number
  state: State
}
export type Session = Snapshot & {
  busy: boolean
  blocked: boolean
  submit: (action: Action | 'again', n: number, key: string) => void
  logout: () => void
  members?: () => void
}
const redirect = location.origin + '/'
const b64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)))
const params = (args: Record<string, string>) => new URLSearchParams(args)
async function login(member = false, create = false) {
  const state = random(),
    verifier = random()
  sessionStorage.setItem(
    'kw.oauth',
    JSON.stringify({ state, verifier, member }),
  )
  const code_challenge = b64(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)),
    ),
  )
  location.assign(
    (member ? joinHost : auth) +
      (member && create ? '/signup?' : '/oauth2/authorize?') +
      params({
        response_type: 'code',
        client_id: member ? community : client,
        redirect_uri: redirect,
        scope: member ? 'openid email' : 'openid',
        state,
        code_challenge_method: 'S256',
        code_challenge,
      }),
  )
}
function logout() {
  sessionStorage.removeItem('kw.access')
  location.replace(
    (isMember() ? joinHost : auth) +
      '/logout?' +
      params({
        client_id: isMember() ? community : client,
        logout_uri: redirect,
      }),
  )
}
async function authorize() {
  const url = new URL(location.href)
  const code = url.searchParams.get('code')
  if (url.searchParams.has('error') || code) {
    history.replaceState(null, '', '/')
    const saved = JSON.parse(sessionStorage.getItem('kw.oauth') || 'null')
    sessionStorage.removeItem('kw.oauth')
    if (!code || !saved || saved.state !== url.searchParams.get('state'))
      throw Error('Sign-in expired. Try again.')
    const res = await fetch(
      (saved.member ? joinHost : auth) + '/oauth2/token',
      {
        method: 'POST',
        body: params({
          grant_type: 'authorization_code',
          client_id: saved.member ? community : client,
          redirect_uri: redirect,
          code,
          code_verifier: saved.verifier,
        }),
      },
    )
    if (!res.ok) throw Error('Sign-in could not finish. Try again.')
    const tokens = await res.json()
    if (!tokens.access_token) throw Error('Missing access token.')
    sessionStorage.setItem('kw.pool', saved.member ? 'community' : 'team')
    sessionStorage.setItem('kw.access', tokens.access_token)
  }
  return sessionStorage.getItem('kw.access')
}
export function Live({ App }: { App: ComponentType<{ live?: Session }> }) {
  const [access, setAccess] = useState<Access>(),
    [entry, choose] = useState<'sign' | 'join'>(),
    [team, manage] = useState(false)
  const startLogin = () => (community ? choose('sign') : void login())
  const [snap, setSnap] = useState<Snapshot>(),
    [status, setStatus] = useState('Opening your workspace…'),
    [signed, setSigned] = useState(false),
    [busy, setBusy] = useState(false),
    [failure, setFailure] = useState(''),
    [info, setInfo] = useState('')
  const running = useRef(false),
    token = useRef(''),
    latest = useRef(-1)
  const api = async (path: string, body?: string) => {
    const result = await fetch((isMember() ? '/community' : '') + path, {
      method: body ? 'POST' : 'GET',
      body,
      headers: {
        Authorization: 'Bearer ' + token.current,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(13000),
    })
    if (result.status === 401 || (result.status === 403 && path === '/state')) {
      token.current = ''
      sessionStorage.removeItem('kw.access')
      setAccess(undefined)
      manage(false)
      setSnap(undefined)
      setStatus('Sign in with an assigned KindWays account.')
      setSigned(false)
      throw Error()
    }
    const value = await result.json()
    if (result.status >= 500 || result.status === 429) throw Error()
    return { ok: result.ok, value }
  }
  async function refresh(): Promise<void> {
    if (!token.current || running.current) return
    running.current = true
    try {
      const { ok, value } = await api('/state')
      if (!ok) throw Error()
      if (value.access) {
        setAccess(value.access)
        setSnap(undefined)
        latest.current = -1
        setFailure('')
        return
      }
      setAccess(undefined)
      const pending =
        'kw.pending.' + (isMember() ? value.me.sessionKey : value.me.name)
      const saved = sessionStorage.getItem(pending)
      if (saved) {
        const sent = await api('/commands', saved)
        setInfo(sent.ok ? sent.value.what : sent.value.error)
        sessionStorage.removeItem(pending)
        setFailure('')
        running.current = false
        return await refresh()
      }
      if (value.v > latest.current) {
        latest.current = value.v
        setSnap(value)
      }
      setFailure('')
    } catch {
      setFailure('Connection interrupted. Updates paused.')
    } finally {
      running.current = false
    }
  }
  async function submit(action: Action | 'again', n: number, key: string) {
    if (!snap || busy || !token.current) return
    const pending =
      'kw.pending.' + (isMember() ? snap.me.sessionKey : snap.me.name)
    if (sessionStorage.getItem(pending)) return
    setBusy(true)
    try {
      sessionStorage.setItem(
        pending,
        JSON.stringify({ action, n, key, v: snap.v, id: crypto.randomUUID() }),
      )
      while (running.current) await new Promise((r) => setTimeout(r, 40))
      await refresh()
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    authorize()
      .then((t) => {
        if (!t) {
          setStatus('')
          return
        }
        token.current = t
        setSigned(true)
        void refresh()
      })
      .catch(() => setStatus('Sign-in interrupted. Please try again.'))
    const tick = () => {
      if (!document.hidden) void refresh()
    }
    const timer = setInterval(tick, 4000)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('online', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('online', tick)
    }
  }, [])
  useEffect(() => {
    if (info) {
      const timer = setTimeout(() => setInfo(''), 4500)
      return () => clearTimeout(timer)
    }
  }, [info])
  if (entry && !signed)
    return (
      <Entry
        join={entry === 'join'}
        login={login}
        back={() => choose(undefined)}
      />
    )
  if (!snap && !signed && !status)
    return (
      <Welcome
        login={startLogin}
        join={community ? () => choose('join') : undefined}
      />
    )
  if (access && signed)
    return (
      <RequestAccess
        access={access}
        api={api}
        logout={logout}
        refresh={refresh}
        failure={failure}
      />
    )
  if (team && snap?.me.role === 'dispatch')
    return <Members api={api} exit={() => manage(false)} />
  if (!snap)
    return (
      <main className="signin">
        <section>
          <div className="brand">
            <Mark /> KindWays
          </div>
          <h1>Every blanket counts.</h1>
          <p>
            {signed && failure
              ? failure
              : status ||
                'Sign in to see your pickup, shelter or collection centre.'}
          </p>
          {!signed && !status.startsWith('Opening') && (
            <button className="primary" onClick={startLogin}>
              Sign in <LogIn size={19} />
            </button>
          )}
          {signed && failure && (
            <button className="secondary" onClick={refresh}>
              Retry
            </button>
          )}
          {(signed || status.startsWith('Sign in with')) && (
            <button className="switchline" onClick={logout}>
              Switch account
            </button>
          )}
          <small>
            <ShieldCheck size={16} /> Shared practice delivery · Fictional
            locations
          </small>
        </section>
      </main>
    )
  return (
    <>
      <App
        key={snap.v}
        live={{
          ...snap,
          submit,
          busy,
          blocked: !!failure,
          logout,
          members:
            community && snap.me.role === 'dispatch'
              ? () => manage(true)
              : undefined,
        }}
      />
      {failure ? (
        <button className="liveError" onClick={refresh}>
          <RefreshCcw size={16} /> {failure} Retry
        </button>
      ) : (
        <div className={'toast ' + (info || busy ? 'show' : '')} role="status">
          {busy ? 'Checking the latest count…' : info}
        </div>
      )}
    </>
  )
}

import './live.css'
