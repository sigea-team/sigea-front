import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import RolesPage from './pages/RolesPage';
import AuditoriaPage from './pages/AuditoriaPage';
import EventosPage from './pages/EventosPage';
import EventoDetallePage from './pages/EventoDetallePage';
import ConvocatoriasPage from './pages/ConvocatoriasPage';
import CuentaPage from './pages/CuentaPage';
import ConvocatoriasPublicasPage from './pages/ConvocatoriasPublicasPage';
import ConferencistasPublicosPage from './pages/ConferencistasPublicosPage';
import MiPerfilConferencistaPage from './pages/MiPerfilConferencistaPage';
import ConferencistaInvitacionPage from './pages/ConferencistaInvitacionPage';
import EvaluacionesPage from './pages/EvaluacionesPage';
import SalasPage from './pages/SalasPage';
import AgendaPage from './pages/AgendaPage';
import AgendaPublicaPage from './pages/AgendaPublicaPage';
import MisPropuestasPage from './pages/MisPropuestasPage';
import MisEncuestasPage from './pages/MisEncuestasPage';
import MemoriaHistoricaPage from './pages/MemoriaHistoricaPage';
import IndicadoresEventoPage from './pages/IndicadoresEventoPage';
import InformesPage from './pages/InformesPage';
import HistorialPeriodoPage from './pages/HistorialPeriodoPage';
import MisCertificadosPage from './pages/MisCertificadosPage';
import VerificarCertificadoPage from './pages/VerificarCertificadoPage';
import ProtectedRoute from './routes/ProtectedRoute';
import PermisoRoute from './routes/PermisoRoute';
import EvaluadorRoute from './routes/EvaluadorRoute';
import SinPerfilEvaluadorRoute from './routes/SinPerfilEvaluadorRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Vista pública principal (lo primero que ve cualquier visitante) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/recuperar-password" element={<ForgotPasswordPage />} />
          {/* HU-32: destino del enlace del correo (app.mail.reset-password-path del backend) */}
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          {/* HU-11 (Criterio 1): convocatorias publicadas, visibles sin iniciar sesión */}
          <Route path="/convocatorias-publicas" element={<ConvocatoriasPublicasPage />} />
          {/* HU-12 (Criterio 4): conferencistas de un evento publicado, visibles sin iniciar sesión */}
          <Route path="/eventos/:eventoId/conferencistas-publicos" element={<ConferencistasPublicosPage />} />
          {/* HU-22 (Criterio 3): agenda publicada del evento, organizada por día y hora, sin iniciar sesión */}
          <Route path="/eventos/:eventoId/agenda-publica" element={<AgendaPublicaPage />} />
          {/* Información completa de un evento académico público */}
          <Route path="/eventos/:eventoId" element={<EventoDetallePage />} />
          <Route path="/eventos/:eventoId/detalle" element={<EventoDetallePage />} />
          {/* HU-12: el conferencista invitado registra sus datos desde el enlace del correo (sin sesión) */}
          <Route path="/conferencista/invitacion" element={<ConferencistaInvitacionPage />} />

          {/* HU-26: verificación pública del código impreso en cada certificado (sin sesión) */}
          <Route path="/verificar" element={<VerificarCertificadoPage />} />
          <Route path="/verificar/:codigo" element={<VerificarCertificadoPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            {/* El perfil «Evaluador» no ve Eventos: se le envía a su bandeja de evaluaciones */}
            <Route element={<SinPerfilEvaluadorRoute />}>
              <Route path="/eventos" element={<EventosPage />} />
              {/* HU-28: archivo de eventos cerrados formalmente (la API exige MEMORIA_HISTORICA_GESTIONAR, EVENTOS_VER, REPORTES_VER o admin) */}
              <Route path="/memoria-historica" element={<MemoriaHistoricaPage />} />
              {/* HU-29: indicadores y dashboard de un evento (administrador/organizador; la API valida el permiso) */}
              <Route path="/eventos/:eventoId/indicadores" element={<IndicadoresEventoPage />} />
              {/* HU-30: informes parametrizables y exportación a PDF/Excel (REPORTES_VER, EVENTOS_EDITAR o admin; la API valida el permiso) */}
              <Route path="/informes" element={<InformesPage />} />
              {/* HU-27: consulta de historial de participación, indicadores por periodo y comparación entre semestres */}
              <Route path="/historial-periodos" element={<HistorialPeriodoPage />} />
              <Route path="/historial-participacion" element={<HistorialPeriodoPage />} />
              <Route path="/periodos-academicos" element={<HistorialPeriodoPage />} />
            </Route>
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/eventos/:eventoId/agenda" element={<AgendaPage />} />
            <Route path="/salas" element={<SalasPage />} />
            <Route path="/eventos/:eventoId/salas" element={<SalasPage />} />
            <Route path="/convocatorias" element={<ConvocatoriasPage />} />
            {/* HU-17: solo cuentas con el permiso PROPUESTAS_EVALUAR (la API también lo valida) */}
            <Route element={<EvaluadorRoute />}>
              <Route path="/evaluaciones" element={<EvaluacionesPage />} />
            </Route>
            {/* HU-14: propuestas del autor, sus versiones y modificación */}
            <Route path="/mis-propuestas" element={<MisPropuestasPage />} />
            {/* HU-25: encuestas de satisfacción de los eventos y actividades a los que asistió el participante */}
            <Route path="/mis-encuestas" element={<MisEncuestasPage />} />
            {/* HU-26: certificados del participante */}
            <Route path="/certificados" element={<MisCertificadosPage />} />
            <Route path="/cuenta" element={<CuentaPage />} />
            <Route path="/perfil" element={<Navigate to="/cuenta" replace />} />
            {/* HU-12: perfil de ingreso «Conferencista»: el conferencista actualiza su trayectoria */}
            <Route path="/mi-perfil-conferencista" element={<MiPerfilConferencistaPage />} />

            {/* HU-02: administrador o permisos del módulo, en el perfil de gestión (la API también lo valida y responde 403) */}
            <Route element={<PermisoRoute permisos={['ROLES_VER', 'USUARIOS_GESTIONAR_ROLES']} />}>
              <Route path="/roles" element={<RolesPage />} />
              <Route path="/roles-permisos" element={<RolesPage />} />
            </Route>
            <Route element={<PermisoRoute permisos={['AUDITORIA_VER']} />}>
              <Route path="/auditoria" element={<AuditoriaPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;