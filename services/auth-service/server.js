import { appFor, serve, ok, fail, env } from '../../packages/shared/http.js'
import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { randomBytes, createHash } from 'node:crypto'
import { z } from 'zod'
const secret = z.string().min(32).parse(env.JWT_SECRET)
const User = mongoose.model(
  'User',
  new mongoose.Schema(
    {
      name: { type: String, required: true },
      email: { type: String, unique: true, required: true },
      hash: String,
      version: { type: Number, default: 0 },
      expires: { type: Date, expires: 0 },
    },
    { timestamps: true },
  ),
)
const Credential = mongoose.model(
  'ExtensionCredential',
  new mongoose.Schema(
    {
      owner: { type: String, unique: true },
      digest: { type: String, unique: true },
      expires: { type: Date, expires: 0 },
    },
    { timestamps: true },
  ),
)
const digest = (x) => createHash('sha256').update(x).digest('hex')
const name = z.string().trim().min(1).max(60),
  password = z
    .string()
    .min(8)
    .refine((x) => Buffer.byteLength(x) <= 72, 'Maximum 72 bytes')
const credentials = z.strictObject({ email: z.email().max(254).toLowerCase(), password })
const profile = (u) => ({
  id: u.id,
  name: u.name,
  email: u.expires ? '' : u.email,
  expires: u.expires,
})
const app = appFor('auth')
function session(r, u) {
  ok(r, {
    user: profile(u),
    token: jwt.sign({ sub: u.id, v: u.version }, secret, { expiresIn: u.expires ? '2h' : '7d' }),
  })
}
app.post('/auth/register', async (q, r) => {
  let b = credentials.extend({ name }).parse(q.body)
  try {
    session(
      r,
      await User.create({ name: b.name, email: b.email, hash: await bcrypt.hash(b.password, 12) }),
    )
  } catch (e) {
    if (e.code === 11000) fail(409, 'Email already registered')
    throw e
  }
})
app.post('/auth/login', async (q, r) => {
  let b = credentials.parse(q.body),
    u = await User.findOne({ email: b.email })
  if (!u?.hash || !(await bcrypt.compare(b.password, u.hash)))
    fail(401, 'Invalid email or password')
  session(r, u)
})
app.post('/demo/start', async (q, r) =>
  session(
    r,
    await User.create({
      name: 'Aarav Sharma',
      email: randomBytes(24).toString('hex'),
      expires: Date.now() + 7200000,
    }),
  ),
)
app.post('/verify', async (q, r) => {
  let payload
  try {
    payload = jwt.verify(q.body.token, secret, { algorithms: ['HS256'] })
  } catch {
    fail(401, 'Please sign in again')
  }
  let u = await User.findOne({ _id: payload.sub, version: payload.v })
  if (!u || u.expires <= new Date()) fail(401, 'Session expired')
  ok(r, profile(u))
})
app.post('/credential', async (q, r) => {
  let c = await Credential.findOne({ digest: digest(q.body.token), expires: { $gt: new Date() } })
  if (!c) fail(401, 'Reconnect extension')
  ok(r, c.owner)
})
app.use(async (q, r, next) => {
  q.user = await User.findById(q.uid)
  if (!q.user) fail(401, 'Sign in again')
  next()
})
app.post('/auth/logout', async (q, r) => {
  await User.updateOne({ _id: q.uid }, { $inc: { version: 1 } })
  ok(r, true)
})
app.delete('/extension/revoke', async (q, r) => {
  await Credential.deleteOne({ owner: q.uid })
  ok(r, true)
})
app.use((q, r, next) => {
  if (q.user.expires) fail(403, 'Requires a personal account')
  next()
})
app.post('/extension/link', async (q, r) => {
  let token = randomBytes(32).toString('hex')
  await Credential.updateOne(
    { owner: q.uid },
    { digest: digest(token), expires: Date.now() + 2592000000 },
    { upsert: true },
  )
  ok(r, { token })
})
app.patch('/auth/profile', async (q, r) => {
  let b = z
    .strictObject({ name, password: password.optional(), current: z.string().optional() })
    .parse(q.body)
  let u = q.user
  u.name = b.name
  if (b.password) {
    if (!(await bcrypt.compare(b.current || '', u.hash))) fail(400, 'Current password incorrect')
    u.hash = await bcrypt.hash(b.password, 12)
    u.version++
    await Credential.deleteOne({ owner: u.id })
  }
  await u.save()
  session(r, u)
})
await serve(app, 4001, 'auth')
