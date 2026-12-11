import React from 'react';
import { Navigate, Outlet, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { WorkspacePage } from './pages/WorkspacePage.jsx';

function DocumentWorkspace() {
  const { documentId } = useParams();
  const navigate = useNavigate();
  return <WorkspacePage documentId={documentId} onBackToDashboard={() => navigate('/')} />;
}

function DocumentRouteLayout() {
  return <Outlet />;
}

export default function App() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-50 dark:bg-slate-950 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold tracking-tight">Loading SyncSphere...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/register" element={<RegisterPage onNavigateLogin={() => navigate('/login')} />} />
        <Route path="/login" element={<LoginPage onNavigateRegister={() => navigate('/register')} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<DashboardPage onSelectDocument={(id) => navigate(`/doc/${id}`)} />} />
      <Route path="/doc" element={<DocumentRouteLayout />}>
        <Route index element={<Navigate to="/" replace />} />
        <Route path=":documentId" element={<DocumentWorkspace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
