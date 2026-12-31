import React, { lazy, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { api, Logo, Skeleton } from './ui'
import Landing from './Landing'
import '@fontsource-variable/inter'
import './style.css'
import './polish.css'
const App = lazy(() => import('./App'))
const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15000 } } })
function Auth({ signup, start, error, busy, clearError }) {
  let [show, toggle] = useState(false)
  let {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(
      z.object({
        ...(signup && { name: z.string().trim().min(1) }),
        email: z.email(),
        password: z.string().min(8, 'Use at least 8 characters for your password.'),
      }),
    ),
  })
  return (
    <main className="auth">
      <div className="authFrame">
        <div className="authArt">
          <Logo />
          <h2>
            Know what you pay.
            <br />
            <em>Discover what you waste.</em>
          </h2>
          <p>See recurring costs, compare usage and plan your next renewal.</p>
        </div>
        <section>
          <h1>{signup ? 'Create an account' : 'Welcome back'}</h1>
          <p>
            {signup
              ? 'Start tracking your subscriptions in one place.'
              : 'Sign in to your LeakLens workspace.'}
          </p>
          <form
            onInput={clearError}
            onSubmit={handleSubmit((b) => start(signup ? 'auth/register' : 'auth/login', b))}
          >
            {signup && (
              <label>
                Full name
                <input autoComplete="name" placeholder="Your name" {...register('name')} />
              </label>
            )}
            <label>
              Email
              <input
                autoComplete="email"
                placeholder="you@example.com"
                type="email"
                {...register('email')}
              />
            </label>
            <label>
              Password
              <span className="password">
                <input
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder={signup ? 'At least 8 characters' : 'Your password'}
                  type={show ? 'text' : 'password'}
                  {...register('password')}
                />
                <button
                  type="button"
                  aria-label="Toggle password"
                  aria-pressed={show}
                  onClick={() => toggle(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </label>
            <small role="alert">{error || Object.values(errors)[0]?.message}</small>
            <button className="primary" disabled={busy}>
              {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <Link to={signup ? '/login' : '/register'}>
            {signup ? 'Already registered? Sign in' : 'Create an account'}
          </Link>
          <button disabled={busy} onClick={() => start('demo/start')}>
            Try live demo
          </button>
        </section>
      </div>
    </main>
  )
}
function Root() {
  const { pathname } = useLocation()
  let navigate = useNavigate(),
    [busy, set] = useState(false),
    [error, warn] = useState('')
  React.useEffect(() => warn(''), [pathname])
  async function start(path, b) {
    if (busy) return
    set(true)
    warn('')
    try {
      await api.post('/' + path, b)
      client.clear()
      navigate('/app')
    } catch (e) {
      warn(e.message)
    } finally {
      set(false)
    }
  }
  let props = { start, error, busy, clearError: () => warn('') }
  return (
    <Suspense fallback={<Skeleton />}>
      <Routes>
        <Route path="/app/*" element={<App />} />
        <Route path="/login" element={<Auth key="in" {...props} />} />
        <Route path="/register" element={<Auth key="up" signup {...props} />} />
        <Route path="*" element={<Landing {...props} />} />
      </Routes>
    </Suspense>
  )
}
createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <Root />
    </BrowserRouter>
  </QueryClientProvider>,
)
