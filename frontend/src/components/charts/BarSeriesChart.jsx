import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import ChartTooltip from './ChartTooltip.jsx';

const BarSeriesChart = ({
  data = [],
  xKey,
  yKey,
  domain = [0, 100],
  ticks,
  height = 260,
  color = '#6366f1',
  colors,
  radius = [8, 8, 0, 0],
  barSize = 38,
  valueFormatter,
  tooltipLabelKey,
}) => (
  <ResponsiveContainer width="100%" height={height}>
    <BarChart data={data} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
      <XAxis
        dataKey={xKey}
        tick={{ fontSize: 12, fill: '#64748b' }}
        axisLine={false}
        tickLine={false}
        dy={8}
      />
      <YAxis
        domain={domain}
        ticks={ticks}
        allowDecimals={false}
        tick={{ fontSize: 12, fill: '#64748b' }}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
        content={
          <ChartTooltip
            formatter={(value, entry) =>
              valueFormatter ? valueFormatter(value, entry) : value
            }
          />
        }
        labelFormatter={(label) => tooltipLabelKey || label}
      />
      <Bar dataKey={yKey} radius={radius} barSize={barSize}>
        {data.map((entry, index) => (
          <Cell key={entry[xKey] ?? index} fill={colors ? colors[index % colors.length] : entry.color || color} />
        ))}
      </Bar>
    </BarChart>
  </ResponsiveContainer>
);

export default BarSeriesChart;
