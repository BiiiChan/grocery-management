import React, { useEffect, useState } from 'react'
import { api } from '../api'

export function MyOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true); setError('')
    try { setOrders(await api.myOrders()) } catch (e) { setError(e.message || 'Failed to load') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  return (
    <div className="card">
      <div className="list-header"><h2>My Orders {loading && <span className="muted">(loading...)</span>}</h2><button className="secondary" onClick={load}>Refresh</button></div>
      {error && <div className="error">{error}</div>}
      <ul>
        {orders.map(o => (
          <li key={o._id}>
            <div className="info">
              <strong>#{o._id.slice(-6)} · {o.status}</strong>
              <span className="muted">{new Date(o.createdAt).toLocaleString()} · ₹{Number(o.total).toFixed(2)}</span>
            </div>
          </li>
        ))}
        {orders.length === 0 && !loading && <li className="empty">No orders yet</li>}
      </ul>
    </div>
  )
}

export function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true); setError('')
    try { setOrders(await api.adminOrders()) } catch (e) { setError(e.message || 'Failed to load') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const update = async (id, status) => {
    try { await api.updateOrderStatus(id, status); await load() } catch (e) { setError(e.message || 'Failed to update') }
  }

  return (
    <div className="card">
      <div className="list-header"><h2>All Orders {loading && <span className="muted">(loading...)</span>}</h2><button className="secondary" onClick={load}>Refresh</button></div>
      {error && <div className="error">{error}</div>}
      <ul>
        {orders.map(o => (
          <li key={o._id}>
            <div className="info">
              <strong>#{o._id.slice(-6)} · {o.status}</strong>
              <span className="muted">{o.user?.name || 'User'} · ₹{Number(o.total).toFixed(2)}</span>
            </div>
            <div className="row-actions">
              <select value={o.status} onChange={e => update(o._id, e.target.value)}>
                <option>Pending</option>
                <option>Shipped</option>
                <option>Delivered</option>
              </select>
            </div>
          </li>
        ))}
        {orders.length === 0 && !loading && <li className="empty">No orders</li>}
      </ul>
    </div>
  )
}
