import React, { useState } from 'react'
import {
  SearchX,
  UserRound,
  Wallet,
  ShieldCheck,
  Puzzle,
  MousePointerClick,
  Check,
  ListFilter,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, Mark, date, money } from './ui'
import { catalog, categories, cycles, suggestion } from '../../../packages/shared/catalog'
import { occurrence } from '../../../packages/shared/dates'
const url = (p) => '/subscriptions/' + p._id
const paise = (x) => Math.round(Number(x) * 100)
function Amount({ value }) {
  return (
    <input
      name="amount"
      type="number"
      min=".01"
      max="10000000"
      step=".01"
      required
      defaultValue={value ? value / 100 : ''}
    />
  )
}
export function Editor({ p, d, run, busy, details, edit }) {
  // If the usage response is lost, retry against the same plan and event.
  const pending = React.useRef(null)
  let [name, set] = useState(p.name || ''),
    [preset, choose] = useState(p),
    [cycle, change] = useState(p.cycle || 'Monthly')
  let history = useQuery({
    queryKey: ['events', p._id],
    enabled: !!details,
    queryFn: () => api.get(url(p) + '/usage'),
  })
  if (details)
    return (
      <div className="stack">
        <h3>
          {money(p.amount)} · {p.cycle} · {p.status}
        </h3>
        <p>
          {p.category} · {p.domain} · {p.auto ? 'Auto-renew' : 'Manual'}
        </p>
        <p>
          Started {date(p.start)} · Next date{' '}
          {date(d.dates.find((x) => x._id === p._id)?.date || p.renewal)}
        </p>
        <p>
          {p.benefits.join(', ')} {p.payment}
        </p>
        <p>{p.notes}</p>
        <button onClick={() => edit({ title: 'Edit subscription', plan: p })}>
          Edit subscription
        </button>
        <h3>Usage history · {p.count} total</h3>
        {history.isLoading
          ? 'Loading…'
          : history.error
            ? 'Unable to load history'
            : !history.data?.length
              ? 'No recorded usage'
              : history.data.map((e) => (
                  <div key={e._id}>
                    {new Date(e.time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST ·{' '}
                    {e.source}
                  </div>
                ))}
      </div>
    )
  function submit(e) {
    e.preventDefault()
    let b = Object.fromEntries(new FormData(e.currentTarget))
    let { last, ...fields } = b
    let body = {
      ...fields,
      amount: paise(b.amount),
      auto: !!b.auto,
      trial: b.trial || null,
      benefits: b.benefits
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }
    run(async () => {
      if (last && last > '' && last < fields.start)
        throw Error('Last use cannot precede the start date')
      const existing = p._id ? p : pending.current?.plan
      const saved = existing
        ? await api.patch(url(existing), body)
        : await api.post('/subscriptions', body)
      if (last) {
        pending.current ??= { plan: saved, eventId: crypto.randomUUID() }
        // Use the service clock for today's usage, just like Mark used.
        const usage = last === d.today ? {} : { time: new Date(last).toISOString() }
        await api.post(url(saved) + '/usage', { ...usage, eventId: pending.current.eventId })
      }
    })
  }
  return (
    <form className="fields" onSubmit={submit}>
      <label>
        Service name
        <input
          required
          name="name"
          list="providers"
          value={name}
          onChange={(e) => {
            let v = e.target.value
            set(v)
            if (Object.hasOwn(catalog, v)) choose(suggestion(v))
          }}
        />
      </label>
      <datalist id="providers">
        {Object.keys(catalog).map((n) => (
          <option key={n}>{n}</option>
        ))}
      </datalist>
      <label>
        Category
        <select name="category" key={preset.name} defaultValue={preset.category || 'Other'}>
          {categories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Amount (₹)
        <Amount value={p.amount} />
      </label>
      <label>
        Billing cycle
        <select name="cycle" value={cycle} onChange={(e) => change(e.target.value)}>
          {Object.keys(cycles).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Start date
        <input type="date" name="start" required max={d.today} defaultValue={p.start || d.today} />
      </label>
      <label>
        Renewal date
        <input
          type="date"
          key={cycle}
          name="renewal"
          required
          defaultValue={p.renewal || occurrence(d.today, cycles[cycle])}
        />
      </label>
      <label>
        Trial ends (if applicable)
        <input type="date" name="trial" defaultValue={p.trial || ''} />
      </label>
      {!p._id ? (
        <label>
          Last used (optional)
          <input
            type="date"
            max={d.today}
            name="last"
            onChange={(e) => {
              let start = e.target.form.elements.start
              if (e.target.value && start.value > e.target.value) start.value = e.target.value
            }}
          />
        </label>
      ) : (
        <label>
          Status
          <select name="status" defaultValue={p.status}>
            <option>Active</option>
            <option>Cancelled</option>
          </select>
        </label>
      )}
      <label>
        Website domain
        <input name="domain" key={preset.name} defaultValue={preset.domain} />
      </label>
      <label>
        Payment label only
        <input name="payment" placeholder="Personal" defaultValue={p.payment} />
      </label>
      <label>
        Benefits (comma separated)
        <input name="benefits" key={preset.name} defaultValue={preset.benefits?.join(', ')} />
      </label>
      <label>
        Notes
        <input name="notes" defaultValue={p.notes} />
      </label>
      <label className="row">
        <input type="checkbox" name="auto" defaultChecked={p.auto ?? true} />
        Auto-renew
      </label>
      <button className="primary" disabled={busy}>
        Save subscription
      </button>
    </form>
  )
}
export function Plans({ d, edit, run, busy, filter, usage, type }) {
  let [status, set] = useState('All'),
    [sort, order] = useState('Name'),
    [page, go] = useState(0)
  let items = d.items
    .filter(
      (p) =>
        (status === 'All' || p.status === status) &&
        p.name.toLowerCase().includes(filter.toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'Name'
        ? a.name.localeCompare(b.name)
        : sort === 'Cost'
          ? b.monthly - a.monthly
          : b.uses - a.uses,
    )
  let index = Math.min(page, Math.max(0, Math.ceil(items.length / 10) - 1))
  return (
    <section className="ledger">
      <header>
        <h3>
          <ListFilter />
          {items.length} {items.length === 1 ? 'subscription' : 'subscriptions'}
        </h3>
        <div className="row">
          <select aria-label="Filter status" onChange={(e) => set(e.target.value)}>
            <option>All</option>
            <option>Active</option>
            <option>Cancelled</option>
          </select>
          <select aria-label="Sort by" onChange={(e) => order(e.target.value)}>
            <option>Name</option>
            <option>Cost</option>
            <option>Uses</option>
          </select>
        </div>
        {filter && <button onClick={() => type('')}>Clear search</button>}
      </header>
      {usage && (
        <p>
          Last 30 days · Cost per use divides monthly cost by recorded uses. Browser visits don’t
          confirm consumption.
        </p>
      )}
      {!items.length && (
        <p className="empty">
          <SearchX />
          No matching subscriptions. Add a plan or change your filters.
        </p>
      )}
      {!!items.length && (
        <div className="labels" aria-hidden="true">
          <span>Service</span>
          <span>Billing & last use</span>
          <span>Usage · 30 days</span>
          <span>Actions</span>
        </div>
      )}
      {items.slice(index * 10, index * 10 + 10).map((p) => (
        <div className="record" key={p._id}>
          <button onClick={() => edit({ title: p.name, plan: p, details: true })}>
            <Mark name={p.name} />
            <span>
              {p.name}
              <small>
                {p.status} · {p.trial ? 'Trial' : p.category}
              </small>
            </span>
          </button>
          <div>
            {money(p.amount)} · {p.cycle}
            <small>
              <span className={'state ' + p.usage.split(' ')[0]}>{p.usage}</span> · {date(p.last)}
            </small>
          </div>
          <div>
            {p.uses} {p.uses === 1 ? 'use' : 'uses'}{' '}
            {usage && (
              <>
                <small>
                  {p.browser} browser · {p.uses - p.browser} manual
                </small>
                <div className={p.uses ? 'sources' : 'sources unused'} aria-hidden="true">
                  <span style={{ width: (p.uses ? (100 * p.browser) / p.uses : 0) + '%' }} />
                </div>
              </>
            )}
            <small>
              {p.perUse != null
                ? money(p.perUse) + ' per use'
                : p.uses
                  ? 'No recurring cost'
                  : 'No recorded usage'}
            </small>
          </div>
          <div className="row">
            {p.status === 'Active' && (
              <button
                disabled={busy}
                onClick={() => run(() => api.post(url(p) + '/usage'), 'Usage recorded')}
              >
                <Check />
                Mark used
              </button>
            )}
            <button onClick={() => edit({ title: 'Edit subscription', plan: p })}>Edit</button>
            <button
              onClick={() =>
                edit({
                  title: p.status === 'Active' ? 'Cancel plan locally?' : 'Reactivate plan?',
                  action: () =>
                    api.patch(url(p), { status: p.status === 'Active' ? 'Cancelled' : 'Active' }),
                })
              }
            >
              {p.status === 'Active' ? 'Cancel' : 'Reactivate'}
            </button>
            <button
              className="danger"
              onClick={() =>
                edit({
                  title: 'Delete ' + p.name + ' and usage history?',
                  action: () => api.delete(url(p)),
                })
              }
            >
              Delete
            </button>
          </div>
        </div>
      ))}
      {items.length > 10 && (
        <footer>
          <button disabled={!index} onClick={() => go(index - 1)}>
            Previous
          </button>
          {index + 1}
          <button disabled={(index + 1) * 10 >= items.length} onClick={() => go(index + 1)}>
            Next
          </button>
        </footer>
      )}
    </section>
  )
}
export function Profile({ user, d, run, busy }) {
  return (
    <div className="split">
      <section>
        <h2>
          <UserRound />
          Profile
        </h2>
        <div className="accountSummary">
          <i>{user.name[0]}</i>
          <div>
            <b>{user.name}</b>
            <small>{user.expires ? 'Demo account' : user.email}</small>
          </div>
        </div>
        {user.expires ? (
          <p>Profile changes require a personal account.</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              let f = e.currentTarget,
                b = Object.fromEntries(new FormData(f))
              if (!b.password) delete b.password
              run(async () => {
                await api.patch('/auth/profile', b)
                f.reset()
              })
            }}
          >
            <label>
              Full name
              <input name="name" required defaultValue={user.name} />
            </label>
            <label>
              Current password
              <input name="current" type="password" />
            </label>
            <label>
              New password (optional)
              <input type="password" minLength={8} name="password" />
            </label>
            <button className="primary" disabled={busy}>
              Save profile
            </button>
          </form>
        )}
      </section>
      <section>
        <h2>
          <Wallet />
          Monthly budget
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            let amount = paise(e.target.amount.value)
            run(() => api.put('/budget', { amount }))
          }}
        >
          <label>
            Limit in INR
            <Amount value={d.budget} />
          </label>
          <button className="primary" disabled={busy}>
            Save budget
          </button>
        </form>
        <div className="summaryRows">
          <div className="between">
            Monthly spending<b>{money(d.monthly)}</b>
          </div>
          <div className="between">
            Reporting currency<b>INR</b>
          </div>
          <div className="between">
            Time zone<b>Asia/Kolkata</b>
          </div>
        </div>
      </section>
    </div>
  )
}
export function Extension({ user, run, busy }) {
  let [token, set] = useState('')
  return (
    <section className="stack connect">
      <h2>
        <Puzzle />
        Connect Chrome
      </h2>
      <ol>
        <li>
          <b>Load the extension</b>
          <p>
            {location.hostname === 'leaklens-dattahotur.vercel.app' ? (
              <>
                Run <code>npm run extension:live</code> in the repo. In Chrome Developer mode,
                load <code>dist/chrome-extension</code> unpacked.
              </>
            ) : (
              <>
                Open chrome://extensions, enable Developer mode and load{' '}
                <code>apps/chrome-extension</code> unpacked.
              </>
            )}
          </p>
        </li>
        <li>
          <b>Link your account</b>
          <p>
            Paste a new private key into the popup. It replaces your previous key and expires in 30
            days.
          </p>
        </li>
        <li>
          <b>Choose your sites</b>
          <p>Allow access only for the plans you want to track.</p>
        </li>
      </ol>
      <p className="privacy">
        <ShieldCheck />A foreground visit is a signal only. Mobile apps, TVs and actual playback are
        outside tracking.
      </p>
      {user.expires ? (
        <Link className="primary" to="/register">
          <MousePointerClick />
          Create an account to link Chrome
        </Link>
      ) : (
        <>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              run(async () => set((await api.post('/extension/link')).token), 'Key generated')
            }
          >
            Generate linking key
          </button>
          {token && (
            <label>
              Private key · copy once
              <input type="password" readOnly value={token} onFocus={(e) => e.target.select()} />
            </label>
          )}
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api.delete('/extension/revoke')
                set('')
              }, 'Key revoked')
            }
          >
            Revoke extension
          </button>
        </>
      )}
    </section>
  )
}
