/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BouncerGate } from './components/BouncerGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MascotOverlay } from './components/MascotOverlay';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { MascotProvider } from './context/MascotContext';
import { ToastProvider } from './context/ToastContext';
import { MainLayout } from './layouts/MainLayout';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BlackjackPage } from './pages/BlackjackPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiceDuelPage } from './pages/DiceDuelPage';
import { FeedbackLedgerPage } from './pages/FeedbackLedgerPage';
import { HighCardPage } from './pages/HighCardPage';
import { InterviewPage } from './pages/InterviewPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { TablesPage } from './pages/TablesPage';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <MascotProvider>
            <BrowserRouter>
              <BouncerGate />
              <MainLayout>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/tables" element={<TablesPage />} />
                  <Route path="/leaderboard" element={<LeaderboardPage />} />
                  <Route path="/interview" element={<InterviewPage />} />
                  <Route path="/reviews" element={<FeedbackLedgerPage />} />

                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/games/blackjack"
                    element={
                      <ProtectedRoute>
                        <BlackjackPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/games/dice-duel"
                    element={
                      <ProtectedRoute>
                        <DiceDuelPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/games/high-card"
                    element={
                      <ProtectedRoute>
                        <HighCardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </MainLayout>
              <MascotOverlay />
            </BrowserRouter>
          </MascotProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
