import React, { lazy, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { api, Logo } from './ui'
import Landing from './Landing'
import '@fontsource-variable/inter'
import './style.css'
const App = lazy(() => import('./App'))
const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15000 } } })
function Auth({ signup, start, error, busy }) {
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
        password: z.string().min(8),
      }),
    ),
  })
  return (
    <main className="auth">
      <section>
        <Logo />
        <h1>{signup ? 'Create an account' : 'Welcome back'}</h1>
        <form onSubmit={handleSubmit((b) => start(signup ? 'auth/register' : 'auth/login', b))}>
          {signup && (
            <label>
              Full name
              <input {...register('name')} />
            </label>
          )}
          <label>
            Email
            <input type="email" {...register('email')} />
          </label>
          <label>
            Password
            <span className="password">
              <input type={show ? 'text' : 'password'} {...register('password')} />
              <button type="button" aria-label="Toggle password" onClick={() => toggle(!show)}>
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
    </main>
  )
}
function Root() {
  let navigate = useNavigate(),
    [busy, set] = useState(false),
    [error, warn] = useState('')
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
  let props = { start, error, busy }
  return (
    <Suspense fallback={<div className="loading" />}>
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
