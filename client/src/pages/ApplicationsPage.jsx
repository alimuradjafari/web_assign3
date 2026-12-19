import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import Alert from '../components/Alert';

const STATUS_TABS = ['all', 'applied', 'shortlisted', 'rejected'];

function statusBadgeClass(status) {
  if (status === 'shortlisted') return 'badge-paid';
  if (status === 'rejected') return 'badge-danger';
  return 'badge-unpaid';
}

export default function ApplicationsPage({ user, onOpenAuth }) {
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadApps = useCallback(async (status = statusFilter) => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const qs = status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
      const data = await apiRequest(`/applications/mine${qs}`);
      setItems(data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter]);

  useEffect(() => {
    loadApps(statusFilter);
  }, [user, statusFilter]);

  async function updateStatus(id, status) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Application marked as ${status}.`);
      await loadApps(statusFilter);
    } catch (err) {
      setError(err.message);
    }
  }

  async function withdrawApplication(app) {
    const confirmed = window.confirm(
      `Withdraw your application to "${app.internshipId?.title || 'this internship'}"?`
    );
    if (!confirmed) return;

    setError('');
    setNotice('');
    try {
      await apiRequest(`/applications/${app._id}`, { method: 'DELETE' });
      setNotice('Application withdrawn.');
      await loadApps(statusFilter);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return (
      <main className="container">
        <div className="state-box">
          <h3>Sign in to view applications</h3>
          <p>Track your submitted applications or review candidates for your listings.</p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 14 }}
            onClick={onOpenAuth}
          >
            Login / Register
          </button>
        </div>
      </main>
    );
  }

  const isReviewer = user.role === 'org' || user.role === 'admin';

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user.role === 'student'
              ? 'My Applications'
              : user.role === 'admin'
                ? 'All Platform Applications'
                : 'Received Applications'}
          </h1>
          <p className="page-subtitle">
            {user.role === 'student'
              ? 'Monitor application statuses or withdraw pending submissions.'
              : 'Review candidate skill-match indicators and update hiring status.'}
          </p>
        </div>

        <div className="nav-tabs" role="tablist" aria-label="Filter applications by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              className={`nav-tab ${statusFilter === tab ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab)}
              style={{ textTransform: 'capitalize' }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <Alert type="error" message={error} onDismiss={() => setError('')} />
      <Alert type="success" message={notice} onDismiss={() => setNotice('')} />

      {loading ? (
        <div className="card-list">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : items.length === 0 ? (
        <div className="state-box">
          <h3>No {statusFilter === 'all' ? '' : `${statusFilter} `}applications found</h3>
          <p>
            {user.role === 'student'
              ? 'Browse open internships and submit an application to get started.'
              : 'Once students apply to listings, they will appear here with skill-match scores.'}
          </p>
        </div>
      ) : (
        <div className="card-list">
          {items.map((app) => (
            <article key={app._id} className="internship-card">
              <div className="card-top">
              <div className="card-main">
                <div className="card-title-row">
                  <h3 className="card-title">{app.internshipId?.title || 'Internship'}</h3>
                  <span
                    className={`badge ${statusBadgeClass(app.status)}`}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {app.status}
                  </span>
                  {app.skillMatch && (
                    <span className="badge badge-blue">
                      {app.skillMatch.matchPercent}% Skill Match ({app.skillMatch.matchCount}/
                      {app.skillMatch.totalRequired})
                    </span>
                  )}
                  {isReviewer && app.eligibleSemester === false && (
                    <span className="badge badge-danger">Below min semester</span>
                  )}
                </div>

                <div className="card-meta">
                  <span><strong>{app.internshipId?.company || 'Company'}</strong></span>
                  {app.internshipId?.location && <span>{app.internshipId.location}</span>}
                  {app.internshipId?.type && <span>{app.internshipId.type}</span>}
                  <span>
                    Submitted {new Date(app.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {isReviewer && app.studentId?.name && (
                  <p className="card-desc">
                    <strong>Applicant:</strong> {app.studentId.name} ({app.studentId.email}) ·
                    Semester {app.studentId.semester}
                  </p>
                )}

                {isReviewer && app.studentId?.skills?.length > 0 && (
                  <div className="skill-tags">
                    {app.studentId.skills.map((skill) => (
                      <span key={skill} className="tag">{skill}</span>
                    ))}
                  </div>
                )}

                {app.note && (
                  <p
                    className="card-desc"
                    style={{
                      padding: '8px 12px',
                      background: 'var(--surface-muted)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    “{app.note}”
                  </p>
                )}
              </div>

              <div className="card-actions">
                {isReviewer ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={app.status === 'shortlisted'}
                      onClick={() => updateStatus(app._id, 'shortlisted')}
                    >
                      Shortlist
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={app.status === 'rejected'}
                      onClick={() => updateStatus(app._id, 'rejected')}
                    >
                      Reject
                    </button>
                    {app.status !== 'applied' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => updateStatus(app._id, 'applied')}
                      >
                        Reset Pending
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => withdrawApplication(app)}
                  >
                    Withdraw
                  </button>
                )}
              </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
