import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Brain, LayoutDashboard, Play, Zap, LogOut, Menu, X, Award, BookOpen, Trophy, Sparkles, User, Settings, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import LevelProgress from './LevelProgress';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setUserMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/training', icon: Play, label: 'Entraînement' },
    { path: '/generate', icon: Zap, label: 'Génération' },
    { path: '/dungeon', icon: Sparkles, label: 'AI Dungeon' },
    { path: '/rag', icon: BookOpen, label: 'RAG Assistant' },
    { path: '/quiz', icon: Trophy, label: 'Quiz' },
    { path: '/badges', icon: Award, label: 'Badges' },
  ];

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/dashboard" className="navbar-brand">
          <div className="brand-icon">
            <Brain size={28} />
          </div>
          <div className="brand-text">
            <span className="brand-name">IntelliQuest</span>
            <span className="brand-tagline">AI Learning Platform</span>
          </div>
        </Link>

        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className={`navbar-menu ${menuOpen ? 'open' : ''}`}>
          <div className="navbar-links">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          <div className="navbar-user">
            <div className="navbar-level">
              <LevelProgress compact={true} />
            </div>
            
            <div className="user-menu-wrapper" ref={userMenuRef}>
              <button 
                className="user-menu-trigger"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
              >
                <div className="user-avatar">
                  {user?.username?.[0]?.toUpperCase()}
                </div>
                <div className="user-details">
                  <span className="user-name">{user?.username}</span>
                  <span className="user-role">Apprenant</span>
                </div>
                <ChevronDown 
                  size={18} 
                  className={`dropdown-icon ${userMenuOpen ? 'open' : ''}`}
                />
              </button>

              {userMenuOpen && (
                <div className="user-dropdown">
                  <Link 
                    to="/profile" 
                    className="dropdown-item"
                    onClick={() => { setUserMenuOpen(false); setMenuOpen(false); }}
                  >
                    <User size={18} />
                    <span>Mon Profil</span>
                  </Link>
                  <Link 
                    to="/settings" 
                    className="dropdown-item"
                    onClick={() => { setUserMenuOpen(false); setMenuOpen(false); }}
                  >
                    <Settings size={18} />
                    <span>Paramètres</span>
                  </Link>
                  <div className="dropdown-divider"></div>
                  <button 
                    onClick={handleLogout}
                    className="dropdown-item logout-item"
                  >
                    <LogOut size={18} />
                    <span>Déconnexion</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
