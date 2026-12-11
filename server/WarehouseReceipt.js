import mongoose from 'mongoose';

const activePledgeSchema = new mongoose.Schema(
  {
    lenderId: { type: String, required: true },
    lenderName: { type: String, required: true },
    loanAmountINR: { type: Number, required: true },
    pledgedAt: { type: Date, required: true },
    lienCertificateHash: { type: String, required: true },
  },
  { _id: false },
);

const warehouseReceiptSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true },
    depositorName: { type: String, required: true },
    warehouseId: { type: String, required: true },
    commodity: { type: String, required: true },
    quantityMT: { type: Number, required: true },
    valuationINR: { type: Number, required: true },
    genesisHash: { type: String, required: true },
    currentHeadHash: { type: String, required: true },
    status: {
      type: String,
      enum: ['AVAILABLE', 'PLEDGED', 'DISPUTED', 'RELEASED'],
      default: 'AVAILABLE',
    },
    activePledge: { type: activePledgeSchema, default: null },
  },
  { timestamps: true },
);

export const WarehouseReceipt = mongoose.model('WarehouseReceipt', warehouseReceiptSchema);
