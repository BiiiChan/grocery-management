import React, { useEffect, useState } from 'react'
import { api } from '../api'

export default function ProductDetail({ product, onBack, onAdded }) {
  const [qty, setQty] = useState(1)
  const [full, setFull] = useState(product)
  const [error, setError] = useState('')
  const [reviews, setReviews] = useState([])
  const [avg, setAvg] = useState(0)
  const [myRating, setMyRating] = useState(5)
  const [myComment, setMyComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let m = true
    api.getProduct(product._id).then(p => { if (m) setFull(p) }).catch(()=>{})
    api.get(`/api/products/${product._id}/reviews`).then(r => { if (m) { setAvg(r.averageRating || 0); setReviews(r.reviews || []) } }).catch(()=>{})
    return () => { m = false }
  }, [product._id])

  const add = async () => {
    setError('')
    try {
      await api.addToCart(full._id, qty)
      onAdded && onAdded()
    } catch (e) { setError(e.message || 'Failed to add to cart') }
  }

  const submitReview = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await api.post(`/api/products/${full._id}/reviews`, { rating: Number(myRating), comment: myComment })
      setAvg(res.averageRating || 0)
      setReviews(res.reviews || [])
      setMyComment('')
    } catch (e) {
      setError(e.message || 'Failed to submit review')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="card">
      <div className="actions" style={{ justifyContent: 'space-between' }}>
        <h2>{full.name}</h2>
        <button className="secondary" onClick={onBack}>Back</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="grid">
        <div>
          {full.imageUrl ? (
            <img src={full.imageUrl} alt={full.name} style={{ maxWidth: '100%', borderRadius: 8, border: '1px solid #334155' }} />
          ) : (
            <div className="muted">No image</div>
          )}
        </div>
        <div>
          <p>{full.description || 'No description'}</p>
          <p><strong>Price:</strong> {full.discountPercent > 0 ? (
            <>
              <span className="muted" style={{ textDecoration: 'line-through', marginRight: 8 }}>₹{Number(full.price).toFixed(2)}</span>
              <span>₹{Number(full.effectivePrice ?? full.price).toFixed(2)}</span>
              <span className="badge" style={{ marginLeft: 8 }}>-{Number(full.discountPercent).toFixed(0)}%</span>
            </>
          ) : (
            <>₹{Number(full.price).toFixed(2)}</>
          )}
          </p>
          <p><strong>Category:</strong> {full.category}</p>
          <p><strong>Stock:</strong> {full.stock}</p>
          <p><strong>Average Rating:</strong> {avg?.toFixed?.(1) ?? Number(avg).toFixed(1)} ⭐ ({reviews.length})</p>
          <div className="actions">
            <input type="number" min="1" value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value||1)))} />
            <button onClick={add} disabled={full.stock <= 0}>Add to cart</button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Reviews</h3>
        <form onSubmit={submitReview} className="grid" style={{ gridTemplateColumns: '1fr 3fr' }}>
          <select value={myRating} onChange={e => setMyRating(e.target.value)}>
            <option value={5}>5 - Excellent</option>
            <option value={4}>4 - Good</option>
            <option value={3}>3 - Average</option>
            <option value={2}>2 - Poor</option>
            <option value={1}>1 - Bad</option>
          </select>
          <input placeholder="Write a short review..." value={myComment} onChange={e => setMyComment(e.target.value)} />
          <div className="actions" style={{ gridColumn: '1 / -1' }}>
            <button type="submit" disabled={submitting}>Submit Review</button>
          </div>
        </form>

        <ul>
          {reviews.map((r, idx) => (
            <li key={idx}>
              <div className="info">
                <strong>{'⭐'.repeat(Number(r.rating || 0))} <span className="muted">{new Date(r.createdAt).toLocaleDateString()}</span></strong>
                {r.comment && <span className="muted">{r.comment}</span>}
              </div>
            </li>
          ))}
          {reviews.length === 0 && <li className="empty">No reviews yet</li>}
        </ul>
      </div>
    </div>
  )
}
