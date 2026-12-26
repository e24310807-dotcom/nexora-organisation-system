import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, Label } from 'recharts';
import { useApiResource } from '../hooks/useApiResource';

const COLORS = [
  '#5B52EE',
  '#8B5CF6',
  '#0EA5A4',
  '#F59E0B',
  '#E75A7C',
  '#3B82F6',
  '#14B87A',
  '#64748B'
];

export default function DonutChart() {
  const { data: departments = [] } = useApiResource('/departments');
  const { data: employees = [] } = useApiResource('/employees');
  const data = departments.map((department) => ({
    department: department.name,
    value: employees.filter((employee) => employee.department === department.name).length,
  }));
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <div style={{ width: '100%', height: '100%', margin: '0', backgroundColor: 'white', padding: '14px', boxSizing: 'border-box', borderRadius: '16px' }}>

      <div className="diagram-header" style={{paddingLeft: '4px', marginBottom: '4px', whiteSpace: 'nowrap', fontSize: '14px', fontWeight: '600', color: '#1F2937' }}>
        <h1 style={{ display: 'inline', margin: 0, fontSize: 'inherit' }}>Department footprint</h1>
        <span className="team-count">{departments.length} teams</span>
      </div>

      <div style={{ width: '100%', height: 'calc(100% - 32px)' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart style={{ outline: 'none' }}>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="69%"
              paddingAngle={1}
              dataKey="value"
              nameKey="department"
              stroke="none"
              style={{ outline: 'none' }}
            >
              <Label
                value={String(total)}
                position="center"
                dy={-15}
                style={{ fontSize: '32px', fontWeight: 'bold', fill: '#1F2937'}}
              />

              <Label
                value="Employees"
                position="center"
                dy={10}
                style={{ fontSize: '15px', fill: '#4B5563', fontWeight: '500' }}
              />
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} style={{ outline: 'none' }} />
              ))}
            </Pie>
            <Tooltip />
            <Legend
              layout="vertical"
              verticalAlign="middle"
              align="right"
              formatter={(value, entry) => {
                const { value: count } = entry.payload;
                return `${count} — ${value}`; 
              }}
              wrapperStyle={{
                lineHeight: '22px',
                padding: '4px',
                fontSize: '12px',
              }}
              iconSize={10}
              iconType="circle"
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}
