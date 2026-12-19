import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
  {
    internshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['applied', 'shortlisted', 'rejected'], default: 'applied' },
    note: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

applicationSchema.index({ internshipId: 1, studentId: 1 }, { unique: true });

export default mongoose.model('Application', applicationSchema);