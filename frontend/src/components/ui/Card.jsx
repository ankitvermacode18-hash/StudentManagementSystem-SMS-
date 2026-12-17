export const Card = ({ className = '', children, ...props }) => (
  <div
    className={`rounded-2xl border border-slate-200/80 bg-white shadow-card ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const CardHeader = ({ title, subtitle, icon: Icon, action, className = '' }) => (
  <div className={`flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6 ${className}`}>
    <div className="flex items-start gap-3">
      {Icon && (
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      )}
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
    </div>
    {action}
  </div>
);

export default Card;
