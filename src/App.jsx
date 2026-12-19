import { Routes, Route, Navigate } from 'react-router-dom';
import Landing from './components/landing/Landing.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import RolePage from './pages/dashboards/RolePage.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { ROLE_KEYS } from './config/roles.js';

function AppIndexRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? `/app/${user.role.toLowerCase()}` : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {/* One protected branch per role: a donor typing /app/admin is sent back to /app/donor */}
      {ROLE_KEYS.map((r) => (
        <Route key={r} path={`/app/${r.toLowerCase()}`}
          element={<ProtectedRoute allow={[r]}><DashboardLayout roleKey={r} /></ProtectedRoute>}>
          <Route index element={<RolePage />} />
          <Route path=":section" element={<RolePage />} />
        </Route>
      ))}
      <Route path="/app" element={<ProtectedRoute><AppIndexRedirect /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
