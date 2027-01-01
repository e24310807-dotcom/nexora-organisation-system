import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react'
import { useApiResource } from '../hooks/useApiResource'
import { api } from '../lib/api'
import RecordDialog from '../components/RecordDialog'
import { downloadExcel } from '../lib/excel'

const employeeFields = [
  { name: 'name', label: 'Full name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'role', label: 'Job title' },
  { name: 'type', label: 'Employment type', options: ['Full-time','Part-time','Contract'].map((value) => ({ value, label: value })) },
  { name: 'department', label: 'Department' },
  { name: 'status', label: 'Status', options: ['Active','On leave','Inactive'].map((value) => ({ value, label: value })) },
  { name: 'joined', label: 'Start date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
  { name: 'phone', label: 'Phone' },
  { name: 'location', label: 'Location' },
  { name: 'monthlySalary', label: 'Monthly salary', type: 'number', defaultValue: '0' },
  { name: 'currency', label: 'Currency', defaultValue: 'INR', options: ['INR', 'USD', 'EUR', 'GBP'].map((value) => ({ value, label: value })) },
]
const initials = (name = '') => name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
const displayDate = (date = '') => date ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: 'numeric' }) : 'â€”'

export default function Employees() {
  const { data = [], loading, error, refresh } = useApiResource('/employees')
  const { data: attendance = [] } = useApiResource('/attendance')
  const today = (() => {
    const date = new Date()
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  })()
  const liveStatusFor = (employee) => {
    if (employee.status === 'Inactive') return 'Inactive'
    if (employee.status === 'On leave') return 'On leave'
    const record = attendance.find((item) => item.date?.slice(0, 10) === today && (String(item.employeeId) === String(employee.id) || String(item.employeeName).trim().toLowerCase() === String(employee.name).trim().toLowerCase()))
    if (!record) return 'Not arrived'
    if (record.status === 'Absent') return 'Absent'
    if (record.checkOut) return 'Checked out'
    if (record.checkIn) return record.status === 'Late' ? 'Late' : 'Checked in'
    return 'Not arrived'
  }
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') || ''
  const [department, setDepartment] = useState('All')
  const [status, setStatus] = useState('All')
  const [showAdd, setShowAdd] = useState(false)
  const [message, setMessage] = useState('')
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [openAction, setOpenAction] = useState(null)
  const [selected, setSelected] = useState([])
  const departments = useMemo(() => [...new Set(data.map((employee) => employee.department).filter(Boolean))].sort(), [data])
  const filtered = data.filter((employee) => {
    const query = search.trim().toLowerCase()
    const liveStatus = liveStatusFor(employee)
    return (!query || [employee.name, employee.email, employee.role].some((value) => value?.toLowerCase().includes(query))) &&
      (department === 'All' || employee.department === department) && (status === 'All' || liveStatus === status)
  })
  const removeEmployee = async (employee) => {
    if (!window.confirm(`Delete ${employee.name}'s employee record?`)) return
    try { await api(`/employees/${employee.id}`, { method: 'DELETE' }); await refresh(); setMessage('Employee removed.') }
    catch (requestError) { setMessage(requestError.message) }
  }
  const types = data.reduce((counts, employee) => ({ ...counts, [employee.type]: (counts[employee.type] || 0) + 1 }), {})
  const pageCount = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const visibleEmployees = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage)
  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Role', 'Department', 'Status', 'Joined'], ...filtered.map((employee) => [employee.name, employee.email, employee.role, employee.department, liveStatusFor(employee), employee.joined])]
    downloadExcel('employees', rows)
  }
  const toggleSelected = (id) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const toggleVisible = () => setSelected((current) => visibleEmployees.every((employee) => current.includes(employee.id)) ? current.filter((id) => !visibleEmployees.some((employee) => employee.id === id)) : [...new Set([...current, ...visibleEmployees.map((employee) => employee.id)])])

  return (
    <div className="employees">
      <div className="employees-heading-row">
        <div className="headers"><h1 className="emp-header">Employees</h1><p className="sub-heading">Your people, organized. Manage employee details across Nexora.</p></div>
        <div className="page-heading-actions"><button className="export-button" type="button" onClick={exportCsv}><Download size={16}/>Export</button><button className="add-employee" type="button" onClick={() => setShowAdd(true)}><Plus size={19} />Add Employee</button></div>
      </div>
      <section className="top-section"><div className="detail-cards">
        {[['Total Employees',data.length],['Full-time',types['Full-time'] || 0],['Part-time',types['Part-time'] || 0],['Contract',types.Contract || 0]].map(([label,count]) => <div className="detail-card" key={label}><div className="card-header">{label}</div><div className="card-content">{count}</div><p className="metric-caption">{label === 'Total Employees' ? `Across ${departments.length} departments` : `${data.length ? Math.round(count / data.length * 100) : 0}% of your workforce`}</p></div>)}
      </div></section>
      <main className="employee-directory">
        <div className="directory-headers"><div className="directory-title-group"><h3 className="header-content">Employee directory</h3><span className="directory-count">{filtered.length} employees</span></div><p className="directory-note">All employee records in one place</p></div>
        <div className="directory-controls">
          <label className="directory-search"><span className="search-label">Search employees</span><span className="directory-search-field"><Search size={16} /><input type="search" value={search} onChange={(event) => { setPage(1); setSearchParams(event.target.value ? { search: event.target.value } : {}) }} placeholder="Search by name, email or role..." /></span></label>
          <label className="department-selection"><span className="department-label">Department</span><select className="dropdown-button" value={department} onChange={(event) => { setPage(1); setDepartment(event.target.value) }}><option value="All">All departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="department-selection"><span className="department-label">Employment status</span><select className="dropdown-button" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value) }}><option value="All">All statuses</option>{['Checked in','Checked out','Late','Absent','Not arrived','On leave','Inactive'].map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        {error && <p role="alert" className="auth-error">{error}</p>}{message && <p role="status" className="employee-save-message">{message}</p>}
        <div className="employee-table-scroll"><table className="employee-table"><thead><tr><th className="selection-column"><input type="checkbox" aria-label="Select visible employees" checked={visibleEmployees.length > 0 && visibleEmployees.every((employee) => selected.includes(employee.id))} onChange={toggleVisible}/></th><th>Employee <span className="sort-indicator">â†‘</span></th><th>Role</th><th>Department</th><th>Status</th><th>Joined date</th><th aria-label="Actions" /></tr></thead><tbody>
          {loading && <tr><td colSpan="7">Loading employee recordsâ€¦</td></tr>}
          {!loading && visibleEmployees.map((employee) => {
            const liveStatus = liveStatusFor(employee)
            const statusClass = liveStatus.toLowerCase().replace(/\s+/g, '-')
            return <tr key={employee.id}><td className="selection-column"><input type="checkbox" aria-label={`Select ${employee.name}`} checked={selected.includes(employee.id)} onChange={() => toggleSelected(employee.id)} /></td><td><Link className="employee-person-cell" to={`/employees/${employee.id}`}><span className="employee-avatar">{initials(employee.name)}</span><span className="employee-person-copy"><strong>{employee.name}</strong><span>{employee.email}</span></span></Link></td><td><span className="employee-role">{employee.role || '—'}</span><span className="employee-type">{employee.type}</span></td><td>{employee.department || '—'}</td><td><span className={`employee-status status-${statusClass}`}>{liveStatus}</span></td><td>{displayDate(employee.joined)}</td><td className="employee-actions-cell"><button className="employee-row-action" type="button" aria-label={`Actions for ${employee.name}`} aria-expanded={openAction === employee.id} onClick={() => setOpenAction(openAction === employee.id ? null : employee.id)}><MoreHorizontal size={18} /></button>{openAction === employee.id && <div className="employee-action-menu"><Link to={`/employees/${employee.id}`} onClick={() => setOpenAction(null)}>Edit details</Link><button type="button" onClick={() => { setOpenAction(null); removeEmployee(employee) }}><Trash2 size={14} />Remove employee</button></div>}</td></tr>
          })}
          {!loading && filtered.length === 0 && <tr><td className="employee-empty-state" colSpan="7">No employees match these filters.</td></tr>}
        </tbody></table></div>
        <footer className="employee-pagination"><span>Showing {filtered.length ? (page - 1) * rowsPerPage + 1 : 0}â€“{Math.min(page * rowsPerPage, filtered.length)} of {filtered.length} employees</span><div className="pagination-controls"><label>Rows per page <select value={rowsPerPage} onChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(1) }}><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16}/></button><span className="current-page">{page}</span><span>of {pageCount}</span><button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}><ChevronRight size={16}/></button></div></footer>
      </main>
      {showAdd && <RecordDialog title="Add employee" resource="/employees" fields={employeeFields} onClose={() => setShowAdd(false)} onSaved={refresh} />}
    </div>
  )
}

