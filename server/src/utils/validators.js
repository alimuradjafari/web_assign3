import mongoose from 'mongoose';
import { z } from 'zod';

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(String(id || ''));
}

export function normalizeSkills(input) {
  const raw = Array.isArray(input) ? input : String(input || '').split(',');
  const seen = new Set();
  const result = [];
  for (const item of raw) {
    const cleaned = String(item || '').trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

export function formatZodError(error) {
  return error.issues
    .map((issue) => {
      const path = issue.path?.length ? `${issue.path.join('.')}: ` : '';
      return `${path}${issue.message}`;
    })
    .join('; ');
}

const skillsField = z
  .union([z.array(z.string()), z.string()])
  .transform((val) => normalizeSkills(val));

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  role: z.enum(['student', 'org']).default('student'),
  semester: z.coerce.number().int().min(1).max(8).default(5),
  skills: skillsField.optional().default([]),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  semester: z.coerce.number().int().min(1).max(8).optional(),
  skills: skillsField.optional(),
});

export const internshipCreateSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(120),
  company: z.string().trim().min(2, 'Company is required.').max(100),
  location: z.string().trim().min(2).max(80).default('Remote'),
  type: z.enum(['Paid', 'Unpaid']),
  minSemester: z.coerce.number().int().min(1, 'minSemester must be between 1 and 8.').max(8, 'minSemester must be between 1 and 8.'),
  requiredSkills: skillsField.refine((arr) => arr.length >= 1, {
    message: 'At least one required skill must be provided.',
  }).refine((arr) => arr.length <= 20, {
    message: 'Maximum 20 skills allowed.',
  }),
  duration: z.string().trim().min(2, 'Duration is required.').max(60),
  description: z.string().trim().max(2000).optional().default(''),
});

export const internshipUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(120).optional(),
    company: z.string().trim().min(2).max(100).optional(),
    location: z.string().trim().min(2).max(80).optional(),
    type: z.enum(['Paid', 'Unpaid']).optional(),
    minSemester: z.coerce.number().int().min(1).max(8).optional(),
    requiredSkills: skillsField
      .refine((arr) => arr.length >= 1, { message: 'At least one required skill is required.' })
      .refine((arr) => arr.length <= 20, { message: 'Maximum 20 skills allowed.' })
      .optional(),
    duration: z.string().trim().min(2).max(60).optional(),
    description: z.string().trim().max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export const applicationCreateSchema = z.object({
  internshipId: z.string().refine(isValidObjectId, { message: 'Valid internshipId is required.' }),
  note: z.string().trim().max(500).optional().default(''),
});

export const applicationStatusSchema = z.object({
  status: z.enum(['applied', 'shortlisted', 'rejected']),
});

export function computeSkillMatch(requiredSkills = [], user = null) {
  const reqSkills = Array.isArray(requiredSkills) ? requiredSkills : [];
  const userSkillsLower = new Set((user?.skills || []).map((s) => String(s).trim().toLowerCase()));

  const matchedSkills = reqSkills.filter((s) => userSkillsLower.has(String(s).trim().toLowerCase()));
  const missingSkills = reqSkills.filter((s) => !userSkillsLower.has(String(s).trim().toLowerCase()));
  const totalRequired = reqSkills.length;
  const matchCount = matchedSkills.length;
  const matchPercent = totalRequired > 0 ? Math.round((matchCount / totalRequired) * 100) : 0;

  return {
    matchCount,
    totalRequired,
    matchPercent,
    matchedSkills,
    missingSkills,
  };
}

export function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    semester: user.semester,
    skills: user.skills || [],
  };
}
