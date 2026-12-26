import { Search } from 'lucide-react'

export default function DepartmentsDirectory({ departments, count, search, onSearchChange, size, onSizeChange, lead, onLeadChange }) {
  const leads = [...new Set(departments.map((department) => department.lead || 'Unassigned'))]
  return <div className="departmentsDirectory">
    <div className="departmentsDirectory-header">
      <div className="departmentsDirectory-titleGroup">
        <h1>Department directory</h1>
        <span className="departmentsDirectory-count">{count} departments</span>
      </div>
      <p className="departmentsDirectory-description">Find the right people and the teams they belong to</p>
    </div>
    <div className="departmentsDirectory-toolbar">
      <label className="departmentsDirectory-field departmentsDirectory-fieldSearch">
        <span>Search departments</span>
        <div className="departmentsDirectory-search"><Search size={18}/><input placeholder="Search by department or lead..." value={search} onChange={(event) => onSearchChange(event.target.value)}/></div>
      </label>
      <label className="departmentsDirectory-field"><span>Department size</span><select className="dropdown-button" value={size} onChange={(event) => onSizeChange(event.target.value)}><option value="all">All sizes</option><option value="small">Small (1–2)</option><option value="medium">Medium (3–5)</option><option value="large">Large (6+)</option></select></label>
      <label className="departmentsDirectory-field"><span>Lead assignment</span><select className="dropdown-button" value={lead} onChange={(event) => onLeadChange(event.target.value)}><option value="all">All leads</option>{leads.map((name) => <option key={name}>{name}</option>)}</select></label>
    </div>
  </div>
}
