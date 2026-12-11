import mongoose from 'mongoose';

const warehouseReceiptSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true, trim: true },
    depositorName: { type: String, required: true, trim: true },
    warehouseId: { type: String, required: true, trim: true },
    commodity: { type: String, required: true, trim: true },
    quantityMT: { type: Number, required: true },
    valuationINR: { type: Number, required: true },
    genesisHash: { type: String, required: true },
    currentHeadHash: { type: String, required: true },
    status: {
      type: String,
      enum: ['AVAILABLE', 'PLEDGED', 'RELEASED'],
      default: 'AVAILABLE',
    },
  },
  { timestamps: true },
);

export const WarehouseReceipt = mongoose.model('WarehouseReceipt', warehouseReceiptSchema);
