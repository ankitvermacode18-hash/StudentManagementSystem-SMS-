const VARIANTS = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  info: 'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/15',
};

const DOTS = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-indigo-500',
  neutral: 'bg-slate-400',
  violet: 'bg-violet-500',
  sky: 'bg-sky-500',
};

const Badge = ({ variant = 'neutral', dot = false, children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
      VARIANTS[variant] || VARIANTS.neutral
    } ${className}`}
  >
    {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOTS[variant] || DOTS.neutral}`} />}
    {children}
  </span>
);

export default Badge;
