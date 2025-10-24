import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../api'

export default function Checkout({ onPlaced }) {
  const [cart, setCart] = useState(null)
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')

  const total = useMemo(() => {
    if (!cart) return 0
    return cart.items.reduce((sum, i) => sum + Number(i.priceSnapshot) * Number(i.quantity), 0)
  }, [cart])

  useEffect(() => { api.getCart().then(setCart).catch(()=>{}) }, [])

  const placeOrder = async (e) => {
    e.preventDefault()
    setError('')
    setPlacing(true)
    try {
      const o = await api.checkout(address, phone)
      onPlaced && onPlaced(o)
    } catch (e) {
      setError(e.message || 'Checkout failed')
    } finally { setPlacing(false) }
  }

  return (
    <div className="card">
      <h2>Checkout</h2>
      {error && <div className="error">{error}</div>}
      <div className="grid">
        <textarea placeholder="Delivery address" value={address} onChange={e => setAddress(e.target.value)} required />
        <input type="tel" placeholder="Contact number" value={phone} onChange={e => setPhone(e.target.value)} required />
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h3>Order Summary</h3>
        <ul>
          {cart && cart.items.map(it => (
            <li key={it.product._id}>
              <div className="info">
                <strong>{it.product.name}</strong>
                <span className="muted">₹{Number(it.priceSnapshot).toFixed(2)} × {it.quantity}</span>
              </div>
            </li>
          ))}
          {cart && cart.items.length === 0 && <li className="empty">Cart is empty</li>}
        </ul>
        <div className="actions" style={{ justifyContent: 'flex-end' }}>
          <strong>Total: ₹{total.toFixed(2)}</strong>
        </div>
      </div>
      <div className="actions">
        <button onClick={placeOrder} disabled={placing || !cart || cart.items.length === 0}>Confirm Order</button>
      </div>
    </div>
  )
}
