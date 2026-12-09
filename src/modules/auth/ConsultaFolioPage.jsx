/** Consulta pública del estado de una solicitud. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert, Badge } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { solicitudesService } from '../../services/solicitudesService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha } from '../../utils/format';
import { ESTADOS_SOLICITUD } from '../../utils/constantes';

export const ConsultaFolioPage = () => {
  const [folio, setFolio] = useState('');
  const [solicitud, setSolicitud] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);

  const consultar = async (evento) => {
    evento.preventDefault();
    if (folio.trim().length < 4) {
      setError('Escriba el folio completo que se le entregó al registrar su solicitud.');
      return;
    }
    setCargando(true);
    setError('');
    setSolicitud(null);
    try {
      setSolicitud(await solicitudesService.consultarFolio(folio.trim().toUpperCase()));
      setBuscado(true);
    } catch (err) {
      setBuscado(true);
      setError(mensajeDeError(err, 'No fue posible consultar el folio.'));
    } finally {
      setCargando(false);
    }
  };

  const estado = solicitud ? ESTADOS_SOLICITUD[solicitud.estado] : null;

  return (
    <AuthLayout>
      <div className="folio-shell">
        <div className="folio-panel">
          <div className="folio-panel__head">
            <span className="eyebrow">Seguimiento de solicitudes · SEV</span>
            <h1>Consulta el estado de tu registro</h1>
            <p>
              Ingresa el folio que recibiste al enviar tu solicitud de acceso institucional. Aquí
              podrás ver si fue aprobada, rechazada o si sigue en revisión.
            </p>
          </div>

          <form className="form folio-form" onSubmit={consultar}>
            <div className="field">
              <label htmlFor="folio">Folio de seguimiento</label>
              <div className="input-icon">
                <Icon name="search" size={18} />
                <input
                  id="folio"
                  type="text"
                  autoComplete="off"
                  placeholder="SOL-2026-0001"
                  value={folio}
                  onChange={(evento) => setFolio(evento.target.value.toUpperCase())}
                  maxLength={24}
                />
              </div>
              <span className="field__hint">Formato: SOL-año-consecutivo.</span>
            </div>
            <button type="submit" className="btn btn--primary" disabled={cargando}>
              {cargando ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  Consultando…
                </>
              ) : (
                <>
                  <Icon name="search" size={17} />
                  Consultar folio
                </>
              )}
            </button>
          </form>

          {error && (
            <Alert type="error" title="No se encontró la solicitud">
              {error}
            </Alert>
          )}

          {solicitud && (
            <div className="folio-result">
              <div className="folio-result__head">
                <div>
                  <span className="folio-result__folio">{solicitud.folio}</span>
                  <h2>{solicitud.nombre_completo}</h2>
                  <p>
                    {solicitud.titulo} · {solicitud.cargo}
                  </p>
                </div>
                <Badge variant={estado?.variante || 'neutral'} dot>
                  {estado?.etiqueta || solicitud.estado}
                </Badge>
              </div>

              <dl className="folio-result__grid">
                <div>
                  <dt>Institución</dt>
                  <dd>{solicitud.institucion_nombre || '—'}</dd>
                </div>
                <div>
                  <dt>Universidad / Subsistema</dt>
                  <dd>{solicitud.subsistema_nombre || '—'}</dd>
                </div>
                <div>
                  <dt>Correo registrado</dt>
                  <dd>{solicitud.email}</dd>
                </div>
                <div>
                  <dt>Fecha de registro</dt>
                  <dd>{formatearFecha(solicitud.creado_en)}</dd>
                </div>
                <div>
                  <dt>Última revisión</dt>
                  <dd>{formatearFecha(solicitud.revisado_en)}</dd>
                </div>
                <div>
                  <dt>Credenciales enviadas</dt>
                  <dd>{formatearFecha(solicitud.correo_enviado_en)}</dd>
                </div>
              </dl>

              {solicitud.estado === 'PENDIENTE' && (
                <Alert type="info" title="Solicitud en revisión">
                  La Dirección General de Evaluación está verificando el documento de validación
                  institucional. Cuando sea aprobada recibirá una contraseña temporal en{' '}
                  <strong>{solicitud.email}</strong>.
                </Alert>
              )}

              {solicitud.estado === 'APROBADA' && (
                <Alert type="success" title="Acceso aprobado">
                  Sus credenciales fueron enviadas a <strong>{solicitud.email}</strong>. Puede
                  iniciar sesión y, por seguridad, cambiar la contraseña temporal.
                  <div className="mt-2">
                    <Link to="/login" className="btn btn--primary btn--sm">
                      Ir al inicio de sesión
                      <Icon name="arrowRight" size={16} />
                    </Link>
                  </div>
                </Alert>
              )}

              {solicitud.estado === 'RECHAZADA' && (
                <Alert type="error" title="Solicitud rechazada">
                  {solicitud.motivo_rechazo ||
                    'La documentación no fue suficiente para acreditar la representación institucional.'}
                  <div className="mt-2">
                    <Link to="/registro" className="btn btn--secondary btn--sm">
                      Enviar una nueva solicitud
                    </Link>
                  </div>
                </Alert>
              )}
            </div>
          )}

          {!solicitud && buscado && !error && (
            <p className="folio-empty">No se localizó información para el folio indicado.</p>
          )}

          <div className="login-panel__footer login-panel__footer--stack">
            <div>
              <span>¿Aún no ha enviado su solicitud?</span>
              <Link to="/registro">Registrar una institución</Link>
            </div>
            <div>
              <span>¿Ya tiene credenciales?</span>
              <Link to="/login">Iniciar sesión</Link>
            </div>
            <div>
              <span>¿Olvidó su contraseña?</span>
              <Link to="/recuperar-password">Recuperar acceso</Link>
            </div>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};

export default ConsultaFolioPage;
