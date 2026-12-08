import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Carregando } from './ui';

export default function ProtectedRoute({ children }) {
  const { session, carregando } = useAuth();
  const location = useLocation();

  if (carregando) return <Carregando texto="Verificando acesso..." />;
  if (!session) return <Navigate to="/login" replace state={{ de: location }} />;
  return children;
}
