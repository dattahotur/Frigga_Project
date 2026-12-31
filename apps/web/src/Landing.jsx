import React, { useState } from 'react'
import {
  ArrowRight,
  CirclePlay,
  ScanLine,
  ShieldCheck,
  Layers,
  ChartNoAxesCombined,
  CalendarDays,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo, Mark, Metrics, money } from './ui'
import { Trend } from './charts'
export default function Landing({ start, error, busy }) {
  let [months, period] = useState(6),
    [cost, set] = useState(499)
  let demo = (
    <button className="outline" disabled={busy} onClick={() => start('demo/start')}>
      <CirclePlay />
      {busy ? 'Opening…' : 'Explore Live Demo'}
    </button>
  )
  return (
    <div className="landing">
      <nav>
        <Logo />
        <div className="row links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#faq">FAQ</a>
        </div>
        <div className="row">
          <Link to="/login">Sign in</Link>
          <Link className="primary" to="/register">
            Get started <ArrowRight />
          </Link>
        </div>
      </nav>
      <main className="hero">
        <div className="contours" aria-hidden="true" />
        <div className="badge">
          <ScanLine /> Subscription intelligence
        </div>
        <h1>
          Your subscriptions
          <br />
          shouldn’t be a <em>mystery.</em>
        </h1>
        <p>
          Track recurring expenses, uncover unused subscriptions and discover how much you could
          save every month.
        </p>
        <div className="row ctas">
          <Link className="primary" to="/register">
            Start Tracking <ArrowRight />
          </Link>
          {demo}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="preview">
          <header>
            <div className="row">
              <h2>Financial overview</h2>
              <small className="pill">Sample data</small>
            </div>
            <button disabled={busy} onClick={() => start('demo/start')}>
              Try Live Demo <ArrowRight />
            </button>
          </header>
          <Metrics
            d={{
              monthly: 384900,
              annual: 4618800,
              savings: 91800,
              active: 12,
              health: { score: 78, label: 'Good' },
            }}
          />
          <div className="split">
            <section>
              <header>
                <h3>Monthly spending</h3>
                <select
                  aria-label="Preview period"
                  value={months}
                  onChange={(e) => period(+e.target.value)}
                >
                  <option value="6">Last 6 months</option>
                  <option value="12">Last 12 months</option>
                </select>
              </header>
              <Trend
                data={[2100, 2690, 2320, 2570, 3070, 2730, 2250, 3200, 2820, 3700, 3220, 3849]
                  .map((v, i) => ({
                    name: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i],
                    value: v * 100,
                  }))
                  .slice(-months)}
              />
            </section>
            <section>
              <header>
                <h3>Upcoming renewals</h3>
                <CalendarDays />
              </header>
              {[
                ['Netflix', 'Tomorrow', 649],
                ['Spotify', 'In 3 days', 119],
                ['Amazon Prime', 'In 5 days', 299],
                ['Canva', 'In 6 days', 500],
              ].map(([n, s, v]) => (
                <div className="line" key={n}>
                  <Mark name={n} />
                  <div>
                    {n}
                    <small>{s}</small>
                  </div>
                  {money(v * 100)}
                </div>
              ))}
            </section>
          </div>
        </div>
      </main>
      <article id="features">
        <h2>Find the spend you’ve stopped noticing</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            [
              Layers,
              'Overlapping benefits',
              'Paying for two music libraries? Compare shared features and what you would lose.',
            ],
            [
              ChartNoAxesCombined,
              'Cost per use',
              'A ₹649 plan used twice in 30 days costs ₹324.50 per recorded use.',
            ],
            [
              ShieldCheck,
              'Private by design',
              'Track manually or opt into eligible visits on selected Chrome sites. No banking access or page content.',
            ],
          ].map(([Icon, title, t]) => (
            <section key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{t}</p>
            </section>
          ))}
        </div>
        <section id="how" className="split">
          <div>
            <h2>How it works</h2>
            <p>1. Add your plans and renewal dates.</p>
            <p>2. Record usage and review flagged costs.</p>
            <p>3. Compare savings before deciding what to keep.</p>
          </div>
          <div>
            <label>
              Unused monthly spend · {money(cost * 100)}
              <input
                type="range"
                min="0"
                max="5000"
                value={cost}
                onChange={(e) => set(+e.target.value)}
              />
            </label>
            <strong>{money(cost * 1200)}</strong>possible savings per year at current prices
          </div>
        </section>
        <h2 id="faq">Frequently asked questions</h2>
        {[
          [
            'Can LeakLens cancel a plan?',
            'No. The simulator only projects costs. Manage billing with your provider.',
          ],
          [
            'Does a visit prove usage?',
            'No. A visit is a signal. The extension cannot see TV or mobile app use.',
          ],
          [
            'How does the demo work?',
            'Explore an isolated sample account for two hours. No registration required.',
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
        <footer>
          <Logo />
          Know what you pay. Discover what you waste.
          <Link className="primary" to="/register">
            Get started
          </Link>
        </footer>
      </article>
    </div>
  )
}
