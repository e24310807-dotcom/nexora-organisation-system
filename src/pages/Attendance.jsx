import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Download, Search, FileSpreadsheet } from 'lucide-react'
import { useApiResource } from '../hooks/useApiResource'
import { api } from '../lib/api'
import { downloadExcel } from '../lib/excel'

const timeMinutes = (value = '') => {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i)
  if (!match) return null
  let hours = Number(match[1])
  if (match[3]?.toUpperCase() === 'PM' && hours !== 12) hours += 12
  if (match[3]?.toUpperCase() === 'AM' && hours === 12) hours = 0
  return hours * 60 + Number(match[2])
}
const workedHours = (start, end) => {
  const startMinutes = timeMinutes(start)
  const endMinutes = timeMinutes(end)
  if (startMinutes == null || endMinutes == null || endMinutes < startMinutes) return '—'
  const total = Math.max(0, endMinutes - startMinutes - 30)
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, '0')}m`
}
export default function Attendance() {
  const { data: attendance = [], loading, error, refresh } = useApiResource('/attendance')
  const { data: employees = [] } = useApiResource('/employees')
  const { data: leaves = [] } = useApiResource('/leaves')
  const [selectedDate, setSelectedDate] = useState('')
  const today = new Date()
  const todayDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-')
  const attendanceDates = attendance.map((record) => record.date?.slice(0, 10)).filter(Boolean).sort()
  const latestAttendanceDate = attendanceDates[attendanceDates.length - 1]
  const date = selectedDate || latestAttendanceDate || todayDate
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('All')
  const [status, setStatus] = useState('All')
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [payrollMonth, setPayrollMonth] = useState(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`)
  const [payrollRates, setPayrollRates] = useState({ pf: 12, esi: 0.75, esiLimit: 21000, tax: 0 })
  const departments = useMemo(() => [...new Set(employees.map((employee) => employee.department).filter(Boolean))], [employees])
  const recordsForDay = attendance.filter((record) => record.date?.slice(0, 10) === date)
  const rows = employees.map((employee) => {
    const record = recordsForDay.find((item) => String(item.employeeId) === String(employee.id) || item.employeeName === employee.name)
    const approvedLeave = leaves.find((item) => item.status === 'Approved' && (String(item.employeeId) === String(employee.id) || item.employeeName === employee.name) && item.startDate <= date && item.endDate >= date)
    return { id: record?.id || employee.id, employeeId: employee.id, employeeName: employee.name, role: employee.role, department: employee.department, checkIn: record?.checkIn, checkOut: record?.checkOut, status: record?.status || (approvedLeave ? 'On leave' : 'Absent'), notes: record?.notes }
  })
  const allRows = employees.length ? rows : recordsForDay.map((record) => ({ ...record, role: '', department: '' }))
  const filtered = allRows.filter((record) => (!search || `${record.employeeName} ${record.role}`.toLowerCase().includes(search.toLowerCase())) && (department === 'All' || record.department === department) && (status === 'All' || record.status === status))
  const pageCount = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const visibleRows = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage)
  const counts = { Present: allRows.filter((item) => item.status === 'Present').length, Late: allRows.filter((item) => item.status === 'Late').length, Absent: allRows.filter((item) => item.status === 'Absent').length, 'On leave': allRows.filter((item) => item.status === 'On leave').length }
  const changeDate = (amount) => {
    const current = new Date(`${date}T12:00:00`)
    current.setDate(current.getDate() + amount)
    setSelectedDate(`${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`)
  }
  const dateLabel = new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const exportCsv = () => {
    const rows = [['Employee', 'Department', 'Date', 'Check in', 'Check out', 'Hours', 'Status'], ...filtered.map((item) => [item.employeeName, item.department, date, item.checkIn, item.checkOut, workedHours(item.checkIn, item.checkOut), item.status])]
    downloadExcel(`attendance-${date}`, rows)
  }
  const exportWorkbook = async (employeeId = null) => {
    try {
      const { downloadAttendancePayrollWorkbook } = await import('../lib/attendancePayrollExport')
      downloadAttendancePayrollWorkbook({ employees, attendance, leaves, month: payrollMonth, rates: payrollRates, employeeId })
    } catch (exportError) { window.alert(exportError.message) }
  }
  const findEmployeeByName = (input) => {
    const normalized = String(input || '').trim().toLowerCase()
    return employees.find((employee) => String(employee.name || '').trim().toLowerCase() === normalized)
  }
  const promptEmployee = (action) => {
    const enteredName = window.prompt(`Enter employee name to ${action}:`)
    if (!enteredName?.trim()) return null
    const employee = findEmployeeByName(enteredName)
    if (!employee) {
      window.alert('Employee not found. Enter the name exactly as shown in the Employees page.')
      return null
    }
    return employee
  }
  const markCheckIn = async () => {
    const employee = promptEmployee('check in')
    if (!employee) return
    const existing = attendance.find((record) => record.date?.slice(0, 10) === date && (String(record.employeeId) === String(employee.id) || String(record.employeeName).trim().toLowerCase() === employee.name.trim().toLowerCase()))
    const now = new Date()
    const nowMinutes = now.getHours() * 60 + now.getMinutes()
    const status = nowMinutes > 9 * 60 + 10 ? 'Late' : 'Present'
    const body = { employeeId: employee.id, employeeName: employee.name, date, status, checkIn: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), checkOut: existing?.checkOut || '', notes: existing?.notes || '' }
    try {
      if (existing) await api(`/attendance/${existing.id}`, { method: 'PUT', body })
      else await api('/attendance', { method: 'POST', body })
      await refresh()
    } catch (requestError) { window.alert(requestError.message) }
  }
  const markCheckOut = async () => {
    const employee = promptEmployee('check out')
    if (!employee) return
    const existing = attendance.find((record) => record.date?.slice(0, 10) === date && (String(record.employeeId) === String(employee.id) || String(record.employeeName).trim().toLowerCase() === employee.name.trim().toLowerCase()))
    if (!existing?.checkIn) {
      window.alert(`${employee.name} has not checked in today.`)
      return
    }
    const body = { employeeId: employee.id, employeeName: employee.name, date, status: existing.status === 'Absent' ? 'Absent' : existing.status || 'Present', checkIn: existing.checkIn, checkOut: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), notes: existing.notes || '' }
    try {
      await api(`/attendance/${existing.id}`, { method: 'PUT', body })
      await refresh()
    } catch (requestError) { window.alert(requestError.message) }
  }
  const markAbsent = async () => {
    const employee = promptEmployee('mark absent')
    if (!employee) return
    const existing = attendance.find((record) => record.date?.slice(0, 10) === date && (String(record.employeeId) === String(employee.id) || String(record.employeeName).trim().toLowerCase() === employee.name.trim().toLowerCase()))
    const body = { employeeId: employee.id, employeeName: employee.name, date, status: 'Absent', checkIn: '', checkOut: '', notes: existing?.notes || '' }
    try {
      if (existing) await api(`/attendance/${existing.id}`, { method: 'PUT', body })
      else await api('/attendance', { method: 'POST', body })
      await refresh()
    } catch (requestError) { window.alert(requestError.message) }
  }
  return <div className="attendance-page">
    <div className="attendance-header-row"><div className="attendance-header-copy"><h1 className="attendance-title">Attendance</h1><p className="attendance-description">A daily view of your workforce, from first check-in to the end of the day.</p></div><div className="attendance-actions"><button className="export-button" type="button" onClick={exportCsv}><Download size={16}/> Export day</button><button className="export-button" type="button" onClick={() => exportWorkbook()}><FileSpreadsheet size={16}/> Attendance & payroll</button><button className="export-button" type="button" onClick={markAbsent}>Mark absent</button><button className="export-button" type="button" onClick={markCheckOut}>Check out</button><button className="add-employee" type="button" onClick={markCheckIn}>Check in</button></div></div>
    {error && <p role="alert" className="auth-error">{error}</p>}
    <section className="attendance-summary-card"><div className="attendance-summary-top"><div className="attendance-date-picker"><button type="button" aria-label="Previous day" onClick={() => changeDate(-1)}><ChevronLeft size={17}/></button><CalendarDays size={17}/><strong>{dateLabel}</strong><button type="button" aria-label="Next day" onClick={() => changeDate(1)}><ChevronRight size={17}/></button></div><span className="attendance-day-state">{date === todayDate ? 'Today' : recordsForDay.length ? 'Completed day' : 'No records'}</span></div><p className="attendance-report-note">Daily attendance records for your organization.</p>
      <div className="attendance-stat-row"><div><strong>{allRows.length} employees</strong><span>{counts.Present + counts.Late} checked in &middot; {allRows.length ? Math.round((counts.Present + counts.Late) / allRows.length * 100) : 0}%</span></div>{[['Present', counts.Present, 'present'], ['Late', counts.Late, 'late'], ['Absent', counts.Absent, 'absent'], ['On leave', counts['On leave'], 'on-leave']].map(([label, count, color]) => <div className={`attendance-stat ${color}`} key={label}><strong>{count}</strong><span>{label}</span></div>)}</div>
      <div className="attendance-status-bar">{[['present', counts.Present], ['late', counts.Late], ['absent', counts.Absent], ['on-leave', counts['On leave']]].map(([color, count]) => <span key={color} className={color} style={{ width: `${allRows.length ? count / allRows.length * 100 : 0}%` }}/>)}</div>
    </section>
    <section className="payroll-export-panel">
      <div className="payroll-export-copy"><h2>Attendance & payroll workbook</h2><p>Export a monthly attendance matrix, daily hours, and payroll estimates with the deductions shown in your template.</p><small>Payroll is an estimate based on entered monthly salaries and the rates below. Check local statutory rules before processing pay.</small></div>
      <div className="payroll-export-controls">
        <label>Payroll month<input type="month" value={payrollMonth} onChange={(event) => setPayrollMonth(event.target.value)} /></label>
        <label>PF %<input type="number" min="0" max="100" step="0.01" value={payrollRates.pf} onChange={(event) => setPayrollRates((current) => ({ ...current, pf: Number(event.target.value) }))} /></label>
        <label>ESI %<input type="number" min="0" max="100" step="0.01" value={payrollRates.esi} onChange={(event) => setPayrollRates((current) => ({ ...current, esi: Number(event.target.value) }))} /></label>
        <label>ESI salary cap<input type="number" min="0" step="100" value={payrollRates.esiLimit} onChange={(event) => setPayrollRates((current) => ({ ...current, esiLimit: Number(event.target.value) }))} /></label>
        <label>Estimated tax %<input type="number" min="0" max="100" step="0.01" value={payrollRates.tax} onChange={(event) => setPayrollRates((current) => ({ ...current, tax: Number(event.target.value) }))} /></label>
        <button type="button" className="add-employee" onClick={() => exportWorkbook()}><FileSpreadsheet size={16}/> Download .xlsx</button>
      </div>
    </section>
    <section className="attendance-log-panel"><div className="attendance-log-header"><div><h2>Attendance log</h2><p>Daily records for all employees. Late arrivals are counted separately from on-time presence.</p></div><button className="text-action" type="button" onClick={() => setStatus(status === 'All' ? 'Late' : 'All')}>{status === 'Late' ? 'Show all records' : 'Manage exceptions'} &rarr;</button></div>
      <div className="attendance-filter-row"><label><span>Employee</span><div className="attendance-search"><Search size={16}/><input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value) }} placeholder="Search by employee name..."/></div></label><label><span>Department</span><select value={department} onChange={(event) => { setPage(1); setDepartment(event.target.value) }}><option value="All">All departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label><label><span>Attendance status</span><select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value) }}>{['All','Present','Late','Absent','On leave'].map((item) => <option key={item} value={item}>{item === 'All' ? 'All statuses' : item}</option>)}</select></label></div>
      <div className="employee-table-scroll"><table className="employee-table attendance-log-table"><thead><tr><th>Employee</th><th>Department</th><th>Check-in</th><th>Check-out</th><th>Hours</th><th>Status</th><th>Report</th></tr></thead><tbody>{loading && <tr><td colSpan="7">Loading attendance...</td></tr>}{!loading && visibleRows.map((item) => <tr key={item.id}><td><span className="attendance-person"><span className="employee-avatar">{item.employeeName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</span><span><strong>{item.employeeName}</strong><small>{item.role}</small></span></span></td><td>{item.department || '—'}</td><td>{item.checkIn || '—'}</td><td>{item.checkOut || '—'}</td><td>{workedHours(item.checkIn, item.checkOut)}</td><td><span className={`attendance-status-pill status-${item.status.toLowerCase().replace(' ', '-')}`}>{item.status}</span></td><td><button className="individual-attendance-download" type="button" title={`Download ${item.employeeName} attendance`} aria-label={`Download ${item.employeeName} attendance`} onClick={() => exportWorkbook(item.employeeId)}><Download size={15}/></button></td></tr>)}{!loading && !filtered.length && <tr><td colSpan="7" className="employee-empty-state">No attendance records match these filters.</td></tr>}</tbody></table></div>
      <footer className="attendance-log-footer"><span>Showing {filtered.length ? (page - 1) * rowsPerPage + 1 : 0}–{Math.min(page * rowsPerPage, filtered.length)} of {allRows.length} employees</span><div className="pagination-controls"><label>Rows per page <select value={rowsPerPage} onChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(1) }}><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16}/></button><span className="current-page">{page}</span><span>of {pageCount}</span><button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}><ChevronRight size={16}/></button></div><small>Hours exclude a 30-minute unpaid break. Late after 9:10 AM.</small></footer>
    </section>
  </div>
}





