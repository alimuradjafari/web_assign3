import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'org', 'admin'], default: 'student' },
    semester: { type: Number, min: 1, max: 8, default: 5 },
    skills: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);