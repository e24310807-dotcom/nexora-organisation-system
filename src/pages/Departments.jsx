import DepartHealthMetrics from '../components/DepartHealthMetrics'
import DepartmentCards from '../components/DepartmentCards'
import DepartmentsDirectory from '../components/DepartmentDirectory'
import DepartmentFootprintChart from '../components/DepartmentFootprintChart'
import DepartmentDistribution from '../components/Departments-progress'
import LeadCoverage from '../components/LeadCoverage'
import ProgressBar from '../components/ProgressBar'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import RecordDialog from '../components/RecordDialog'
import { useApiResource } from '../hooks/useApiResource'

const Departments = () => {
  const [showAdd, setShowAdd] = useState(false)
  const { data: departments = [], loading, error, refresh } = useApiResource('/departments')
  const { data: employees = [] } = useApiResource('/employees')
  const [search, setSearch] = useState('')
  const [size, setSize] = useState('all')
  const [lead, setLead] = useState('all')
  const filteredDepartments = useMemo(() => departments.filter((department) => {
    const count = employees.filter((employee) => employee.department === department.name).length
    const matchesSearch = `${department.name} ${department.lead || ''}`.toLowerCase().includes(search.toLowerCase())
    const matchesSize = size === 'all' || size === 'small' && count <= 2 || size === 'medium' && count >= 3 && count <= 5 || size === 'large' && count > 5
    const matchesLead = lead === 'all' || (department.lead || 'Unassigned') === lead
    return matchesSearch && matchesSize && matchesLead
  }), [departments, employees, search, size, lead])
  const assignedLeads = departments.filter((department) => department.lead && department.lead !== 'Unassigned').length
  const leadCoverage = departments.length ? Math.round(assignedLeads / departments.length * 100) : 0
  const departmentFields = [
    { name: 'name', label: 'Department name', required: true },
    { name: 'description', label: 'Description', multiline: true },
    { name: 'lead', label: 'Department lead' },
  ]
  return (
    <div className="departments-container">
      <div className="departments-header">

        <div className="departments-header-row">
          <h1 className='depHeader'>Departments</h1>
          <span>Your organization, connected. Manage departments, leaders and people across Nexora.</span>
        </div>
        <div className="addDepartments-conatiner">
          <Plus className='adDepartment-icon' />
          <button className="addDepartment" onClick={() => setShowAdd(true)}>Add Department</button>
        </div>
      </div>

      <section className="departmentOverview">
        <DepartmentFootprintChart />

        <div className="department-health">
          <div className="depHealth-header">
            <h3>Department Health</h3>
            <span className="lead-count">{assignedLeads} leads</span>
          </div>
          <DepartHealthMetrics />
          <div className="progress-bar">
            <ProgressBar current={assignedLeads} total={departments.length || 1} progressPercent={leadCoverage} />
          </div>
          <div className="lead-coverage-note">
            <h3 className="title">Lead coverage</h3>
            <p className="description">{leadCoverage}% of departments have a named lead assigned.</p>
          </div>
        </div>
      </section>

      <main>
        <div className="department-directory">
          <DepartmentsDirectory departments={departments} count={filteredDepartments.length} search={search} onSearchChange={setSearch} size={size} onSizeChange={setSize} lead={lead} onLeadChange={setLead} />
        </div>
        <div className="department-content-layout">
          <div className="department-cards">
            <DepartmentCards departments={filteredDepartments} employees={employees} loading={loading} error={error} />
          </div>
          <div className="department-sidebar">
            <div className="department-size-distribution">
              <DepartmentDistribution />
            </div>
            <div className="depart-lead-coverage">
              <LeadCoverage />
            </div>
          </div>
        </div>
      </main>

      {showAdd && <RecordDialog title="Add department" resource="/departments" fields={departmentFields} onClose={() => setShowAdd(false)} onSaved={refresh} />}

    </div>
  )
}

export default Departments
