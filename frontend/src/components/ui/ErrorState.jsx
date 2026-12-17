import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button.jsx';

const ErrorState = ({
  title = 'Could not load this data',
  message = 'Something went wrong while fetching information. Please try again.',
  onRetry,
  className = '',
}) => (
  <div className={`flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}>
    <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
      <AlertTriangle className="h-6 w-6" />
    </span>
    <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" icon={RefreshCw} className="mt-5" onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
);

export default ErrorState;
