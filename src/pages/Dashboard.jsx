import AttendanceChart from "../components/AttendanceChart"
import CompanyAnnouncements from "../components/CompanyAnnouncements"
import UpcomingHolidays from "../components/UpcomingHolidays"

import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useApiResource } from '../hooks/useApiResource'


const Dashboard = () => {
  const [metrics, setMetrics] = useState(null)
  const { data: leaveRequests = [] } = useApiResource('/leaves')
  useEffect(() => { api('/dashboard').then(setMetrics).catch(() => setMetrics({ employeeCount: 0, attendanceRate: 0, absentToday: 0, pendingLeaves: 0 })) }, [])
  const pendingLeave = leaveRequests.filter((request) => request.status === 'Pending').slice(0, 3)
  return (
    <div className="dashboard">
      <div className="detail-cards">
        <div className="detail-card employee-card">
          <div className="card-header">Total Employees</div>
          <div className="metric-value-row">
            <div className="card-content">{metrics?.employeeCount ?? '—'}</div>
          </div>
          <p className="metric-caption">Compared to last month</p>
        </div>

        <div className="detail-card attendance-card">
          <div className="card-header">Attendance</div>
          <div className="metric-value-row">
            <div className="card-content">{metrics ? `${metrics.attendanceRate}%` : '—'}</div>
          </div>
          <p className="metric-caption">Across all departments</p>
        </div>

        <div className="detail-card absent-today">
          <div className="card-header">Absent Today</div>
          <div className="metric-value-row">
            <div className="card-content">{metrics?.absentToday ?? '—'}</div>
          </div>
          <p className="metric-caption">Needs follow-up</p>
        </div>

        <div className="detail-card today-task">
          <div className="card-header">Today's Tasks</div>
          <div className="metric-value-row">
            <div className="card-content">{metrics?.pendingLeaves ?? '—'}</div>
          </div>
          <p className="metric-caption">Pending leave requests</p>
        </div>
      </div>

      <div className="dashboard-lower-row">
        <div className="attendance-chart-container">
          <AttendanceChart />
        </div>

        <div className="upcoming-holidays-container">
          <UpcomingHolidays />
        </div>

        <div className="company-announcements-container">
          <CompanyAnnouncements />
        </div>

        <div className="upcoming-celebrations">
          <div className="celebrations-header">
            <div className="celebrations-badge">
              <CalendarDays size={18} />
            </div>
            <div>
              <span className="celebrations-kicker">Awaiting your review</span>
              <h3>Pending leave requests</h3>
            </div>
            <span className="dashboard-count-badge">{metrics?.pendingLeaves ?? pendingLeave.length}</span>
          </div>

          <p className="celebrations-subtitle">Review requests and keep team coverage in view.</p>

          <div className="celebrations-list">
            {pendingLeave.map((request) => <div className="celebration" key={request.id}><div className="main-info"><span className="user-name">{request.employeeName}</span><span className="celebration-date">{request.days} {request.days === 1 ? 'day' : 'days'}</span></div><div className="base-info"><span className="department">{request.type}</span><span className="celeb-info">{request.startDate} – {request.endDate}</span></div><div className="dashboard-request-age">Requested recently</div></div>)}
            {!pendingLeave.length && <p className="celebrations-subtitle">You’re all caught up. No pending requests.</p>}
          </div>
          <Link className="dashboard-panel-link" to="/leave-requests">View requests <span>→</span></Link>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
