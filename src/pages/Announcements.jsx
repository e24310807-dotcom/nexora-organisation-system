import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Megaphone, Plus, Search, Trash2 } from 'lucide-react'
import RecordDialog from '../components/RecordDialog'
import { useApiResource } from '../hooks/useApiResource'
import { api } from '../lib/api'

const fields = [
  { name: 'title', label: 'Title', required: true },
  { name: 'summary', label: 'Summary', multiline: true },
  { name: 'content', label: 'Announcement', multiline: true },
  { name: 'author', label: 'Author' },
  { name: 'category', label: 'Category' },
  { name: 'publishedAt', label: 'Publish date', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
]

export default function Announcements() {
  const { data = [], loading, error, refresh } = useApiResource('/announcements')
  const { data: employees = [] } = useApiResource('/employees')
  const { data: departments = [] } = useApiResource('/departments')
  const [showAdd, setShowAdd] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const categories = useMemo(() => [...new Set(data.map((item) => item.category).filter(Boolean))].sort(), [data])
  const filtered = useMemo(() => data.filter((item) => {
    const term = search.trim().toLowerCase()
    return (!term || [item.title, item.summary, item.content, item.author].some((value) => value?.toLowerCase().includes(term))) && (category === 'All' || item.category === category)
  }), [data, search, category])
  const remove = async (item) => {
    if (!window.confirm('Delete “' + item.title + '”?')) return
    try { await api('/announcements/' + item.id, { method: 'DELETE' }); await refresh() }
    catch (requestError) { window.alert(requestError.message) }
  }
  return <section className="announcements-page">
    <header className="reference-page-header">
      <div><h1>Announcements</h1><p>Keep everyone informed, connected and up to date.</p></div>
      <button className="add-employee" type="button" onClick={() => setShowAdd(true)}><Plus size={17}/> Create Announcement</button>
    </header>
    {error && <p role="alert" className="auth-error">{error}</p>}
    <section className="announcement-directory-panel">
      <div className="announcement-tabs" role="tablist" aria-label="Announcement status">
        <button type="button" role="tab" aria-selected="true" className="is-active">Published <span>{data.length}</span></button>
        <button type="button" role="tab" disabled title="Scheduled announcements are not available yet.">Scheduled <span>0</span></button>
        <button type="button" role="tab" disabled title="Draft announcements are not available yet.">Drafts <span>0</span></button>
      </div>
      <div className="announcement-filters">
        <label><span>Search announcements</span><div className="announcement-search"><Search size={16}/><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a company update..."/></div></label>
        <label><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="All">All categories</option>{categories.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
      </div>
    </section>
    <div className="announcement-feed-layout">
      <main className="announcement-feed">
        {loading ? <div className="announcement-empty">Loading announcements...</div> : filtered.map((item, index) => <article className={'announcement-reference-card' + (index === 0 && category === 'All' && !search ? ' is-featured' : '')} key={item.id}>
          <div className="announcement-card-meta"><span className="announcement-category-pill">{item.category || 'Company'}</span>{index === 0 && category === 'All' && !search && <span className="announcement-pinned"><Megaphone size={13}/> Latest update</span>}<button type="button" className="announcement-delete" aria-label={'Delete ' + item.title} onClick={() => remove(item)}><Trash2 size={15}/></button></div>
          <h2><Link to={'/announcements/' + item.id}>{item.title}</Link></h2>
          {item.summary && <p className="announcement-reference-summary">{item.summary}</p>}
          <p className="announcement-reference-content">{item.content || item.summary}</p>
          <div className="announcement-author-row"><span className="employee-avatar">{(item.author || 'N').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><div><strong>{item.author || 'Organization'}</strong><small>Organization update</small></div><time>{item.publishedAt || 'Recently'}</time></div>
          <footer><span>Published to all employees · {employees.length || '—'} people</span><Link to={'/announcements/' + item.id}>View announcement <span aria-hidden="true">→</span></Link></footer>
        </article>)}
        {!loading && !filtered.length && <div className="announcement-empty"><h2>No announcements found</h2><p>Try a different search or category.</p><button type="button" onClick={() => { setSearch(''); setCategory('All') }}>Clear filters</button></div>}
      </main>
      <aside className="announcement-sidebar">
        <section className="announcement-aside-card"><h2>Your audiences</h2><p>Reach the right people.</p><div className="audience-count-row"><span>All employees</span><b>{employees.length}</b></div><div className="audience-count-row"><span>Departments</span><b>{departments.length}</b></div><small>Audience counts use current employee and department records.</small></section>
        <section className="announcement-aside-card"><h2>Categories</h2><p>Updates organized by topic.</p>{categories.length ? categories.map((item) => <button className="announcement-category-row" type="button" key={item} onClick={() => setCategory(item)}><span>{item}</span><b>{data.filter((announcement) => announcement.category === item).length}</b></button>) : <span className="announcement-aside-empty">Categories appear here when you publish an update.</span>}</section>
        <section className="announcement-guidance"><Megaphone size={19}/><h2>Clear updates go a long way.</h2><p>Give every update a clear audience, an important date and a next step.</p><button type="button" onClick={() => setShowAdd(true)}>Create an announcement <span>→</span></button></section>
      </aside>
    </div>
    {showAdd && <RecordDialog title="Create announcement" resource="/announcements" fields={fields} onClose={() => setShowAdd(false)} onSaved={refresh}/>}
  </section>
}


