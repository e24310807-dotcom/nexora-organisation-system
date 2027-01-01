import { useMemo, useState } from 'react'
import { CalendarDays, Check, ChevronRight, Clock3, Download, MessageSquare, Plus, Search, ShieldCheck, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import RecordDialog from '../components/RecordDialog'
import { useApiResource } from '../hooks/useApiResource'
import { api } from '../lib/api'
import { downloadExcel } from '../lib/excel'

const leaveFields = [
  { name: 'employeeName', label: 'Employee name', required: true },
  { name: 'type', label: 'Leave type', options: ['Annual leave','Sick leave','Personal leave','Unpaid leave'].map((value) => ({ value, label: value })) },
  { name: 'startDate', label: 'Start date', type: 'date', required: true },
  { name: 'endDate', label: 'End date', type: 'date', required: true },
  { name: 'days', label: 'Days', type: 'number', defaultValue: '1' },
  { name: 'reason', label: 'Reason', multiline: true },
]
const dateText = (value) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : '—'

export default function LeaveRequests() {
  const { data = [], loading, error, refresh } = useApiResource('/leaves')
  const { data: employees = [] } = useApiResource('/employees')
  const [tab, setTab] = useState('Pending')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('All')
  const [department, setDepartment] = useState('All')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const departments = useMemo(() => [...new Set(employees.map((employee) => employee.department).filter(Boolean))], [employees])
  const counts = { Pending: data.filter((item) => item.status === 'Pending').length, Approved: data.filter((item) => item.status === 'Approved').length, Declined: data.filter((item) => item.status === 'Declined').length, All: data.length }
  const filtered = data.filter((request) => {
    const employee = employees.find((item) => String(item.id) === String(request.employeeId) || item.name === request.employeeName)
    return (tab === 'All' || request.status === tab) &&
      `${request.employeeName} ${request.type}`.toLowerCase().includes(search.toLowerCase()) &&
      (type === 'All' || request.type === type) &&
      (department === 'All' || employee?.department === department) &&
      (!from || request.startDate >= from) && (!to || request.startDate <= to)
  })
  const today = new Date()
  const tenDaysOut = new Date(today)
  tenDaysOut.setDate(today.getDate() + 10)
  const upcoming = data.filter((item) => item.status === 'Approved' && item.endDate >= today.toISOString().slice(0, 10) && item.startDate <= tenDaysOut.toISOString().slice(0, 10)).sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 4)
  const statusCounts = [['Pending', 'Pending', counts.Pending], ['Approved', 'Approved', counts.Approved], ['Declined', 'Rejected', counts.Declined], ['All', 'All requests', counts.All]]
  const initials = (name = '') => name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const updateStatus = async (request, status) => {
    try { await api(`/leaves/${request.id}`, { method: 'PUT', body: { status } }); await refresh() }
    catch (requestError) { window.alert(requestError.message) }
  }
  const exportCsv = () => {
    const rows = [['Employee', 'Leave type', 'Start date', 'End date', 'Days', 'Status'], ...filtered.map((item) => [item.employeeName, item.type, item.startDate, item.endDate, item.days, item.status])]
    downloadExcel('leave-requests', rows)
  }
  return <div className="leave-requests-page">
    <div className="leave-req-header"><div><h1 className="leave-req-title">Leave Requests</h1><p className="leave-req-desc">Review time off with confidence and keep coverage in view.</p></div><div className="leave-req-import"><button type="button" className="export-button" onClick={exportCsv}><Download size={16}/> Export</button><button type="button" className="add-employee" onClick={() => setShowAdd(true)}><Plus size={17}/> Request leave</button></div></div>
    <section className="leave-filter-panel"><div className="leave-tabs" role="tablist">{statusCounts.map(([value, label, count]) => <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? 'is-active' : ''} onClick={() => setTab(value)}>{label}<span>{count}</span></button>)}</div>
      <div className="leave-filter-grid"><label><span>Find a request</span><div className="leave-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search employee..."/></div></label><label><span>Date from</span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)}/></label><label><span>Date to</span><input type="date" value={to} onChange={(event) => setTo(event.target.value)}/></label><label><span>Leave type</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="All">All leave types</option>{[...new Set(data.map((item) => item.type))].map((item) => <option key={item}>{item}</option>)}</select></label><label><span>Department</span><select value={department} onChange={(event) => setDepartment(event.target.value)}><option value="All">All departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label></div>
    </section>
    {error && <p role="alert" className="auth-error">{error}</p>}
    <div className="leave-workspace"><section className="leave-results"><div className="leave-results-heading"><h2>{tab === 'Pending' ? 'Awaiting your review' : tab === 'All' ? 'All requests' : `${tab === 'Declined' ? 'Rejected' : tab} requests`}</h2><span>Newest first ↕</span></div>
      {loading ? <p>Loading requests…</p> : filtered.map((request) => {
        const employee = employees.find((item) => String(item.id) === String(request.employeeId) || item.name === request.employeeName)
        const days = Math.max(1, Number(request.days) || 1)
        return <article className="leave-request-card" key={request.id}><div className="leave-request-top"><div className="leave-person"><span className="leave-avatar">{initials(request.employeeName)}</span><div><strong>{request.employeeName}</strong><span>{employee?.department || 'Organization'}</span></div></div><span className={`leave-status-chip leave-status-${request.status.toLowerCase()}`}>{request.status === 'Declined' ? 'Rejected' : request.status === 'Pending' ? 'Pending review' : request.status}</span></div>
          <div className="leave-request-meta"><div><span>Leave type</span><strong>{request.type}</strong></div><div><span>Date span</span><strong>{dateText(request.startDate)} – {dateText(request.endDate)}</strong></div><div><span>Duration</span><strong>{days} working {days === 1 ? 'day' : 'days'}</strong></div></div>
          {request.reason && <div className="leave-reason"><MessageSquare size={15}/><span>{request.reason}</span></div>}
          <div className="leave-request-footer"><div><strong>{employee?.leaveBalance != null ? `${employee.leaveBalance} days available` : 'Leave balance not recorded'}</strong><span>{request.startDate ? `Requested for ${dateText(request.startDate)}` : 'Request date unavailable'}</span></div><div className="leave-card-actions">{employee && <Link to={`/employees/${employee.id}`}>Review details</Link>}{request.status === 'Pending' && <><button className="leave-reject" type="button" onClick={() => updateStatus(request, 'Declined')}><X size={15}/> Reject</button><button className="leave-approve" type="button" onClick={() => updateStatus(request, 'Approved')}><Check size={15}/> Approve</button></>}</div></div>
        </article>
      })}
      {!loading && !filtered.length && <div className="leave-empty-state">No leave requests match these filters.</div>}
    </section><aside className="leave-sidebar">
      <section className="leave-side-card"><h2>Upcoming absences</h2><p>Approved time off · next 10 days</p><div className="upcoming-window"><CalendarDays size={15}/><span>Upcoming approved time off</span></div>{upcoming.map((request) => <div className="upcoming-leave-item" key={request.id}><div className="upcoming-date"><strong>{new Date(`${request.startDate}T00:00:00`).getDate()}</strong><span>{new Date(`${request.startDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short' })}</span></div><div><strong>{request.employeeName}</strong><span>{request.type}</span><small>{dateText(request.startDate)} · {request.days} {Number(request.days) === 1 ? 'day' : 'days'}</small></div></div>)}{!upcoming.length && <div className="leave-side-empty">No approved time off coming up.</div>}<Link to="/attendance" className="leave-side-link">View absence calendar <ChevronRight size={15}/></Link></section>
      <section className="leave-side-card"><h2><ShieldCheck size={18}/> Before you approve</h2><p>Check the employee’s balance, confirm a handover and make sure the team has enough coverage.</p><div className="approval-guidance"><strong><Clock3 size={14}/> Working days only</strong><span>Durations exclude Saturday and Sunday. Approval notifies the employee and their department lead.</span></div><Link to="/settings" className="leave-side-link">Open leave policy <ChevronRight size={15}/></Link></section>
    </aside></div>
    {showAdd && <RecordDialog title="Request leave" resource="/leaves" fields={leaveFields} onClose={() => setShowAdd(false)} onSaved={refresh}/>}
  </div>
}
