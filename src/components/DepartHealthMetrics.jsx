import { useApiResource } from '../hooks/useApiResource'

export default function DepartHealthMetrics() {
  const { data: departments = [] } = useApiResource('/departments')
  const { data: employees = [] } = useApiResource('/employees')
  const ranked = departments.map((department) => ({ ...department, count: employees.filter((employee) => employee.department === department.name).length })).sort((a, b) => b.count - a.count)
  const assigned = departments.filter((department) => department.lead && department.lead !== 'Unassigned').length
  const metrics = [
    { label: 'Largest Team', title: ranked[0]?.name || '—', note: `${ranked[0]?.count || 0} employees` },
    { label: 'Smallest Team', title: ranked.at(-1)?.name || '—', note: `${ranked.at(-1)?.count || 0} employees` },
    { label: 'Lead Coverage', title: `${departments.length ? Math.round(assigned / departments.length * 100) : 0}%`, note: `${assigned} of ${departments.length} departments assigned` },
  ]
  return <div className="metric-cards">{metrics.map((metric) => <div className="metric-card" key={metric.label}><div className="metric"><div className="top-row"><h4>{metric.label}</h4></div><div className="middle-metric"><h2>{metric.title}</h2></div><div className="employee-metric"><p>{metric.note}</p></div></div></div>)}</div>
}
