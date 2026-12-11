import mongoose from 'mongoose';

const pledgeSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, trim: true },
    lenderId: { type: String, required: true, trim: true },
    lenderName: { type: String, required: true, trim: true },
    loanAmountINR: { type: Number, required: true },
    lienCertificateHash: { type: String, required: true },
    status: {
      type: String,
      enum: ['ACTIVE', 'RELEASED'],
      default: 'ACTIVE',
    },
    pledgedAt: { type: Date, default: Date.now },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// CRITICAL INDEX: Enforces at the MongoDB storage engine level that a receipt can
// have at most ONE ACTIVE pledge at any instant while preserving RELEASED history.
pledgeSchema.index(
  { receiptNumber: 1 },
  { unique: true, partialFilterExpression: { status: 'ACTIVE' } },
);

export const Pledge = mongoose.model('Pledge', pledgeSchema);
