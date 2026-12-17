import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const AttendanceDonut = ({ present = 0, absent = 0, percentage = 0, size = 190 }) => {
  const total = present + absent;
  const data =
    total > 0
      ? [
          { name: 'Present', value: present, color: '#10b981' },
          { name: 'Absent', value: absent, color: '#fb7185' },
        ]
      : [{ name: 'No data', value: 1, color: '#e2e8f0' }];

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            innerRadius="74%"
            outerRadius="100%"
            paddingAngle={total > 0 ? 3 : 0}
            startAngle={90}
            endAngle={-270}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight text-slate-900">{percentage}%</span>
        <span className="mt-0.5 text-xs font-medium text-slate-500">Attendance</span>
      </div>
    </div>
  );
};

export default AttendanceDonut;
