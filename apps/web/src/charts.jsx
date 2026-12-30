import React from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { money } from './ui'
const colors = [
  '#059669',
  '#60a5fa',
  '#a78bfa',
  '#fbbf24',
  '#fb7185',
  '#2dd4bf',
  '#94a3b8',
  '#475569',
  '#a3e635',
  '#2563eb',
  '#ea580c',
]
export function Trend({ data, label = 'Spending' }) {
  return (
    <ResponsiveContainer width="100%" height={215} minWidth={0}>
      <AreaChart data={data} margin={{ top: 12, right: 15, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity=".32" />
            <stop offset="100%" stopColor="#10b981" stopOpacity=".01" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#dfe7ed" />
        <XAxis dataKey="name" axisLine={false} tickLine={false} tickMargin={10} />
        <YAxis
          width={68}
          tickFormatter={(n) => (n >= 100000 ? '₹' + +(n / 100000).toFixed(1) + 'k' : money(n))}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip formatter={money} />
        <Area
          type="monotone"
          isAnimationActive={false}
          name={label}
          dataKey="value"
          stroke="#059669"
          fill="url(#fill)"
          strokeWidth={3}
          dot={{ r: 4, fill: 'white', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
export function Donut({ categories }) {
  let data = Object.entries(categories).map(([name, value]) => ({ name, value }))
  return (
    <div className="donut">
      <ResponsiveContainer width="100%" height={174}>
        <PieChart>
          <Pie
            isAnimationActive={false}
            data={data}
            dataKey="value"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={2}
          >
            {data.map((d, i) => (
              <Cell key={d.name} fill={colors[i]} />
            ))}
          </Pie>
          <Tooltip formatter={money} />
        </PieChart>
      </ResponsiveContainer>
      <div>
        {data.map((x, i) => (
          <div className="between" key={x.name}>
            <small>
              <b style={{ color: colors[i] }}>● </b>
              {x.name}
            </small>
            {money(x.value)}
          </div>
        ))}
      </div>
    </div>
  )
}
