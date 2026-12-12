import mongoose, { type InferSchemaType } from 'mongoose';

const warehouseReceiptSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true, trim: true },
    commodity: { type: String, required: true, trim: true },
    quantityMT: { type: Number, required: true },
    warehouseLocation: { type: String, required: true, trim: true },
    declaredValueINR: { type: Number, required: true },
    issuerName: { type: String, required: true, trim: true },
    issuedAt: { type: String, required: true },
    receiptFingerprint: { type: String, required: true, unique: true },
    signature: { type: String, required: true },
    publicKey: { type: String, required: true },
    currentHeadHash: { type: String, required: true },
    status: {
      type: String,
      enum: ['available', 'in_flight', 'pledged', 'released'],
      default: 'available',
    },
  },
  { timestamps: true },
);

export type WarehouseReceiptDoc = InferSchemaType<typeof warehouseReceiptSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const WarehouseReceipt = mongoose.model('WarehouseReceipt', warehouseReceiptSchema);
