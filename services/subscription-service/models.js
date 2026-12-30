import mongoose from 'mongoose'
import { z } from 'zod'
import { categories, cycles, day } from '../../packages/shared/catalog.js'
export const money = z.int().min(1).max(1000000000)
export const input = z
  .strictObject({
    name: z.string().trim().min(1).max(60),
    category: z.enum(categories),
    amount: money,
    currency: z.literal('INR').default('INR'),
    cycle: z.enum(Object.keys(cycles)),
    start: z.iso.date().refine((x) => x <= day(), 'Start cannot be in the future'),
    renewal: z.iso.date(),
    auto: z.boolean().default(true),
    trial: z.iso.date().nullable().default(null),
    status: z.enum(['Active', 'Cancelled']).default('Active'),
    payment: z
      .string()
      .max(32)
      .regex(/^[^0-9]*$/, 'Label only, without numbers')
      .default(''),
    domain: z.union([z.hostname(), z.literal('')]).default(''),
    benefits: z.array(z.string().trim().min(1).max(50)).max(16).default([]),
    notes: z.string().max(500).default(''),
  })
  .refine(
    (x) => x.start <= x.renewal && (!x.trial || x.trial >= x.start),
    'Check renewal and trial dates',
  )
function model(name, fields, index, unique = false) {
  let schema = new mongoose.Schema(
    { owner: { type: String, required: true }, expires: { type: Date, expires: 0 }, ...fields },
    { timestamps: true, versionKey: false },
  )
  schema.index({ owner: 1, ...index }, { unique })
  if (name === 'UsageEvent') schema.index({ owner: 1, plan: 1, time: -1 })
  return mongoose.model(name, schema)
}
export const Plan = model(
  'Subscription',
  {
    name: { type: String, required: true },
    category: String,
    amount: { type: Number, min: 1, required: true },
    currency: String,
    cycle: String,
    start: String,
    renewal: String,
    auto: Boolean,
    trial: String,
    status: String,
    payment: String,
    domain: String,
    benefits: [String],
    notes: String,
    activated: String,
  },
  { status: 1 },
)
export const Event = model(
  'UsageEvent',
  {
    plan: { type: String, required: true },
    eventId: { type: String, required: true },
    time: { type: Date, required: true },
    source: String,
  },
  { eventId: 1 },
  true,
)

export const Budget = model('Budget', { amount: Number }, {}, true)
export const Dismiss = model('DismissedRecommendation', { key: String }, { key: 1 }, true)
