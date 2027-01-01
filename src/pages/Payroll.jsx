import { useMemo, useState } from 'react'
import { Download, WalletCards } from 'lucide-react'
import { useApiResource } from '../hooks/useApiResource'
import { downloadExcel } from '../lib/excel'
import { api } from '../lib/api'

const WORK_DAYS_PER_MONTH = 26
const LATE_LIMIT = 9 * 60 + 45

function toMinutes(value = '') {
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i)
  if (!match) return null
  let hours = Number(match[1])
  if (match[3]?.toUpperCase() === 'PM' && hours !== 12) hours += 12
  if (match[3]?.toUpperCase() === 'AM' && hours === 12) hours = 0
  return hours * 60 + Number(match[2])
}

function nextWorkday(date) {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + 1)
  while (value.getDay() === 0 || value.getDay() === 6) value.setDate(value.getDate() + 1)
  return value.toISOString().slice(0, 10)
}

function formatMoney(value, currency) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'INR', maximumFractionDigits: 0 }).format(value || 0)
}

export default function Payroll() {
  const { data: employees = [], loading: employeesLoading, error: employeesError, refresh: refreshEmployees } = useApiResource('/employees')
  const { data: attendance = [], loading: attendanceLoading, error: attendanceError } = useApiResource('/attendance')
  const [message, setMessage] = useState('')
  const latestMonth = [...attendance].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]?.date?.slice(0, 7) || new Date().toISOString().slice(0, 7)
  const [selectedMonth, setSelectedMonth] = useState('')
  const month = selectedMonth || latestMonth
  const payroll = useMemo(() => employees.map((employee) => {
    const records = attendance
      .filter((record) => (record.employeeId === employee.id || record.employeeName === employee.name) && record.date?.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date))
    let lateDays = 0
    let penaltyDays = 0
    let streak = 0
    let previousDate = ''
    for (const record of records) {
      const late = toMinutes(record.checkIn) != null && toMinutes(record.checkIn) > LATE_LIMIT
      if (!late) { streak = 0; previousDate = record.date; continue }
      lateDays += 1
      streak = previousDate && record.date === nextWorkday(previousDate) ? streak + 1 : 1
      previousDate = record.date
      // The half day at day 3 becomes one full deduction at day 6.
      if (streak % 6 === 0) penaltyDays += 0.5
      else if (streak % 3 === 0) penaltyDays += 0.5
    }
    const monthlySalary = Number(employee.monthlySalary) || 0
    const deduction = (monthlySalary / WORK_DAYS_PER_MONTH) * penaltyDays
    return { employee, lateDays, penaltyDays, monthlySalary, deduction, netPay: Math.max(0, monthlySalary - deduction) }
  }), [attendance, employees, month])
  const totalGross = payroll.reduce((sum, item) => sum + item.monthlySalary, 0)
  const totalDeductions = payroll.reduce((sum, item) => sum + item.deduction, 0)
  const totalNet = payroll.reduce((sum, item) => sum + item.netPay, 0)
  const currency = payroll.find((item) => item.employee.currency)?.employee.currency || 'INR'
  const exportPayroll = () => downloadExcel(`payroll-${month}`, [
    ['Payroll period', month], [],
    ['Employee', 'Department', 'Monthly salary', 'Late arrivals after 9:45 AM', 'Salary deduction days', 'Deduction', 'Net pay'],
    ...payroll.map((item) => [item.employee.name, item.employee.department, item.monthlySalary.toFixed(2), item.lateDays, item.penaltyDays, item.deduction.toFixed(2), item.netPay.toFixed(2)]),
  ])
  const updateSalary = async (employee, value) => {
    const monthlySalary = Number(value)
    if (!Number.isFinite(monthlySalary) || monthlySalary < 0) return
    try {
      await api(`/employees/${employee.id}`, { method: 'PUT', body: { monthlySalary } })
      await refreshEmployees()
      setMessage(`${employee.name}'s monthly salary was saved.`)
    } catch (requestError) { setMessage(requestError.message) }
  }

  return <section className="simple-page payroll-page">
    <header className="reference-page-header"><div><h1>Payroll</h1><p>Calculate wages from monthly salary and attendance policy.</p></div><div className="payroll-actions"><label>Payroll month<input type="month" value={month} onChange={(event) => setSelectedMonth(event.target.value)}/></label><button className="export-button" type="button" onClick={exportPayroll}><Download size={16}/> Download Excel</button></div></header>
    {(employeesError || attendanceError) && <p role="alert" className="auth-error">{employeesError || attendanceError}</p>}
    {message && <p role="status" className="payroll-message">{message}</p>}
    <section className="payroll-policy"><WalletCards size={20}/><div><strong>Late-arrival salary policy</strong><span>After 9:45 AM for 3 consecutive working days deducts half a day. Every 6 consecutive late working days deducts one full day.</span></div></section>
    <section className="payroll-summary"><div><span>Gross payroll</span><strong>{formatMoney(totalGross, currency)}</strong></div><div><span>Late-arrival deductions</span><strong>{formatMoney(totalDeductions, currency)}</strong></div><div><span>Net payroll</span><strong>{formatMoney(totalNet, currency)}</strong></div></section>
    <section className="payroll-table-panel"><div className="payroll-table-heading"><div><h2>Wage calculation</h2><p>26 working days are used to calculate the daily salary rate.</p></div><span>{payroll.length} workers</span></div>
      {employeesLoading || attendanceLoading ? <p className="payroll-empty">Calculating payroll...</p> : <div className="employee-table-scroll"><table className="employee-table payroll-table"><thead><tr><th>Worker</th><th>Department</th><th>Monthly salary</th><th>Late days</th><th>Deduction days</th><th>Deduction</th><th>Net pay</th></tr></thead><tbody>{payroll.map((item) => <tr key={item.employee.id}><td><span className="account-user-cell"><span className="employee-avatar">{item.employee.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</span><span><strong>{item.employee.name}</strong><small>{item.employee.role || 'Employee'}</small></span></span></td><td>{item.employee.department || '—'}</td><td><input className="payroll-salary-input" aria-label={`Monthly salary for ${item.employee.name}`} type="number" min="0" step="0.01" defaultValue={item.monthlySalary || ''} placeholder="Set salary" onBlur={(event) => updateSalary(item.employee, event.target.value)} /></td><td>{item.lateDays}</td><td>{item.penaltyDays || '—'}</td><td>{formatMoney(item.deduction, item.employee.currency)}</td><td><strong>{formatMoney(item.netPay, item.employee.currency)}</strong></td></tr>)}{!payroll.length && <tr><td colSpan="7" className="employee-empty-state">No workers are available for this payroll period.</td></tr>}</tbody></table></div>}
    </section>
  </section>
}
