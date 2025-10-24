import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'

const COLORS = ['#16a34a', '#facc15', '#84cc16', '#f59e0b', '#22c55e']

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null)
  const [monthly, setMonthly] = useState([])
  const [top, setTop] = useState([])
  const [error, setError] = useState('')
  const [range, setRange] = useState({ start: '', end: '' })
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setError(''); setLoading(true)
    try {
      const params = { start: range.start || undefined, end: range.end || undefined }
      const s = await api.analyticsSummary(params);
      const m = await api.analyticsMonthlyRevenue(params);
      const t = await api.analyticsTopProducts(5, params);
      setSummary(s)
      setMonthly((m.data || []).map(d => ({ label: `${d._id?.y}-${String(d._id?.m).padStart(2,'0')}`, revenue: d.revenue })))
      setTop(t.data || [])
    } catch (e) { setError(e.message || 'Failed to load analytics') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const maxRevenue = useMemo(() => monthly.reduce((mx, r) => Math.max(mx, r.revenue), 0), [monthly])

  return (
    <div>
      <div className="list-header">
        <h2>Dashboard</h2>
        <div className="actions">
          <input type="date" value={range.start} onChange={e => setRange(r => ({ ...r, start: e.target.value }))} />
          <input type="date" value={range.end} onChange={e => setRange(r => ({ ...r, end: e.target.value }))} />
          <button className="secondary" onClick={load} disabled={loading}>Apply</button>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {summary && (
        <div className="grid">
          <div className="card"><strong>Total Sales</strong><div style={{ fontSize: 24 }}>₹{Number(summary.totalSales).toFixed(2)}</div></div>
          <div className="card"><strong>Total Orders</strong><div style={{ fontSize: 24 }}>{summary.totalOrders}</div></div>
          <div className="card"><strong>Active Orders</strong><div style={{ fontSize: 24 }}>{summary.activeOrders}</div></div>
          <div className="card"><strong>Low Stock</strong><div style={{ fontSize: 24 }}>{summary.stock.lowStock}/{summary.stock.totalProducts}</div></div>
        </div>
      )}

      <div className="card">
        <h3>Monthly Revenue</h3>
        {monthly.length === 0 ? (
          <div className="muted">No data</div>
        ) : (
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={monthly} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="#16a34a" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Top Selling Items</h3>
        {top.length === 0 ? (
          <div className="muted">No data</div>
        ) : (
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie dataKey="qty" data={top} nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  {top.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
