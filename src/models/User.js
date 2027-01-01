import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    employeeId: { type: String, trim: true, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    fullName: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  const id = this._id.toString();
  const displayName = this.fullName || this.name;
  return {
    _id: id,
    id,
    employeeId: this.employeeId || `EMP-${id.slice(-4).toUpperCase()}`,
    name: displayName,
    fullName: displayName,
    email: this.email,
    phone: this.phone || '',
    department: this.department || '',
    designation: this.designation || '',
    isActive: this.isActive !== false,
    role: this.role,
    mustChangePassword: Boolean(this.mustChangePassword),
  };
};

export default mongoose.model('User', userSchema);
