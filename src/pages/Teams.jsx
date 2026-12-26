import { useState } from 'react'
import { Plus } from 'lucide-react'
import WorkspaceHeader from '../components/WorkspaceHeader'
import TeamCard from '../components/TeamCard'
import { useApiResource } from '../hooks/useApiResource'
import { api } from '../lib/api'

export default function Teams() {
  const { data = [], loading, error, refresh } = useApiResource('/teams')
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('All')
  const [status, setStatus] = useState('All')
  const [activeTab, setActiveTab] = useState('all')
  const [showAdd, setShowAdd] = useState(false)
  const searchTerm = search.trim().toLowerCase()
  const matching = data.filter((team) => `${team.title} ${team.description} ${team.leadName} ${(team.departments || []).join(' ')}`.toLowerCase().includes(searchTerm) && (dept === 'All' || team.departments?.includes(dept)))
  const filtered = matching.filter((team) => status === 'All' || team.status === status)
  const setStatusFilter = (value) => { setStatus(value); setActiveTab(value === 'All' ? 'all' : value) }
  const manageMembers = async (team) => {
    const name = window.prompt(`Add a member to ${team.title}:`)
    if (!name?.trim()) return
    const members = [...(team.members || []), { id: crypto.randomUUID(), name: name.trim(), initials: name.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() }]
    try { await api(`/teams/${team.id}`, { method: 'PUT', body: { members, totalMembers: Math.max(team.totalMembers || 0, members.length) } }) }
    catch (requestError) { window.alert(requestError.message) }
  }
  const archiveTeam = async (team) => {
    if (!window.confirm(`Archive ${team.title}?`)) return
    try { await api(`/teams/${team.id}`, { method: 'PUT', body: { status: 'Archived' } }) }
    catch (requestError) { window.alert(requestError.message) }
  }
  const fields = [
    { name: 'title', label: 'Team name', required: true },
    { name: 'description', label: 'Description', multiline: true },
    { name: 'leadName', label: 'Team lead' },
    { name: 'departments', label: 'Departments (comma-separated)' },
    { name: 'status', label: 'Status', defaultValue: 'Active', options: ['Active','Planning','Archived'].map((value) => ({ value, label: value })) },
  ]
  const tabs = ['Active','Planning','Archived'].map((value) => ({ id: value, label: value, count: matching.filter((team) => team.status === value).length }))
  const filters = [
    { id: 'department', label: 'Related department', value: dept, onChange: setDept, options: [{ value: 'All', label: 'All departments' }, ...[...new Set(data.flatMap((team) => team.departments || []))].sort().map((value) => ({ value, label: value }))] },
    { id: 'status', label: 'Team status', value: status, onChange: setStatusFilter, options: [{ value: 'All', label: 'All statuses' }, ...['Active','Planning','Archived'].map((value) => ({ value, label: value }))] },
  ]
  return <div className="teams-container">
    <div className="teams-header"><div className="teams-header-details"><h1 className="teams-title">Teams</h1><p className="teams-description">Bring people together across departments to do their best work.</p></div><button className="add-teams" type="button" onClick={() => setShowAdd(true)}><Plus size={18} /> Create Team</button></div>
    <WorkspaceHeader title="Cross-functional workspaces" description="Teams connect people around a shared goal, independently of their home department." count={filtered.length} countLabel="teams" searchLabel="Find a team" searchPlaceholder="Search by team name or lead..." searchValue={search} onSearchChange={setSearch} filters={filters} tabs={[{ id: 'all', label: 'All teams', count: matching.length }, ...tabs]} activeTab={activeTab} onTabChange={(tab) => { setActiveTab(tab); setStatus(tab === 'all' ? 'All' : tab) }} />
    {error && <p role="alert" className="auth-error">{error}</p>}{loading ? <p>Loading teams…</p> : <div className="team-group">{filtered.map((team) => <TeamCard key={team.id} {...team} departments={team.departments || []} members={team.members || []} totalMembers={team.totalMembers || team.members?.length || 0} onManageMembers={() => manageMembers(team)} onMoreClick={() => archiveTeam(team)} />)}{!filtered.length && <p className="teams-empty-state">No teams match your search and filters.</p>}</div>}
    {showAdd && <TeamCreateDialog fields={fields} onClose={() => setShowAdd(false)} onSaved={refresh} />}
  </div>
}

function TeamCreateDialog({ fields, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', description: '', leadName: '', departments: '', status: 'Active' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  return <div className="record-dialog-backdrop"><form className="record-dialog" onSubmit={async (event) => {
    event.preventDefault(); setSaving(true); setError('')
    try {
      const leadName = form.leadName.trim()
      await api('/teams', { method: 'POST', body: { ...form, departments: form.departments.split(',').map((item) => item.trim()).filter(Boolean), leadInitials: leadName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(), members: [], totalMembers: 0 } })
      await onSaved(); onClose()
    } catch (requestError) { setError(requestError.message) } finally { setSaving(false) }
  }}>
    <header><h2>Create team</h2><button type="button" onClick={onClose}>×</button></header>{error && <p className="record-dialog-error">{error}</p>}
    <div className="record-dialog-fields">{fields.map((field) => <label key={field.name}>{field.label}{field.options ? <select value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}>{field.options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select> : field.multiline ? <textarea rows="3" value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} /> : <input required={field.required} value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} />}</label>)}</div>
    <footer><button type="button" className="record-cancel" onClick={onClose}>Cancel</button><button className="record-save" disabled={saving}>{saving ? 'Saving…' : 'Save team'}</button></footer>
  </form></div>
}
