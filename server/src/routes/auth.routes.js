import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import {
  formatZodError,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  sanitizeUser,
} from '../utils/validators.js';
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '../utils/cookies.js';

const router = Router();

function establishSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((regenErr) => {
      if (regenErr) return reject(regenErr);
      req.session.user = sanitizeUser(user);
      req.session.save((saveErr) => {
        if (saveErr) return reject(saveErr);
        return resolve(req.session.user);
      });
    });
  });
}

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: formatZodError(parsed.error) });
  }

  const { name, email, password, role, semester, skills } = parsed.data;
  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ error: 'Email already registered.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    semester,
    skills,
  });

  const sessionUser = await establishSession(req, user);
  return res.status(201).json({ user: sessionUser });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: formatZodError(parsed.error) });
  }

  const { email, password } = parsed.data;
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const sessionUser = await establishSession(req, user);
  return res.status(200).json({ user: sessionUser });
});

router.post('/logout', (req, res) => {
  const { maxAge: _maxAge, ...clearOpts } = getSessionCookieOptions();
  req.session.destroy(() => {
    res.clearCookie(SESSION_COOKIE_NAME, clearOpts);
    res.status(200).json({ message: 'Logged out.' });
  });
});

router.get('/me', async (req, res) => {
  if (!req.session?.user?.id) {
    return res.status(200).json({ user: null });
  }

  const fresh = await User.findById(req.session.user.id).select('-passwordHash').lean();
  if (!fresh) {
    req.session.destroy(() => {});
    return res.status(200).json({ user: null });
  }

  req.session.user = sanitizeUser(fresh);
  return res.status(200).json({ user: req.session.user });
});

router.patch('/me', requireAuth, async (req, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: formatZodError(parsed.error) });
  }

  const user = await User.findById(req.session.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User account not found.' });
  }

  if (parsed.data.name !== undefined) user.name = parsed.data.name;
  if (parsed.data.semester !== undefined) user.semester = parsed.data.semester;
  if (parsed.data.skills !== undefined) user.skills = parsed.data.skills;

  await user.save();
  req.session.user = sanitizeUser(user);
  return res.status(200).json({ user: req.session.user });
});

export default router;
