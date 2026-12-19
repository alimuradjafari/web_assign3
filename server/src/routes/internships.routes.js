import { Router } from 'express';
import Internship from '../models/Internship.js';
import Application from '../models/Application.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import {
  computeSkillMatch,
  formatZodError,
  internshipCreateSchema,
  internshipUpdateSchema,
  isValidObjectId,
} from '../utils/validators.js';

const router = Router();

function enrichInternship(item, currentUser, { appliedSet = new Set(), appCountMap = new Map() } = {}) {
  const match = computeSkillMatch(item.requiredSkills, currentUser);
  const eligibleSemester = currentUser
    ? Number(currentUser.semester) >= Number(item.minSemester)
    : null;
  const idStr = String(item._id);
  const isOwner = currentUser ? String(item.ownerId) === String(currentUser.id) : false;
  const isAdmin = currentUser?.role === 'admin';

  return {
    ...item,
    isOwner,
    ...match,
    eligibleSemester,
    hasApplied: currentUser?.role === 'student' ? appliedSet.has(idStr) : false,
    applicationCount: isOwner || isAdmin ? appCountMap.get(idStr) || 0 : undefined,
  };
}

router.get('/summary', async (req, res) => {
  const items = await Internship.find({}).lean();
  const currentUser = req.session?.user || null;

  let paid = 0;
  let unpaid = 0;
  let eligibleCount = 0;
  let totalMatchPct = 0;
  const skillFreq = new Map();

  for (const item of items) {
    if (item.type === 'Paid') paid += 1;
    else unpaid += 1;

    if (currentUser && Number(currentUser.semester) >= Number(item.minSemester)) {
      eligibleCount += 1;
    }

    const match = computeSkillMatch(item.requiredSkills, currentUser);
    totalMatchPct += match.matchPercent;

    for (const skill of item.requiredSkills || []) {
      const normalized = String(skill).trim();
      if (!normalized) continue;
      skillFreq.set(normalized, (skillFreq.get(normalized) || 0) + 1);
    }
  }

  const topSkills = [...skillFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([skill, count]) => ({ skill, count }));

  let applicationStats = null;
  if (currentUser) {
    let filter = {};
    if (currentUser.role === 'student') {
      filter = { studentId: currentUser.id };
    } else if (currentUser.role === 'org') {
      const owned = await Internship.find({ ownerId: currentUser.id }).select('_id').lean();
      filter = { internshipId: { $in: owned.map((i) => i._id) } };
    }

    const apps = await Application.find(filter).select('status').lean();
    applicationStats = {
      total: apps.length,
      applied: apps.filter((a) => a.status === 'applied').length,
      shortlisted: apps.filter((a) => a.status === 'shortlisted').length,
      rejected: apps.filter((a) => a.status === 'rejected').length,
    };
  }

  return res.status(200).json({
    summary: {
      total: items.length,
      paid,
      unpaid,
      eligibleCount: currentUser ? eligibleCount : null,
      avgMatchPercent:
        currentUser?.role === 'student' && items.length > 0
          ? Math.round(totalMatchPct / items.length)
          : null,
      topSkills,
      applicationStats,
    },
  });
});

router.get('/', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const type = String(req.query.type || 'all').trim();
  const eligibleOnly = req.query.eligibleOnly === 'true';
  const sort = String(req.query.sort || 'newest').trim();

  const filter = {};
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { company: regex }, { requiredSkills: regex }, { location: regex }];
  }
  if (type === 'Paid' || type === 'Unpaid') {
    filter.type = type;
  }

  const items = await Internship.find(filter).sort({ createdAt: -1 }).lean();
  const currentUser = req.session?.user || null;

  const appliedSet = new Set();
  const appCountMap = new Map();

  if (currentUser?.role === 'student' && items.length > 0) {
    const apps = await Application.find({
      studentId: currentUser.id,
      internshipId: { $in: items.map((i) => i._id) },
    })
      .select('internshipId')
      .lean();
    for (const a of apps) appliedSet.add(String(a.internshipId));
  } else if (currentUser && (currentUser.role === 'org' || currentUser.role === 'admin') && items.length > 0) {
    const counts = await Application.aggregate([
      { $match: { internshipId: { $in: items.map((i) => i._id) } } },
      { $group: { _id: '$internshipId', count: { $sum: 1 } } },
    ]);
    for (const row of counts) appCountMap.set(String(row._id), row.count);
  }

  let enriched = items.map((item) => enrichInternship(item, currentUser, { appliedSet, appCountMap }));

  if (eligibleOnly && currentUser) {
    enriched = enriched.filter((item) => item.eligibleSemester === true);
  }

  if (sort === 'match' && currentUser?.role === 'student') {
    enriched.sort((a, b) => b.matchPercent - a.matchPercent || b.matchCount - a.matchCount);
  } else if (sort === 'semester') {
    enriched.sort((a, b) => a.minSemester - b.minSemester);
  }

  return res.status(200).json({ items: enriched, total: enriched.length });
});

router.get('/:id', async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid internship ID.' });
  }

  const item = await Internship.findById(req.params.id).lean();
  if (!item) {
    return res.status(404).json({ error: 'Internship not found.' });
  }

  const currentUser = req.session?.user || null;
  const appliedSet = new Set();
  const appCountMap = new Map();

  if (currentUser?.role === 'student') {
    const existing = await Application.exists({ internshipId: item._id, studentId: currentUser.id });
    if (existing) appliedSet.add(String(item._id));
  } else if (currentUser && (String(item.ownerId) === String(currentUser.id) || currentUser.role === 'admin')) {
    const count = await Application.countDocuments({ internshipId: item._id });
    appCountMap.set(String(item._id), count);
  }

  return res.status(200).json({
    item: enrichInternship(item, currentUser, { appliedSet, appCountMap }),
  });
});

router.post('/', requireAuth, requireRole('org', 'admin'), async (req, res) => {
  const parsed = internshipCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: formatZodError(parsed.error) });
  }

  const created = await Internship.create({
    ownerId: req.session.user.id,
    ...parsed.data,
  });

  return res.status(201).json({
    item: enrichInternship(created.toObject(), req.session.user),
  });
});

router.put('/:id', requireAuth, requireRole('org', 'admin'), async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid internship ID.' });
  }

  const item = await Internship.findById(req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Internship not found.' });
  }

  const isOwner = String(item.ownerId) === String(req.session.user.id);
  const isAdmin = req.session.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: 'You can only edit your own listings.' });
  }

  const parsed = internshipUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: formatZodError(parsed.error) });
  }

  Object.assign(item, parsed.data);
  await item.save();

  return res.status(200).json({
    item: enrichInternship(item.toObject(), req.session.user),
  });
});

router.delete('/:id', requireAuth, requireRole('org', 'admin'), async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid internship ID.' });
  }

  const item = await Internship.findById(req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Internship not found.' });
  }

  const isOwner = String(item.ownerId) === String(req.session.user.id);
  const isAdmin = req.session.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: 'You can only delete your own listings.' });
  }

  const delApps = await Application.deleteMany({ internshipId: item._id });
  await item.deleteOne();

  return res.status(200).json({
    message: 'Internship deleted.',
    deletedApplications: delApps.deletedCount || 0,
  });
});

export default router;
