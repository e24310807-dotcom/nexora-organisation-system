import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

import { Link } from 'react-router-dom'
import { useApiResource } from '../hooks/useApiResource'

const series = [
  { key: 'present', label: 'Present', color: '#4f6bed', radius: [0, 0, 5, 5] },
  { key: 'late', label: 'Late', color: '#f6b94a', radius: 0 },
  { key: 'absent', label: 'Absent', color: '#f47777', radius: 0 },
  { key: 'leave', label: 'On leave', color: '#48c3c8', radius: [5, 5, 0, 0] },
]

const AttendanceTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null

  return (
    <div className="attendance-tooltip">
      <strong>{label}</strong>
      {payload.map((item) => (
        <div className="attendance-tooltip-row" key={item.dataKey}>
          <span className="attendance-tooltip-dot" style={{ backgroundColor: item.color }} />
          <span>{item.name}</span>
          <b>{item.value}%</b>
        </div>
      ))}
    </div>
  )
}

const AttendanceChart = () => {
  const { data: departments = [] } = useApiResource('/departments')
  const { data: employees = [] } = useApiResource('/employees')
  const { data: attendance = [] } = useApiResource('/attendance')
  const today = new Date().toISOString().slice(0, 10)
  const attendanceData = departments.map((department) => {
    const team = employees.filter((employee) => employee.department === department.name)
    const records = attendance.filter((record) => record.date === today && team.some((employee) => employee.id === record.employeeId))
    const count = (statuses) => team.length ? Math.round(records.filter((record) => statuses.includes(record.status)).length / team.length * 100) : 0
    return { department: department.name, present: count(['Present']), late: count(['Late']), absent: count(['Absent']), leave: count(['On leave']) }
  })
  return (
    <div className="attendance-chart">
      <header className="attendance-chart-heading">
        <div>
          <h2>Attendance by Department</h2>
          <p>Workforce breakdown across your teams</p>
        </div>
        <Link to='/attendance' className='chart-period'>View Details</Link>
      </header>

      <div className="attendance-chart-plot">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={attendanceData}
            margin={{ top: 12, right: 10, left: -16, bottom: 4 }}
            barCategoryGap="30%"
          >
            <CartesianGrid vertical={false} stroke="#edf0f6" strokeDasharray="4 6" />
            <XAxis
              dataKey="department"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#747b8d', fontSize: 12 }}
              dy={9}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9aa1b1', fontSize: 11 }}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip content={<AttendanceTooltip />} cursor={{ fill: '#f6f7fb' }} />
            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ paddingBottom: 18, fontSize: 12, color: '#626a7c' }}
            />
            {series.map(({ key, label, color, radius }) => (
              <Bar
                key={key}
                dataKey={key}
                name={label}
                stackId="attendance"
                fill={color}
                radius={radius}
                maxBarSize={52}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default AttendanceChart