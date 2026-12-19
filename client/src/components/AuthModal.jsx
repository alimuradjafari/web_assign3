import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Alert from './Alert';

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'student@internhub.local', password: 'StudentPass123!' },
  { label: 'Org (TechCloud)', email: 'hr@internhub.local', password: 'OrgPass123!' },
  { label: 'Admin', email: 'admin@internhub.local', password: 'AdminPass123!' },
];

export default function AuthModal({ onClose }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    semester: 5,
    skills: 'HTML, CSS, JavaScript',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register({
          ...form,
          semester: Number(form.semester),
        });
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(acc) {
    setMode('login');
    setError('');
    setForm((prev) => ({ ...prev, email: acc.email, password: acc.password }));
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="auth-modal-title">
            {mode === 'login' ? 'Sign in to InternHub' : 'Create an account'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div className="mode-switch">
          <button
            type="button"
            className={`nav-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`nav-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        <Alert type="error" message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} className="form-grid">
          {mode === 'register' && (
            <div className="field full">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                className="input"
                required
                minLength={2}
                placeholder="e.g. Ali Jafari"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          )}

          <div className="field full">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              className="input"
              required
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="field full">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              required
              type="password"
              minLength={mode === 'register' ? 6 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          {mode === 'register' && (
            <>
              <div className="field">
                <label htmlFor="auth-role">Account Role</label>
                <select
                  id="auth-role"
                  className="select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="student">Student</option>
                  <option value="org">Organization</option>
                </select>
              </div>

              {form.role === 'student' && (
                <>
                  <div className="field">
                    <label htmlFor="auth-semester">Current Semester</label>
                    <input
                      id="auth-semester"
                      className="input"
                      type="number"
                      min={1}
                      max={8}
                      value={form.semester}
                      onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="auth-skills">Your Skills (comma separated)</label>
                    <input
                      id="auth-skills"
                      className="input"
                      placeholder="React, JavaScript, Node.js, SQL"
                      value={form.skills}
                      onChange={(e) => setForm({ ...form, skills: e.target.value })}
                    />
                  </div>
                </>
              )}
            </>
          )}

          <div className="form-actions" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </div>
        </form>

        <div className="demo-box">
          <p>Quick fill seeded demo account:</p>
          <div className="demo-btns">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                className="skill-chip"
                onClick={() => fillDemo(acc)}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
