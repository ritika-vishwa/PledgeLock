import mongoose from 'mongoose';

export const USER_ROLES = ['LENDER_A', 'LENDER_B', 'AUDITOR'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, required: true },
    lenderId: { type: String, required: true, trim: true },
    lenderName: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);