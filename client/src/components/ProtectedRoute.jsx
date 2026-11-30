import { Navigate } from 'react-router-dom'
import useAuth from '../function/hooks/useAuth'

export default function ProtectedRoute({ children, role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role === 'admin' && user.isOwner !== true) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to={`/${user.role}`} replace />
  return children
}
