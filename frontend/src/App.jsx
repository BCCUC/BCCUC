import { BrowserRouter, Routes, Route } from 'react-router-dom'

import LandingPage from './pages/LandingPage'
import PlayerStats from './pages/PlayerStats'
import PlayerProfile from './pages/PlayerProfile'
import LiveScores from './pages/LiveScores'
import Tournaments from './pages/Tournaments'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/player-stats" element={<PlayerStats />} />
        <Route path="/players/:id" element={<PlayerProfile />} />
        <Route path="/live-scores" element={<LiveScores />} />
        <Route path="/tournaments" element={<Tournaments />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App