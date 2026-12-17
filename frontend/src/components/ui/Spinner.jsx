import { Loader2 } from 'lucide-react';

const Spinner = ({ className = 'h-5 w-5', label }) => (
  <span className="inline-flex items-center gap-2 text-sm text-slate-500">
    <Loader2 className={`animate-spin text-indigo-600 ${className}`} />
    {label}
  </span>
);

export default Spinner;
