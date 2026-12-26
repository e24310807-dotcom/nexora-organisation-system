import { Link } from 'react-router-dom'
import { CodeXml, PenTool, Megaphone, UsersRound, Handshake, Landmark, Headset, Settings2, ArrowRight } from 'lucide-react'

const icons = [CodeXml, PenTool, Megaphone, UsersRound, Handshake, Landmark, Headset, Settings2]
const initials = (name = '') => name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()

export default function DepartmentCards({ departments = [], employees = [], loading, error }) {
  if (loading) return <p>Loading departments…</p>
  if (error) return <p role="alert">{error}</p>
  return <div className="departments-cards-container">
    {departments.map((department, index) => {
      const count = employees.filter((employee) => employee.department === department.name).length
      const Icon = icons[index % icons.length]
      return <article className="department-card" key={department.id}>
        <div className="departmentcard-header"><div className="departmentcards-main-header"><div className="icon"><Icon size={28}/></div><div className="header-text"><h3>{department.name}</h3><p>{count} employees</p></div></div><span className="badge">{count}</span></div>
        <div className="departmentcard-middle"><p className="dialogue">{department.description || 'Department information and team details.'}</p></div>
        <div className="departmentcard-footer"><div className="footer-left"><span className="departmentcard-avatar">{initials(department.lead)}</span><div className="user-details"><span className="departmentcard-user">{department.lead || 'Unassigned'}</span><span className="departmentcard-role">Department lead</span></div></div><Link className="departmentcard-viewdepartment" to={`/departments/${department.id}`}>View department <ArrowRight size={20}/></Link></div>
      </article>
    })}
    {!departments.length && <p className="department-empty-state">No departments match these filters.</p>}
  </div>
}
