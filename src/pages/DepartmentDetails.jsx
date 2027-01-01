import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'

export default function DepartmentDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [department, setDepartment] = useState(null)
  const [employees, setEmployees] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { Promise.all([api(`/departments/${id}`), api('/employees')]).then(([dept, people]) => { setDepartment(dept); setEmployees(people.filter((person) => person.department === dept.name)) }).catch((requestError) => setError(requestError.message)) }, [id])
  const update = (event) => setDepartment((current) => ({ ...current, [event.target.name]: event.target.value }))
  const save = async (event) => { event.preventDefault(); try { setDepartment(await api(`/departments/${id}`, { method: 'PUT', body: department })); setError('') } catch (requestError) { setError(requestError.message) } }
  const remove = async () => { if (!window.confirm(`Delete ${department.name}?`)) return; try { await api(`/departments/${id}`, { method: 'DELETE' }); navigate('/departments') } catch (requestError) { setError(requestError.message) } }
  if (error) return <p role="alert">{error}</p>
  if (!department) return <p>Loading department…</p>
  return <section className="simple-page"><Link to="/departments">← Departments</Link><h1>{department.name}</h1><p>Manage department information and view assigned employees.</p>{error && <p role="alert" className="auth-error">{error}</p>}<form className="profile-form" onSubmit={save}><label>Department name<input name="name" value={department.name} onChange={update} required/></label><label>Department lead<input name="lead" value={department.lead || ''} onChange={update}/></label><label>Description<input name="description" value={department.description || ''} onChange={update}/></label><button className="add-employee">Save department</button><button type="button" className="record-cancel" onClick={remove}>Delete department</button></form><p>{employees.length} employees</p><div className="employee-table-scroll"><table className="employee-table"><thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead><tbody>{employees.map((employee) => <tr key={employee.id}><td><Link to={`/employees/${employee.id}`}>{employee.name}</Link></td><td>{employee.role}</td><td>{employee.status}</td></tr>)}{!employees.length && <tr><td colSpan="3">No employees assigned yet.</td></tr>}</tbody></table></div></section>
}
