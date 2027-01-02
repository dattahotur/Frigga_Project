import React, { useState } from 'react'
import {
  CalendarDays,
  Gauge,
  ChartPie,
  Wallet,
  ChartSpline,
  Layers,
  CircleCheck,
  ArrowRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { addMonths, parseISO, format, startOfMonth, getDaysInMonth } from 'date-fns'
import { api, Metrics, Mark, money, date, Value } from './ui'
import { Trend, Donut } from './charts'
import { shift } from '../../../packages/shared/catalog'

function leakReasons(plan) {
  return plan.reasons
    .map((reason) =>
      reason.replace(/^\d+ recorded visit\(s\) in 30 days · last used /, 'Last used '),
    )
    .join(' · ')
}

export function Due({ items }) {
  return items.length ? (
    items.map((p) => (
      <div className="line" key={p._id + p.date}>
        <Mark name={p.name} />
        <div>
          {p.name}
          <small>
            {date(p.date)} · {p.type} · Auto {p.auto ? 'on' : 'off'}
          </small>
        </div>
        {money(p.amount)}
      </div>
    ))
  ) : (
    <p className="empty">
      <CalendarDays />
      No upcoming dates in this window.
    </p>
  )
}
function Budget({ d }) {
  return (
    <section>
      <header>
        <h3>
          <Wallet />
          Monthly budget
        </h3>
        <Link to="/app/settings">Edit budget</Link>
      </header>
      {d.budget ? (
        <>
          <h2>
            {money(d.monthly)} of {money(d.budget)}
          </h2>
          <progress
            aria-label="Monthly budget used"
            className={d.balance < 0 ? 'over' : ''}
            value={Math.min(d.percent, 100)}
            max="100"
          />
          <p className={d.balance < 0 ? 'over' : ''}>
            {d.percent}% used · {money(Math.abs(d.balance))}{' '}
            {d.balance < 0 ? 'over budget' : 'remaining'}
          </p>
        </>
      ) : (
        <p>Set a limit to track remaining spend.</p>
      )}
    </section>
  )
}
export function Overview({ d }) {
  let [months, set] = useState(6)
  let data = Array.from({ length: months }, (_, i) => {
    let m = addMonths(parseISO(d.today), i)
    return {
      name: format(m, 'MMM'),
      value: d.dates
        .filter((p) => p.auto && !p.trial && p.date.startsWith(format(m, 'yyyy-MM')))
        .reduce((t, p) => t + p.amount, 0),
    }
  })
  return (
    <div className="stack overview">
      <Metrics d={d} />
      {!d.items.length && (
        <section className="empty">
          <Layers />
          Add your first subscription to see spending insights.
        </section>
      )}
      <div className="split">
        <section>
          <header>
            <h3>
              <ChartSpline />
              Projected payments
            </h3>
            <select
              value={months}
              aria-label="Projection period"
              onChange={(e) => set(+e.target.value)}
            >
              {[3, 6, 12].map((n) => (
                <option key={n} value={n}>
                  {n} months
                </option>
              ))}
            </select>
          </header>
          <div className="projection">
            <b>{money(data.reduce((t, m) => t + m.value, 0))}</b>
            <small>{months}-month total from today · auto-renewals excluding trials</small>
          </div>
          <Trend data={data} />
        </section>
        <section>
          <header>
            <h3>
              <CalendarDays />
              Upcoming renewals
            </h3>
            <Link to="/app/calendar">View all</Link>
          </header>
          <Due items={d.dates.slice(0, 4)} />
        </section>
      </div>
      <div className="split breakdown">
        <section>
          <h3>
            <ChartPie />
            Monthly spend by category
          </h3>
          {d.monthly ? (
            <Donut categories={d.categories} />
          ) : (
            <p className="empty">No paid plans yet.</p>
          )}
        </section>
        <Budget d={d} />
      </div>
      <div className="insights">
        <section>
          <h3>
            <Gauge />
            Health · {d.health.limited ? 'Limited confidence' : d.health.label}
          </h3>
          <small>{d.health.coverage}% usage coverage · deductions from 100</small>
          {Object.entries(d.health.factors).map(([k, v]) => (
            <div className="between" key={k}>
              {k}
              <b>−{v}</b>
            </div>
          ))}
          <details>
            <summary>How scoring works</summary>
            <p>
              Start at 100. Rare or inactive spend costs up to 40 points. Other overlapping spend,
              budget excess and underused plans each cost up to 20. Fewer than three known plans or
              under 70% coverage limits confidence. This is a usage guide only.
            </p>
          </details>
        </section>
        <section>
          <header>
            <h3>Potential leaks</h3>
            <Link to="/app/leaks">Review</Link>
          </header>
          {!d.leaks.length && 'No current flags'}
          {d.leaks.slice(0, 4).map((p) => (
            <div key={p._id} className="line">
              <Mark name={p.name} />
              <div>
                {p.name}
                <small>{leakReasons(p)}</small>
              </div>
              {money(p.monthly)}
            </div>
          ))}
        </section>
        <section>
          <h3>Highest monthly costs</h3>
          {d.items
            .filter((x) => x.monthly)
            .sort((a, b) => b.monthly - a.monthly)
            .slice(0, 4)
            .map((p) => (
              <div className="line" key={p._id}>
                <Mark name={p.name} />
                <div>
                  {p.name}
                  <small>
                    {p.uses} {p.uses === 1 ? 'use' : 'uses'} in 30 days
                  </small>
                </div>
                {money(p.monthly)}
              </div>
            ))}
          <Link to="/app/usage">Usage analytics</Link>
        </section>
      </div>
    </div>
  )
}
export function Leaks({ d, run, busy }) {
  let dismiss = (key) => (
    <button
      disabled={busy}
      onClick={() => run(() => api.post('/dismissals', { key }), 'Dismissed')}
    >
      Dismiss
    </button>
  )
  return (
    <div className="stack leaks">
      <section className="feature">
        <header>
          <div>
            Potential monthly savings<strong>{money(d.savings)}</strong>
          </div>
          <Link className="outline" to="/app/simulate">
            Simulate savings <ArrowRight />
          </Link>
        </header>
        Review usage before cancelling. Visits can miss offline activity.{' '}
        {d.budget > 0 && d.balance < 0 && money(-d.balance) + ' over budget.'}
      </section>
      {d.leaks.map((p) => (
        <section key={p._id}>
          <header>
            <h3 className="row">
              <Mark name={p.name} />
              {p.name}
            </h3>
            {dismiss(p._id)}
          </header>
          <b>{leakReasons(p)}</b>
          <p>
            {p.uses} recorded {p.uses === 1 ? 'use' : 'uses'} in 30 days · {money(p.monthly)}/month
            · Up to {money(p.monthly * 12)} per year if cancelled
          </p>
        </section>
      ))}
      {!d.leaks.length && (
        <p className="empty">
          <CircleCheck />
          No open plan recommendations.
        </p>
      )}
      <h2>
        <Layers />
        Shared benefits
      </h2>
      {!d.overlaps.length && 'No open overlaps.'}
      {d.overlaps.map((o) => (
        <section key={o.key}>
          <header>
            <h3>
              {o.a} + {o.b}
            </h3>
            {dismiss(o.key)}
          </header>
          Both include {o.shared.join(', ')} · Combined {money(o.combined)}/month
          <p>
            {o.a} only · {o.uniqueA.join(', ') || 'None listed'}
            <br />
            {o.b} only · {o.uniqueB.join(', ') || 'None listed'}
          </p>
          Review {o.target} (fewer uses or lower cost on a tie) for {money(o.saving)}/month. Check
          unique features first. Pair estimates may overlap.
        </section>
      ))}
    </div>
  )
}
export function Simulator({ d }) {
  let [ids, set] = useState([]),
    [years, horizon] = useState(5)
  let result = useQuery({
    queryKey: ['simulation', ids, d.monthly, d.items.map((p) => [p._id, p.monthly])],
    queryFn: () => api.post('/analytics/simulate', { ids }),
  })
  let s = result.data
  return (
    <div className="split sim">
      <section>
        <h3>Consider cancelling</h3>
        <div className="row">
          <button onClick={() => set(d.leaks.map((p) => p._id))}>Select recommended</button>
          <button onClick={() => set([])}>Reset</button>
        </div>
        {!d.monthly && <p>Add a paid plan first.</p>}
        {d.items
          .filter((p) => p.monthly)
          .map((p) => (
            <label key={p._id} className="line">
              <input
                type="checkbox"
                checked={ids.includes(p._id)}
                onChange={(e) =>
                  set(e.target.checked ? [...ids, p._id] : ids.filter((id) => id !== p._id))
                }
              />
              <Mark name={p.name} />
              <div>{p.name}</div>
              {money(p.monthly)}
            </label>
          ))}
      </section>
      {result.error ? (
        <p role="alert">{result.error.message}</p>
      ) : !s ? (
        <div className="loading" role="status" aria-label="Calculating savings" />
      ) : (
        <div className="stack">
          <section className="feature">
            <header>
              <div>
                Monthly savings
                <strong>
                  <Value n={s.saving} />
                </strong>
              </div>
              <div>
                Annual savings
                <strong>
                  <Value n={s.annual} />
                </strong>
              </div>
            </header>
            {money(d.monthly)} → {money(s.after)} per month · {s.reduction}% reduction
            {d.budget > 0 && <p>Budget balance after changes · {money(d.budget - s.after)}</p>}
          </section>
          <section>
            <header>
              <h3>Projected savings</h3>
              <select
                aria-label="Time horizon"
                value={years}
                onChange={(e) => horizon(+e.target.value)}
              >
                {[3, 5, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} years
                  </option>
                ))}
              </select>
            </header>
            <Trend
              label="Savings"
              data={Array.from({ length: years + 1 }, (_, i) => ({
                name: 'Y' + i,
                value: s.annual * i,
              }))}
            />
            <div className="between">
              {[3, 5, 10].map((n) => (
                <div key={n}>
                  <small>{n} years</small>
                  <b>{money(s.annual * n)}</b>
                </div>
              ))}
            </div>
            <p>
              Assumes unchanged prices, continued renewals and no investment returns. No plans are
              changed.
            </p>
          </section>
        </div>
      )}
    </div>
  )
}
export function Calendar({ d }) {
  let [offset, move] = useState(0),
    [range, set] = useState('30')
  let month = addMonths(startOfMonth(parseISO(d.today)), offset),
    prefix = format(month, 'yyyy-MM-')
  let items = d.dates.filter((p) =>
    range.includes('-') ? p.date === range : p.date <= shift(d.today, +range) && p.date >= d.today,
  )
  return (
    <div className="split schedule">
      <section>
        <header>
          <button disabled={!offset} onClick={() => move(offset - 1)}>
            Previous
          </button>
          <h3>{format(month, 'MMMM yyyy')}</h3>
          <button disabled={offset === 11} onClick={() => move(offset + 1)}>
            Next
          </button>
        </header>
        <div className="calendar">
          {'Sun Mon Tue Wed Thu Fri Sat'.split(' ').map((x) => (
            <small key={x}>{x}</small>
          ))}
          {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
            let day = prefix + String(i + 1).padStart(2, '0'),
              plans = d.dates.filter((p) => p.date === day)
            return (
              <button
                key={day}
                aria-label={
                  String(i + 1) +
                  (plans.length ? ' ' + plans.length + ' due' : '') +
                  ', ' +
                  format(month, 'MMMM yyyy')
                }
                aria-pressed={range === day}
                aria-current={day === d.today ? 'date' : undefined}
                style={!i ? { gridColumnStart: month.getDay() + 1 } : {}}
                className={range === day ? 'active' : plans.length ? 'has' : ''}
                onClick={() => set(day)}
              >
                {i + 1}
                {!!plans.length && <small> {plans.length} due</small>}
              </button>
            )
          })}
        </div>
      </section>
      <section>
        <header>
          <select aria-label="Renewal window" value={range} onChange={(e) => set(e.target.value)}>
            {range.includes('-') && <option>{range}</option>}
            <option value="0">Today</option>
            <option value="7">Next 7 days</option>
            <option value="30">Next 30 days</option>
          </select>
          <b>Expected · {money(items.reduce((n, p) => n + (p.auto ? p.amount : 0), 0))}</b>
        </header>
        <small>Auto-renewals including possible trial conversions. No payment confirmed.</small>
        <Due items={items} />
        {d.items
          .filter((p) => p.status === 'Active' && p.trial && p.trial < d.today)
          .map((p) => (
            <p key={p._id}>
              {p.name} trial ended. Check billing and clear the trial date if converted.
            </p>
          ))}
      </section>
    </div>
  )
}
