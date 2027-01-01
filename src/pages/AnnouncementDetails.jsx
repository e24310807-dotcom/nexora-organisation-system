import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'

export default function AnnouncementDetails() {
  const { id } = useParams()
  const [item, setItem] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api(`/announcements/${id}`).then(setItem).catch((requestError) => setError(requestError.message)) }, [id])
  if (error) return <p role="alert">{error}</p>
  if (!item) return <p>Loading announcement…</p>
  return <article className="announcement-detail"><Link to="/announcements">← All announcements</Link><p>{item.category} · {item.publishedAt}</p><h1>{item.title}</h1><p className="announcement-detail-summary">{item.summary}</p><div>{item.content}</div><footer>Posted by {item.author || 'Organization'}</footer></article>
}
