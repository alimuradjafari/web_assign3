import { Router } from 'express';
import Application from '../models/Application.js';
import Internship from '../models/Internship.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import {
  applicationCreateSchema,
  applicationStatusSchema,
  computeSkillMatch,
  formatZodError,
  isValidObjectId,
} from '../utils/validators.js';

const router = Router();

router.post('/', requireAuth, requireRole('student'), async (req, res) => {
  const parsed = applicationCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: formatZodError(parsed.error) });
  }

  const { internshipId, note } = parsed.data;
  const internship = await Internship.findById(internshipId).lean();
  if (!internship) {
    return res.status(404).json({ error: 'Internship not found.' });
  }

  const appDoc = await Application.create({
    internshipId,
    studentId: req.session.user.id,
    note,
  });

  return res.status(201).json({ application: appDoc });
});

router.get('/mine', requireAuth, async (req, res) => {
  const statusFilter = String(req.query.status || 'all').trim();
  const baseFilter = ['applied', 'shortlisted', 'rejected'].includes(statusFilter)
    ? { status: statusFilter }
    : {};

  if (req.session.user.role === 'student') {
    const items = await Application.find({ ...baseFilter, studentId: req.session.user.id })
      .populate('internshipId', 'title company location type duration minSemester requiredSkills')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = items.map((app) => ({
      ...app,
      skillMatch: app.internshipId
        ? computeSkillMatch(app.internshipId.requiredSkills, req.session.user)
        : null,
    }));

    return res.status(200).json({ items: enriched });
  }

  const filter = { ...baseFilter };
  if (req.session.user.role === 'org') {
    const owned = await Internship.find({ ownerId: req.session.user.id }).select('_id').lean();
    filter.internshipId = { $in: owned.map((i) => i._id) };
  }

  const items = await Application.find(filter)
    .populate('internshipId', 'title company location type minSemester requiredSkills ownerId')
    .populate('studentId', 'name email semester skills')
    .sort({ createdAt: -1 })
    .lean();

  const enriched = items.map((app) => ({
    ...app,
    skillMatch:
      app.internshipId && app.studentId
        ? computeSkillMatch(app.internshipId.requiredSkills, app.studentId)
        : null,
    eligibleSemester:
      app.internshipId && app.studentId
        ? Number(app.studentId.semester) >= Number(app.internshipId.minSemester)
        : null,
  }));

  return res.status(200).json({ items: enriched });
});

router.patch('/:id/status', requireAuth, requireRole('org', 'admin'), async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application ID.' });
  }

  const parsed = applicationStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: formatZodError(parsed.error) });
  }

  const appDoc = await Application.findById(req.params.id).populate('internshipId');
  if (!appDoc || !appDoc.internshipId) {
    return res.status(404).json({ error: 'Application not found.' });
  }

  const isOwner = String(appDoc.internshipId.ownerId) === String(req.session.user.id);
  if (!isOwner && req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to update this application.' });
  }

  appDoc.status = parsed.data.status;
  await appDoc.save();
  return res.status(200).json({ application: appDoc });
});

router.delete('/:id', requireAuth, requireRole('student'), async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application ID.' });
  }

  const appDoc = await Application.findById(req.params.id);
  if (!appDoc) {
    return res.status(404).json({ error: 'Application not found.' });
  }

  if (String(appDoc.studentId) !== String(req.session.user.id)) {
    return res.status(403).json({ error: 'You can only withdraw your own applications.' });
  }

  await appDoc.deleteOne();
  return res.status(200).json({ message: 'Application withdrawn.' });
});

export default router;
