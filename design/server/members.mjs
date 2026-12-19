import { Denied } from './service.mjs'
import { randomUUID } from 'node:crypto'

// A bounded directory for the shared exercise. Only dispatch sees contact details.
const pk = 'KW104#access'
const roles = ['volunteer', 'asha', 'seva', 'centre']
const check = (ok, message, status = 403) => {
  if (!ok) throw new Denied(status, message)
}
export async function verifiedEmail(host, token, sub) {
  check(/^Bearer [^\s]+$/i.test(token || ''), 'Sign in again.', 401)
  const result = await fetch(host + '/oauth2/userInfo', {
    headers: { Authorization: token },
    signal: AbortSignal.timeout(4500),
    redirect: 'error',
  })
  check(result.ok, 'Please verify your email and sign in again.', 401)
  const u = await result.json()
  check(
    u.sub === sub &&
      (u.email_verified === true || u.email_verified === 'true') &&
      typeof u.email === 'string' &&
      u.email.length <= 254 &&
      u.email.includes('@'),
    'Verify your email before requesting access.',
  )
  return u.email
}
export function directory(db) {
  const read = async () => (await db.get(pk)) ?? { pk, v: 0, people: [] }
  async function save(roster, change, guards = []) {
    const v = roster.v + 1
    try {
      await db.commit(
        [
          { ...roster, v },
          { pk: pk + '#' + v, ...change, at: new Date().toISOString() },
        ],
        roster.v,
        1,
        guards,
      )
    } catch (e) {
      if (['Conflict', 'TransactionCanceledException'].includes(e.name))
        throw new Denied(409, 'Membership changed. Refresh and try again.')
      throw e
    }
  }
  function applicant(roster, id) {
    return roster.people.find((p) => p.subject === id)
  }
  return {
    async resolve(sub) {
      const roster = await read(),
        p = applicant(roster, sub)
      if (p?.status !== 'approved')
        return {
          access: p ? { status: p.status, role: p.role } : { status: 'new' },
        }
      return {
        id: 'community:' + sub,
        username: 'community',
        role: p.role,
        name: p.name,
        guard: { pk, v: roster.v },
      }
    },
    async apply(sub, body, email) {
      const { role, name } = body
      check(
        roles.includes(role) &&
          typeof name === 'string' &&
          /^[\p{L}][\p{L}\p{M} .'-]{0,31}$/u.test(name) &&
          name === name.trim(),
        'Choose a site and enter a name of up to 32 letters.',
        400,
      )
      check(
        !['riya', 'rahul', 'neha', 'imran', 'arjun', 'meera', 'dev'].includes(
          name.toLowerCase(),
        ),
        'Add your surname to distinguish you from a practice account.',
        400,
      )
      const roster = await read()
      const existing = applicant(roster, sub)
      if (existing) {
        check(
          existing.role === role && existing.name === name,
          'An application already exists for this account.',
          409,
        )
        return { what: 'Request already recorded.' }
      }
      check(
        roster.people.length < 80,
        'The practice roster is full. Contact the coordinator.',
        409,
      )
      const person = {
        subject: sub,
        id: randomUUID(),
        name,
        role,
        email,
        status: 'pending',
        requested: new Date().toISOString(),
      }
      roster.people.push(person)
      await save(roster, { action: 'apply', actor: sub, id: person.id, role })
      return { what: 'Access requested.' }
    },
    async list(actor) {
      check(actor.role === 'dispatch', 'Coordinator access required.')
      const roster = await read()
      return {
        revision: roster.v,
        people: roster.people.map(({ subject, ...visible }) => visible),
      }
    },
    async decide(actor, { action, id, revision }) {
      check(actor.role === 'dispatch', 'Coordinator access required.')
      const roster = await read()
      const p = roster.people.find((p) => p.id === id)
      check(
        p && revision === roster.v,
        'The list changed. Review it again.',
        409,
      )
      const revoke = action === 'revoke'
      check(
        (revoke && p.status === 'approved') ||
          (['approve', 'deny'].includes(action) && p.status === 'pending'),
        'Request is no longer pending.',
        409,
      )
      const guards = []
      if (revoke) {
        const trip = await db.get('KW104#trip')
        if (trip) {
          const t = trip.data
          check(
            t.owner !== 'community:' + p.subject ||
              (t.stage === 'finished' &&
                !t.cases.some((c) =>
                  ['missing', 'escalated', 'located'].includes(c.status),
                )),
            'Resolve the assigned pickup and any outstanding goods before removing this volunteer.',
            409,
          )
        }
        guards.push({ pk: 'KW104#trip', v: trip?.v ?? 0 })
      }
      p.status = revoke
        ? 'revoked'
        : action === 'approve'
          ? 'approved'
          : 'denied'
      await save(roster, { action, actor: actor.id, id, role: p.role }, guards)
      return { what: 'Access decision recorded.' }
    },
  }
}
