import mongoose from 'mongoose';

const custodyEventSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, index: true },
    sequence: { type: Number, required: true },
    eventType: {
      type: String,
      required: true,
      enum: ['MINTED', 'PLEDGE_APPROVED', 'DOUBLE_PLEDGE_BLOCKED', 'TAMPER_DETECTED', 'RELEASED'],
    },
    actorName: { type: String, required: true },
    payloadSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    previousHash: { type: String, required: true },
    eventHash: { type: String, required: true },
  },
  { timestamps: true, minimize: false },
);

// Unique: two concurrent appends can never claim the same sequence slot.
custodyEventSchema.index({ receiptNumber: 1, sequence: 1 }, { unique: true });

export const CustodyEvent = mongoose.model('CustodyEvent', custodyEventSchema);
