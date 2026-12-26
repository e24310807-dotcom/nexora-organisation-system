import ProgressBar from './ProgressBar'
import { useApiResource } from '../hooks/useApiResource'

const initials = (name = '') => name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
export default function LeadCoverage() {
  const { data = [] } = useApiResource('/departments')
  const assigned = data.filter((department) => department.lead && department.lead !== 'Unassigned').length
  const percentage = data.length ? Math.round(assigned / data.length * 100) : 0
  return <div className="lead-coverage-container"><div className="lead-coverage-header"><h3 className="lch-title">Lead coverage</h3><p className="lch-des">Department lead assignments from the organization directory.</p></div><div className="lead-coverage-main"><div className="lcm-header"><p className="lcm-title">Assigned leads</p><p className="lcm-leads">{assigned} / {data.length}</p></div><div className="lcm-bar"><ProgressBar showLabel={false} showCount={false} progressPercent={percentage} trackHeight={10}/></div><div className="lcm-main">{data.filter((department) => department.lead && department.lead !== 'Unassigned').map((department) => <div className="lead-cell" key={department.id}><span className="lcmcard-avatar">{initials(department.lead)}</span><div className="user-details"><span className="lcmcard-user">{department.lead}</span><span className="lcmcard-role">{department.name} lead</span></div></div>)}</div></div></div>
}
