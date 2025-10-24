import React, { useEffect, useMemo, useState } from 'react'
import { api, getToken } from '../api'
import { io } from 'socket.io-client'

export default function Cart() {
  const [cart, setCart] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const total = useMemo(() => {
    if (!cart) return 0
    return cart.items.reduce((sum, i) => sum + Number(i.priceSnapshot) * Number(i.quantity), 0)
  }, [cart])

  const load = async () => {
    setLoading(true); setError('')
    try { const c = await api.getCart(); setCart(c) } catch (e) { setError(e.message || 'Failed to load cart') } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    const token = getToken && getToken()
    const socket = io('http://localhost:5000', { auth: { token } })
    socket.on('connect_error', () => {})
    socket.on('cart:update', (nextCart) => {
      setCart(nextCart)
    })
    return () => {
      try { socket.disconnect() } catch (e) {}
    }
  }, [])

  const updateQty = async (pid, qty) => {
    try { const c = await api.updateCartItem(pid, qty); setCart(c) } catch (e) { setError(e.message || 'Failed to update') }
  }
  const remove = async (pid) => {
    try { const c = await api.removeCartItem(pid); setCart(c) } catch (e) { setError(e.message || 'Failed to remove') }
  }
  const clear = async () => {
    try { const c = await api.clearCart(); setCart(c) } catch (e) { setError(e.message || 'Failed to clear') }
  }

  return (
    <div className="card">
      <div className="list-header">
        <h2>Shopping Cart {loading && <span className="muted">(loading...)</span>}</h2>
        <div className="actions"><button className="secondary" onClick={load}>Refresh</button><button className="danger" onClick={clear}>Clear</button></div>
      </div>
      {error && <div className="error">{error}</div>}
      <ul>
        {cart && cart.items.map(it => (
          <li key={it.product._id}>
            <div className="info">
              <strong>{it.product.name}</strong>
              <span className="muted">₹{Number(it.priceSnapshot).toFixed(2)} × {it.quantity}</span>
            </div>
            <div className="row-actions">
              <input type="number" min="0" value={it.quantity} onChange={e => updateQty(it.product._id, Math.max(0, Number(e.target.value||0)))} />
              <button className="danger" onClick={() => remove(it.product._id)}>Remove</button>
            </div>
          </li>
        ))}
        {cart && cart.items.length === 0 && <li className="empty">Cart is empty</li>}
      </ul>
      <div className="actions" style={{ justifyContent: 'flex-end' }}>
        <strong>Total: ₹{total.toFixed(2)}</strong>
      </div>
    </div>
  )
}
