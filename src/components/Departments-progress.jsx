import { useApiResource } from '../hooks/useApiResource'

export default function DepartmentDistribution() {
    const { data: departments = [] } = useApiResource('/departments')
    const { data: employees = [] } = useApiResource('/employees')
    const departmentsWithCounts = departments.map((department) => ({
        name: department.name,
        count: employees.filter((employee) => employee.department === department.name).length,
    }))
    const scaleMaximum = Math.max(1, ...departmentsWithCounts.map((department) => department.count))

    return (
        <div className="depart-sizedist">
            <div className="dsd-header">
                <h3 className="depart-sizedistheader">Department size distribution</h3>
                <p className="dsd-description">A compact view of team scale across the organization.</p>
            </div>

            <div>
                {departmentsWithCounts.map((dept, index) => {
                    const percentage = Math.min((dept.count / scaleMaximum) * 100, 100);
                    const colors = ['#5b4bff', '#8b52f7', '#a783f6', '#c3b0fa', '#e7d5fb', '#f3e6fb', '#f8e6f1', '#e5e9fa']

                    return (
                        <div key={dept.name} className="dsd-main">
                            <div className="dsd-depdata">
                                <span className="dep-name">{dept.name}</span>
                                <span className="dep-des">{dept.count}</span>
                            </div>
                            <div className="dsd-bars w-full bg-gray-100 h-2 rounded-full">
                                <div
                                    className="h-full rounded-full"
                                    style={{
                                        width: `${percentage}%`,
                                        backgroundColor: colors[index % colors.length],
                                        transition: 'width 300ms ease, background-color 300ms ease',
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
