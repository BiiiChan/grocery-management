import React, { useEffect, useMemo, useState } from 'react'
import { api, setToken, getToken } from './api'
import ProductList from './components/ProductList.jsx'
import ProductDetail from './components/ProductDetail.jsx'
import Cart from './components/Cart.jsx'
import ProductAdmin from './components/ProductAdmin.jsx'
import OffersAdmin from './components/OffersAdmin.jsx'
import Checkout from './components/Checkout.jsx'
import { MyOrders, AdminOrders } from './components/Orders.jsx'
import AdminDashboard from './components/AdminDashboard.jsx'

export default function App() {
  const emptyForm = useMemo(() => ({ name: '', quantity: 1, unit: 'pcs', category: 'general', purchased: false }), [])
  const [items, setItems] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [auth, setAuth] = useState({ name: '', email: '', password: '', role: 'user' })
  const [user, setUser] = useState(() => {
    try { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null } catch { return null }
  })
  const [tab, setTab] = useState('browse')
  const [selectedProduct, setSelectedProduct] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.get('/api/groceries')
      setItems(data)
    } catch (e) {
      setError(e.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (getToken()) load() }, [])

  const doAuth = async (e) => {
    e.preventDefault()
    setError('')
    try {
      let res
      if (authMode === 'login') {
        res = await api.login(auth.email, auth.password)
      } else {
        res = await api.register(auth.name, auth.email, auth.password, auth.role)
      }
      setToken(res.token)
      setUser(res.user)
      localStorage.setItem('user', JSON.stringify(res.user))
      await load()
    } catch (e) {
      setError(e.message || 'Authentication failed')
    }
  }

  const logout = () => {
    setToken('')
    setUser(null)
    localStorage.removeItem('user')
    setItems([])
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      if (editingId) {
        await api.put(`/api/groceries/${editingId}`, form)
      } else {
        await api.post('/api/groceries', form)
      }
      setForm(emptyForm)
      setEditingId(null)
      await load()
    } catch (e) {
      setError(e.message || 'Failed to save')
    }
  }

  const startEdit = (it) => {
    setEditingId(it._id)
    setForm({ name: it.name, quantity: it.quantity, unit: it.unit, category: it.category, purchased: it.purchased })
  }

  const remove = async (id) => {
    if (!confirm('Delete this item?')) return
    try {
      await api.del(`/api/groceries/${id}`)
      await load()
    } catch (e) {
      setError(e.message || 'Failed to delete')
    }
  }

  const togglePurchased = async (it) => {
    try {
      await api.put(`/api/groceries/${it._id}`, { purchased: !it.purchased })
      await load()
    } catch (e) {
      setError(e.message || 'Failed to update')
    }
  }

  const seedGroceries = async () => {
    try {
      await api.post('/api/groceries/seed', {})
      await load()
    } catch (e) {
      setError(e.message || 'Failed to seed sample groceries')
    }
  }

  if (!user || !getToken()) {
    return (
      <div className="container">
        <h1>Grocery Management</h1>
        {error && <div className="error">{error}</div>}
        <div className="card">
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button className={authMode === 'login' ? '' : 'secondary'} onClick={() => setAuthMode('login')}>Login</button>
            <button className={authMode === 'register' ? '' : 'secondary'} onClick={() => setAuthMode('register')}>Register</button>
          </div>
          <form onSubmit={doAuth}>
            {authMode === 'register' && (
              <div className="grid">
                <input placeholder="Name" value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} required />
                <select value={auth.role} onChange={e => setAuth({ ...auth, role: e.target.value })}>
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            )}
            <div className="grid">
              <input type="email" placeholder="Email" value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} required />
              <input type="password" placeholder="Password" value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} required />
            </div>
            <div className="actions">
              <button type="submit">{authMode === 'login' ? 'Login' : 'Create Account'}</button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <h1>Grocery Management</h1>
      <div className="actions" style={{ justifyContent: 'space-between', marginTop: -8 }}>
        <div className="muted">Signed in as {user.name} ({user.role})</div>
        <button className="secondary" onClick={logout}>Logout</button>
      </div>
      {error && <div className="error">{error}</div>}

      <nav className="tabs">
        <button className={tab === 'browse' ? 'active' : ''} onClick={() => { setTab('browse'); setSelectedProduct(null) }}>Browse</button>
        <button className={tab === 'cart' ? 'active' : ''} onClick={() => setTab('cart')}>Cart</button>
        <button className={tab === 'checkout' ? 'active' : ''} onClick={() => setTab('checkout')}>Checkout</button>
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>My Orders</button>
        <button className={tab === 'groceries' ? 'active' : ''} onClick={() => setTab('groceries')}>Groceries</button>
        {user.role === 'admin' && <button className={tab === 'admin' ? 'active' : ''} onClick={() => setTab('admin')}>Admin</button>}
        {user.role === 'admin' && <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>Dashboard</button>}
        {user.role === 'admin' && <button className={tab === 'offers' ? 'active' : ''} onClick={() => setTab('offers')}>Offers</button>}
        {user.role === 'admin' && <button className={tab === 'adminOrders' ? 'active' : ''} onClick={() => setTab('adminOrders')}>Admin Orders</button>}
      </nav>

      {tab === 'browse' && (
        selectedProduct ? (
          <ProductDetail product={selectedProduct} onBack={() => setSelectedProduct(null)} onAdded={() => setTab('cart')} />
        ) : (
          <ProductList onSelect={(p) => setSelectedProduct(p)} isAdmin={user.role === 'admin'} />
        )
      )}

      {tab === 'cart' && (
        <>
          <Cart />
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button onClick={() => setTab('checkout')}>Proceed to Checkout</button>
          </div>
        </>
      )}

      {tab === 'checkout' && <Checkout onPlaced={() => setTab('orders')} />}

      {tab === 'orders' && <MyOrders />}

      {tab === 'admin' && user.role === 'admin' && <ProductAdmin />}
      {tab === 'offers' && user.role === 'admin' && <OffersAdmin />}
      {tab === 'dashboard' && user.role === 'admin' && <AdminDashboard />}
      {tab === 'adminOrders' && user.role === 'admin' && <AdminOrders />}

      {tab === 'groceries' && (
      <>
      <form className="card" onSubmit={submit}>
        <h2>{editingId ? 'Edit Item' : 'Add Item'}</h2>
        <div className="grid">
          <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          <input type="number" min="0" placeholder="Quantity" value={form.quantity} onChange={e => setForm({ ...form, quantity: Number(e.target.value) })} required />
          <input placeholder="Unit" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} />
          <input placeholder="Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
          <label className="checkbox">
            <input type="checkbox" checked={form.purchased} onChange={e => setForm({ ...form, purchased: e.target.checked })} />
            Purchased
          </label>
        </div>
        <div className="actions">
          <button type="submit">{editingId ? 'Update' : 'Add'}</button>
          {editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyForm) }}>Cancel</button>}
        </div>
      </form>

      <div className="list card">
        <div className="list-header">
          <h2>Items {loading && <span className="muted">(loading...)</span>}</h2>
          <div className="actions">
            <button className="secondary" onClick={load}>Refresh</button>
            <button onClick={seedGroceries}>Seed Sample Groceries</button>
          </div>
        </div>
        <ul>
          {items.map(it => (
            <li key={it._id} className={it.purchased ? 'done' : ''}>
              <div className="info">
                <strong>{it.name}</strong>
                <span className="muted">{it.quantity} {it.unit} · {it.category}</span>
              </div>
              <div className="row-actions">
                <button onClick={() => togglePurchased(it)}>{it.purchased ? 'Unmark' : 'Mark'}</button>
                <button className="secondary" onClick={() => startEdit(it)}>Edit</button>
                <button className="danger" onClick={() => remove(it._id)}>Delete</button>
              </div>
            </li>
          ))}
          {items.length === 0 && !loading && <li className="empty">No items yet</li>}
        </ul>
      </div>
      </>
      )}
    </div>
  )
}
