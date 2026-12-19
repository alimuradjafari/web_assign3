import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

export default function ProfilePage({ user }) {
  const { updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    semester: user?.semester || 5,
    skills: (user?.skills || []).join(', '),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!user) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        semester: Number(form.semester),
        skills: form.skills,
      });
      setNotice('Profile saved! Skill-match scores will automatically reflect your updates.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container" style={{ maxWidth: 680 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Account Profile</h1>
          <p className="page-subtitle">
            {user.role === 'student'
              ? 'Keep your semester and skills up to date for accurate Skill-Match scoring.'
              : 'Manage your display name and account details.'}
          </p>
        </div>
        <span className="badge badge-blue" style={{ textTransform: 'uppercase' }}>
          {user.role}
        </span>
      </div>

      <Alert type="error" message={error} onDismiss={() => setError('')} />
      <Alert type="success" message={notice} onDismiss={() => setNotice('')} />

      <div className="panel">
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field full">
            <label htmlFor="prof-email">Email Address</label>
            <input id="prof-email" className="input" value={user.email} disabled />
          </div>

          <div className="field full">
            <label htmlFor="prof-name">Display Name</label>
            <input
              id="prof-name"
              className="input"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          {user.role === 'student' && (
            <>
              <div className="field">
                <label htmlFor="prof-semester">Current Semester (1–8)</label>
                <input
                  id="prof-semester"
                  className="input"
                  type="number"
                  min={1}
                  max={8}
                  required
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                />
              </div>

              <div className="field full">
                <label htmlFor="prof-skills">Skills (comma separated)</label>
                <input
                  id="prof-skills"
                  className="input"
                  placeholder="HTML, CSS, JavaScript, React, Node.js, MongoDB"
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                />
              </div>
            </>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
