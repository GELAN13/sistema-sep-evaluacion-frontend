/** Consulta pública del estado de una solicitud de recuperación. */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert, Badge } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { recuperacionService } from '../../services/recuperacionService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha } from '../../utils/format';
import { ESTADOS_RECUPERACION } from '../../utils/constantes';

export const ConsultaRecuperacionPage = () => {
  const [searchParams] = useSearchParams();
  const folioInicial = (searchParams.get('folio') || '').toUpperCase();
  const [folio, setFolio] = useState(folioInicial);
  const [solicitud, setSolicitud] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);

  const buscar = async (texto) => {
    if (!texto || texto.trim().length < 4) {
      setError('Escriba el folio completo que se le entregó al registrar la solicitud.');
      return;
    }
    setCargando(true);
    setError('');
    setSolicitud(null);
    try {
      setSolicitud(await recuperacionService.consultarFolio(texto.trim().toUpperCase()));
      setBuscado(true);
    } catch (err) {
      setBuscado(true);
      setError(mensajeDeError(err, 'No fue posible consultar el folio.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (folioInicial) buscar(folioInicial);
    // Solo se ejecuta al abrir la página con un folio en la URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const consultar = (evento) => {
    evento.preventDefault();
    buscar(folio);
  };

  const estado = solicitud ? ESTADOS_RECUPERACION[solicitud.estado] : null;

  return (
    <AuthLayout>
      <div className="folio-shell">
        <div className="folio-panel">
          <div className="folio-panel__head">
            <span className="eyebrow">Seguimiento de recuperación · SEV</span>
            <h1>Consulta el estado de tu recuperación</h1>
            <p>
              Ingresa el folio que recibiste al solicitar la recuperación de tu contraseña. Aquí
              podrás ver si la solicitud sigue en revisión, si fue aprobada o si fue rechazada.
            </p>
          </div>

          <form className="form folio-form" onSubmit={consultar}>
            <div className="field">
              <label htmlFor="folio-recuperacion">Folio de seguimiento</label>
              <div className="input-icon">
                <Icon name="search" size={18} />
                <input
                  id="folio-recuperacion"
                  type="text"
                  autoComplete="off"
                  placeholder="REC-2026-0001"
                  value={folio}
                  onChange={(evento) => setFolio(evento.target.value.toUpperCase())}
                  maxLength={24}
                />
              </div>
              <span className="field__hint">Formato: REC-año-consecutivo.</span>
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
                  <h2>Solicitud de recuperación</h2>
                  <p>Correo registrado: {solicitud.email}</p>
                </div>
                <Badge variant={estado?.variante || 'neutral'} dot>
                  {estado?.etiqueta || solicitud.estado}
                </Badge>
              </div>

              <dl className="folio-result__grid">
                <div>
                  <dt>Fecha de solicitud</dt>
                  <dd>{formatearFecha(solicitud.creado_en)}</dd>
                </div>
                <div>
                  <dt>Última revisión</dt>
                  <dd>{formatearFecha(solicitud.revisado_en)}</dd>
                </div>
                <div>
                  <dt>Contraseña temporal enviada</dt>
                  <dd>{formatearFecha(solicitud.correo_enviado_en)}</dd>
                </div>
              </dl>

              {solicitud.estado === 'PENDIENTE' && (
                <Alert type="info" title="Solicitud en revisión">
                  El administrador de accesos está verificando la solicitud. Si es aprobada,
                  recibirá una contraseña temporal en el correo registrado.
                </Alert>
              )}

              {solicitud.estado === 'APROBADA' && (
                <Alert type="success" title="Recuperación aprobada">
                  Se envió una contraseña temporal al correo registrado. Ingrese al sistema con esa
                  contraseña; el portal le pedirá cambiarla antes de continuar.
                  <div className="mt-2">
                    <Link to="/login" className="btn btn--primary btn--sm">
                      Ir al inicio de sesión
                      <Icon name="arrowRight" size={16} />
                    </Link>
                  </div>
                </Alert>
              )}

              {solicitud.estado === 'RECHAZADA' && (
                <Alert type="error" title="Solicitud no aprobada">
                  {solicitud.motivo_rechazo ||
                    'No fue posible validar la solicitud con los datos proporcionados.'}
                  <div className="mt-2">
                    <Link to="/recuperar-password" className="btn btn--secondary btn--sm">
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
              <span>¿Olvidó su contraseña y aún no tiene folio?</span>
              <Link to="/recuperar-password">Solicitar recuperación</Link>
            </div>
            <div>
              <span>¿Ya tiene credenciales?</span>
              <Link to="/login">Iniciar sesión</Link>
            </div>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};

export default ConsultaRecuperacionPage;
