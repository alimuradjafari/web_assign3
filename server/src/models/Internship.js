import mongoose from 'mongoose';

const internshipSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true, default: 'Remote' },
    type: { type: String, enum: ['Paid', 'Unpaid'], required: true },
    minSemester: { type: Number, required: true, min: 1, max: 8 },
    requiredSkills: { type: [String], required: true },
    duration: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Internship', internshipSchema);