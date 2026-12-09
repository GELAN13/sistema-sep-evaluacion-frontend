/** Cambio de contraseña, obligatorio cuando la cuenta usa una temporal. */
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { mensajeDeError } from '../../api/axiosClient';
import { rutaInicioDeRol } from '../../models/rolesModel';

export const CambiarPasswordPage = () => {
  const { usuario, actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [cargando, setCargando] = useState(false);

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  const obligatorio = Boolean(usuario.debe_cambiar_password);

  const validar = () => {
    if (!passwordActual) return 'Escriba su contraseña actual o temporal.';
    if (passwordNueva.length < 8) return 'La contraseña nueva debe tener al menos 8 caracteres.';
    if (passwordNueva.length > 72) return 'La contraseña nueva no debe exceder 72 caracteres.';
    if (passwordNueva === passwordActual) {
      return 'La contraseña nueva debe ser diferente a la actual.';
    }
    if (passwordNueva !== confirmacion) {
      return 'La confirmación no coincide con la contraseña nueva.';
    }
    return null;
  };

  const handleSubmit = async (evento) => {
    evento.preventDefault();
    const mensaje = validar();
    if (mensaje) {
      setError(mensaje);
      return;
    }

    setCargando(true);
    setError('');
    try {
      const resultado = await authService.cambiarPassword(passwordActual, passwordNueva);
      actualizarUsuario({ ...usuario, debe_cambiar_password: false });
      setExito(resultado.mensaje || 'Contraseña actualizada correctamente.');
      setTimeout(() => {
        navigate(rutaInicioDeRol(usuario.rol), { replace: true });
      }, 1200);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible cambiar la contraseña.'));
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthLayout>
      <div className="folio-shell">
        <div className="folio-panel">
          <div className="folio-panel__head">
            <span className="eyebrow">Seguridad de la cuenta · SEV</span>
            <h1>{obligatorio ? 'Cambie su contraseña temporal' : 'Cambiar contraseña'}</h1>
            <p>
              {obligatorio
                ? 'Su cuenta utiliza una contraseña temporal. Para continuar utilizando el sistema debe establecer una contraseña personal.'
                : 'Actualice la contraseña de su cuenta institucional.'}
            </p>
          </div>

          {exito && (
            <Alert type="success" title="Contraseña actualizada">
              {exito} Redirigiendo a su panel…
            </Alert>
          )}

          {error && (
            <Alert type="error" title="No se pudo cambiar la contraseña">
              {error}
            </Alert>
          )}

          <form className="form folio-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="password-actual">
                {obligatorio ? 'Contraseña temporal actual' : 'Contraseña actual'}
              </label>
              <div className="input-icon">
                <Icon name="lock" size={18} />
                <input
                  id="password-actual"
                  type={mostrar ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={passwordActual}
                  onChange={(evento) => setPasswordActual(evento.target.value)}
                  placeholder="Ingrese su contraseña actual"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password-nueva">Contraseña nueva</label>
              <div className="input-icon">
                <Icon name="lock" size={18} />
                <input
                  id="password-nueva"
                  type={mostrar ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={passwordNueva}
                  onChange={(evento) => setPasswordNueva(evento.target.value)}
                  placeholder="Mínimo 8 caracteres"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password-confirmacion">Confirmar contraseña nueva</label>
              <div className="input-icon">
                <Icon name="lock" size={18} />
                <input
                  id="password-confirmacion"
                  type={mostrar ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={confirmacion}
                  onChange={(evento) => setConfirmacion(evento.target.value)}
                  placeholder="Repita la contraseña nueva"
                />
                <button
                  type="button"
                  className="input-icon__action"
                  onClick={() => setMostrar((visible) => !visible)}
                  aria-label={mostrar ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                >
                  {mostrar ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              <span className="field__hint">
                Use al menos 8 caracteres. No comparta su contraseña con nadie.
              </span>
            </div>

            <button type="submit" className="btn btn--primary" disabled={cargando || Boolean(exito)}>
              {cargando ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  Actualizando contraseña…
                </>
              ) : (
                <>
                  <Icon name="check" size={17} />
                  Guardar contraseña
                </>
              )}
            </button>
          </form>

          {!obligatorio && (
            <div className="login-panel__footer login-panel__footer--stack">
              <div>
                <span>¿Desea volver a su panel?</span>
                <Link to={rutaInicioDeRol(usuario.rol)}>Regresar al sistema</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </AuthLayout>
  );
};

export default CambiarPasswordPage;
