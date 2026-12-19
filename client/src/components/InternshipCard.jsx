export default function InternshipCard({ item, user, onApply, onEdit, onDelete }) {
  const canManage = user && (user.role === 'admin' || item.isOwner);
  const isStudent = user?.role === 'student';
  const matchedSet = new Set((item.matchedSkills || []).map((s) => s.toLowerCase()));
  const totalReq = (item.requiredSkills || []).length;

  return (
    <article className="internship-card">
      <div className="card-top">
        <div className="card-main">
          <div className="card-title-row">
            <h3 className="card-title">{item.title}</h3>
            <span className={`badge ${item.type === 'Paid' ? 'badge-paid' : 'badge-unpaid'}`}>
              {item.type}
            </span>
            {isStudent && item.eligibleSemester === true && (
              <span className="badge badge-blue">Eligible (Sem {item.minSemester}+)</span>
            )}
            {isStudent && item.eligibleSemester === false && (
              <span className="badge badge-danger">Needs Sem {item.minSemester}+</span>
            )}
            {canManage && typeof item.applicationCount === 'number' && (
              <span className="badge badge-neutral">
                {item.applicationCount} applicant{item.applicationCount === 1 ? '' : 's'}
              </span>
            )}
          </div>

          <div className="card-meta">
            <span><strong>{item.company}</strong></span>
            <span>{item.location}</span>
            <span>{item.duration}</span>
            <span>Min Semester: <strong>{item.minSemester}</strong></span>
          </div>

          {item.description && <p className="card-desc">{item.description}</p>}

          <div className="skill-tags" aria-label="Required skills">
            {(item.requiredSkills || []).map((skill) => {
              const matched = isStudent && matchedSet.has(skill.toLowerCase());
              return (
                <span
                  key={skill}
                  className={`tag ${isStudent ? (matched ? 'tag-match' : 'tag-miss') : ''}`}
                >
                  {matched ? '✓ ' : ''}
                  {skill}
                </span>
              );
            })}
          </div>
        </div>

        <div className="card-actions">
          {isStudent && (
            <button
              type="button"
              className={`btn btn-sm ${item.hasApplied ? 'btn-secondary' : 'btn-primary'}`}
              disabled={item.hasApplied}
              onClick={() => onApply(item)}
            >
              {item.hasApplied ? 'Applied ✓' : 'Apply Now'}
            </button>
          )}
          {!user && (
            <span className="badge badge-neutral" style={{ justifyContent: 'center', padding: '6px 10px' }}>
              Sign in to apply
            </span>
          )}
          {canManage && (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(item)}>
                Edit
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(item)}>
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {isStudent && (
        <div className="match-box">
          <div className="match-header">
            <span>
              Skill Match: <strong>{item.matchCount || 0}/{totalReq}</strong> ({item.matchPercent || 0}%)
            </span>
            <span style={{ color: item.eligibleSemester ? 'var(--success)' : 'var(--danger)' }}>
              {item.eligibleSemester ? 'Semester eligible' : 'Below minimum semester'}
            </span>
          </div>
          <div className="match-track" aria-hidden="true">
            <div className="match-fill" style={{ width: `${item.matchPercent || 0}%` }} />
          </div>
        </div>
      )}
    </article>
  );
}
