import { useCallback, useEffect, useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  Clock,
  Receipt,
  CalendarDays,
  AlertTriangle,
  BadgeIndianRupee,
} from 'lucide-react';
import { feeService } from '../../services/feeService.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import { formatCurrency, formatDate, daysUntil } from '../../utils/format.js';
import { FEE_STATUS_META } from '../../utils/constants.js';

const StudentFees = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await feeService.mine();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load fee details');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <Card className="p-6">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-16 w-full" />
          <Skeleton className="mt-4 h-24 w-full" />
        </Card>
        <Card className="p-6">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-16 w-full" />
          <Skeleton className="mt-4 h-24 w-full" />
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <ErrorState message={error} onRetry={load} />
      </Card>
    );
  }

  const { fees, summary } = data;
  const pendingFees = fees.filter((fee) => fee.pendingAmount > 0);
  const nextDue = pendingFees.length
    ? [...pendingFees].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0]
    : null;
  const paidPercent = summary.total ? Math.round((summary.paid / summary.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees"
        description="Semester-wise fee records, payment history and pending dues."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total fees"
          value={formatCurrency(summary.total)}
          hint={`Across ${fees.length} semester record${fees.length === 1 ? '' : 's'}`}
          icon={Wallet}
          tone="indigo"
        />
        <StatCard
          label="Amount paid"
          value={formatCurrency(summary.paid)}
          hint={`${paidPercent}% of total fees cleared`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Pending dues"
          value={formatCurrency(summary.pending)}
          hint={
            summary.pending > 0
              ? `${pendingFees.length} semester${pendingFees.length > 1 ? 's' : ''} with balance`
              : 'All dues cleared'
          }
          icon={Clock}
          tone={summary.pending > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {nextDue && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-sm text-amber-800">
            <p className="font-semibold">
              {formatCurrency(nextDue.pendingAmount)} pending for Semester {nextDue.semester}
            </p>
            <p className="mt-0.5 text-amber-700">
              Due {formatDate(nextDue.dueDate)} ·{' '}
              {daysUntil(nextDue.dueDate) >= 0
                ? `${daysUntil(nextDue.dueDate)} day${daysUntil(nextDue.dueDate) === 1 ? '' : 's'} remaining`
                : `overdue by ${Math.abs(daysUntil(nextDue.dueDate))} day${Math.abs(daysUntil(nextDue.dueDate)) === 1 ? '' : 's'}`}
              . Please clear your dues at the accounts office.
            </p>
          </div>
        </div>
      )}

      {fees.length ? (
        <div className="space-y-5">
          {fees.map((fee) => {
            const statusMeta = FEE_STATUS_META[fee.status] || { label: fee.status, variant: 'neutral' };
            const progress = fee.totalAmount
              ? Math.min(100, (fee.paidAmount / fee.totalAmount) * 100)
              : 0;
            return (
              <Card key={fee._id}>
                <CardHeader
                  title={`Semester ${fee.semester} · ${fee.academicYear}`}
                  subtitle={`Due date ${formatDate(fee.dueDate)}`}
                  icon={Receipt}
                  action={
                    <Badge variant={statusMeta.variant} dot>
                      {statusMeta.label}
                    </Badge>
                  }
                />

                <div className="px-5 pt-4 sm:px-6">
                  <div className="grid gap-3 rounded-xl bg-slate-50 px-4 py-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Total fee
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {formatCurrency(fee.totalAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Paid
                      </p>
                      <p className="mt-1 text-lg font-bold text-emerald-600">
                        {formatCurrency(fee.paidAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Pending
                      </p>
                      <p
                        className={`mt-1 text-lg font-bold ${
                          fee.pendingAmount > 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {formatCurrency(fee.pendingAmount)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3.5 flex items-center gap-3">
                    <ProgressBar
                      value={progress}
                      color={fee.status === 'paid' ? 'bg-emerald-500' : fee.status === 'partial' ? 'bg-amber-500' : 'bg-rose-500'}
                      className="flex-1"
                    />
                    <span className="text-xs font-semibold text-slate-600">
                      {Math.round(progress)}% paid
                    </span>
                  </div>
                </div>

                <div className="mt-5 px-5 pb-2 sm:px-6">
                  <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <BadgeIndianRupee className="h-4 w-4 text-slate-400" />
                    Payment history
                  </h4>
                </div>

                {fee.payments.length ? (
                  <div className="overflow-x-auto px-5 pb-5 pt-2 sm:px-6 scrollbar-thin">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                          <th className="pb-2.5 font-semibold">Receipt no.</th>
                          <th className="pb-2.5 font-semibold">Paid on</th>
                          <th className="pb-2.5 font-semibold">Method</th>
                          <th className="pb-2.5 font-semibold">Transaction ID</th>
                          <th className="pb-2.5 text-right font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {fee.payments.map((payment) => (
                          <tr key={payment._id} className="transition-colors hover:bg-slate-50/60">
                            <td className="py-3 pr-4 font-mono text-xs font-medium text-slate-700">
                              {payment.receiptNo}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              <span className="inline-flex items-center gap-1.5">
                                <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                                {formatDate(payment.paidOn)}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant="neutral">{payment.method}</Badge>
                            </td>
                            <td className="py-3 pr-4 text-slate-500">
                              {payment.transactionId || '—'}
                            </td>
                            <td className="py-3 text-right font-semibold text-emerald-600">
                              {formatCurrency(payment.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="px-5 pb-6 pt-2 text-sm text-slate-500 sm:px-6">
                    No payments recorded for this semester yet.
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Wallet}
            title="No fee records yet"
            description="Your semester fee records will appear here once they are generated by the accounts office."
          />
        </Card>
      )}
    </div>
  );
};

export default StudentFees;
