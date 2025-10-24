import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../api'

export default function ProductList({ onSelect, isAdmin }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.listProducts({ q, category, minPrice, maxPrice })
      setProducts(data)
    } catch (e) { setError(e.message || 'Failed to load') } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="card">
      <div className="list-header">
        <h2>Browse Products {loading && <span className="muted">(loading...)</span>}</h2>
        <button className="secondary" onClick={load}>Refresh</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="grid">
        <input placeholder="Search name..." value={q} onChange={e => setQ(e.target.value)} />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          <option value="fruits">Fruits</option>
          <option value="vegetables">Vegetables</option>
          <option value="dairy">Dairy</option>
          <option value="bakery">Bakery</option>
          <option value="meat">Meat</option>
          <option value="beverages">Beverages</option>
          <option value="other">Other</option>
        </select>
        <input type="number" min="0" placeholder="Min price" value={minPrice} onChange={e => setMinPrice(e.target.value)} />
        <input type="number" min="0" placeholder="Max price" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
      </div>
      <div className="actions">
        <button onClick={load}>Search</button>
      </div>
      <ul>
        {products.map(p => (
          <li key={p._id}>
            <div className="info">
              <strong>
                {p.name} - {p.discountPercent > 0 ? (
                  <>
                    <span className="muted" style={{ textDecoration: 'line-through', marginRight: 8 }}>₹{Number(p.price).toFixed(2)}</span>
                    <span>₹{Number(p.effectivePrice ?? p.price).toFixed(2)}</span>
                    <span className="badge" style={{ marginLeft: 8 }}>-{Number(p.discountPercent).toFixed(0)}%</span>
                  </>
                ) : (
                  <>₹{Number(p.price).toFixed(2)}</>
                )}
              </strong>
              <span className="muted">{p.category} · Stock: {p.stock}</span>
            </div>
            <div className="row-actions">
              <button onClick={() => onSelect(p)}>Details</button>
            </div>
          </li>
        ))}
        {products.length === 0 && !loading && <li className="empty">No products</li>}
      </ul>
    </div>
  )
}
