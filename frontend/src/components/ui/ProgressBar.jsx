const ProgressBar = ({ value = 0, color = 'auto', size = 'md', className = '' }) => {
  const width = Math.min(Math.max(Number(value) || 0, 0), 100);
  const autoColor = width >= 75 ? 'bg-emerald-500' : width >= 60 ? 'bg-amber-500' : 'bg-rose-500';
  const height = size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-3' : 'h-2';

  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${height} ${className}`}>
      <div
        className={`${height} rounded-full transition-all duration-500 ${
          color === 'auto' ? autoColor : color
        }`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
};

export default ProgressBar;
