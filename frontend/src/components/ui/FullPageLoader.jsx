import { GraduationCap, Loader2 } from 'lucide-react';

const FullPageLoader = ({ label = 'Loading your workspace...' }) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-slate-50">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-600/20">
      <GraduationCap className="h-8 w-8 text-white" />
    </div>
    <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
      {label}
    </div>
  </div>
);

export default FullPageLoader;
