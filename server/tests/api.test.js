import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Internship from '../src/models/Internship.js';
import Application from '../src/models/Application.js';

let mongod;
let usedFallbackDb = false;
let orgAgent;
let otherOrgAgent;
let studentAgent;
let otherStudentAgent;
let adminAgent;
let seededInternshipId;
let seededAppId;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  let uri = process.env.TEST_MONGODB_URI;

  if (!uri) {
    try {
      mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
    } catch {
      const dbName = `internhub_test_${Date.now()}`;
      uri = `mongodb://127.0.0.1:27017/${dbName}`;
      usedFallbackDb = true;
    }
  }

  await mongoose.connect(uri);

  const hash = await bcrypt.hash('Pass123!', 10);
  const org = await User.create({ name: 'Org One', email: 'org1@test.local', passwordHash: hash, role: 'org' });
  await User.create({ name: 'Org Two', email: 'org2@test.local', passwordHash: hash, role: 'org' });
  await User.create({ name: 'Admin User', email: 'admin@test.local', passwordHash: hash, role: 'admin' });
  const stu1 = await User.create({
    name: 'Student One',
    email: 'stu1@test.local',
    passwordHash: hash,
    role: 'student',
    semester: 5,
    skills: ['JavaScript', 'React'],
  });
  await User.create({
    name: 'Student Two',
    email: 'stu2@test.local',
    passwordHash: hash,
    role: 'student',
    semester: 2,
    skills: ['HTML'],
  });

  const listing = await Internship.create({
    ownerId: org._id,
    title: 'Backend Intern',
    company: 'Org One',
    location: 'Remote',
    type: 'Paid',
    minSemester: 4,
    requiredSkills: ['Node.js'],
    duration: '3 Months',
  });
  seededInternshipId = String(listing._id);

  const seedApp = await Application.create({
    internshipId: listing._id,
    studentId: stu1._id,
    note: 'Seeded application',
  });
  seededAppId = String(seedApp._id);
}, 30000);

