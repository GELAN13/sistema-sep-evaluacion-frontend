/** Solicitud pública de recuperación de contraseña. */
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { useAuth } from '../../context/AuthContext';
import { rutaInicioDeRol } from '../../models/rolesModel';
import { recuperacionService } from '../../services/recuperacionService';
import { mensajeDeError } from '../../api/axiosClient';

const FORM_INICIAL = { email: '', motivo: '' };

export const ForgotPasswordPage = () => {
  const { usuario } = useAuth();
  const [form, setForm] = useState(FORM_INICIAL);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState(null);

  if (usuario) {
    return <Navigate to={rutaInicioDeRol(usuario.rol)} replace />;
  }

  const actualizar = (campo, valor) => {
    setForm((anterior) => ({ ...anterior, [campo]: valor }));
    setError('');
  };

  const validar = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      return 'Escriba el correo institucional con el que se registró.';
    }
    if (form.motivo.trim().length < 10) {
      return 'Explique el motivo de la recuperación con al menos 10 caracteres.';
    }
    if (form.motivo.trim().length > 500) {
      return 'El motivo no debe exceder 500 caracteres.';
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
      const resultado = await recuperacionService.solicitar({
        email: form.email.trim(),
        motivo: form.motivo.trim()
      });
      setExito(resultado);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible registrar la solicitud de recuperación.'));
    } finally {
      setCargando(false);
    }
  };

  if (exito) {
    return (
      <AuthLayout>
        <div className="folio-shell">
          <div className="card register-success">
            <span className="register-success__icon">
              <Icon name="check" size={32} />
            </span>
            <span className="eyebrow">Solicitud registrada</span>
            <h1>Su solicitud quedó en revisión</h1>
            <p>
              El administrador de accesos de la SEV revisará la solicitud de recuperación para{' '}
              <strong>{exito.solicitud.email}</strong>.
            </p>
            <div className="folio-card">
              <span>Folio de seguimiento</span>
              <strong>{exito.solicitud.folio}</strong>
              <small>Conserve este folio para consultar el estado de su recuperación.</small>
            </div>
            <p className="register-success__note">
              Si la solicitud es aprobada, recibirá una contraseña temporal en su correo. Al
              ingresar al sistema se le pedirá cambiarla antes de continuar.
            </p>
            <div className="register-success__actions">
              <Link
                to={`/consulta-recuperacion?folio=${encodeURIComponent(exito.solicitud.folio)}`}
                className="btn btn--primary"
              >
                Consultar estado
                <Icon name="arrowRight" size={18} />
              </Link>
              <Link to="/login" className="btn btn--secondary">
                Ir al inicio de sesión
              </Link>
            </div>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="folio-shell">
        <div className="folio-panel">
          <div className="folio-panel__head">
            <span className="eyebrow">Recuperación de acceso · SEV</span>
            <h1>¿Olvidó su contraseña?</h1>
            <p>
              Registre una solicitud con el correo de su cuenta institucional y el motivo. El
              administrador de accesos revisará su caso y, si procede, recibirá una contraseña
              temporal por correo electrónico.
            </p>
          </div>

          {error && (
            <Alert type="error" title="No se pudo registrar la solicitud">
              {error}
            </Alert>
          )}

          <form className="form folio-form folio-form--stack" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="email-recuperacion">Correo institucional registrado</label>
              <div className="input-icon">
                <Icon name="mail" size={18} />
                <input
                  id="email-recuperacion"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(evento) => actualizar('email', evento.target.value)}
                  placeholder="usuario@sev.gob.mx"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="motivo-recuperacion">Motivo de la recuperación</label>
              <textarea
                id="motivo-recuperacion"
                rows={4}
                required
                minLength={10}
                maxLength={500}
                value={form.motivo}
                onChange={(evento) => actualizar('motivo', evento.target.value)}
                placeholder="Ej. Olvidé mi contraseña y no puedo ingresar al sistema para cargar la evaluación."
              />
              <span className="field__hint">
                Mínimo 10 caracteres. Esta información será revisada por el administrador.
              </span>
            </div>

            <button type="submit" className="btn btn--primary" disabled={cargando}>
              {cargando ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  Registrando solicitud…
                </>
              ) : (
                <>
                  <Icon name="lock" size={17} />
                  Solicitar recuperación
                </>
              )}
            </button>
          </form>

          <Alert type="info" title="Importante">
            Por seguridad, la contraseña temporal no se muestra en pantalla: se envía únicamente al
            correo registrado. Al ingresar, el sistema le exigirá cambiarla.
          </Alert>

          <div className="login-panel__footer login-panel__footer--stack">
            <div>
              <span>¿Ya tiene un folio de recuperación?</span>
              <Link to="/consulta-recuperacion">Consultar estado</Link>
            </div>
            <div>
              <span>¿Recuerda sus credenciales?</span>
              <Link to="/login">Iniciar sesión</Link>
            </div>
            <div>
              <span>¿Aún no tiene cuenta?</span>
              <Link to="/registro">Solicitar registro institucional</Link>
            </div>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
