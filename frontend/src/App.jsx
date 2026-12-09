
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute'

// Existing pages
import LandingPage from './pages/LandingPage'
import PlayerStats from './pages/PlayerStats'
import LiveScores from './pages/LiveScores'
import Tournaments from './pages/Tournaments'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import ScoreEntry from './pages/ScoreEntry'

// Player pages
import Players from './pages/Players'
import Rankings from './pages/Rankings'
import PlayerProfile from './pages/PlayerProfile'

// Team pages
import Teams from './pages/Teams'
import TeamDetails from './pages/TeamDetails'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          {/* Public pages */}
          <Route path="/" element={<LandingPage />} />

          {/* Player pages */}
          <Route path="/player-stats" element={<PlayerStats />} />
          <Route path="/players" element={<Players />} />
          <Route path="/players/:id" element={<PlayerProfile />} />
          <Route path="/player-stats/:id" element={<PlayerProfile />} />

          {/* Teams pages */}
          <Route path="/teams" element={<Teams />} />
          <Route path="/teams/:id" element={<TeamDetails />} />

          {/* Other public pages */}
          <Route path="/rankings" element={<Rankings />} />
          <Route path="/live-scores" element={<LiveScores />} />
          <Route path="/tournaments" element={<Tournaments />} />

          {/* Authentication pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected member pages */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/live-scoring"
            element={
              <ProtectedRoute>
                <ScoreEntry />
              </ProtectedRoute>
            }
          />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
