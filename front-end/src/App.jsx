import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import TrainingStart from './components/TrainingStart';
import TrainingMonitor from './components/TrainingMonitor';
import TextGeneration from './components/TextGeneration';
import BadgeCollection from './components/BadgeCollection';
import RAGInterface from './components/RAGInterface';
import QuizMode from './components/QuizMode';
import DungeonMaster from './components/DungeonMaster';
import UserProfile from './components/UserProfile';
import XPNotification from './components/XPNotification';
import GamificationToast from './components/GamificationToast';
import PrivateRoute from './components/PrivateRoute';
import './App.css';

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <Router>
      <div className="app">
        {isAuthenticated && <Navbar />}
        {isAuthenticated && <XPNotification />}
        {isAuthenticated && <GamificationToast />}
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/training"
            element={
              <PrivateRoute>
                <TrainingStart />
              </PrivateRoute>
            }
          />
          <Route
            path="/training/:id"
            element={
              <PrivateRoute>
                <TrainingMonitor />
              </PrivateRoute>
            }
          />
          <Route
            path="/generate"
            element={
              <PrivateRoute>
                <TextGeneration />
              </PrivateRoute>
            }
          />
          <Route
            path="/badges"
            element={
              <PrivateRoute>
                <BadgeCollection />
              </PrivateRoute>
            }
          />
          <Route
            path="/rag"
            element={
              <PrivateRoute>
                <RAGInterface />
              </PrivateRoute>
            }
          />
          <Route
            path="/quiz"
            element={
              <PrivateRoute>
                <QuizMode />
              </PrivateRoute>
            }
          />
          <Route
            path="/dungeon"
            element={
              <PrivateRoute>
                <DungeonMaster />
              </PrivateRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <UserProfile />
              </PrivateRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
