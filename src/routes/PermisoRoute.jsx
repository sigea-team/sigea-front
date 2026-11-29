/**
 * @file PermisoRoute.jsx
 * @description Restringe rutas según los permisos de la cuenta (HU-02), con la misma regla del backend:
 * se entra si la sesión usa el perfil de gestión y la cuenta es administradora o tiene alguno de los
 * permisos indicados. Así los roles creados por el administrador (por ejemplo, uno con ROLES_VER)
 * pueden abrir la pantalla correspondiente. El backend vuelve a validar cada petición (responde 403).
 * Debe usarse DENTRO de {@link ProtectedRoute}, que ya garantiza que hay sesión.
 *
 * Uso:
 * <Route element={<PermisoRoute permisos={['AUDITORIA_VER']} />}>
 *   <Route path="/auditoria" element={<AuditoriaPage />} />
 * </Route>
 *
 * @module routes/PermisoRoute
 */

import PropTypes from 'prop-types';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAuthStore } from '../store/authStore';
import { puede } from '../utils/permisos';

export default function PermisoRoute({ permisos = [] }) {
  const auth = useAuth();
  const storeUser = useAuthStore((state) => state.usuario);
  const usuario = auth?.usuario || storeUser;

  if (!puede(usuario, ...permisos)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

PermisoRoute.propTypes = {
  /** Códigos de permiso; basta con tener uno. El administrador entra siempre. */
  permisos: PropTypes.arrayOf(PropTypes.string),
};
