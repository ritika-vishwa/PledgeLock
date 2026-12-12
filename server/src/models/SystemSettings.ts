import mongoose, { type InferSchemaType } from 'mongoose';

const systemSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'singleton' },
    activeKeyId: { type: String, required: true },
    publicKeyBase64: { type: String, required: true },
    privateKeyPem: { type: String, required: true },
    keyFingerprint: { type: String, required: true },
    rotatedAt: { type: Date, default: Date.now },
    fourEyesEnabled: { type: Boolean, default: true },
    fourEyesThresholdINR: { type: Number, default: 2500000 },
    maxLtvPercent: { type: Number, default: 75 },
  },
  { timestamps: true },
);

export type SystemSettingsDoc = InferSchemaType<typeof systemSettingsSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);
