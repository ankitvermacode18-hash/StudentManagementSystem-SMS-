import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button.jsx';

const Pagination = ({ meta, onPageChange, className = '' }) => {
  if (!meta) return null;
  const { page = 1, totalPages = 1, total = 0, hasNextPage, hasPrevPage } = meta;
  const canPrev = hasPrevPage ?? page > 1;
  const canNext = hasNextPage ?? page < totalPages;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6 ${className}`}
    >
      <p className="text-sm text-slate-500">
        Page <span className="font-medium text-slate-700">{page}</span> of{' '}
        <span className="font-medium text-slate-700">{totalPages}</span>
        {total > 0 && (
          <>
            {' '}
            · <span className="font-medium text-slate-700">{total}</span> result
            {total === 1 ? '' : 's'}
          </>
        )}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={ChevronLeft}
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
