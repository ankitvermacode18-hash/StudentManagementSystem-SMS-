const ChartTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      {label !== undefined && <p className="font-medium text-slate-500">{label}</p>}
      {payload.map((entry, index) => (
        <p key={index} className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-900">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color || entry.payload?.color || '#4f46e5' }}
          />
          {formatter ? formatter(entry.value, entry) : entry.value}
        </p>
      ))}
    </div>
  );
};

export default ChartTooltip;
