import { useState } from 'react';
import Alert from './Alert';

export default function ApplyModal({ item, onClose, onSubmit }) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(item, note.trim());
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 id="apply-modal-title">Apply to {item.title}</h2>
            <p className="page-subtitle" style={{ fontSize: '0.85rem' }}>
              {item.company} · {item.location} · {item.duration}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div className="match-box" style={{ marginTop: 0, marginBottom: 14 }}>
          <div className="match-header">
            <span>
              Your Skill Match: <strong>{item.matchPercent || 0}%</strong> ({item.matchCount || 0}/
              {(item.requiredSkills || []).length})
            </span>
            <span style={{ color: item.eligibleSemester ? 'var(--success)' : 'var(--danger)' }}>
              {item.eligibleSemester ? 'Eligible' : `Min Sem ${item.minSemester}`}
            </span>
          </div>
          <div className="match-track">
            <div className="match-fill" style={{ width: `${item.matchPercent || 0}%` }} />
          </div>
          {item.missingSkills?.length > 0 && (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6 }}>
              Missing skills: {item.missingSkills.join(', ')}
            </p>
          )}
        </div>

        <Alert type="error" message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} className="field">
          <label htmlFor="apply-note">Short Note / Motivation (optional)</label>
          <textarea
            id="apply-note"
            className="textarea"
            maxLength={500}
            placeholder="Share a brief note about relevant coursework, projects, or availability..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'right' }}>
            {note.length}/500
          </span>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
