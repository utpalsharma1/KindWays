import { useState, useEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  House,
  Truck,
  Warehouse,
  ShieldCheck,
  Check,
  Users,
  RefreshCcw,
} from 'lucide-react'
import { Mark } from './Art'
import './accounts.css'
import type { ReactNode } from 'react'
const options = {
  volunteer: {
    label: 'Volunteer',
    hint: 'Collect and deliver blankets.',
    icon: Truck,
  },
  asha: {
    label: 'Asha Night Shelter',
    hint: 'Update needs and confirm deliveries.',
    icon: House,
  },
  seva: {
    label: 'Seva Shelter',
    hint: 'Update needs and confirm deliveries.',
    icon: House,
  },
  centre: {
    label: 'NGO / Udaan Centre',
    hint: 'Release stock and count returns.',
    icon: Warehouse,
  },
}
type Choice = keyof typeof options
const keys = Object.keys(options) as Choice[]
export type Access = {
  status: 'new' | 'pending' | 'denied' | 'revoked'
  role?: Choice
}
export type Api = (
  path: string,
  body?: string,
) => Promise<{ ok: boolean; value: any }>
function Card({
  back,
  children,
  text = 'Back',
}: {
  back: () => void
  children: ReactNode
  text?: string
}) {
  return (
    <main className="kwAccess">
      <section>
        <div className="kwRow">
          <div className="brand">
            <Mark />
            KindWays
          </div>
          <button onClick={back}>
            <ArrowLeft size={16} />
            {text}
          </button>
        </div>
        {children}
      </section>
    </main>
  )
}
export function Entry({
  back,
  join,
  login,
}: {
  back: () => void
  join: boolean
  login: (community: boolean, create?: boolean) => void
}) {
  const [create, set] = useState(join)
  return (
    <Card back={back}>
      <h1>{create ? 'Join KindWays' : 'Welcome back'}</h1>
      {create ? (
        <>
          <p>
            Verify your email, then choose a volunteer, shelter or NGO role. A
            coordinator checks each request before you can access the shared
            practice delivery.
          </p>
          <button className="primary" onClick={() => login(true, true)}>
            Continue to sign-up <ArrowRight size={18} />
          </button>
          <button className="switchline" onClick={() => set(false)}>
            Already registered? Sign in
          </button>
        </>
      ) : (
        <>
          <p>
            Use your email if you created an account. Team members with assigned
            usernames have a separate sign-in.
          </p>
          <button className="primary" onClick={() => login(true)}>
            Sign in with email <ArrowRight size={18} />
          </button>
          <button className="secondary" onClick={() => login(false)}>
            Team sign-in
          </button>
          <button className="switchline" onClick={() => set(true)}>
            Create account
          </button>
        </>
      )}
    </Card>
  )
}
export function RequestAccess({
  access,
  api,
  logout,
  refresh,
  failure,
}: {
  access: Access
  api: Api
  logout: () => void
  refresh: () => void
  failure: string
}) {
  const [role, pick] = useState<Choice>(),
    [name, set] = useState(''),
    [message, tell] = useState(''),
    [busy, wait] = useState(false)
  async function apply() {
    if (!name.trim() || !role || busy) return
    wait(true)
    tell('')
    try {
      const r = await api(
        '/commands',
        JSON.stringify({ action: 'apply', role, name: name.trim() }),
      )
      if (!r.ok) tell(r.value.error)
      else await refresh()
    } catch {
      tell('Could not verify your request. Check your connection and retry.')
    } finally {
      wait(false)
    }
  }
  return (
    <Card back={logout} text="Sign out">
      {access.status === 'new' ? (
        <>
          <h1>How will you help?</h1>
          <p>
            Choose one role at a practice site. Your name will appear in the
            shared trip. Only the coordinator sees your email for approval.
          </p>
          <label>
            Display name
            <input
              type="text"
              maxLength={32}
              value={name}
              autoComplete="given-name"
              placeholder="Your name"
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div role="group" aria-label="Requested role">
            {keys.map((k) => {
              const { icon: Icon, label, hint } = options[k]
              return (
                <button
                  className="kwRole"
                  key={k}
                  aria-pressed={role === k}
                  onClick={() => pick(k)}
                >
                  <Icon size={21} />
                  <span>
                    {label}
                    <small>{hint}</small>
                  </span>
                  {role === k && <Check size={18} />}
                </button>
              )
            })}
          </div>
          <button
            className="primary"
            disabled={busy || !role || !name.trim()}
            onClick={apply}
          >
            {busy ? 'Checking...' : 'Request access'} <ArrowRight size={18} />
          </button>
        </>
      ) : (
        <>
          <ShieldCheck size={42} color="#5934ca" />
          <h1>
            {access.status === 'pending'
              ? 'Awaiting approval'
              : access.status === 'denied'
                ? 'Request declined'
                : 'Access removed'}
          </h1>
          <b>{access.role && options[access.role].label}</b>
          <p>
            {access.status === 'pending'
              ? 'Your request is with the coordinator. This page updates automatically. You can also sign back in later.'
              : 'Contact your coordinator before joining this delivery.'}
          </p>
          <button className="secondary" onClick={refresh}>
            <RefreshCcw size={17} /> Check status
          </button>
        </>
      )}
      {(message || failure) && <p role="alert">{message || failure}</p>}
      <button
        className="switchline"
        onClick={() => {
          location.hash = 'try'
        }}
      >
        Try a practice delivery
      </button>
    </Card>
  )
}
type Member = {
  id: string
  name: string
  email: string
  role: Choice
  status: 'pending' | 'approved' | 'denied' | 'revoked'
}
export function Members({ api, exit }: { api: Api; exit: () => void }) {
  const [list, set] = useState<{ people: Member[]; revision: number }>(),
    [busy, wait] = useState(false),
    [message, tell] = useState('')
  async function load() {
    const r = await api('/state?members=1')
    if (!r.ok) throw Error()
    set(r.value)
  }
  async function decide(
    action?: 'approve' | 'deny' | 'revoke',
    member?: Member,
  ) {
    if (busy) return
    if (
      action &&
      member &&
      !window.confirm(
        (action === 'approve'
          ? 'I verified this person and their site. Grant access to '
          : action === 'deny'
            ? 'Decline the request from '
            : 'Remove access for ') +
          member.name +
          ' (' +
          member.email +
          ') as ' +
          options[member.role].label +
          '?',
      )
    )
      return
    wait(true)
    tell('')
    try {
      if (action && member) {
        const r = await api(
          '/commands',
          JSON.stringify({ action, id: member.id, revision: list?.revision }),
        )
        tell(r.ok ? r.value.what : r.value.error)
      }
      await load()
    } catch {
      tell('Could not verify the latest access list. Refresh to check.')
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    void decide()
  }, [])
  const people = list?.people
    .filter((p) => p.status === 'pending' || p.status === 'approved')
    .sort(
      (a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'),
    )
  return (
    <Card back={exit} text="Dispatch">
      <div className="kwRow">
        <h1>Team access</h1>
        <button
          aria-label="Refresh requests"
          disabled={busy}
          onClick={() => decide()}
        >
          <RefreshCcw size={19} />
        </button>
      </div>
      <p>
        Check each person and their site outside the app before approving. Email
        verification alone does not confirm affiliation.
      </p>
      <div role="status">{message}</div>
      {people?.length === 0 && (
        <p>No pending requests or active community members.</p>
      )}
      {people?.map((p) => (
        <div className="kwMember" key={p.id}>
          <strong>
            <Users size={16} /> {p.name}
          </strong>
          <p>{p.email}</p>
          <b>
            {options[p.role].label} &middot; {p.status}
          </b>
          <div className="kwRow">
            {p.status === 'pending' ? (
              <>
                <button
                  disabled={busy}
                  className="secondary"
                  onClick={() => decide('deny', p)}
                >
                  Decline
                </button>
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() => decide('approve', p)}
                >
                  Approve
                </button>
              </>
            ) : (
              <button
                disabled={busy}
                className="secondary"
                onClick={() => decide('revoke', p)}
              >
                Remove access
              </button>
            )}
          </div>
        </div>
      ))}
    </Card>
  )
}
