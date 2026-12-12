import mongoose, { type InferSchemaType } from 'mongoose';

const flagEventSchema = new mongoose.Schema(
  {
    receiptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WarehouseReceipt',
      required: true,
      index: true,
    },
    receiptNumber: { type: String, required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ['DOUBLE_PLEDGE_ATTEMPT', 'RECEIPT_HASH_MISMATCH', 'LTV_POLICY_BREACH'],
    },
    actorName: { type: String, required: true },
    actorEmail: { type: String, default: '' },
    lenderOrgName: { type: String, default: '' },
    detail: { type: mongoose.Schema.Types.Mixed, required: true },
    timestamp: { type: String, required: true },
  },
  { timestamps: true, minimize: false },
);

export type FlagEventDoc = InferSchemaType<typeof flagEventSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const FlagEvent = mongoose.model('FlagEvent', flagEventSchema);
