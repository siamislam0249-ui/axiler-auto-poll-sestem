import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    employeeId: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: 'General' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

employeeSchema.index({ name: 'text', employeeId: 'text', department: 'text', email: 'text' });

export const Employee = mongoose.model('Employee', employeeSchema);
