import React, { useEffect, useRef, useState } from 'react'
import { api } from '../api'

const initial = { name: '', description: '', price: '', category: 'other', stock: '', image: null }

export default function ProductAdmin() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(initial)
  const [editing, setEditing] = useState(null)

  const load = async () => {
    setLoading(true); setError('')
    try { setProducts(await api.listProducts()) } catch (e) { setError(e.message || 'Failed to load') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault(); setError('')
    try {
      const data = { ...form }
      if (data.image && data.image instanceof File) data.image = data.image
      if (editing) {
        await api.updateProduct(editing._id, data)
      } else {
        await api.createProduct(data)
      }
      setForm(initial); setEditing(null)
      await load()
    } catch (e) { setError(e.message || 'Save failed') }
  }

  const startEdit = (p) => {
    setEditing(p)
    setForm({ name: p.name, description: p.description, price: p.price, category: p.category, stock: p.stock, image: null })
  }

  const remove = async (id) => {
    if (!confirm('Delete product?')) return
    try { await api.deleteProduct(id); await load() } catch (e) { setError(e.message || 'Delete failed') }
  }

  return (
    <div className="card">
      <div className="list-header">
        <h2>Admin Products {loading && <span className="muted">(loading...)</span>}</h2>
        <button className="secondary" onClick={load}>Refresh</button>
      </div>
      {error && <div className="error">{error}</div>}

      <form onSubmit={submit} className="grid">
        <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
        <input placeholder="Price" type="number" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required />
        <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
          <option value="fruits">Fruits</option>
          <option value="vegetables">Vegetables</option>
          <option value="dairy">Dairy</option>
          <option value="bakery">Bakery</option>
          <option value="meat">Meat</option>
          <option value="beverages">Beverages</option>
          <option value="other">Other</option>
        </select>
        <input placeholder="Stock" type="number" min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} required />
        <input placeholder="Image" type="file" accept="image/*" onChange={e => setForm({ ...form, image: e.target.files?.[0] || null })} />
        <textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ gridColumn: '1 / -1' }} />
        <div className="actions" style={{ gridColumn: '1 / -1' }}>
          <button type="submit">{editing ? 'Update' : 'Create'}</button>
          {editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setForm(initial) }}>Cancel</button>}
        </div>
      </form>

      <ul>
        {products.map(p => (
          <li key={p._id}>
            <div className="info">
              <strong>{p.name} - ₹{Number(p.price).toFixed(2)}</strong>
              <span className="muted">{p.category} · Stock: {p.stock}</span>
            </div>
            <div className="row-actions">
              <button className="secondary" onClick={() => startEdit(p)}>Edit</button>
              <button className="danger" onClick={() => remove(p._id)}>Delete</button>
            </div>
          </li>
        ))}
        {products.length === 0 && !loading && <li className="empty">No products</li>}
      </ul>
    </div>
  )
}
