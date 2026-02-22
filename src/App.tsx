import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import PatientView from './components/PatientView';
import AdminView from './components/AdminView';
import Login from './components/Login';
import Home from './components/Home';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './components/Dashboard';
import SuperAdminView from './components/SuperAdminView';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/clinic/:clinicId" element={<PatientView />} />
          <Route 
            path="/login/:clinicId?" 
            element={<Login />} 
          />
          <Route 
            path="/admin/:clinicId" 
            element={
              <ProtectedRoute>
                <AdminView />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/super-admin" 
            element={
              <ProtectedRoute requireSuperAdmin>
                <SuperAdminView />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Analytics />
      </BrowserRouter>
    </AuthProvider>
  );
}
