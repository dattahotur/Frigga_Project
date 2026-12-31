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
  '#5375de',
  '#9674d4',
  '#e7a341',
  '#fb7185',
  '#2dd4bf',
  '#94a3b8',
  '#475569',
  '#a3e635',
  '#2563eb',
  '#ea580c',
]
const tip = {
  border: '1px solid #dfe6e7',
  borderRadius: 10,
  boxShadow: '0 6px 20px #09271f14',
  padding: '10px 14px',
  fontWeight: 600,
}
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
        <XAxis
          padding={{ left: 8, right: 8 }}
          tick={{ fill: '#56657a' }}
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tickMargin={10}
        />
        <YAxis
          padding={{ bottom: 8, top: 6 }}
          tick={{ fill: '#56657a' }}
          width={62}
          tickFormatter={(n) => (n >= 100000 ? '₹' + +(n / 100000).toFixed(1) + 'k' : money(n))}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={tip}
          itemStyle={{ color: '#047857' }}
          cursor={{ stroke: '#78978d', strokeDasharray: '4 4' }}
          formatter={money}
        />
        <Area
          type="monotone"
          isAnimationActive={false}
          name={label}
          dataKey="value"
          stroke="#059669"
          fill="url(#fill)"
          activeDot={{ r: 6, stroke: '#fff', strokeWidth: 3 }}
          strokeWidth={2.6}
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
      <div className="categoryRing">
        <div className="ringLabel">
          <b>{data.length}</b>
          <small>Categories</small>
        </div>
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
            <Tooltip contentStyle={tip} formatter={money} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div>
        {data.map((x, i) => (
          <div className="between" key={x.name}>
            <small>
              <span className="swatch" style={{ backgroundColor: colors[i] }} />
              {x.name}
            </small>
            {money(x.value)}
          </div>
        ))}
      </div>
    </div>
  )
}
