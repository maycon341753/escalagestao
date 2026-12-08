import { Navigate, Route, Routes } from 'react-router-dom';
import { supabaseConfigurado } from './lib/supabase';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import ConfiguracaoPendente from './pages/ConfiguracaoPendente';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Escalas from './pages/Escalas';
import EscalaEditor from './pages/EscalaEditor';
import Gestores from './pages/Gestores';

export default function App() {
  if (!supabaseConfigurado) return <ConfiguracaoPendente />;

  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="escalas" element={<Escalas />} />
            <Route path="escalas/:id" element={<EscalaEditor />} />
            <Route path="gestores" element={<Gestores />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
