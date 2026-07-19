import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/Layout/AppLayout';

import LoginPage from './pages/Login/LoginPage';
import DashboardPage from './pages/Dashboard/DashboardPage';
import TemplateListPage from './pages/Templates/TemplateListPage';
import TemplateEditorPage from './pages/Templates/TemplateEditorPage';
import UserListPage from './pages/Users/UserListPage';
import RoleListPage from './pages/Roles/RoleListPage';
import LogsPage from './pages/Logs/LogsPage';
import SystemConfigPage from './pages/SystemConfig/SystemConfigPage';
import MonitoringPage from './pages/Monitoring/MonitoringPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function ProtectedLayout({ children }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<ProtectedLayout><DashboardPage /></ProtectedLayout>} />
            <Route path="/templates" element={<ProtectedLayout><TemplateListPage /></ProtectedLayout>} />
            <Route path="/templates/new" element={<ProtectedLayout><TemplateEditorPage /></ProtectedLayout>} />
            <Route path="/templates/:id/edit" element={<ProtectedLayout><TemplateEditorPage /></ProtectedLayout>} />
            <Route path="/templates/:id/preview" element={<ProtectedLayout><TemplateEditorPage /></ProtectedLayout>} />
            <Route path="/users" element={<ProtectedLayout><UserListPage /></ProtectedLayout>} />
            <Route path="/roles" element={<ProtectedLayout><RoleListPage /></ProtectedLayout>} />
            <Route path="/logs" element={<ProtectedLayout><LogsPage /></ProtectedLayout>} />
            <Route path="/config" element={<ProtectedLayout><SystemConfigPage /></ProtectedLayout>} />
            <Route path="/monitoring" element={<ProtectedLayout><MonitoringPage /></ProtectedLayout>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: { background: '#1e1e32', color: '#e4e4f0', border: '1px solid rgba(255,255,255,0.08)' },
              success: { iconTheme: { primary: '#10b981', secondary: '#1e1e32' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#1e1e32' } },
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
