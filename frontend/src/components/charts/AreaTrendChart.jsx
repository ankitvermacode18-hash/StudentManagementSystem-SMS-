import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import ChartTooltip from './ChartTooltip.jsx';

const AreaTrendChart = ({
  data = [],
  xKey = 'semester',
  yKey = 'value',
  domain = [0, 100],
  ticks,
  unit = '%',
  color = '#4f46e5',
  gradientId = 'areaTrendFill',
  height = 260,
  valueFormatter,
}) => (
  <ResponsiveContainer width="100%" height={height}>
    <AreaChart data={data} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
      </defs>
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
        tick={{ fontSize: 12, fill: '#64748b' }}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }}
        content={
          <ChartTooltip
            formatter={(value) =>
              valueFormatter ? valueFormatter(value) : `${Number(value).toFixed(1)}${unit}`
            }
          />
        }
      />
      <Area
        type="monotone"
        dataKey={yKey}
        stroke={color}
        strokeWidth={2.5}
        fill={`url(#${gradientId})`}
        dot={{ r: 4, fill: color, strokeWidth: 2, stroke: '#fff' }}
        activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
      />
    </AreaChart>
  </ResponsiveContainer>
);

export default AreaTrendChart;
