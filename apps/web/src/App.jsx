import React, { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Layers,
  ScanLine,
  Calculator,
  ChartColumn,
  CalendarDays,
  Puzzle,
  Settings,
  LogOut,
  Search,
  Bell,
  PanelLeft,
  Plus,
  ChevronDown,
  RotateCcw,
  CircleCheck,
  CloudOff,
} from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { shift } from '../../../packages/shared/catalog'
import { api, Logo, Modal, cycleFocus, Skeleton } from './ui'
import { Overview, Leaks, Simulator, Calendar, Due } from './Reports'
import { Plans, Editor, Profile, Extension } from './Plans'
const descriptions = {
  plans: 'Manage billing, renewals and recorded usage.',
  leaks: 'Review low usage and benefits you may be paying for twice.',
  simulate: 'See how your spending changes without cancelling a plan.',
  usage: 'Compare activity and cost per use over the last 30 days.',
  calendar: 'Review upcoming payments and trial end dates.',
  extension: 'Choose which sites can record visits in Chrome.',
  settings: 'Manage your profile and monthly spending limit.',
}
const pages = [
  ['Overview', LayoutDashboard, Overview, ''],
  ['My Subscriptions', Layers, Plans, 'plans'],
  ['Leak Detector', ScanLine, Leaks, 'leaks'],
  ['Savings Simulator', Calculator, Simulator, 'simulate'],
  ['Usage Analytics', ChartColumn, Plans, 'usage'],
  ['Renewal Calendar', CalendarDays, Calendar, 'calendar'],
  ['Browser Extension', Puzzle, Extension, 'extension'],
  ['Settings', Settings, Profile, 'settings'],
]
export default function App() {
  let path = useLocation().pathname,
    navigate = useNavigate(),
    cache = useQueryClient()
  let [title, , Page, slug] = pages.find((p) => '/app/' + p[3] === path) || pages[0]
  let [open, toggle] = useState(false),
    [popup, show] = useState(''),
    [modal, set] = useState(null),
    [toast, say] = useState(''),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [search, type] = useState(''),
    [filter, apply] = useState('')
  const menu = React.useRef(null),
    notifications = React.useRef(null),
    profile = React.useRef(null),
    drawer = React.useRef(null),
    panel = React.useRef(null)
  const [compact, setCompact] = useState(() => innerWidth <= 900)
  useEffect(() => {
    const media = matchMedia('(max-width: 900px)')
    const resize = () => {
      toggle(false)
      setCompact(media.matches)
    }
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  const drawerOpen = compact && open
  React.useLayoutEffect(() => {
    if (!drawerOpen) return
    drawer.current?.querySelector('a.active, a[aria-current]')?.focus()
    return () => queueMicrotask(() => menu.current?.focus())
  }, [drawerOpen])
  React.useLayoutEffect(() => {
    if (!popup || !panel.current) return
    const trigger = popup === 'alerts' ? notifications.current : profile.current
    panel.current.querySelector('a')?.focus()
    function dismiss(event) {
      if (!panel.current?.contains(event.target) && !trigger?.contains(event.target)) show('')
    }
    document.addEventListener('pointerdown', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      trigger?.focus()
    }
  }, [popup])
  useEffect(() => {
    let t = setTimeout(() => apply(search), 220)
    return () => clearTimeout(t)
  }, [search])
  useEffect(() => {
    let t = setTimeout(() => say(''), 3500)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    show('')
    if (innerWidth < 901) toggle(false)
  }, [path])
  let me = useQuery({ queryKey: ['me'], queryFn: () => api.get('/auth/me') })
  let report = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/analytics/dashboard'),
    enabled: !!me.data,
    refetchInterval: 60000,
  })
  if (me.error || report.error)
    return (
      <main className="auth">
        <section>
          <CloudOff />
          <h2>Unable to load your account.</h2>
          <p>Check your connection and try again.</p>
          <button onClick={() => cache.invalidateQueries()}>Retry</button>
        </section>
      </main>
    )
  let user = me.data,
    d = report.data
  if (!user || !d) return <Skeleton />
  let due = d.dates.filter((p) => p.date <= shift(d.today, 7))
  function edit(m) {
    warn('')
    set(m)
  }
  async function run(fn, msg = 'Changes saved') {
    if (busy) return
    wait(true)
    warn('')
    try {
      await fn()
      edit(null)
      say(msg)
      await cache.invalidateQueries()
    } catch (e) {
      warn(e.message)
    } finally {
      wait(false)
    }
  }
  async function logout() {
    try {
      await api.post('/auth/logout')
      cache.clear()
      navigate('/login')
    } catch (e) {
      say(e.message)
    }
  }
  let props = { user, d, edit, run, busy, filter, type, usage: slug === 'usage' }
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={'shell ' + (open ? 'toggled' : '')}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            show('')
            if (drawerOpen) toggle(false)
          }
        }}
      >
        {open && (
          <button className="shade" aria-label="Close navigation" onClick={() => toggle(false)} />
        )}
        <aside
          ref={drawer}
          id="navigation"
          aria-label="Main navigation"
          onKeyDown={drawerOpen ? cycleFocus : undefined}
        >
          <Logo />
          {pages.map(([name, Icon, , to], index) => (
            <React.Fragment key={name}>
              {[0, 2, 6].includes(index) && (
                <small className="railLabel">
                  {index === 0 ? 'Workspace' : index === 2 ? 'Insights' : 'Account'}
                </small>
              )}
              <NavLink
                key={name}
                end
                to={'/app' + (to ? '/' + to : '')}
                aria-label={name}
                onClick={() => {
                  type('')
                  if (innerWidth < 901) toggle(false)
                }}
              >
                <Icon />
                <span>{name}</span>
              </NavLink>
            </React.Fragment>
          ))}
          <div className="identity">
            <i>{user.name[0]}</i>
            <div>
              {user.name}
              <small>{user.expires ? 'Demo workspace' : user.email}</small>
            </div>
          </div>
          <button onClick={logout} aria-label="Logout">
            <LogOut />
            <span>Logout</span>
          </button>
        </aside>
        <div className="workspace" inert={drawerOpen}>
          <nav>
            <button
              ref={menu}
              aria-label="Menu"
              aria-controls="navigation"
              aria-expanded={compact ? open : !open}
              onClick={() => {
                show('')
                toggle(!open)
              }}
            >
              <PanelLeft />
            </button>
            <b>{title}</b>
            {user.expires && (
              <div className="demo">
                <span>Demo · Sample data</span>
                <button
                  disabled={busy}
                  onClick={() =>
                    edit({ title: 'Reset demo?', action: () => api.post('/demo/start') })
                  }
                >
                  <RotateCcw />
                  Reset demo
                </button>
              </div>
            )}
            <label className="search">
              <Search />
              <input
                type="search"
                value={search}
                placeholder="Search subscriptions"
                aria-label="Search subscriptions"
                onChange={(e) => {
                  type(e.target.value)
                  if (slug !== 'plans' && slug !== 'usage') navigate('/app/plans')
                }}
              />
            </label>
            <button
              aria-label="Notifications"
              ref={notifications}
              aria-expanded={popup === 'alerts'}
              className={due.length ? 'dot' : ''}
              onClick={() => show(popup === 'alerts' ? '' : 'alerts')}
            >
              <Bell />
            </button>
            <button
              aria-label="Profile"
              ref={profile}
              aria-expanded={popup === 'user'}
              onClick={() => show(popup === 'user' ? '' : 'user')}
            >
              <i>{user.name[0]}</i>
              <ChevronDown />
            </button>
            {popup && (
              <section ref={panel} className="popup">
                {popup === 'user' ? (
                  <>
                    <b>{user.name}</b>
                    <Link to="/app/settings" onClick={() => show('')}>
                      Settings
                    </Link>
                    <button onClick={logout}>Logout</button>
                  </>
                ) : (
                  <>
                    <h3>Next 7 days</h3>
                    <Due items={due} />
                    <Link to="/app/calendar" onClick={() => show('')}>
                      Open calendar
                    </Link>
                  </>
                )}
              </section>
            )}
          </nav>
          <main>
            <header className="heading">
              <div>
                <h1>{slug ? title : 'Welcome back, ' + user.name.split(' ')[0]}</h1>
                <p>
                  {descriptions[slug] ||
                    'Your subscription overview for ' +
                      new Intl.DateTimeFormat('en-IN', {
                        month: 'long',
                        year: 'numeric',
                        timeZone: 'Asia/Kolkata',
                      }).format(new Date(d.today))}
                </p>
              </div>
              <button
                className="primary"
                onClick={() => edit({ title: 'Add subscription', plan: {} })}
              >
                <Plus />
                Add subscription
              </button>
            </header>
            {error && !modal && <p role="alert">{error}</p>}
            <motion.div
              key={path + user.id}
              initial={{ opacity: 0.6, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Page {...props} />
            </motion.div>
          </main>
        </div>
        {modal && (
          <Modal title={modal.title} close={() => edit(null)}>
            {modal.action ? (
              <>
                <p>This changes your LeakLens records only.</p>
                <button className="primary" disabled={busy} onClick={() => run(modal.action)}>
                  Confirm
                </button>
              </>
            ) : (
              <Editor {...props} p={modal.plan} details={modal.details} />
            )}
            {error && <p role="alert">{error}</p>}
          </Modal>
        )}
        {toast && (
          <div role="status" className="toast">
            <CircleCheck />
            {toast}
          </div>
        )}
      </div>
    </MotionConfig>
  )
}
