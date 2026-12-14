/** Bitácora de auditoría. */
import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Card, EmptyState, KpiCard, PageLoader } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { adminService } from '../../services/adminService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearEntero, formatearFecha } from '../../utils/format';

const ETIQUETAS_ACCION = {
  LOGIN_EXITOSO: { etiqueta: 'Inicio de sesión', variante: 'excelente' },
  LOGIN_FALLIDO: { etiqueta: 'Intento fallido', variante: 'critico' },
  LOGIN_RECHAZADO: { etiqueta: 'Acceso rechazado', variante: 'critico' },
  PASSWORD_CAMBIADO: { etiqueta: 'Contraseña cambiada', variante: 'dorado' },
  SOLICITUD_REGISTRADA: { etiqueta: 'Solicitud registrada', variante: 'proceso' },
  SOLICITUD_APROBADA: { etiqueta: 'Solicitud aprobada', variante: 'excelente' },
  SOLICITUD_RECHAZADA: { etiqueta: 'Solicitud rechazada', variante: 'critico' },
  USUARIO_CREADO: { etiqueta: 'Usuario creado', variante: 'dorado' },
  USUARIO_ACTIVADO: { etiqueta: 'Usuario activado', variante: 'excelente' },
  USUARIO_DESACTIVADO: { etiqueta: 'Usuario desactivado', variante: 'critico' },
  PASSWORD_RESTABLECIDO: { etiqueta: 'Contraseña restablecida', variante: 'dorado' },
  PERIODO_CREADO: { etiqueta: 'Periodo creado', variante: 'neutral' },
  PERIODO_ABIERTO: { etiqueta: 'Periodo abierto', variante: 'excelente' },
  PERIODO_ESTADO: { etiqueta: 'Cambio de periodo', variante: 'proceso' },
  AVISO_PUBLICADO: { etiqueta: 'Aviso publicado', variante: 'dorado' },
  PREGUNTA_CREADA: { etiqueta: 'Reactivo creado', variante: 'neutral' },
  PREGUNTA_ACTUALIZADA: { etiqueta: 'Reactivo actualizado', variante: 'proceso' },
  RUBRO_ACTUALIZADO: { etiqueta: 'Rubro actualizado', variante: 'proceso' },
  CUESTIONARIO_INICIADO: { etiqueta: 'Cuestionario iniciado', variante: 'proceso' },
  AVISO_ACEPTADO: { etiqueta: 'Aviso aceptado', variante: 'neutral' },
  CUESTIONARIO_CERRADO: { etiqueta: 'Cuestionario cerrado', variante: 'excelente' },
  REAPERTURA_SOLICITADA: { etiqueta: 'Reapertura solicitada', variante: 'dorado' },
  REAPERTURA_AUTORIZADA: { etiqueta: 'Reapertura autorizada', variante: 'excelente' },
  REAPERTURA_RECHAZADA: { etiqueta: 'Reapertura rechazada', variante: 'critico' },
  EVALUACION_EXTERNA_GUARDADA: { etiqueta: 'Evaluación externa', variante: 'neutral' }
};

const detalleLegible = (detalle) => {
  if (!detalle) return '—';
  try {
    const objeto = JSON.parse(detalle);
    return Object.entries(objeto)
      .map(([clave, valor]) => `${clave.replaceAll('_', ' ')}: ${valor}`)
      .join(' · ');
  } catch {
    return detalle;
  }
};

