import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'

export default function EmployeeProfile() {
  const { id } = useParams()
  const [employee, setEmployee] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  useEffect(() => { api(`/employees/${id}`).then(setEmployee).catch((requestError) => setError(requestError.message)) }, [id])
  const update = (event) => setEmployee((current) => ({ ...current, [event.target.name]: event.target.value }))
  const save = async (event) => {
    event.preventDefault()
    try { setEmployee(await api(`/employees/${id}`, { method: 'PUT', body: employee })); setError(''); navigate('/employees') }
    catch (requestError) { setError(requestError.message) }
  }
  if (error) return <p role="alert">{error}</p>
  if (!employee) return <p>Loading employee…</p>
  return <section className="simple-page"><Link to="/employees">← Employee directory</Link><h1>{employee.name}</h1><p>Edit the employee record and save changes to the organization database.</p>{error && <p role="alert" className="auth-error">{error}</p>}<form className="profile-form" onSubmit={save}>{Object.entries({ name: 'Name', email: 'Email', role: 'Job title', type: 'Employment type', department: 'Department', status: 'Status', joined: 'Joined date', phone: 'Phone', location: 'Location' }).map(([name,label]) => <label key={name}>{label}<input name={name} type={name === 'email' ? 'email' : name === 'joined' ? 'date' : 'text'} value={employee[name] || ''} onChange={update} required={['name','email'].includes(name)} /></label>)}<button className="add-employee">Save employee</button></form></section>
}
