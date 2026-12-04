/** Revisión de solicitudes de acceso. */
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  KpiCard,
  PageLoader
} from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { solicitudesService } from '../../services/solicitudesService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha } from '../../utils/format';
import { ESTADOS_SOLICITUD } from '../../utils/constantes';

const FILTROS_INICIALES = {
  estado: 'PENDIENTE',
  subsistema_id: '',
  institucion_id: '',
  busqueda: ''
};

export const SolicitudesPage = () => {
  const { usuario } = useAuth();
  const esPrincipal = usuario?.rol === 'ROL_PRINCIPAL';
  const [vista, setVista] = useState('solicitudes');
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [solicitudes, setSolicitudes] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [catalogos, setCatalogos] = useState({ subsistemas: [], instituciones: [] });
  const [reaperturas, setReaperturas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [aprobar, setAprobar] = useState(null);
  const [rechazar, setRechazar] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [reaperturaAccion, setReaperturaAccion] = useState(null);

  const cargarSolicitudes = async (filtrosSolicitados = filtros) => {
    setCargando(true);
    setError('');
    try {
      const data = await solicitudesService.listar(filtrosSolicitados);
      setSolicitudes(data.solicitudes);
      setResumen(data.resumen);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible obtener las solicitudes de acceso.'));
    } finally {
      setCargando(false);
    }
  };

  const cargarReaperturas = async () => {
    try {
      setReaperturas(await solicitudesService.reaperturas());
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible obtener las solicitudes de reapertura.'));
    }
  };

  useEffect(() => {
    cargarSolicitudes(FILTROS_INICIALES);
    cargarReaperturas();
    solicitudesService
      .catalogos()
      .then(setCatalogos)
      .catch((err) => setError(mensajeDeError(err, 'No fue posible cargar los catálogos.')));
  }, []);

  useEffect(() => {
    if (!mensaje) return undefined;
    const temporizador = setTimeout(() => setMensaje(''), 7000);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const institucionesFiltradas = useMemo(() => {
    if (!filtros.subsistema_id) return catalogos.instituciones;
    return catalogos.instituciones.filter(
      (institucion) => String(institucion.subsistema_id) === String(filtros.subsistema_id)
    );
  }, [catalogos.instituciones, filtros.subsistema_id]);

  const aplicar = (campo, valor) => {
    const siguientes = { ...filtros, [campo]: valor };
    if (campo === 'subsistema_id') siguientes.institucion_id = '';
    setFiltros(siguientes);
    cargarSolicitudes(siguientes);
  };

  const limpiar = () => {
    const siguientes = { ...FILTROS_INICIALES, estado: '' };
    setFiltros(siguientes);
    cargarSolicitudes(siguientes);
  };

  const abrirDetalle = async (solicitud) => {
    setDetalle(solicitud);
    setErrorAccion('');
    setCargandoDetalle(true);
    try {
      setDetalle(await solicitudesService.detalle(solicitud.id));
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible consultar el detalle.'));
    } finally {
      setCargandoDetalle(false);
    }
  };

  /** Abre el documento en una pestaña nueva para previsualizarlo. */
  const previsualizarDocumento = async (solicitud) => {
    // La pestaña se abre dentro del clic del usuario para que el navegador no la bloquee.
    const ventana = window.open('', '_blank');
    if (ventana) {
      try {
        ventana.document.title = solicitud.documento_nombre || 'Documento de validación';
        ventana.document.body.innerHTML =
          '<p style="font-family:Segoe UI,Arial,sans-serif;padding:32px;color:#5b6770">Cargando documento…</p>';
      } catch {
        // Algunos navegadores no permiten escribir en la ventana recién abierta.
      }
    }

    try {
      const blob = await solicitudesService.documento(solicitud.id);
      // Se fuerza el MIME registrado para que PDF e imágenes se vean en línea.
      const tipo = solicitud.documento_mime || blob.type || 'application/pdf';
      const archivo = blob.type === tipo ? blob : new Blob([blob], { type: tipo });
      const url = URL.createObjectURL(archivo);

      if (ventana) {
        ventana.location.href = url;
      } else {
        window.open(url, '_blank', 'noopener');
      }
      setTimeout(() => URL.revokeObjectURL(url), 300000);
    } catch (err) {
      if (ventana) ventana.close();
      setErrorAccion(mensajeDeError(err, 'El documento ya no está disponible en el servidor.'));
    }
  };

  const confirmarAprobacion = async () => {
    if (!aprobar) return;
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await solicitudesService.aprobar(aprobar.id);
      setMensaje(
        `${resultado.mensaje}${
          resultado.correo?.estado === 'SIMULADO'
            ? ' (Correo simulado: revise la consola del servidor.)'
            : ''
        }`
      );
      setAprobar(null);
      setDetalle(null);
      cargarSolicitudes(filtros);
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible aprobar la solicitud.'));
    } finally {
      setProcesando(false);
    }
  };

  const confirmarRechazo = async () => {
    if (!rechazar) return;
    if (motivo.trim().length < 10) {
      setErrorAccion('Escriba un motivo de al menos 10 caracteres para notificar al responsable.');
      return;
    }
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await solicitudesService.rechazar(rechazar.id, motivo.trim());
      setMensaje(resultado.mensaje);
      setRechazar(null);
      setMotivo('');
      setDetalle(null);
      cargarSolicitudes(filtros);
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible rechazar la solicitud.'));
    } finally {
      setProcesando(false);
    }
  };

  const resolverReapertura = async (cuestionarioId, autorizar) => {
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = autorizar
        ? await solicitudesService.autorizarReapertura(cuestionarioId)
        : await solicitudesService.rechazarReapertura(cuestionarioId);
      setMensaje(resultado.mensaje);
      setReaperturaAccion(null);
      cargarReaperturas();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible resolver la reapertura.'));
    } finally {
      setProcesando(false);
    }
  };

  if (cargando && !solicitudes.length && !resumen) {
    return <PageLoader label="Cargando solicitudes de acceso institucional…" />;
  }

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Administración de accesos · SEV Veracruz</span>
          <h1>Solicitudes de acceso y reaperturas</h1>
          <p>
            Revise las solicitudes de responsables institucionales, valide el documento adjunto y
            apruebe el acceso. La aprobación genera una contraseña temporal y la envía por correo.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant="dorado" dot>
            Validación documental
          </Badge>
          <span>Filtre por institución, IES o estado</span>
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

      <div className="kpi-grid kpi-grid--four">
        <KpiCard label="Solicitudes totales" value={resumen?.total ?? 0} icon="mail" tone="guinda" meta="Registro" />
        <KpiCard label="Pendientes" value={resumen?.pendientes ?? 0} icon="alert" tone="dorado" meta="Por revisar" />
        <KpiCard label="Aprobadas" value={resumen?.aprobadas ?? 0} icon="check" tone="verde" meta="Con acceso" />
        <KpiCard label="Rechazadas" value={resumen?.rechazadas ?? 0} icon="close" tone="azul" meta="Notificadas" />
      </div>

      <div className="tab-switcher" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'solicitudes'}
          className={`tab-switcher__btn ${vista === 'solicitudes' ? 'tab-switcher__btn--active' : ''}`}
          onClick={() => setVista('solicitudes')}
        >
          <Icon name="mail" size={17} />
          Solicitudes de acceso
          {resumen?.pendientes > 0 && <span className="tab-switcher__count">{resumen.pendientes}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'reaperturas'}
          className={`tab-switcher__btn ${vista === 'reaperturas' ? 'tab-switcher__btn--active' : ''}`}
          onClick={() => setVista('reaperturas')}
        >
          <Icon name="refresh" size={17} />
          Reaperturas de cuestionario
          {reaperturas.length > 0 && <span className="tab-switcher__count">{reaperturas.length}</span>}
        </button>
      </div>

      {vista === 'solicitudes' ? (
        <Card
          title="Bandeja de solicitudes"
          subtitle="Las solicitudes pendientes se muestran primero. El filtro se aplica en el servidor."
          icon="filter"
          actions={
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => cargarSolicitudes(filtros)}>
              <Icon name="refresh" size={16} />
              Actualizar
            </button>
          }
        >
          <div className="filters filters--compact">
            <div className="field">
              <label htmlFor="filtro-estado">Estado</label>
              <select id="filtro-estado" value={filtros.estado} onChange={(e) => aplicar('estado', e.target.value)}>
                <option value="">Todos los estados</option>
                <option value="PENDIENTE">Pendientes</option>
                <option value="APROBADA">Aprobadas</option>
                <option value="RECHAZADA">Rechazadas</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="filtro-ies">Universidad / IES</label>
              <select
                id="filtro-ies"
                value={filtros.subsistema_id}
                onChange={(e) => aplicar('subsistema_id', e.target.value)}
              >
                <option value="">Todas las IES</option>
                {catalogos.subsistemas.map((subsistema) => (
                  <option key={subsistema.id} value={subsistema.id}>
                    {subsistema.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filtro-institucion">Institución / Facultad</label>
              <select
                id="filtro-institucion"
                value={filtros.institucion_id}
                onChange={(e) => aplicar('institucion_id', e.target.value)}
              >
                <option value="">Todas las instituciones</option>
                {institucionesFiltradas.map((institucion) => (
                  <option key={institucion.id} value={institucion.id}>
                    {institucion.nombre} — {institucion.municipio}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filtro-busqueda">Búsqueda</label>
              <div className="search-box">
                <Icon name="search" size={16} />
                <input
                  id="filtro-busqueda"
                  type="search"
                  placeholder="Nombre, correo, folio o institución"
                  value={filtros.busqueda}
                  onChange={(e) => setFiltros((actual) => ({ ...actual, busqueda: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') cargarSolicitudes(filtros);
                  }}
                />
              </div>
            </div>
          </div>
          <div className="table-toolbar">
            <span className="table-toolbar__note">
              {solicitudes.length} solicitud(es) en la bandeja
            </span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={limpiar}>
              Limpiar filtros
            </button>
          </div>

          {solicitudes.length === 0 ? (
            <EmptyState icon="mail" title="Sin solicitudes en este criterio">
              Ajuste los filtros o espere nuevas solicitudes de responsables institucionales.
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Folio / Fecha</th>
                    <th>Responsable</th>
                    <th>Institución</th>
                    <th>IES</th>
                    <th>Estado</th>
                    <th className="table__actions">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {solicitudes.map((solicitud) => {
                    const estado = ESTADOS_SOLICITUD[solicitud.estado];
                    return (
                      <tr key={solicitud.id}>
                        <td>
                          <strong>{solicitud.folio}</strong>
                          <small className="table__sub">{formatearFecha(solicitud.creado_en)}</small>
                        </td>
                        <td>
                          <strong>
                            {solicitud.titulo} {solicitud.nombre_completo}
                          </strong>
                          <small className="table__sub">{solicitud.email}</small>
                          <small className="table__sub">{solicitud.cargo}</small>
                        </td>
                        <td>
                          <span>{solicitud.institucion_nombre}</span>
                          <small className="table__sub">
                            {solicitud.municipio} · CCT {solicitud.clave_cct}
                          </small>
                        </td>
                        <td>
                          <span>{solicitud.subsistema_nombre}</span>
                          <small className="table__sub">{solicitud.control_detalle}</small>
                        </td>
                        <td>
                          <Badge variant={estado?.variante || 'neutral'} dot>
                            {estado?.etiqueta || solicitud.estado}
                          </Badge>
                        </td>
                        <td className="table__actions">
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              onClick={() => abrirDetalle(solicitud)}
                            >
                              <Icon name="search" size={15} />
                              Ver
                            </button>
                            {solicitud.estado === 'PENDIENTE' && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn--primary btn--sm"
                                  onClick={() => {
                                    setAprobar(solicitud);
                                    setErrorAccion('');
                                  }}
                                >
                                  <Icon name="check" size={15} />
                                  Aprobar
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--danger-ghost btn--sm"
                                  onClick={() => {
                                    setRechazar(solicitud);
                                    setMotivo('');
                                    setErrorAccion('');
                                  }}
                                >
                                  <Icon name="close" size={15} />
                                  Rechazar
                                </button>
                              </>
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
        </Card>
      ) : (
        <Card
          title="Reaperturas solicitadas"
          subtitle="Autorice la edición de cuestionarios cerrados cuando exista una causa justificada."
          icon="refresh"
          actions={
            <button type="button" className="btn btn--ghost btn--sm" onClick={cargarReaperturas}>
              <Icon name="refresh" size={16} />
              Actualizar
            </button>
          }
        >
          {reaperturas.length === 0 ? (
            <EmptyState icon="check" title="Sin reaperturas pendientes">
              No hay solicitudes de reapertura en espera de autorización.
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Institución</th>
                    <th>Periodo</th>
                    <th>Motivo</th>
                    <th>Solicitada</th>
                    <th className="table__actions">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reaperturas.map((item) => (
                    <tr key={item.cuestionario_id}>
                      <td>
                        <strong>{item.institucion_nombre}</strong>
                        <small className="table__sub">{item.subsistema_nombre}</small>
                        <small className="table__sub">{item.usuario_email}</small>
                      </td>
                      <td>
                        <Badge variant="neutral">{item.periodo_nombre}</Badge>
                        <small className="table__sub">Cierres previos: {item.veces_reaperturado}</small>
                      </td>
                      <td>
                        <span className="cell-clamp">{item.motivo_reapertura}</span>
                      </td>
                      <td>{formatearFecha(item.reapertura_solicitada_en)}</td>
                      <td className="table__actions">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => setReaperturaAccion({ ...item, autorizar: true })}
                          >
                            <Icon name="check" size={15} />
                            Autorizar
                          </button>
                          <button
                            type="button"
                            className="btn btn--danger-ghost btn--sm"
                            onClick={() => setReaperturaAccion({ ...item, autorizar: false })}
                          >
                            <Icon name="close" size={15} />
                            Rechazar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Detalle de la solicitud */}
      <Modal
        open={Boolean(detalle)}
        onClose={() => {
          if (!procesando) setDetalle(null);
        }}
        title={detalle ? `Solicitud ${detalle.folio}` : 'Solicitud'}
        subtitle={detalle?.institucion_nombre}
        size="lg"
        footer={
          detalle?.estado === 'PENDIENTE' ? (
            <>
              <button type="button" className="btn btn--secondary" onClick={() => setDetalle(null)}>
                Cerrar
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  setRechazar(detalle);
                  setMotivo('');
                }}
              >
                Rechazar
              </button>
              <button type="button" className="btn btn--primary" onClick={() => setAprobar(detalle)}>
                Aprobar acceso
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--secondary" onClick={() => setDetalle(null)}>
              Cerrar
            </button>
          )
        }
      >
        {cargandoDetalle ? (
          <PageLoader label="Consultando el detalle de la solicitud…" />
        ) : detalle ? (
          <>
            <div className="detail-grid">
              <div>
                <span className="detail-label">Responsable</span>
                <strong>
                  {detalle.titulo} {detalle.nombre_completo}
                </strong>
                <span>{detalle.cargo}</span>
              </div>
              <div>
                <span className="detail-label">Número de empleado / matrícula</span>
                <strong>{detalle.numero_empleado}</strong>
              </div>
              <div>
                <span className="detail-label">Correo</span>
                <strong>{detalle.email}</strong>
              </div>
              <div>
                <span className="detail-label">Teléfono</span>
                <strong>{detalle.telefono}</strong>
              </div>
              <div>
                <span className="detail-label">Institución</span>
                <strong>{detalle.institucion_nombre}</strong>
                <span>
                  {detalle.municipio} · CCT {detalle.clave_cct}
                </span>
              </div>
              <div>
                <span className="detail-label">Universidad / IES</span>
                <strong>{detalle.subsistema_nombre}</strong>
                <span>{detalle.control_detalle}</span>
              </div>
              <div>
                <span className="detail-label">Estado de la solicitud</span>
                <Badge variant={ESTADOS_SOLICITUD[detalle.estado]?.variante || 'neutral'} dot>
                  {ESTADOS_SOLICITUD[detalle.estado]?.etiqueta || detalle.estado}
                </Badge>
              </div>
              <div>
                <span className="detail-label">Registrada</span>
                <strong>{formatearFecha(detalle.creado_en)}</strong>
              </div>
            </div>

            {detalle.motivo_rechazo && (
              <Alert type="error" title="Motivo de rechazo">
                {detalle.motivo_rechazo}
              </Alert>
            )}

            <div className="documento-box">
              <div>
                <span className="detail-label">Documento de validación</span>
                <strong>{detalle.documento_nombre || detalle.documento_archivo}</strong>
                <small>{detalle.documento_mime || 'archivo adjunto'}</small>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => previsualizarDocumento(detalle)}
              >
                <Icon name="external" size={16} />
                Previsualizar documento
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      {/* Confirmar aprobación */}
      <Modal
        open={Boolean(aprobar)}
        onClose={() => {
          if (!procesando) setAprobar(null);
        }}
        title="Aprobar acceso institucional"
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
              {procesando ? 'Aprobando…' : 'Aprobar y enviar credenciales'}
            </button>
          </>
        }
      >
        <p>
          Se creará la cuenta de <strong>{aprobar?.nombre_completo}</strong> para{' '}
          <strong>{aprobar?.institucion_nombre}</strong> con el rol de responsable institucional.
        </p>
        <p className="modal__hint">
          El sistema generará una contraseña temporal y la enviará a <strong>{aprobar?.email}</strong>.
          Por seguridad, el responsable deberá cambiarla en su primer acceso.
        </p>
      </Modal>

      {/* Rechazar solicitud */}
      <Modal
        open={Boolean(rechazar)}
        onClose={() => {
          if (!procesando) setRechazar(null);
        }}
        title="Rechazar solicitud"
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
          <label htmlFor="motivo-rechazo">Motivo del rechazo</label>
          <textarea
            id="motivo-rechazo"
            rows={4}
            minLength={10}
            maxLength={500}
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
            placeholder="Explique al responsable qué documento o dato debe corregir."
          />
          <span className="field__hint">
            El motivo se enviará por correo al responsable. Mínimo 10 caracteres.
          </span>
        </div>
      </Modal>

      {/* Confirmar reapertura */}
      <Modal
        open={Boolean(reaperturaAccion)}
        onClose={() => {
          if (!procesando) setReaperturaAccion(null);
        }}
        title={reaperturaAccion?.autorizar ? 'Autorizar reapertura' : 'Rechazar reapertura'}
        subtitle={reaperturaAccion?.institucion_nombre}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setReaperturaAccion(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={`btn ${reaperturaAccion?.autorizar ? 'btn--primary' : 'btn--danger'}`}
              onClick={() =>
                resolverReapertura(reaperturaAccion.cuestionario_id, reaperturaAccion.autorizar)
              }
              disabled={procesando}
            >
              {procesando
                ? 'Procesando…'
                : reaperturaAccion?.autorizar
                  ? 'Autorizar reapertura'
                  : 'Rechazar reapertura'}
            </button>
          </>
        }
      >
        <p>
          {reaperturaAccion?.autorizar
            ? 'El cuestionario volverá al estado reabierto y el responsable podrá corregir sus respuestas. Al cerrarlo de nuevo quedará inmutable.'
            : 'El cuestionario permanecerá cerrado y el responsable será notificado de que su solicitud no procedió.'}
        </p>
        <p className="modal__hint">Periodo: {reaperturaAccion?.periodo_nombre}</p>
        {reaperturaAccion?.motivo_reapertura && (
          <p className="modal__hint">Motivo: {reaperturaAccion.motivo_reapertura}</p>
        )}
      </Modal>

      {esPrincipal && vista === 'solicitudes' && (
        <p className="table-note">
          Como administrador principal también puede gestionar periodos, instrumento, usuarios y
          bitácora desde el menú superior.
        </p>
      )}
    </div>
  );
};

export default SolicitudesPage;
