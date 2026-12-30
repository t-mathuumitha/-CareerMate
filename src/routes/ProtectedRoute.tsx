import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

interface ProtectedRouteProps {
  requiredRole?: 'student' | 'admin'
}

export function ProtectedRoute({ requiredRole }: ProtectedRouteProps) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-main p-6">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border-subtle bg-surface-card px-8 py-6 shadow-card">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-sage-wash border-t-accent" />
          <p className="text-sm font-medium text-content-secondary">Loading your CareerMate workspace...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to={requiredRole === 'admin' ? '/admin/login' : '/login'} replace />
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />
  }

  return <Outlet />
}
