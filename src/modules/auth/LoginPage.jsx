/** Inicio de sesión. */
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { useAuth } from '../../context/AuthContext';
import { rutaInicioDeRol } from '../../models/rolesModel';
import { authService } from '../../services/authService';
import { mensajeDeError } from '../../api/axiosClient';

const CUENTAS_PRUEBA = [
  { correo: 'admin@sev.gob.mx', etiqueta: 'Administrador principal SEV' },
  { correo: 'accesos@sev.gob.mx', etiqueta: 'Administrador de accesos' },
  { correo: 'consulta@sev.gob.mx', etiqueta: 'Consulta de indicadores' },
  { correo: 'rectoria@uv.mx', etiqueta: 'Universidad (UV)' },
  { correo: 'fca@uv.mx', etiqueta: 'Facultad (FCA)' }
];

export const LoginPage = () => {
  const { usuario, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  if (usuario) {
    return (
      <Navigate
        to={usuario.debe_cambiar_password ? '/cambiar-password' : rutaInicioDeRol(usuario.rol)}
        replace
      />
    );
  }

  const sesionExpirada = searchParams.get('sesion') === 'expirada';

  const usarCuenta = (cuenta) => {
    setEmail(cuenta.correo);
    setPassword('123456');
    setError('');
  };

  const handleLogin = async (evento) => {
    evento.preventDefault();
    setError('');
    setCargando(true);
    try {
      const { token, usuario: datosUsuario } = await authService.login(
        email.trim(),
        password
      );
      iniciarSesion(token, datosUsuario);
      navigate(
        datosUsuario.debe_cambiar_password ? '/cambiar-password' : rutaInicioDeRol(datosUsuario.rol),
        { replace: true }
      );
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible iniciar sesión.'));
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthLayout>
      <div className="login-grid">
        <aside className="login-hero">
          <div className="login-hero__content">
            <span className="eyebrow eyebrow--light">Gobierno del Estado de Veracruz · SEV</span>
            <h1>Evaluación diagnóstica para instituciones de educación superior</h1>
            <p>
              Un espacio único para que la Secretaría de Educación de Veracruz, universidades
              públicas e instituciones particulares con RVOE consulten indicadores y den
              seguimiento a la evaluación institucional.
            </p>

            <div className="login-hero__brief">
              <p>
                <strong>¿Qué se evalúa?</strong> El nivel de madurez institucional en siete
                dimensiones estratégicas y un apartado de evaluación externa, mediante una escala
                de 1 a 5.
              </p>
              <p>
                <strong>¿A quién va dirigido?</strong> A responsables de instituciones de
                educación superior públicas y privadas con RVOE en Veracruz, así como a las áreas
                de la SEV que dan seguimiento al proceso.
              </p>
            </div>

            <div className="login-hero__note">
              <Icon name="shield" size={18} />
              <span>
                Acceso protegido con usuario y contraseña: cada persona consulta únicamente la
                información y las funciones que le corresponden.
              </span>
            </div>
          </div>
          <div className="login-hero__pattern" aria-hidden="true" />
        </aside>

        <section className="login-panel" aria-labelledby="login-title">
          <div className="login-panel__head">
            <span className="eyebrow">Acceso al sistema</span>
            <h2 id="login-title">Iniciar sesión</h2>
            <p>Ingrese con el correo y la contraseña de su cuenta institucional.</p>
          </div>

          {sesionExpirada && (
            <Alert type="info">Su sesión expiró o fue cerrada. Vuelva a ingresar.</Alert>
          )}

          {error && (
            <Alert type="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleLogin} className="form" noValidate>
            <div className="field">
              <label htmlFor="email">Correo institucional</label>
              <div className="input-icon">
                <Icon name="mail" size={18} />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(evento) => setEmail(evento.target.value)}
                  placeholder="usuario@sev.gob.mx"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password">Contraseña</label>
              <div className="input-icon">
                <Icon name="lock" size={18} />
                <input
                  id="password"
                  name="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(evento) => setPassword(evento.target.value)}
                  placeholder="Ingrese su contraseña"
                />
                <button
                  type="button"
                  className="input-icon__action"
                  onClick={() => setMostrarPassword((visible) => !visible)}
                  aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {mostrarPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn--primary btn--block" disabled={cargando}>
              {cargando ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  Validando credenciales…
                </>
              ) : (
                <>
                  Ingresar al sistema
                  <Icon name="arrowRight" size={18} />
                </>
              )}
            </button>
          </form>

          {import.meta.env.DEV && (
            <details className="demo-accounts">
              <summary>
                <Icon name="info" size={16} />
                Credenciales de demostración
              </summary>
              <div className="demo-accounts__list">
                {CUENTAS_PRUEBA.map((cuenta) => (
                  <div className="demo-account" key={cuenta.correo}>
                    <div>
                      <strong>{cuenta.etiqueta}</strong>
                      <code>{cuenta.correo}</code>
                    </div>
                    <button type="button" className="btn btn--link" onClick={() => usarCuenta(cuenta)}>
                      Usar cuenta
                    </button>
                  </div>
                ))}
                <p className="demo-accounts__note">Contraseña para todas las cuentas: 123456</p>
              </div>
            </details>
          )}

          <div className="login-panel__footer login-panel__footer--stack">
            <div>
              <span>¿Olvidó su contraseña?</span>
              <Link to="/recuperar-password">Solicitar recuperación de acceso</Link>
            </div>
            <div>
              <span>¿Es responsable de una institución y aún no tiene acceso?</span>
              <Link to="/registro">Solicitar registro institucional</Link>
            </div>
            <div>
              <span>¿Ya envió su solicitud?</span>
              <Link to="/consulta-solicitud">Consultar estado por folio</Link>
            </div>
          </div>
        </section>
      </div>
    </AuthLayout>
  );
};
