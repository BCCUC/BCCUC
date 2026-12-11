import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function ProtectedRoute({ children }) {
 const { isAuthenticated, isLoading, member } = useAuth()

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: '#13224a',
          fontFamily: 'sans-serif',
        }}
      >
        Checking your member session...
      </div>
    )
  }

    if (!isAuthenticated || member?.status !== 'approved') {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute