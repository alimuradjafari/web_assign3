import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import InternshipsPage from './pages/InternshipsPage';
import ApplicationsPage from './pages/ApplicationsPage';
import ProfilePage from './pages/ProfilePage';

function Shell() {
  const { user, loadingAuth, logout } = useAuth();
  const [tab, setTab] = useState('browse');
  const [showAuth, setShowAuth] = useState(false);

  if (loadingAuth) {
    return (
      <div className="app-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Loading InternHub session...</p>
      </div>
    );
  }

  function handleSetTab(nextTab) {
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      <Navbar
        tab={tab}
        setTab={handleSetTab}
        user={user}
        onOpenAuth={() => setShowAuth(true)}
        onLogout={async () => {
          await logout();
          if (tab === 'profile') handleSetTab('browse');
        }}
      />

      {tab === 'browse' && <InternshipsPage user={user} />}
      {tab === 'apps' && <ApplicationsPage user={user} onOpenAuth={() => setShowAuth(true)} />}
      {tab === 'profile' && user && <ProfilePage user={user} />}

      <footer className="footer">
        InternHub — Full-Stack MERN Application (Assignment 3) · React · Express · MongoDB
      </footer>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
