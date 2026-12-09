/** Revisión de solicitudes de recuperación de contraseña. */
import { useEffect, useState } from 'react';
import { Alert, Badge, Card, EmptyState, KpiCard, PageLoader } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { recuperacionService } from '../../services/recuperacionService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha } from '../../utils/format';
import { ESTADOS_RECUPERACION } from '../../utils/constantes';

const FILTROS_INICIALES = { estado: 'PENDIENTE', busqueda: '' };

export const RecuperacionesPage = () => {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [recuperaciones, setRecuperaciones] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [aprobar, setAprobar] = useState(null);
  const [rechazar, setRechazar] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [credenciales, setCredenciales] = useState(null);

  const cargar = async (filtrosSolicitados = filtros) => {
    setCargando(true);
    setError('');
    try {
      const data = await recuperacionService.listar(filtrosSolicitados);
      setRecuperaciones(data.recuperaciones);
      setResumen(data.resumen);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible obtener las solicitudes de recuperación.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar(FILTROS_INICIALES);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mensaje) return undefined;
    const temporizador = setTimeout(() => setMensaje(''), 8000);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const aplicar = (campo, valor) => {
    const siguientes = { ...filtros, [campo]: valor };
    setFiltros(siguientes);
    cargar(siguientes);
  };

  const limpiar = () => {
    const siguientes = { ...FILTROS_INICIALES, estado: '' };
    setFiltros(siguientes);
    cargar(siguientes);
  };

  const confirmarAprobacion = async () => {
    if (!aprobar) return;
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await recuperacionService.aprobar(aprobar.id);
      setMensaje(resultado.mensaje);
      if (resultado.password_temporal) {
        setCredenciales({
          email: aprobar.email,
          password: resultado.password_temporal
        });
      }
      setAprobar(null);
      cargar(filtros);
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible aprobar la recuperación.'));
    } finally {
      setProcesando(false);
    }
  };

  const confirmarRechazo = async () => {
    if (!rechazar) return;
    if (motivo.trim().length < 10) {
      setErrorAccion('Escriba un motivo de al menos 10 caracteres para notificar al usuario.');
      return;
    }
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await recuperacionService.rechazar(rechazar.id, motivo.trim());
      setMensaje(resultado.mensaje);
      setRechazar(null);
      setMotivo('');
      cargar(filtros);
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible rechazar la recuperación.'));
    } finally {
      setProcesando(false);
    }
  };

  if (cargando && !recuperaciones.length && !resumen) {
    return <PageLoader label="Cargando solicitudes de recuperación…" />;
  }

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Administración de accesos · SEV Veracruz</span>
          <h1>Recuperación de contraseñas</h1>
          <p>
            Revise las solicitudes de recuperación, verifique la identidad del solicitante y
            apruebe el envío de una contraseña temporal. El usuario deberá cambiarla al ingresar.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant="guinda" dot>
            Control de accesos
          </Badge>
          <span>Verificación manual</span>
        </div>
      </div>

      {mensaje && (
        <Alert type="success" onClose={() => setMensaje('')}>
          {mensaje}
        </Alert>
      )}
      {error && (
        <Alert type="error" title="Error al consultar" onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {errorAccion && (
        <Alert type="error" title="No fue posible completar la acción" onClose={() => setErrorAccion('')}>
          {errorAccion}
        </Alert>
      )}
      {credenciales && (
        <Alert
          type="info"
          title="Contraseña temporal (el correo no pudo enviarse)"
          onClose={() => setCredenciales(null)}
        >
          Comparta esta contraseña por un canal seguro: <strong>{credenciales.email}</strong> ·
          contraseña <code>{credenciales.password}</code>
        </Alert>
      )}

      <div className="kpi-grid kpi-grid--four">
        <KpiCard
          label="Solicitudes totales"
          value={resumen?.total ?? 0}
          icon="lock"
          tone="guinda"
          meta="Recuperación"
        />
        <KpiCard
          label="Pendientes"
          value={resumen?.pendientes ?? 0}
          icon="alert"
          tone="dorado"
          meta="Por revisar"
        />
        <KpiCard
          label="Aprobadas"
          value={resumen?.aprobadas ?? 0}
          icon="check"
          tone="verde"
          meta="Contraseña enviada"
        />
        <KpiCard
          label="Rechazadas"
          value={resumen?.rechazadas ?? 0}
          icon="close"
          tone="azul"
          meta="Notificadas"
        />
      </div>

      <Card
        title="Bandeja de recuperaciones"
        subtitle="Las solicitudes pendientes se muestran primero. Verifique la identidad antes de aprobar."
        icon="lock"
        actions={
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => cargar(filtros)}>
            <Icon name="refresh" size={16} />
            Actualizar
          </button>
        }
      >
        <div className="filters filters--compact">
          <div className="field">
            <label htmlFor="filtro-estado-recuperacion">Estado</label>
            <select
              id="filtro-estado-recuperacion"
              value={filtros.estado}
              onChange={(evento) => aplicar('estado', evento.target.value)}
            >
              <option value="">Todos los estados</option>
              <option value="PENDIENTE">En revisión</option>
              <option value="APROBADA">Aprobadas</option>
              <option value="RECHAZADA">Rechazadas</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="filtro-busqueda-recuperacion">Búsqueda</label>
            <div className="search-box">
              <Icon name="search" size={16} />
              <input
                id="filtro-busqueda-recuperacion"
                type="search"
                placeholder="Folio, correo, nombre o número de empleado"
                value={filtros.busqueda}
                onChange={(evento) =>
                  setFiltros((actual) => ({ ...actual, busqueda: evento.target.value }))
                }
                onKeyDown={(evento) => {
                  if (evento.key === 'Enter') cargar(filtros);
                }}
              />
            </div>
          </div>
        </div>

        <div className="table-toolbar">
          <span className="table-toolbar__note">
            {recuperaciones.length} solicitud(es) en la bandeja
          </span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={limpiar}>
            Limpiar filtros
          </button>
        </div>

        {recuperaciones.length === 0 ? (
          <EmptyState icon="lock" title="Sin solicitudes en este criterio">
            Ajuste los filtros o espere nuevas solicitudes de recuperación de contraseña.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Folio / Fecha</th>
                  <th>Usuario</th>
                  <th>Motivo</th>
                  <th>Estado</th>
                  <th className="table__actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {recuperaciones.map((item) => {
                  const estado = ESTADOS_RECUPERACION[item.estado];
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.folio}</strong>
                        <small className="table__sub">{formatearFecha(item.creado_en)}</small>
                      </td>
                      <td>
                        <strong>
                          {item.titulo} {item.nombre_completo || 'Cuenta no localizada'}
                        </strong>
                        <small className="table__sub">{item.email}</small>
                        {item.numero_empleado && (
                          <small className="table__sub">N.º empleado: {item.numero_empleado}</small>
                        )}
                        <small className="table__sub">
                          {item.institucion_nombre || item.subsistema_nombre || 'SEV Veracruz'}
                        </small>
                      </td>
                      <td>
                        <span className="cell-clamp">{item.motivo}</span>
                      </td>
                      <td>
                        <Badge variant={estado?.variante || 'neutral'} dot>
                          {estado?.etiqueta || item.estado}
                        </Badge>
                        {item.motivo_rechazo && (
                          <small className="table__sub">{item.motivo_rechazo}</small>
                        )}
                      </td>
                      <td className="table__actions">
                        <div className="row-actions">
                          {item.estado === 'PENDIENTE' ? (
                            <>
                              {item.usuario_id ? (
                                <button
                                  type="button"
                                  className="btn btn--primary btn--sm"
                                  onClick={() => {
                                    setAprobar(item);
                                    setErrorAccion('');
                                  }}
                                >
                                  <Icon name="check" size={15} />
                                  Aprobar
                                </button>
                              ) : (
                                <span className="table__sub">Cuenta no localizada</span>
                              )}
                              <button
                                type="button"
                                className="btn btn--danger-ghost btn--sm"
                                onClick={() => {
                                  setRechazar(item);
                                  setMotivo('');
                                  setErrorAccion('');
                                }}
                              >
                                <Icon name="close" size={15} />
                                Rechazar
                              </button>
                            </>
                          ) : (
                            <span className="table__sub">
                              Revisada {formatearFecha(item.revisado_en)}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="table-note">
          La contraseña temporal se envía por correo y el usuario debe cambiarla en su primer
          acceso. Si el envío falla, el sistema la muestra una sola vez para compartirla por un
          canal seguro.
        </p>
      </Card>

      {/* Aprobar recuperación */}
      <Modal
        open={Boolean(aprobar)}
        onClose={() => {
          if (!procesando) setAprobar(null);
        }}
        title="Aprobar recuperación de contraseña"
        subtitle={aprobar?.email}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setAprobar(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={confirmarAprobacion}
              disabled={procesando}
            >
              {procesando ? 'Aprobando…' : 'Aprobar y enviar contraseña'}
            </button>
          </>
        }
      >
        <p>
          Se generará una contraseña temporal para{' '}
          <strong>
            {aprobar?.titulo} {aprobar?.nombre_completo}
          </strong>{' '}
          y se enviará a <strong>{aprobar?.email}</strong>.
        </p>
        <p className="modal__hint">
          Antes de aprobar, verifique la identidad del solicitante por los canales institucionales.
          La contraseña anterior dejará de funcionar y el usuario deberá cambiarla al ingresar.
        </p>
        {aprobar?.motivo && (
          <p className="modal__hint">
            Motivo declarado: <strong>{aprobar.motivo}</strong>
          </p>
        )}
      </Modal>

      {/* Rechazar recuperación */}
      <Modal
        open={Boolean(rechazar)}
        onClose={() => {
          if (!procesando) setRechazar(null);
        }}
        title="Rechazar solicitud de recuperación"
        subtitle={rechazar?.email}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setRechazar(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={confirmarRechazo}
              disabled={procesando}
            >
              {procesando ? 'Rechazando…' : 'Rechazar y notificar'}
            </button>
          </>
        }
      >
        <div className="field">
          <label htmlFor="motivo-rechazo-recuperacion">Motivo del rechazo</label>
          <textarea
            id="motivo-rechazo-recuperacion"
            rows={4}
            minLength={10}
            maxLength={500}
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
            placeholder="Explique al usuario por qué no procede la recuperación."
          />
          <span className="field__hint">
            El motivo se enviará por correo al usuario. Mínimo 10 caracteres.
          </span>
        </div>
      </Modal>
    </div>
  );
};

export default RecuperacionesPage;
