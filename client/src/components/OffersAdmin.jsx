import React, { useEffect, useState } from 'react'
import { api } from '../api'

const initial = {
  title: '',
  description: '',
  discountPercent: 10,
  categories: '',
  products: '',
  startAt: '',
  endAt: '',
  active: true
}

export default function OffersAdmin() {
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(initial)
  const [editing, setEditing] = useState(null)

  const load = async () => {
    setLoading(true); setError('')
    try { setOffers(await api.listOffers()) } catch (e) { setError(e.message || 'Failed to load offers') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const toPayload = (f) => ({
    title: f.title,
    description: f.description,
    discountPercent: Number(f.discountPercent),
    categories: (f.categories || '').split(',').map(s => s.trim()).filter(Boolean),
    products: (f.products || '').split(',').map(s => s.trim()).filter(Boolean),
    startAt: f.startAt ? new Date(f.startAt) : new Date(),
    endAt: f.endAt ? new Date(f.endAt) : new Date(),
    active: !!f.active
  })

  const submit = async (e) => {
    e.preventDefault(); setError('')
    try {
      if (editing) await api.updateOffer(editing._id, toPayload(form))
      else await api.createOffer(toPayload(form))
      setForm(initial); setEditing(null)
      await load()
    } catch (e) { setError(e.message || 'Save failed') }
  }

  const startEdit = (o) => {
    setEditing(o)
    setForm({
      title: o.title || '',
      description: o.description || '',
      discountPercent: o.discountPercent || 10,
      categories: (o.categories || []).join(', '),
      products: (o.products || []).join(', '),
      startAt: o.startAt ? new Date(o.startAt).toISOString().slice(0,16) : '',
      endAt: o.endAt ? new Date(o.endAt).toISOString().slice(0,16) : '',
      active: !!o.active
    })
  }

  const remove = async (id) => {
    if (!confirm('Delete offer?')) return
    try { await api.deleteOffer(id); await load() } catch (e) { setError(e.message || 'Delete failed') }
  }

  return (
    <div className="card">
      <div className="list-header">
        <h2>Admin Offers {loading && <span className="muted">(loading...)</span>}</h2>
        <button className="secondary" onClick={load}>Refresh</button>
      </div>
      {error && <div className="error">{error}</div>}

      <form onSubmit={submit} className="grid">
        <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
        <input placeholder="Discount %" type="number" min="1" max="100" value={form.discountPercent} onChange={e => setForm({ ...form, discountPercent: e.target.value })} required />
        <input placeholder="Categories (comma-separated)" value={form.categories} onChange={e => setForm({ ...form, categories: e.target.value })} />
        <input placeholder="Product IDs (comma-separated)" value={form.products} onChange={e => setForm({ ...form, products: e.target.value })} />
        <input type="datetime-local" value={form.startAt} onChange={e => setForm({ ...form, startAt: e.target.value })} />
        <input type="datetime-local" value={form.endAt} onChange={e => setForm({ ...form, endAt: e.target.value })} />
        <label className="checkbox"><input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} /> Active</label>
        <textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ gridColumn: '1 / -1' }} />
        <div className="actions" style={{ gridColumn: '1 / -1' }}>
          <button type="submit">{editing ? 'Update' : 'Create'}</button>
          {editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setForm(initial) }}>Cancel</button>}
        </div>
      </form>

      <ul>
        {offers.map(o => (
          <li key={o._id}>
            <div className="info">
              <strong>{o.title} — {o.discountPercent}%</strong>
              <span className="muted">{new Date(o.startAt).toLocaleString()} → {new Date(o.endAt).toLocaleString()} {o.active ? '(active)' : '(inactive)'}</span>
            </div>
            <div className="row-actions">
              <button className="secondary" onClick={() => startEdit(o)}>Edit</button>
              <button className="danger" onClick={() => remove(o._id)}>Delete</button>
            </div>
          </li>
        ))}
        {offers.length === 0 && !loading && <li className="empty">No offers</li>}
      </ul>
    </div>
  )
}
