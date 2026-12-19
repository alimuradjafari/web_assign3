import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import Alert from '../components/Alert';
import ApplyModal from '../components/ApplyModal';
import InternshipCard from '../components/InternshipCard';
import SummaryCards from '../components/SummaryCards';

const emptyForm = {
  title: '',
  company: '',
  location: 'Remote',
  type: 'Paid',
  minSemester: 4,
  requiredSkills: 'JavaScript, React',
  duration: '3 Months',
  description: '',
};

export default function InternshipsPage({ user }) {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [eligibleOnly, setEligibleOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [applyTarget, setApplyTarget] = useState(null);

  const formSectionRef = useRef(null);

  const loadData = useCallback(
    async ({ search = q, type = typeFilter, sort = sortBy, eligible = eligibleOnly } = {}) => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('q', search.trim());
        if (type !== 'all') params.set('type', type);
        if (sort !== 'newest') params.set('sort', sort);
        if (eligible && user?.role === 'student') params.set('eligibleOnly', 'true');

        const [listRes, summaryRes] = await Promise.all([
          apiRequest(`/internships?${params.toString()}`),
          apiRequest('/internships/summary'),
        ]);
        setItems(listRes.items || []);
        setSummary(summaryRes.summary || null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [q, typeFilter, sortBy, eligibleOnly, user]
  );

  useEffect(() => {
    loadData({ search: q, type: typeFilter, sort: sortBy, eligible: eligibleOnly });
  }, [user, typeFilter, sortBy, eligibleOnly]);

  function handleResetFilters() {
    setQ('');
    setTypeFilter('all');
    setSortBy('newest');
    setEligibleOnly(false);
    loadData({ search: '', type: 'all', sort: 'newest', eligible: false });
  }

  function handleSkillChip(skill) {
    const next = q.toLowerCase() === skill.toLowerCase() ? '' : skill;
    setQ(next);
    loadData({ search: next, type: typeFilter, sort: sortBy, eligible: eligibleOnly });
  }

  async function handleSubmitForm(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const payload = { ...form, minSemester: Number(form.minSemester) };
      if (editingId) {
        await apiRequest(`/internships/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice('Internship updated successfully.');
      } else {
        await apiRequest('/internships', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice('Internship posted successfully.');
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(item) {
    setEditingId(item._id);
    setForm({
      title: item.title,
      company: item.company,
      location: item.location || 'Remote',
      type: item.type,
      minSemester: item.minSemester,
      requiredSkills: (item.requiredSkills || []).join(', '),
      duration: item.duration,
      description: item.description || '',
    });
    setNotice('');
    setError('');
    setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Delete "${item.title}" at ${item.company}? Related applications will also be removed.`
    );
    if (!confirmed) return;

    setError('');
    setNotice('');
    try {
      const res = await apiRequest(`/internships/${item._id}`, { method: 'DELETE' });
      const extra =
        res.deletedApplications > 0
          ? ` (${res.deletedApplications} related application${res.deletedApplications === 1 ? '' : 's'} removed)`
          : '';
      setNotice(`Internship deleted${extra}.`);
      if (editingId === item._id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleApplySubmit(item, note) {
    await apiRequest('/applications', {
      method: 'POST',
      body: JSON.stringify({ internshipId: item._id, note }),
    });
    setNotice(`Application submitted for "${item.title}".`);
    await loadData();
  }

  const canCreate = user && (user.role === 'org' || user.role === 'admin');
  const isStudent = user?.role === 'student';

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Internship Directory</h1>
          <p className="page-subtitle">
            {isStudent
              ? `Signed in as Sem ${user.semester} · Skill-match scores calculated from your profile skills.`
              : canCreate
                ? 'Manage your organization listings, review applicants, and post new cohorts.'
                : 'Centralized opportunities with live eligibility and skill-match scoring.'}
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            + Post Internship
          </button>
        )}
      </div>

      <SummaryCards
        summary={summary}
        user={user}
        activeSkill={q}
        onSkillClick={handleSkillChip}
      />

      <form
        className="panel filter-bar"
        onSubmit={(e) => {
          e.preventDefault();
          loadData({ search: q, type: typeFilter, sort: sortBy, eligible: eligibleOnly });
        }}
      >
        <input
          className="input search-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, company, location, or skill..."
          aria-label="Search internships"
        />

        <select
          className="select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by compensation type"
        >
          <option value="all">All Types</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
        </select>

        <select
          className="select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort internships"
        >
          <option value="newest">Sort: Newest</option>
          {isStudent && <option value="match">Sort: Best Skill Match</option>}
          <option value="semester">Sort: Lowest Min Semester</option>
        </select>

        {isStudent ? (
          <label className="toggle-check">
            <input
              type="checkbox"
              checked={eligibleOnly}
              onChange={(e) => setEligibleOnly(e.target.checked)}
            />
            Eligible only
          </label>
        ) : (
          <span />
        )}

        <div style={{ display: 'flex', gap: 6 }}>
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
            Reset
          </button>
        </div>
      </form>

      <Alert type="error" message={error} onDismiss={() => setError('')} />
      <Alert type="success" message={notice} onDismiss={() => setNotice('')} />

      {loading ? (
        <div className="card-list" aria-label="Loading internships">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : items.length === 0 ? (
        <div className="state-box">
          <h3>No matching internships found</h3>
          <p>Try clearing your search term, toggling eligibility, or selecting another type.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 12 }}
            onClick={handleResetFilters}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="card-list">
          {items.map((item) => (
            <InternshipCard
              key={item._id}
              item={item}
              user={user}
              onApply={(selected) => setApplyTarget(selected)}
              onEdit={startEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {canCreate && (
        <section
          ref={formSectionRef}
          className="panel"
          style={{ marginTop: 28 }}
          aria-labelledby="listing-form-heading"
        >
          <h2 id="listing-form-heading" style={{ marginBottom: 4 }}>
            {editingId ? 'Edit Internship Listing' : 'Post a New Internship'}
          </h2>
          <p className="page-subtitle" style={{ marginBottom: 16 }}>
            All fields are validated on the server before saving to MongoDB.
          </p>

          <form onSubmit={handleSubmitForm} className="form-grid">
            <div className="field">
              <label htmlFor="f-title">Role Title</label>
              <input
                id="f-title"
                className="input"
                required
                minLength={2}
                placeholder="e.g. Full Stack Intern"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="f-company">Company</label>
              <input
                id="f-company"
                className="input"
                required
                minLength={2}
                placeholder="e.g. TechCloud"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="f-location">Location</label>
              <input
                id="f-location"
                className="input"
                required
                placeholder="Remote / Hybrid / City"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="f-type">Compensation Type</label>
              <select
                id="f-type"
                className="select"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="f-sem">Minimum Semester (1–8)</label>
              <input
                id="f-sem"
                className="input"
                type="number"
                min={1}
                max={8}
                required
                value={form.minSemester}
                onChange={(e) => setForm({ ...form, minSemester: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="f-duration">Duration</label>
              <input
                id="f-duration"
                className="input"
                required
                placeholder="e.g. 3 Months"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="f-skills">Required Skills (comma separated)</label>
              <input
                id="f-skills"
                className="input"
                required
                placeholder="JavaScript, React, Node.js, MongoDB"
                value={form.requiredSkills}
                onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="f-desc">Description</label>
              <textarea
                id="f-desc"
                className="textarea"
                maxLength={2000}
                placeholder="Describe responsibilities, learning goals, and expectations..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Internship'
                    : 'Publish Internship'}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingId(null);
                    setForm(emptyForm);
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {applyTarget && (
        <ApplyModal
          item={applyTarget}
          onClose={() => setApplyTarget(null)}
          onSubmit={handleApplySubmit}
        />
      )}
    </main>
  );
}
