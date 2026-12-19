import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDb } from '../config/db.js';
import User from '../models/User.js';
import Internship from '../models/Internship.js';
import Application from '../models/Application.js';

async function upsertInternship(data) {
  return Internship.findOneAndUpdate(
    { ownerId: data.ownerId, title: data.title, company: data.company },
    data,
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
}

async function run() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to run seed.');
  }
  await connectDb(process.env.MONGODB_URI);

  const [orgPass, stuPass, adminPass] = await Promise.all([
    bcrypt.hash('OrgPass123!', 10),
    bcrypt.hash('StudentPass123!', 10),
    bcrypt.hash('AdminPass123!', 10),
  ]);

  const org = await User.findOneAndUpdate(
    { email: 'hr@internhub.local' },
    {
      name: 'TechCloud Org Admin',
      email: 'hr@internhub.local',
      passwordHash: orgPass,
      role: 'org',
      semester: 8,
      skills: [],
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  const finova = await User.findOneAndUpdate(
    { email: 'talent@finova.local' },
    {
      name: 'Finova Talent Team',
      email: 'talent@finova.local',
      passwordHash: orgPass,
      role: 'org',
      semester: 8,
      skills: [],
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  const student = await User.findOneAndUpdate(
    { email: 'student@internhub.local' },
    {
      name: 'Demo Student',
      email: 'student@internhub.local',
      passwordHash: stuPass,
      role: 'student',
      semester: 5,
      skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js'],
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  const student2 = await User.findOneAndUpdate(
    { email: 'sara@internhub.local' },
    {
      name: 'Sara Khan',
      email: 'sara@internhub.local',
      passwordHash: stuPass,
      role: 'student',
      semester: 3,
      skills: ['HTML', 'CSS', 'Python', 'SQL'],
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  await User.findOneAndUpdate(
    { email: 'admin@internhub.local' },
    {
      name: 'Platform Admin',
      email: 'admin@internhub.local',
      passwordHash: adminPass,
      role: 'admin',
      semester: 8,
      skills: [],
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  const listings = await Promise.all([
    upsertInternship({
      ownerId: org._id,
      title: 'Full Stack Developer Intern',
      company: 'TechCloud',
      location: 'Remote',
      type: 'Paid',
      minSemester: 4,
      requiredSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
      duration: '3 Months',
      description: 'Build responsive dashboards, REST APIs, and MongoDB aggregations alongside senior engineers.',
    }),
    upsertInternship({
      ownerId: org._id,
      title: 'QA & Testing Intern',
      company: 'TechCloud',
      location: 'Hybrid · Islamabad',
      type: 'Unpaid',
      minSemester: 3,
      requiredSkills: ['HTML', 'CSS', 'Git'],
      duration: '2 Months',
      description: 'Design test plans, automate regression checks, and verify responsive UI flows across devices.',
    }),
    upsertInternship({
      ownerId: org._id,
      title: 'Cloud & DevOps Intern',
      company: 'TechCloud',
      location: 'Onsite · Rawalpindi',
      type: 'Paid',
      minSemester: 6,
      requiredSkills: ['Linux', 'Docker', 'Git', 'Node.js'],
      duration: '4 Months',
      description: 'Assist with CI/CD pipelines, container deployments, and API observability dashboards.',
    }),
    upsertInternship({
      ownerId: finova._id,
      title: 'Frontend React Intern',
      company: 'Finova Labs',
      location: 'Remote',
      type: 'Paid',
      minSemester: 4,
      requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React'],
      duration: '3 Months',
      description: 'Craft accessible fintech interfaces with reusable React components and REST integration.',
    }),
    upsertInternship({
      ownerId: finova._id,
      title: 'Data Analytics Intern',
      company: 'Finova Labs',
      location: 'Hybrid · Lahore',
      type: 'Paid',
      minSemester: 3,
      requiredSkills: ['Python', 'SQL', 'Excel'],
      duration: '3 Months',
      description: 'Analyze cohort retention, build summary reports, and support product analytics.',
    }),
    upsertInternship({
      ownerId: finova._id,
      title: 'UI/UX Design Intern',
      company: 'Finova Labs',
      location: 'Remote',
      type: 'Unpaid',
      minSemester: 2,
      requiredSkills: ['Figma', 'HTML', 'CSS'],
      duration: '2 Months',
      description: 'Create wireframes, design tokens, and interactive prototypes for student onboarding.',
    }),
  ]);

  await Application.findOneAndUpdate(
    { internshipId: listings[0]._id, studentId: student._id },
    {
      internshipId: listings[0]._id,
      studentId: student._id,
      status: 'shortlisted',
      note: 'Built a MERN capstone app with React and Express REST APIs.',
    },
    { upsert: true, returnDocument: 'after' }
  );

  await Application.findOneAndUpdate(
    { internshipId: listings[4]._id, studentId: student2._id },
    {
      internshipId: listings[4]._id,
      studentId: student2._id,
      status: 'applied',
      note: 'Passionate about SQL dashboards and Python data analysis.',
    },
    { upsert: true, returnDocument: 'after' }
  );

  console.log(`Seed complete: 5 users, ${listings.length} internships, 2 sample applications.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