export const BitacoraPage = () => {
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [accion, setAccion] = useState('');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      setEventos(await adminService.bitacora());
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible obtener la bitácora de auditoría.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const acciones = useMemo(
    () => [...new Set(eventos.map((evento) => evento.accion))].sort(),
    [eventos]
  );

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return eventos.filter((evento) => {
      const coincideAccion = !accion || evento.accion === accion;
      const coincideTexto =
        !texto ||
        evento.accion.toLowerCase().includes(texto) ||
        (evento.usuario_nombre || '').toLowerCase().includes(texto) ||
        (evento.entidad || '').toLowerCase().includes(texto) ||
        (evento.ip_origen || '').toLowerCase().includes(texto) ||
        detalleLegible(evento.detalle).toLowerCase().includes(texto);
      return coincideAccion && coincideTexto;
    });
  }, [eventos, busqueda, accion]);

  if (cargando) return <PageLoader label="Cargando bitácora de auditoría…" />;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Auditoría y transparencia · SEV</span>
          <h1>Bitácora de actividad</h1>
          <p>
            Registro cronológico de las acciones realizadas en el sistema: solicitudes, accesos,
            periodos, instrumento, captura y reaperturas. Los eventos son inmutables.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant="guinda" dot>
            {formatearEntero(eventos.length)} eventos
          </Badge>
          <span>Trazabilidad completa</span>
        </div>
      </div>

      {error && (
        <Alert type="error" title="Error al cargar la bitácora" onClose={() => setError('')}>
          {error}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={cargar}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      )}

      <div className="kpi-grid kpi-grid--four">
        <KpiCard label="Eventos registrados" value={formatearEntero(eventos.length)} icon="document" tone="guinda" meta="Auditoría" />
        <KpiCard label="Acciones distintas" value={acciones.length} icon="chart" tone="dorado" meta="Catálogo" />
        <KpiCard
          label="Solicitudes"
          value={eventos.filter((evento) => evento.accion.startsWith('SOLICITUD')).length}
          icon="mail"
          tone="azul"
          meta="Accesos"
        />
        <KpiCard
          label="Reaperturas"
          value={eventos.filter((evento) => evento.accion.startsWith('REAPERTURA')).length}
          icon="refresh"
          tone="verde"
          meta="Cuestionarios"
        />
      </div>

      <Card
        title="Registro de eventos"
        subtitle="Los eventos más recientes aparecen primero."
        icon="document"
        actions={
          <button type="button" className="btn btn--ghost btn--sm" onClick={cargar}>
            <Icon name="refresh" size={16} />
            Actualizar
          </button>
        }
      >
        <div className="table-toolbar">
          <div className="search-box">
            <Icon name="search" size={17} />
            <input
              type="search"
              placeholder="Buscar por acción, usuario, entidad o detalle…"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar en la bitácora"
            />
          </div>
          <div className="field field--inline">
            <label htmlFor="filtro-accion">Acción</label>
            <select id="filtro-accion" value={accion} onChange={(evento) => setAccion(evento.target.value)}>
              <option value="">Todas las acciones</option>
              {acciones.map((valor) => (
                <option key={valor} value={valor}>
                  {ETIQUETAS_ACCION[valor]?.etiqueta || valor}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtrados.length === 0 ? (
          <EmptyState icon="document" title="Sin eventos que coincidan">
            Ajuste la búsqueda o el filtro de acción.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Acción</th>
                  <th>Usuario</th>
                  <th>Origen</th>
                  <th>Entidad</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((evento) => {
                  const etiqueta = ETIQUETAS_ACCION[evento.accion] || {
                    etiqueta: evento.accion,
                    variante: 'neutral'
                  };
                  return (
                    <tr key={evento.id}>
                      <td>
                        <strong>{formatearFecha(evento.creado_en)}</strong>
                        <small className="table__sub">Evento #{evento.id}</small>
                      </td>
                      <td>
                        <Badge variant={etiqueta.variante} dot>
                          {etiqueta.etiqueta}
                        </Badge>
                      </td>
                      <td>{evento.usuario_nombre || 'Sistema'}</td>
                      <td>
                        <span>{evento.ip_origen || '—'}</span>
                        {evento.user_agent && (
                          <small className="table__sub" title={evento.user_agent}>
                            {evento.user_agent.slice(0, 32)}
                            {evento.user_agent.length > 32 ? '…' : ''}
                          </small>
                        )}
                      </td>
                      <td>
                        <span>{evento.entidad || '—'}</span>
                        {evento.entidad_id && (
                          <small className="table__sub">ID {evento.entidad_id}</small>
                        )}
                      </td>
                      <td>
                        <span className="cell-clamp">{detalleLegible(evento.detalle)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="table-note">
          Se muestran {filtrados.length} de {eventos.length} eventos. La bitácora se genera
          automáticamente y no permite edición ni eliminación.
        </p>
      </Card>
    </div>
  );
};

export default BitacoraPage;
