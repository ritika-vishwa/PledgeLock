import mongoose, { type InferSchemaType } from 'mongoose';

export const IN_FLIGHT_PLEDGE_STATUSES = [
  'requested',
  'custody_confirmed',
  'verified',
  'active',
] as const;

const pledgeSchema = new mongoose.Schema(
  {
    receiptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WarehouseReceipt',
      required: true,
      index: true,
    },
    receiptNumber: { type: String, required: true, trim: true, index: true },
    receiptFingerprint: { type: String, required: true, trim: true },
    makerUserId: { type: String, required: true },
    makerName: { type: String, required: true, trim: true },
    checkerUserId: { type: String, default: null },
    checkerName: { type: String, default: null },
    lenderOrgName: { type: String, required: true, trim: true },
    amountINR: { type: Number, required: true },
    ltvPercent: { type: Number, required: true },
    status: {
      type: String,
      required: true,
      enum: ['requested', 'custody_confirmed', 'verified', 'active', 'released', 'defaulted'],
      default: 'requested',
    },
    custodyChecklist: {
      goodsPresent: { type: Boolean, default: false },
      sealIntact: { type: Boolean, default: false },
      quantityMatches: { type: Boolean, default: false },
      confirmedBy: { type: String, default: null },
      confirmedAt: { type: Date, default: null },
    },
    fourEyesId: { type: String, default: null },
    disbursedAt: { type: Date, default: null },
    pledgedAt: { type: Date, default: Date.now },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// CRITICAL PARTIAL UNIQUE INDEX:
// Blocks any competing pledge whenever an existing pledge is in-flight or active.
// Released and defaulted pledges fall outside the filter, allowing clean re-pledging.
pledgeSchema.index(
  { receiptFingerprint: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['requested', 'custody_confirmed', 'verified', 'active'] },
    },
  },
);

export type PledgeDoc = InferSchemaType<typeof pledgeSchema> & { _id: mongoose.Types.ObjectId };
export const Pledge = mongoose.model('Pledge', pledgeSchema);
