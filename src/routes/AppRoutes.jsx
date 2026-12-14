/** Definición de rutas de la aplicación. */
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { PageLoader } from '../components/ui/Ui';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import { ROLES, rutaInicioDeRol } from '../models/rolesModel';
import { LoginPage } from '../modules/auth/LoginPage';
import { RegisterPage } from '../modules/auth/RegisterPage';
import { ConsultaFolioPage } from '../modules/auth/ConsultaFolioPage';
import { ForgotPasswordPage } from '../modules/auth/ForgotPasswordPage';
import { ConsultaRecuperacionPage } from '../modules/auth/ConsultaRecuperacionPage';
import { CambiarPasswordPage } from '../modules/auth/CambiarPasswordPage';
import { InformacionLegalPage } from '../modules/publico/InformacionLegalPage';

const DashboardSep = lazy(() =>
  import('../modules/sep/DashboardSep').then((modulo) => ({ default: modulo.DashboardSep }))
);
const UsuariosPage = lazy(() =>
  import('../modules/sep/UsuariosPage').then((modulo) => ({ default: modulo.UsuariosPage }))
);
const SolicitudesPage = lazy(() =>
  import('../modules/sep/SolicitudesPage').then((modulo) => ({ default: modulo.SolicitudesPage }))
);
const RecuperacionesPage = lazy(() =>
  import('../modules/sep/RecuperacionesPage').then((modulo) => ({
    default: modulo.RecuperacionesPage
  }))
);
const PeriodosPage = lazy(() =>
  import('../modules/sep/PeriodosPage').then((modulo) => ({ default: modulo.PeriodosPage }))
);
const InstrumentoPage = lazy(() =>
  import('../modules/sep/InstrumentoPage').then((modulo) => ({ default: modulo.InstrumentoPage }))
);
const BitacoraPage = lazy(() =>
  import('../modules/sep/BitacoraPage').then((modulo) => ({ default: modulo.BitacoraPage }))
);
const DashboardSubsistema = lazy(() =>
  import('../modules/subsistema/DashboardSubsistema').then((modulo) => ({
    default: modulo.DashboardSubsistema
  }))
);
const CuestionarioInstitucion = lazy(() =>
  import('../modules/institucion/CuestionarioInstitucion').then((modulo) => ({
    default: modulo.CuestionarioInstitucion
  }))
);
const PanelAutoridadEducativa = lazy(() =>
  import('../modules/institucion/PanelAutoridadEducativa').then((modulo) => ({
    default: modulo.PanelAutoridadEducativa
  }))
);
const ResultadosPage = lazy(() =>
  import('../modules/institucion/ResultadosPage').then((modulo) => ({
    default: modulo.ResultadosPage
  }))
);

const Inicio = () => {
  const { usuario } = useAuth();
  return <Navigate to={usuario ? rutaInicioDeRol(usuario.rol) : '/login'} replace />;
};

export const AppRoutes = () => (
  <Suspense fallback={<PageLoader label="Cargando módulo del sistema…" />}>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />
      <Route path="/consulta-solicitud" element={<ConsultaFolioPage />} />
      <Route path="/recuperar-password" element={<ForgotPasswordPage />} />
      <Route path="/consulta-recuperacion" element={<ConsultaRecuperacionPage />} />
      <Route path="/cambiar-password" element={<CambiarPasswordPage />} />
      <Route path="/aviso-legal" element={<InformacionLegalPage tipo="legal" />} />
      <Route path="/privacidad" element={<InformacionLegalPage tipo="privacidad" />} />
      <Route path="/cookies" element={<InformacionLegalPage tipo="cookies" />} />

      <Route element={<Layout />}>
        <Route
          path="/sep/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.PRINCIPAL, ROLES.CONSULTA]}>
              <DashboardSep />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sep/accesos"
          element={
            <ProtectedRoute allowedRoles={[ROLES.PRINCIPAL, ROLES.ADMIN_ACCESOS]}>
              <SolicitudesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sep/recuperaciones"
          element={
            <ProtectedRoute allowedRoles={[ROLES.PRINCIPAL, ROLES.ADMIN_ACCESOS]}>
              <RecuperacionesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sep/periodos"
          element={
            <ProtectedRoute allowedRoles={[ROLES.PRINCIPAL]}>
              <PeriodosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sep/instrumento"
          element={
            <ProtectedRoute allowedRoles={[ROLES.PRINCIPAL]}>
              <InstrumentoPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sep/usuarios"
          element={
            <ProtectedRoute allowedRoles={[ROLES.PRINCIPAL]}>
              <UsuariosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sep/bitacora"
          element={
            <ProtectedRoute allowedRoles={[ROLES.PRINCIPAL]}>
              <BitacoraPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subsistema/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SUBSISTEMA]}>
              <DashboardSubsistema />
            </ProtectedRoute>
          }
        />
        <Route
          path="/institucion/panel"
          element={
            <ProtectedRoute allowedRoles={[ROLES.INSTITUCION]}>
              <PanelAutoridadEducativa />
            </ProtectedRoute>
          }
        />
        <Route
          path="/institucion/evaluacion"
          element={
            <ProtectedRoute allowedRoles={[ROLES.INSTITUCION]}>
              <CuestionarioInstitucion />
            </ProtectedRoute>
          }
        />
        <Route
          path="/institucion/resultados"
          element={
            <ProtectedRoute allowedRoles={[ROLES.INSTITUCION]}>
              <ResultadosPage />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Inicio />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);