afterAll(async () => {
  if (usedFallbackDb && mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  orgAgent = request.agent(app);
  otherOrgAgent = request.agent(app);
  studentAgent = request.agent(app);
  otherStudentAgent = request.agent(app);
  adminAgent = request.agent(app);

  await orgAgent.post('/api/auth/login').send({ email: 'org1@test.local', password: 'Pass123!' });
  await otherOrgAgent.post('/api/auth/login').send({ email: 'org2@test.local', password: 'Pass123!' });
  await studentAgent.post('/api/auth/login').send({ email: 'stu1@test.local', password: 'Pass123!' });
  await otherStudentAgent.post('/api/auth/login').send({ email: 'stu2@test.local', password: 'Pass123!' });
  await adminAgent.post('/api/auth/login').send({ email: 'admin@test.local', password: 'Pass123!' });
});

describe('InternHub API — Health, Auth, Validation, RBAC, and CRUD', () => {
  it('returns API health and documented index', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const docs = await request(app).get('/api');
    expect(docs.status).toBe(200);
    expect(Array.isArray(docs.body.endpoints)).toBe(true);
  });

  it('validates registration, blocks admin role self-assignment, and rejects duplicate emails', async () => {
    const badRole = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@test.local',
      password: 'Password1!',
      role: 'admin',
    });
    expect(badRole.status).toBe(422);

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Dup Student',
      email: 'stu1@test.local',
      password: 'Password1!',
      role: 'student',
    });
    expect(dup.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'stu1@test.local',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);
  });

  it('allows updating student profile skills and reflects in skill-match summary', async () => {
    const patch = await studentAgent.patch('/api/auth/me').send({
      semester: 6,
      skills: ['JavaScript', 'React', 'Node.js'],
    });
    expect(patch.status).toBe(200);
    expect(patch.body.user.skills).toContain('Node.js');

    const summary = await studentAgent.get('/api/internships/summary');
    expect(summary.status).toBe(200);
    expect(summary.body.summary.total).toBeGreaterThanOrEqual(1);
    expect(summary.body.summary.avgMatchPercent).toBeGreaterThan(0);
  });

  it('rejects unauthenticated internship creation with 401', async () => {
    const res = await request(app).post('/api/internships').send({
      title: 'Unauthorized Role',
      company: 'TestCo',
      type: 'Paid',
      minSemester: 4,
      requiredSkills: ['JS'],
      duration: '2 Months',
    });
    expect(res.status).toBe(401);
  });

  it('blocks a student from creating an internship with 403', async () => {
    const res = await studentAgent.post('/api/internships').send({
      title: 'Student Post',
      company: 'TestCo',
      type: 'Paid',
      minSemester: 4,
      requiredSkills: ['JS'],
      duration: '2 Months',
    });
    expect(res.status).toBe(403);
  });

  it('validates payloads and invalid IDs cleanly', async () => {
    const badCreate = await orgAgent.post('/api/internships').send({
      title: '',
      company: 'Org One',
      type: 'Free',
      minSemester: 12,
      requiredSkills: [],
      duration: '',
    });
    expect(badCreate.status).toBe(422);

    const badUpdate = await orgAgent.put(`/api/internships/${seededInternshipId}`).send({
      minSemester: 99,
    });
    expect(badUpdate.status).toBe(422);

    const badId = await request(app).get('/api/internships/not-an-object-id');
    expect(badId.status).toBe(400);

    const missing = await request(app).get(`/api/internships/${new mongoose.Types.ObjectId()}`);
    expect(missing.status).toBe(404);
  });

  it('blocks a non-owner org from editing or deleting another org listing with 403', async () => {
    const putRes = await otherOrgAgent
      .put(`/api/internships/${seededInternshipId}`)
      .send({ title: 'Hijacked' });
    expect(putRes.status).toBe(403);

    const delRes = await otherOrgAgent.delete(`/api/internships/${seededInternshipId}`);
    expect(delRes.status).toBe(403);
  });

  it('allows owner org to create, update, filter, sort by match, and cascade-delete an internship', async () => {
    const createRes = await orgAgent.post('/api/internships').send({
      title: 'React Intern',
      company: 'Org One',
      location: 'Remote',
      type: 'Paid',
      minSemester: 4,
      requiredSkills: ['React', 'JavaScript'],
      duration: '3 Months',
    });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.item._id;

    const updateRes = await orgAgent.put(`/api/internships/${createdId}`).send({
      duration: '4 Months',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.item.duration).toBe('4 Months');

    const listRes = await studentAgent.get('/api/internships?q=React&type=Paid&sort=match');
    expect(listRes.status).toBe(200);
    expect(listRes.body.items.length).toBeGreaterThanOrEqual(1);
    expect(listRes.body.items[0].matchCount).toBe(2);
    expect(listRes.body.items[0].matchPercent).toBe(100);

    await otherStudentAgent.post('/api/applications').send({ internshipId: createdId });

    const delRes = await orgAgent.delete(`/api/internships/${createdId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deletedApplications).toBe(1);
  });

  it('enforces duplicate application 409, status RBAC, admin visibility, and student withdrawal', async () => {
    const dup = await studentAgent.post('/api/applications').send({
      internshipId: seededInternshipId,
    });
    expect(dup.status).toBe(409);

    const forbiddenStatus = await otherOrgAgent
      .patch(`/api/applications/${seededAppId}/status`)
      .send({ status: 'shortlisted' });
    expect(forbiddenStatus.status).toBe(403);

    const ownerStatus = await orgAgent
      .patch(`/api/applications/${seededAppId}/status`)
      .send({ status: 'shortlisted' });
    expect(ownerStatus.status).toBe(200);
    expect(ownerStatus.body.application.status).toBe('shortlisted');

    const adminApps = await adminAgent.get('/api/applications/mine');
    expect(adminApps.status).toBe(200);
    expect(adminApps.body.items.length).toBeGreaterThanOrEqual(1);

    const newApp = await otherStudentAgent.post('/api/applications').send({
      internshipId: seededInternshipId,
      note: 'Applying now',
    });
    expect(newApp.status).toBe(201);

    const badWithdraw = await studentAgent.delete(`/api/applications/${newApp.body.application._id}`);
    expect(badWithdraw.status).toBe(403);

    const okWithdraw = await otherStudentAgent.delete(`/api/applications/${newApp.body.application._id}`);
    expect(okWithdraw.status).toBe(200);
  });
});
