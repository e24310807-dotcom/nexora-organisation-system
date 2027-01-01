import { useMemo, useState } from 'react'
import { Plus, Search, Shield, UserPlus } from 'lucide-react'
import { api } from '../lib/api'
import { useApiResource } from '../hooks/useApiResource'

const roles = [
  { role: 'Admin', note: 'Organization settings, users and all HR records.' },
  { role: 'Manager', note: 'Manage people, teams and leave requests.' },
  { role: 'Member', note: 'Read access to permitted workspace records.' },
]
const emptyForm = { name: '', email: '', password: '', role: 'Manager' }

export default function UserManagement() {
  const { data = [], loading, error, refresh } = useApiResource('/users')
  const [form, setForm] = useState(emptyForm)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [activeTab, setActiveTab] = useState('Accounts')
  const [showInvite, setShowInvite] = useState(false)
  const [accountState, setAccountState] = useState('All')
  const filtered = useMemo(() => data.filter((user) =>
    (user.name + ' ' + user.email).toLowerCase().includes(search.trim().toLowerCase()) &&
    (roleFilter === 'All' || user.role === roleFilter) &&
    (accountState === 'All' || accountState === 'Active')
  ), [data, search, roleFilter, accountState])
  const submit = async (event) => {
    event.preventDefault()
    setMessage('')
    try {
      await api('/users', { method: 'POST', body: form })
      setForm(emptyForm)
      setShowInvite(false)
      setMessage('Account created.')
      await refresh()
    } catch (requestError) { setMessage(requestError.message) }
  }
  const remove = async (user) => {
    if (!window.confirm('Remove ' + user.name + '\'s account?')) return
    try { await api('/users/' + user.id, { method: 'DELETE' }); await refresh(); setMessage('Account removed.') }
    catch (requestError) { setMessage(requestError.message) }
  }
  const startCreate = () => { setMessage(''); setShowInvite(true) }

  return <section className="simple-page user-management-page">
    <header className="reference-page-header"><div><h1>User Management</h1><p>Control workspace access, roles and account security.</p></div><button className="add-employee" type="button" onClick={startCreate}><UserPlus size={16}/> Invite User</button></header>
    <div className="user-management-banner"><Shield size={18}/><div><strong>{data.length} provisioned {data.length === 1 ? 'account' : 'accounts'} · {data.length} active</strong><span>Workspace accounts are separate from the employee directory. New users are provisioned immediately.</span></div><button type="button" onClick={() => setMessage('Audit log is not available in this workspace.')}>View audit log →</button></div>
    {error && <p role="alert" className="auth-error">{error}</p>}{message && <p role="status" className="user-message">{message}</p>}
    <div className="user-management-layout">
      <main className="user-accounts-panel">
        <div className="user-tabs" role="tablist" aria-label="Account sections">
          {[[ 'Accounts', data.length ], [ 'Invitations', 0 ]].map(([tab, count]) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'is-active' : ''} onClick={() => setActiveTab(tab)}>{tab} <span>{count}</span></button>)}
        </div>
        {activeTab === 'Accounts' ? <>
          <div className="user-account-filters">
            <label><span>Search accounts</span><div className="user-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or email..."/></div></label>
            <label><span>Assigned role</span><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>{['All','Admin','Manager','Member'].map((role) => <option key={role} value={role}>{role === 'All' ? 'All roles' : role}</option>)}</select></label>
            <label><span>Account state</span><select value={accountState} onChange={(event) => setAccountState(event.target.value)}><option value="All">All states</option><option value="Active">Active</option></select></label>
          </div>
          {loading ? <p className="user-empty-state">Loading accounts...</p> : <div className="employee-table-scroll"><table className="employee-table user-account-table"><thead><tr><th>User</th><th>Assigned role</th><th>State</th><th>MFA</th><th>Last active</th><th aria-label="Actions"/></tr></thead><tbody>
            {filtered.map((user) => <tr key={user.id}><td><span className="account-user-cell"><span className="employee-avatar">{user.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></span></td><td>{user.role}</td><td><span className="employee-status status-active">Active</span></td><td><span className="account-mfa-unset">Unavailable</span></td><td>Not recorded</td><td><button type="button" className="employee-row-action" aria-label={'Remove ' + user.name} onClick={() => remove(user)}>Remove</button></td></tr>)}
            {!filtered.length && <tr><td colSpan="6" className="employee-empty-state">No accounts match these filters.</td></tr>}
          </tbody></table></div>}
          <footer className="user-table-footer">Showing {filtered.length} of {data.length} provisioned accounts <span>Roles are separate from job titles</span></footer>
        </> : <div className="user-empty-state"><h2>No pending invitations</h2><p>Accounts created here are provisioned immediately.</p><button className="add-employee" type="button" onClick={startCreate}><Plus size={16}/> Create account</button></div>}
      </main>
      <aside className="user-management-sidebar">
        <section className="user-role-panel"><h2>Role overview</h2><p>Assigned accounts · excludes invitations</p>{roles.map((item) => <div className="role-overview-item" key={item.role}><div><strong>{item.role}</strong><span>{item.note}</span></div><b>{data.filter((user) => user.role === item.role).length}</b></div>)}<button type="button" className="user-permissions-note" onClick={() => setMessage('Role permissions are managed by your workspace administrator.')}>Manage roles &amp; permissions →</button></section>
        <section className="user-role-panel"><h2>Pending invitations</h2><p>No invitations awaiting acceptance</p><div className="invitation-empty">This workspace creates accounts immediately, so there are no invitation links to manage.</div><button className="user-secondary-action" type="button" onClick={startCreate}>Create an account</button></section>
      </aside>
    </div>
    {showInvite && <div className="record-dialog-backdrop"><form className="record-dialog" onSubmit={submit}><header><h2>Create user account</h2><button type="button" aria-label="Close" onClick={() => setShowInvite(false)}>×</button></header><p className="invite-dialog-note">Create a workspace account with a temporary password.</p><div className="record-dialog-fields"><label>Name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/></label><label>Email<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })}/></label><label>Temporary password<input type="password" minLength="8" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })}/></label><label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>{roles.map(({ role }) => <option key={role}>{role}</option>)}</select></label></div><footer><button className="record-cancel" type="button" onClick={() => setShowInvite(false)}>Cancel</button><button className="record-save"><Plus size={15}/> Create account</button></footer></form></div>}
  </section>
}


