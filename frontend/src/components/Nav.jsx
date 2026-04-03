import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Nav() {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const teamId = localStorage.getItem('teamId');

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <nav className="nav">
      <div className="nav-logo">
        ◈ <span>Pixel</span>Arena
      </div>
      <NavLink to="/leaderboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
        Leaderboard
      </NavLink>
      {teamId ? (
        <NavLink to="/upload" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Upload
        </NavLink>
      ) : (
        <NavLink to="/register" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Register
        </NavLink>
      )}
      {isAdmin ? (
        <>
          <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Admin
          </NavLink>
          <button className="btn btn-outline btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </>
      ) : (
        <NavLink to="/admin/login" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Admin
        </NavLink>
      )}
    </nav>
  );
}
