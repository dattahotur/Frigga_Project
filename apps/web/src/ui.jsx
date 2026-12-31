import React, { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { X, Wallet, TrendingUp, PiggyBank, Layers, Activity } from 'lucide-react'
import { animate, useReducedMotion } from 'motion/react'
import { format, parseISO } from 'date-fns'
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  headers: { 'x-leaklens': '1' },
})
api.interceptors.response.use(
  (r) => r.data.data,
  (e) => {
    if (e.response?.status === 401 && location.pathname.startsWith('/app'))
      location.replace('/login')
    throw Error(e.response?.data?.error?.message || 'Cannot reach LeakLens. Please try again.')
  },
)
export const money = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100)
export const date = (s) => (s ? format(parseISO(s), 'dd MMM yyyy') : 'No history')
export function Logo() {
  return (
    <Link className="logo" to="/">
      <img width="33" alt="" src="/lens.svg" />
      LeakLens
    </Link>
  )
}
export function Value({ n }) {
  let [v, set] = useState(n),
    reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) {
      set(n)
      return
    }
    let a = animate(v, n, { duration: 0.32, onUpdate: (x) => set(Math.round(x)) })
    return () => a.stop()
  }, [n, reduce])
  return money(v)
}
export function cycleFocus(event) {
  if (event.key !== 'Tab') return
  const controls = event.currentTarget.querySelectorAll(
    'a[href],button:enabled,input:enabled,select:enabled,textarea:enabled',
  )
  const first = controls[0],
    last = controls[controls.length - 1]
  if (event.target === (event.shiftKey ? first : last)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
  }
}
export function Modal({ title, close, children }) {
  let ref = useRef()
  React.useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={close} onKeyDown={cycleFocus}>
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function Mark({ name }) {
  let [bg, fg, label] = {
    __proto__: null,
    Netflix: ['#18181b', '#ff283b', 'N'],
    Spotify: ['#1ed760', '#092a15', '≋'],
    'YouTube Premium': ['#f01b2d', 'white', '▶'],
    Canva: ['#0891b2', 'white', 'C'],
    ChatGPT: ['#111827', 'white', '✳'],
    'Amazon Prime': ['#1473be', 'white', 'a'],
    Notion: ['#fff', 'black', 'N'],
  }[name] || ['#ede9fe', '#7041c0', name[0]]
  return (
    <span aria-hidden className="mark" style={{ background: bg, color: fg }}>
      {label}
    </span>
  )
}
export function Skeleton() {
  return (
    <div role="status" aria-label="Loading dashboard" className="loading">
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  )
}
export function Metrics({ d }) {
  return (
    <div className="metrics">
      {[
        [Wallet, 'Monthly spending', d.monthly, 'Monthly equivalent'],
        [TrendingUp, 'Annual spending', d.annual, '12-month projection'],
        [PiggyBank, 'Potential savings', d.savings, 'Possible each month'],
        [Layers, 'Active subscriptions', d.active, 'Including trials'],
        [
          Activity,
          'Health score',
          <>
            {d.health.score}
            <span className="scale"> / 100</span>
          </>,
          d.health.limited ? 'Limited confidence' : d.health.label,
        ],
      ].map(([Icon, label, n, hint], i) => (
        <section key={label} className={'metric metric-' + i}>
          <div className="row">
            <i className={'tint t' + i}>
              <Icon size={18} />
            </i>
            {label}
          </div>
          <strong>{i < 3 ? <Value n={n} /> : n}</strong>
          <small>{hint}</small>
          {i === 4 && (
            <div className="scoreTrack" aria-hidden="true">
              <span style={{ width: d.health.score + '%' }} />
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
