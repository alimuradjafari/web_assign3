export default function SummaryCards({ summary, user, activeSkill, onSkillClick }) {
  if (!summary) return null;

  const isStudent = user?.role === 'student';

  return (
    <section aria-label="Platform summary">
      <div className="summary-grid">
        <div className="stat-card">
          <div className="stat-label">Open Roles</div>
          <div className="stat-value">{summary.total}</div>
          <div className="stat-meta">{summary.paid} paid · {summary.unpaid} unpaid</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Paid Ratio</div>
          <div className="stat-value">
            {summary.total > 0 ? Math.round((summary.paid / summary.total) * 100) : 0}%
          </div>
          <div className="stat-meta">{summary.paid} funded internships</div>
        </div>

        {isStudent ? (
          <div className="stat-card">
            <div className="stat-label">Avg Skill Match</div>
            <div className="stat-value">{summary.avgMatchPercent ?? 0}%</div>
            <div className="stat-meta">
              Eligible for {summary.eligibleCount ?? 0} of {summary.total} roles
            </div>
          </div>
        ) : (
          <div className="stat-card">
            <div className="stat-label">Top In-Demand</div>
            <div className="stat-value" style={{ fontSize: '1.35rem', marginTop: 8 }}>
              {summary.topSkills?.[0]?.skill || '—'}
            </div>
            <div className="stat-meta">
              {summary.topSkills?.[0] ? `In ${summary.topSkills[0].count} listings` : 'Add listings'}
            </div>
          </div>
        )}

        <div className="stat-card">
          <div className="stat-label">Applications</div>
          <div className="stat-value">
            {summary.applicationStats ? summary.applicationStats.total : '—'}
          </div>
          <div className="stat-meta">
            {summary.applicationStats
              ? `${summary.applicationStats.shortlisted} shortlisted · ${summary.applicationStats.applied} pending`
              : 'Sign in to track'}
          </div>
        </div>
      </div>

      {summary.topSkills?.length > 0 && (
        <div className="chip-row">
          <span className="chip-label">Quick skill filter:</span>
          {summary.topSkills.map(({ skill, count }) => (
            <button
              key={skill}
              type="button"
              className={`skill-chip ${activeSkill.toLowerCase() === skill.toLowerCase() ? 'active' : ''}`}
              onClick={() => onSkillClick(skill)}
            >
              {skill} ({count})
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
