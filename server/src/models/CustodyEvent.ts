import mongoose, { type InferSchemaType } from 'mongoose';

const custodyEventSchema = new mongoose.Schema(
  {
    receiptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WarehouseReceipt',
      required: true,
      index: true,
    },
    receiptNumber: { type: String, required: true, index: true },
    sequence: { type: Number, required: true },
    eventType: {
      type: String,
      required: true,
      enum: [
        'MINTED',
        'PLEDGE_REQUESTED',
        'CUSTODY_CONFIRMED',
        'PLEDGE_VERIFIED',
        'PLEDGE_DISBURSED',
        'PLEDGE_ACTIVATED',
        'PLEDGE_RELEASED',
        'PLEDGE_DEFAULTED',
        'DOUBLE_PLEDGE_BLOCKED',
        'TAMPER_DETECTED',
      ],
    },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    location: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    prevHash: { type: String, required: true },
    hash: { type: String, required: true },
    timestamp: { type: String, required: true },
  },
  { timestamps: true, minimize: false },
);

custodyEventSchema.index({ receiptNumber: 1, sequence: 1 }, { unique: true });

export type CustodyEventDoc = InferSchemaType<typeof custodyEventSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const CustodyEvent = mongoose.model('CustodyEvent', custodyEventSchema);
