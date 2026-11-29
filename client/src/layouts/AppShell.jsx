import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import {
  Bell,
  House,
  LogOut,
  Search,
  UserRound,
} from 'lucide-react'
import Avatar from '../components/Avatar'
import { ErrorMessage } from '../components/Feedback'
import useAuth from '../context/useAuth'
import RightSidebar from '../components/RightSidebar'

const navigation = [
  { to: '/home', label: 'Home', icon: House },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/notifications', label: 'Notifications', icon: Bell },
]

export default function AppShell() {
  const { user, signOut } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const navigate = useNavigate()

  async function handleSignOut() {
    setLogoutError('')
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('Could not sign out. Please try again.')
    }
  }

  return (
    <div className="app-layout">
      <header className="mobile-header">
        <span className="brand-mark" aria-hidden="true">x</span>
        <button type="button" className="mobile-sign-out" onClick={handleSignOut} aria-label="Sign out" title="Sign out">
          <Avatar user={user} size="small" />
        </button>
        {logoutError && <span className="mobile-error" role="alert">{logoutError}</span>}
      </header>
      <aside className="left-sidebar">
        <NavLink className="brand brand--sidebar" to="/home" aria-label="X-Clone home">
          <span className="brand-mark" aria-hidden="true">x</span>
          <span className="brand-name">X-Clone</span>
        </NavLink>
        <nav className="primary-navigation" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
              to={to}
            >
              <Icon size={22} strokeWidth={2} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
            to={`/profile/${user.username}`}
          >
            <UserRound size={22} strokeWidth={2} aria-hidden="true" />
            <span>Profile</span>
          </NavLink>
        </nav>
        <button type="button" className="button button--primary sidebar-compose" onClick={() => navigate('/home#compose')}>
          <span className="sidebar-compose__full">Post</span>
          <span className="sidebar-compose__short" aria-hidden="true">+</span>
        </button>
        <div className="sidebar-account">
          <Avatar user={user} size="small" />
          <div className="sidebar-account__text">
            <strong>{user.displayName}</strong>
            <span>@{user.username}</span>
          </div>
          <button className="icon-button" onClick={handleSignOut} aria-label="Sign out" title="Sign out">
            <LogOut size={18} />
          </button>
        </div>
        <ErrorMessage>{logoutError}</ErrorMessage>
      </aside>
      <main className="main-column">
        <Outlet />
      </main>
      <RightSidebar />
      <nav className="mobile-navigation" aria-label="Mobile navigation">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}
            to={to}
            aria-label={label}
          >
            <Icon size={23} aria-hidden="true" />
          </NavLink>
        ))}
        <NavLink
          className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}
          to={`/profile/${user.username}`}
          aria-label="Profile"
        >
          <Avatar user={user} size="tiny" />
        </NavLink>
      </nav>
    </div>
  )
}
