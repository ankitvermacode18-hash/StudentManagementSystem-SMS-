import mongoose from 'mongoose';
import { FEE_STATUS, PAYMENT_METHODS } from '../utils/constants.js';
import { round2 } from '../utils/grades.js';

const paymentSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: [1, 'Payment amount must be greater than 0'],
    },
    paidOn: {
      type: Date,
      default: Date.now,
    },
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    transactionId: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    receiptNo: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: true }
);

const feeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{4}-\d{4}$/, 'Academic year must be in the format YYYY-YYYY'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [1, 'Total amount must be greater than 0'],
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: FEE_STATUS,
      default: 'pending',
    },
    payments: [paymentSchema],
  },
  { timestamps: true }
);

feeSchema.index({ student: 1, semester: 1, academicYear: 1 }, { unique: true });
feeSchema.index({ status: 1 });
feeSchema.index({ dueDate: 1 });

feeSchema.pre('validate', function syncAmounts(next) {
  this.paidAmount = round2(this.payments.reduce((sum, p) => sum + p.amount, 0));
  if (this.paidAmount > this.totalAmount) {
    this.invalidate('payments', 'Total payments cannot exceed the total fee amount');
  }
  if (this.paidAmount <= 0) this.status = 'pending';
  else if (this.paidAmount < this.totalAmount) this.status = 'partial';
  else this.status = 'paid';
  next();
});

feeSchema.virtual('pendingAmount').get(function pendingAmount() {
  return round2(this.totalAmount - this.paidAmount);
});

feeSchema.set('toJSON', { virtuals: true });
feeSchema.set('toObject', { virtuals: true });

const Fee = mongoose.model('Fee', feeSchema);
export default Fee;
