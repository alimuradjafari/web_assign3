export default function Navbar({ tab, setTab, user, onOpenAuth, onLogout }) {
  const roleBadgeClass =
    user?.role === 'admin'
      ? 'badge-danger'
      : user?.role === 'org'
        ? 'badge-paid'
        : 'badge-blue';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand-group">
          <button type="button" className="brand" onClick={() => setTab('browse')}>
            <span className="brand-mark" aria-hidden="true">IH</span>
            <span>InternHub</span>
          </button>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-tab ${tab === 'browse' ? 'active' : ''}`}
              onClick={() => setTab('browse')}
            >
              Internships
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'apps' ? 'active' : ''}`}
              onClick={() => setTab('apps')}
            >
              Applications
            </button>
            {user && (
              <button
                type="button"
                className={`nav-tab ${tab === 'profile' ? 'active' : ''}`}
                onClick={() => setTab('profile')}
              >
                Profile
              </button>
            )}
          </nav>
        </div>

        <div className="nav-user">
          {user ? (
            <>
              <span className="user-pill">
                <span>{user.name}</span>
                <span className={`badge ${roleBadgeClass}`}>{user.role}</span>
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
              Login / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
