import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Plus,
  Search,
  X,
  Wallet,
  CheckCircle2,
  Clock,
  BadgeCheck,
  IndianRupee,
  Eye,
  Pencil,
  Trash2,
  Receipt,
  CalendarDays,
  CreditCard,
  Filter,
  AlertTriangle,
} from 'lucide-react';
import { feeService } from '../../services/feeService.js';
import { studentService } from '../../services/studentService.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card } from '../../components/ui/Card.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import {
  formatCurrency,
  formatDate,
  toDateInput,
  todayNoonIso,
} from '../../utils/format.js';
import { FEE_STATUS_META, PAYMENT_METHODS, SEMESTER_OPTIONS } from '../../utils/constants.js';

const PAGE_SIZE = 8;
const AY_REGEX = /^\d{4}-\d{4}$/;

const currentAcademicYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  return now.getMonth() >= 5 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
};

const defaultDueDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return toDateInput(d);
};

const emptyFeeForm = () => ({
  studentId: '',
  semester: '5',
  academicYear: currentAcademicYear(),
  totalAmount: '',
  dueDate: defaultDueDate(),
});

const TeacherFees = () => {
  const toast = useToast();
  const [fees, setFees] = useState([]);
  const [meta, setMeta] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '', semester: '', page: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [students, setStudents] = useState([]);

  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [editingFee, setEditingFee] = useState(null);
  const [feeForm, setFeeForm] = useState(emptyFeeForm);
  const [feeErrors, setFeeErrors] = useState({});
  const [feeSaving, setFeeSaving] = useState(false);

  const [viewFee, setViewFee] = useState(null);
  const [paymentFee, setPaymentFee] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: 'UPI',
    transactionId: '',
    paidOn: toDateInput(),
  });
  const [paymentErrors, setPaymentErrors] = useState({});
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadedOnce = useRef(false);
  const today = toDateInput();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((prev) => {
        const nextSearch = searchInput.trim();
        if (prev.search === nextSearch) return prev;
        return { ...prev, search: nextSearch, page: 1 };
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadStats = useCallback(async () => {
    try {
      const res = await feeService.stats();
      setStats(res.data);
    } catch {
      setStats(null);
    }
  }, []);

  const load = useCallback(
    async (initial = false) => {
      if (initial) setLoading(true);
      else setTableLoading(true);
      setError('');
      try {
        const params = { page: filters.page, limit: PAGE_SIZE };
        if (filters.search) params.search = filters.search;
        if (filters.status) params.status = filters.status;
        if (filters.semester) params.semester = filters.semester;
        const res = await feeService.list(params);
        setFees(res.data);
        setMeta(res.meta);
      } catch (err) {
        setError(err.message || 'Unable to load fee records');
      } finally {
        setLoading(false);
        setTableLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    load(!loadedOnce.current);
    loadedOnce.current = true;
  }, [load]);

  useEffect(() => {
    loadStats();
    let active = true;
    studentService
      .list({ limit: 100 })
      .then((res) => {
        if (active) setStudents(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [loadStats]);

  const hasFilters = Boolean(filters.search || filters.status || filters.semester);

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ search: '', status: '', semester: '', page: 1 });
  };

  const updateFilter = (field) => (event) => {
    setFilters((prev) => ({ ...prev, [field]: event.target.value, page: 1 }));
  };

  const refreshAll = async () => {
    await Promise.all([load(), loadStats()]);
  };

  const openAddFee = () => {
    setEditingFee(null);
    setFeeForm(emptyFeeForm());
    setFeeErrors({});
    setFeeModalOpen(true);
  };

  const openEditFee = (fee) => {
    setEditingFee(fee);
    setFeeForm({
      studentId: fee.student?._id || '',
      semester: String(fee.semester),
      academicYear: fee.academicYear,
      totalAmount: String(fee.totalAmount),
      dueDate: toDateInput(fee.dueDate),
    });
    setFeeErrors({});
    setFeeModalOpen(true);
  };

  const closeFeeModal = () => {
    if (feeSaving) return;
    setFeeModalOpen(false);
  };

  const handleStudentChange = (event) => {
    const studentId = event.target.value;
    const student = students.find((s) => s._id === studentId);
    setFeeForm((prev) => ({
      ...prev,
      studentId,
      semester: student ? String(student.semester) : prev.semester,
    }));
    setFeeErrors((prev) => ({ ...prev, studentId: undefined }));
  };

  const handleFeeSave = async (event) => {
    event.preventDefault();
    const errors = {};
    const totalAmount = Number(feeForm.totalAmount);

    if (!editingFee && !feeForm.studentId) errors.studentId = 'Select a student';
    if (!editingFee && !AY_REGEX.test(feeForm.academicYear.trim())) {
      errors.academicYear = 'Use format YYYY-YYYY';
    }
    if (feeForm.totalAmount === '' || !Number.isFinite(totalAmount) || totalAmount <= 0) {
      errors.totalAmount = 'Total amount must be greater than 0';
    } else if (editingFee && totalAmount < editingFee.paidAmount) {
      errors.totalAmount = `Cannot be less than the amount already paid (${formatCurrency(editingFee.paidAmount)})`;
    }
    if (!feeForm.dueDate) errors.dueDate = 'Due date is required';

    setFeeErrors(errors);
    if (Object.keys(errors).length) return;

    setFeeSaving(true);
    try {
      let res;
      if (editingFee) {
        res = await feeService.update(editingFee._id, {
          totalAmount,
          dueDate: todayNoonIso(feeForm.dueDate),
        });
      } else {
        res = await feeService.create({
          studentId: feeForm.studentId,
          semester: Number(feeForm.semester),
          academicYear: feeForm.academicYear.trim(),
          totalAmount,
          dueDate: todayNoonIso(feeForm.dueDate),
        });
      }
      toast.success(res.message || (editingFee ? 'Fee record updated' : 'Fee record created'));
      setFeeModalOpen(false);
      if (!editingFee && filters.page !== 1) {
        setFilters((prev) => ({ ...prev, page: 1 }));
      } else {
        await refreshAll();
      }
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setFeeErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to save fee record');
    } finally {
      setFeeSaving(false);
    }
  };

  const openPayment = (fee) => {
    setViewFee(null);
    setPaymentFee(fee);
    setPaymentForm({
      amount: String(fee.pendingAmount ?? Math.max(fee.totalAmount - fee.paidAmount, 0)),
      method: 'UPI',
      transactionId: '',
      paidOn: toDateInput(),
    });
    setPaymentErrors({});
  };

  const closePayment = () => {
    if (paymentSaving) return;
    setPaymentFee(null);
  };

  const handlePayment = async (event) => {
    event.preventDefault();
    if (!paymentFee) return;
    const errors = {};
    const amount = Number(paymentForm.amount);
    const remaining = paymentFee.pendingAmount ?? paymentFee.totalAmount - paymentFee.paidAmount;

    if (paymentForm.amount === '' || !Number.isFinite(amount) || amount <= 0) {
      errors.amount = 'Amount must be greater than 0';
    } else if (amount > remaining) {
      errors.amount = `Payment exceeds the pending amount (${formatCurrency(remaining)})`;
    }
    if (!PAYMENT_METHODS.includes(paymentForm.method)) {
      errors.method = 'Select a payment method';
    }
    if (paymentForm.transactionId.trim().length > 50) {
      errors.transactionId = 'Transaction ID cannot exceed 50 characters';
    }
    if (!paymentForm.paidOn) {
      errors.paidOn = 'Payment date is required';
    } else if (paymentForm.paidOn > today) {
      errors.paidOn = 'Payment date cannot be in the future';
    }

    setPaymentErrors(errors);
    if (Object.keys(errors).length) return;

    setPaymentSaving(true);
    try {
      const payload = {
        amount,
        method: paymentForm.method,
        paidOn: todayNoonIso(paymentForm.paidOn),
      };
      if (paymentForm.transactionId.trim()) {
        payload.transactionId = paymentForm.transactionId.trim();
      }
      const res = await feeService.recordPayment(paymentFee._id, payload);
      toast.success(res.message || 'Payment recorded successfully');
      setPaymentFee(null);
      await refreshAll();
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setPaymentErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to record payment');
    } finally {
      setPaymentSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await feeService.remove(deleteTarget._id);
      toast.success(res.message || 'Fee record deleted');
      setDeleteTarget(null);
      if (fees.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
      } else {
        await refreshAll();
      }
    } catch (err) {
      toast.error(err.message || 'Unable to delete fee record');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <Card className="p-6">
          <div className="space-y-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error && !fees.length) {
    return (
      <Card>
        <ErrorState message={error} onRetry={() => load(true)} />
      </Card>
    );
  }

  const collectionRate =
    stats && stats.totalBilled > 0 ? Math.round((stats.totalCollected / stats.totalBilled) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees"
        description="Create fee records, record student payments and track pending dues."
      >
        <Button icon={Plus} onClick={openAddFee}>
          Add fee record
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total billed"
          value={formatCurrency(stats?.totalBilled || 0)}
          hint={`${stats?.totalRecords || 0} fee record${stats?.totalRecords === 1 ? '' : 's'}`}
          icon={Wallet}
          tone="indigo"
        />
        <StatCard
          label="Collected"
          value={formatCurrency(stats?.totalCollected || 0)}
          hint={`${collectionRate}% of total billed`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Pending dues"
          value={formatCurrency(stats?.totalPending || 0)}
          hint={`${stats?.pendingRecords || 0} record${stats?.pendingRecords === 1 ? '' : 's'} with balance`}
          icon={Clock}
          tone={(stats?.totalPending || 0) > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          label="Fully paid"
          value={stats?.fullyPaidRecords || 0}
          hint={`Out of ${stats?.totalRecords || 0} fee records`}
          icon={BadgeCheck}
          tone="sky"
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-end gap-3 px-5 pt-5 sm:px-6">
          <Input
            icon={Search}
            placeholder="Search by student name, email or enrollment no..."
            className="w-full sm:min-w-[240px] sm:flex-1"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Select
            label="Status"
            className="w-full sm:w-44"
            value={filters.status}
            onChange={updateFilter('status')}
          >
            <option value="">All statuses</option>
            <option value="paid">Paid</option>
            <option value="partial">Partially Paid</option>
            <option value="pending">Pending</option>
          </Select>
          <Select
            label="Semester"
            className="w-full sm:w-36"
            value={filters.semester}
            onChange={updateFilter('semester')}
          >
            <option value="">All</option>
            {SEMESTER_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                Sem {s.value}
              </option>
            ))}
          </Select>
          {hasFilters && (
            <Button variant="ghost" icon={X} onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-3 sm:px-6">
          <p className="text-xs text-slate-500">
            {meta ? `${meta.total} fee record${meta.total === 1 ? '' : 's'} found` : ' '}
            {tableLoading && (
              <span className="ml-2 inline-flex items-center gap-1 text-indigo-500">
                <Filter className="h-3 w-3 animate-pulse" /> Updating...
              </span>
            )}
          </p>
        </div>

        {error && (
          <p className="mx-5 mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 sm:mx-6">
            {error}
          </p>
        )}

        {fees.length ? (
          <div className="overflow-x-auto border-t border-slate-100 scrollbar-thin">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3 font-semibold sm:px-6">Student</th>
                  <th className="px-3 py-3 font-semibold">Semester</th>
                  <th className="px-3 py-3 text-right font-semibold">Total</th>
                  <th className="px-3 py-3 text-right font-semibold">Paid</th>
                  <th className="px-3 py-3 text-right font-semibold">Pending</th>
                  <th className="px-3 py-3 font-semibold">Due date</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {fees.map((fee) => {
                  const statusMeta = FEE_STATUS_META[fee.status] || {
                    label: fee.status,
                    variant: 'neutral',
                  };
                  const pending = fee.pendingAmount ?? fee.totalAmount - fee.paidAmount;
                  const studentName = fee.student?.user?.name || '—';
                  return (
                    <tr key={fee._id} className="transition-colors hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 sm:px-6">
                        <p className="font-medium text-slate-800">{studentName}</p>
                        <p className="text-xs text-slate-400">
                          {fee.student?.enrollmentNo} · {fee.student?.department} · Sem{' '}
                          {fee.student?.semester}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-slate-700">Sem {fee.semester}</p>
                        <p className="text-xs text-slate-400">{fee.academicYear}</p>
                      </td>
                      <td className="px-3 py-3.5 text-right text-slate-700">
                        {formatCurrency(fee.totalAmount)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-emerald-600">
                        {formatCurrency(fee.paidAmount)}
                      </td>
                      <td
                        className={`px-3 py-3.5 text-right font-semibold ${
                          pending > 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {formatCurrency(pending)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">
                        {formatDate(fee.dueDate)}
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge variant={statusMeta.variant} dot>
                          {statusMeta.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center justify-end gap-1">
                          {pending > 0 && (
                            <Button
                              size="sm"
                              variant="soft-primary"
                              icon={IndianRupee}
                              onClick={() => openPayment(fee)}
                            >
                              Pay
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewFee(fee)}
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                            title="View payments"
                            aria-label={`View payments for ${studentName}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditFee(fee)}
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                            title="Edit fee record"
                            aria-label={`Edit fee record for ${studentName}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {fee.paidAmount === 0 && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(fee)}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Delete fee record"
                              aria-label={`Delete fee record for ${studentName}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Wallet}
            title={hasFilters ? 'No fee records match your filters' : 'No fee records yet'}
            description={
              hasFilters
                ? 'Try adjusting or clearing the search and filters.'
                : 'Create a fee record for a student to start tracking payments.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" icon={X} onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button icon={Plus} onClick={openAddFee}>
                  Add fee record
                </Button>
              )
            }
          />
        )}

        {meta && fees.length > 0 && (
          <Pagination
            meta={meta}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        )}
      </Card>

      <Modal
        open={feeModalOpen}
        onClose={closeFeeModal}
        size="lg"
        title={editingFee ? 'Edit fee record' : 'Add fee record'}
        description={
          editingFee
            ? `Update the fee record for ${editingFee.student?.user?.name || 'student'}.`
            : 'Create a semester fee record for a student.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={closeFeeModal} disabled={feeSaving}>
              Cancel
            </Button>
            <Button type="submit" form="fee-form" loading={feeSaving}>
              {editingFee ? 'Save changes' : 'Create fee record'}
            </Button>
          </>
        }
      >
        <form id="fee-form" onSubmit={handleFeeSave} className="space-y-4" noValidate>
          {editingFee ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Student"
                value={`${editingFee.student?.user?.name || 'Student'} (${editingFee.student?.enrollmentNo || ''})`}
                readOnly
              />
              <Input
                label="Semester & academic year"
                value={`Semester ${editingFee.semester} · ${editingFee.academicYear}`}
                readOnly
              />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Student"
                name="studentId"
                value={feeForm.studentId}
                error={feeErrors.studentId}
                onChange={handleStudentChange}
              >
                <option value="">Select a student</option>
                {students.map((student) => (
                  <option key={student._id} value={student._id}>
                    {student.user?.name} ({student.enrollmentNo}) · {student.department} Sem{' '}
                    {student.semester}
                  </option>
                ))}
              </Select>
              <Select
                label="Semester"
                name="semester"
                value={feeForm.semester}
                error={feeErrors.semester}
                onChange={(e) => setFeeForm((prev) => ({ ...prev, semester: e.target.value }))}
              >
                {SEMESTER_OPTIONS.map((s) => (
                  <option key={s.value} value={String(s.value)}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {!editingFee && (
            <Input
              label="Academic year"
              name="academicYear"
              placeholder="2026-2027"
              value={feeForm.academicYear}
              error={feeErrors.academicYear}
              onChange={(e) => setFeeForm((prev) => ({ ...prev, academicYear: e.target.value }))}
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Total amount (₹)"
              name="totalAmount"
              type="number"
              min="1"
              step="1"
              icon={IndianRupee}
              placeholder="e.g. 45000"
              value={feeForm.totalAmount}
              error={feeErrors.totalAmount}
              hint={
                editingFee && editingFee.paidAmount > 0
                  ? `Already paid: ${formatCurrency(editingFee.paidAmount)}. Total cannot be less than this.`
                  : undefined
              }
              onChange={(e) => {
                setFeeForm((prev) => ({ ...prev, totalAmount: e.target.value }));
                setFeeErrors((prev) => ({ ...prev, totalAmount: undefined }));
              }}
            />
            <Input
              label="Due date"
              name="dueDate"
              type="date"
              value={feeForm.dueDate}
              error={feeErrors.dueDate}
              onChange={(e) => setFeeForm((prev) => ({ ...prev, dueDate: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewFee)}
        onClose={() => setViewFee(null)}
        size="lg"
        title="Fee details & payments"
        description={
          viewFee
            ? `${viewFee.student?.user?.name || 'Student'} · ${viewFee.student?.enrollmentNo || ''} · Semester ${viewFee.semester} · ${viewFee.academicYear}`
            : ''
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setViewFee(null)}>
              Close
            </Button>
            {viewFee && (viewFee.pendingAmount ?? viewFee.totalAmount - viewFee.paidAmount) > 0 && (
              <Button icon={IndianRupee} onClick={() => openPayment(viewFee)}>
                Record payment
              </Button>
            )}
          </>
        }
      >
        {viewFee && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={FEE_STATUS_META[viewFee.status]?.variant || 'neutral'}
                dot
              >
                {FEE_STATUS_META[viewFee.status]?.label || viewFee.status}
              </Badge>
              <Badge variant="neutral">
                <CalendarDays className="h-3.5 w-3.5" /> Due {formatDate(viewFee.dueDate)}
              </Badge>
            </div>

            <div className="grid gap-3 rounded-xl bg-slate-50 px-4 py-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Total fee
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {formatCurrency(viewFee.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Paid</p>
                <p className="mt-1 text-lg font-bold text-emerald-600">
                  {formatCurrency(viewFee.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Pending
                </p>
                <p
                  className={`mt-1 text-lg font-bold ${
                    (viewFee.pendingAmount ?? viewFee.totalAmount - viewFee.paidAmount) > 0
                      ? 'text-rose-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {formatCurrency(viewFee.pendingAmount ?? viewFee.totalAmount - viewFee.paidAmount)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Receipt className="h-4 w-4 text-slate-400" /> Payment history
              </h4>
              {viewFee.payments?.length ? (
                <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 scrollbar-thin">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-400">
                        <th className="px-4 py-2.5 font-semibold">Receipt no.</th>
                        <th className="px-4 py-2.5 font-semibold">Paid on</th>
                        <th className="px-4 py-2.5 font-semibold">Method</th>
                        <th className="px-4 py-2.5 font-semibold">Transaction ID</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {viewFee.payments.map((payment) => (
                        <tr key={payment._id}>
                          <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700">
                            {payment.receiptNo}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {formatDate(payment.paidOn)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="neutral">{payment.method}</Badge>
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {payment.transactionId || '—'}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                            {formatCurrency(payment.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-2 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                  No payments have been recorded for this fee yet.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(paymentFee)}
        onClose={closePayment}
        size="md"
        title="Record payment"
        description={
          paymentFee
            ? `${paymentFee.student?.user?.name || 'Student'} · ${paymentFee.student?.enrollmentNo || ''} · Semester ${paymentFee.semester} · ${paymentFee.academicYear}`
            : ''
        }
        footer={
          <>
            <Button variant="secondary" onClick={closePayment} disabled={paymentSaving}>
              Cancel
            </Button>
            <Button type="submit" form="payment-form" loading={paymentSaving} icon={IndianRupee}>
              Record payment
            </Button>
          </>
        }
      >
        {paymentFee && (
          <form id="payment-form" onSubmit={handlePayment} className="space-y-4" noValidate>
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 px-4 py-3.5 text-sm">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Total
                </p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {formatCurrency(paymentFee.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Paid
                </p>
                <p className="mt-0.5 font-semibold text-emerald-600">
                  {formatCurrency(paymentFee.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  Pending
                </p>
                <p className="mt-0.5 font-semibold text-rose-600">
                  {formatCurrency(paymentFee.pendingAmount ?? paymentFee.totalAmount - paymentFee.paidAmount)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Amount (₹)"
                name="amount"
                type="number"
                min="1"
                step="1"
                icon={IndianRupee}
                value={paymentForm.amount}
                error={paymentErrors.amount}
                onChange={(e) => {
                  setPaymentForm((prev) => ({ ...prev, amount: e.target.value }));
                  setPaymentErrors((prev) => ({ ...prev, amount: undefined }));
                }}
              />
              <Select
                label="Payment method"
                name="method"
                value={paymentForm.method}
                error={paymentErrors.method}
                onChange={(e) => setPaymentForm((prev) => ({ ...prev, method: e.target.value }))}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Transaction ID (optional)"
                name="transactionId"
                icon={CreditCard}
                placeholder="e.g. UPI/TXN123456"
                value={paymentForm.transactionId}
                error={paymentErrors.transactionId}
                onChange={(e) => {
                  setPaymentForm((prev) => ({ ...prev, transactionId: e.target.value }));
                  setPaymentErrors((prev) => ({ ...prev, transactionId: undefined }));
                }}
              />
              <Input
                label="Payment date"
                name="paidOn"
                type="date"
                max={today}
                value={paymentForm.paidOn}
                error={paymentErrors.paidOn}
                onChange={(e) => {
                  setPaymentForm((prev) => ({ ...prev, paidOn: e.target.value }));
                  setPaymentErrors((prev) => ({ ...prev, paidOn: undefined }));
                }}
              />
            </div>

            {Number(paymentForm.amount) > 0 &&
              paymentFee.pendingAmount !== undefined &&
              Number(paymentForm.amount) < paymentFee.pendingAmount && (
                <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-700">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  This is a partial payment. The record will be marked as partially paid with{' '}
                  {formatCurrency(paymentFee.pendingAmount - Number(paymentForm.amount))} remaining.
                </p>
              )}
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete fee record"
        message={`Are you sure you want to delete the Semester ${deleteTarget?.semester || ''} fee record for ${deleteTarget?.student?.user?.name || 'this student'}? This is only possible because no payments have been recorded on it. This action cannot be undone.`}
        confirmLabel="Delete fee record"
      />
    </div>
  );
};

export default TeacherFees;
