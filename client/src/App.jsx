import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { AuthProvider } from './context/AuthContext'
import useAuth from './context/useAuth'
import AppShell from './layouts/AppShell'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import HomePage from './pages/HomePage'
import SearchPage from './pages/SearchPage'
import ProfilePage from './pages/ProfilePage'
import NotificationsPage from './pages/NotificationsPage'
import PostPage from './pages/PostPage'
import ProtectedRoute from './components/ProtectedRoute'
import { LoadingState } from './components/Feedback'
import './App.css'

function PublicOnly() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingState label="Checking your session…" />
  return user ? <Navigate to="/home" replace /> : <Outlet />
}

function RootRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingState label="Loading X-Clone…" />
  return <Navigate to={user ? '/home' : '/login'} replace />
}

function MyProfileRedirect() {
  const { user } = useAuth()
  return <Navigate to={`/profile/${user.username}`} replace />
}

function NotFoundPage() {
  return (
    <main className="not-found">
      <span className="brand-mark" aria-hidden="true">x</span>
      <h1>This page isn&apos;t here</h1>
      <p>The link may be broken, or the page may have been removed.</p>
      <a className="button button--primary" href="/home">Go home</a>
    </main>
  )
}

function ApplicationRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/home" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<MyProfileRedirect />} />
          <Route path="/profile/:username" element={<ProfilePage />} />
          <Route path="/post/:postId" element={<PostPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ApplicationRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
