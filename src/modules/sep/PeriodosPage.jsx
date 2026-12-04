/** Gestión de periodos. */
import { useEffect, useState } from 'react';
import { Alert, Badge, Card, EmptyState, KpiCard, PageLoader } from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { periodosService } from '../../services/periodosService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha } from '../../utils/format';
import { ESTADOS_PERIODO } from '../../utils/constantes';

const FORM_INICIAL = { anio: new Date().getFullYear(), numero: 1, nombre: '' };

export const PeriodosPage = () => {
  const [periodos, setPeriodos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [crearOpen, setCrearOpen] = useState(false);
  const [form, setForm] = useState(FORM_INICIAL);
  const [accion, setAccion] = useState(null);
  const [procesando, setProcesando] = useState(false);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      setPeriodos(await periodosService.listar());
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible obtener los periodos de evaluación.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!mensaje) return undefined;
    const temporizador = setTimeout(() => setMensaje(''), 6000);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const crear = async (evento) => {
    evento.preventDefault();
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado = await periodosService.crear({
        anio: Number(form.anio),
        numero: Number(form.numero),
        nombre: form.nombre.trim() || undefined
      });
      setMensaje(resultado.mensaje);
      setCrearOpen(false);
      setForm(FORM_INICIAL);
      cargar();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible crear el periodo.'));
    } finally {
      setProcesando(false);
    }
  };

  const confirmarAccion = async () => {
    if (!accion) return;
    setProcesando(true);
    setErrorAccion('');
    try {
      const resultado =
        accion.tipo === 'abrir'
          ? await periodosService.abrir(accion.periodo.id)
          : await periodosService.cerrar(accion.periodo.id);
      setMensaje(resultado.mensaje);
      setAccion(null);
      cargar();
    } catch (err) {
      setErrorAccion(mensajeDeError(err, 'No fue posible actualizar el periodo.'));
    } finally {
      setProcesando(false);
    }
  };

  if (cargando) return <PageLoader label="Cargando periodos de evaluación…" />;

  const abierto = periodos.find((periodo) => periodo.estado === 'ABIERTO');
  const totalCuestionarios = periodos.reduce((suma, periodo) => suma + Number(periodo.cuestionarios || 0), 0);

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Gobierno del instrumento · SEV</span>
          <h1>Periodos de evaluación</h1>
          <p>
            Cree ciclos de evaluación y ábralos cuando corresponda. Solo puede existir un periodo
            abierto a la vez: al abrir uno nuevo, el anterior se cierra automáticamente.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant={abierto ? 'excelente' : 'neutral'} dot>
            {abierto ? `Periodo abierto: ${abierto.nombre}` : 'Sin periodo abierto'}
          </Badge>
          <span>Control de ciclos</span>
        </div>
      </div>

      {mensaje && (
        <Alert type="success" onClose={() => setMensaje('')}>
          {mensaje}
        </Alert>
      )}
      {error && (
        <Alert type="error" title="Error al cargar periodos" onClose={() => setError('')}>
          {error}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={cargar}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      )}
      {errorAccion && (
        <Alert type="error" title="No fue posible completar la acción" onClose={() => setErrorAccion('')}>
          {errorAccion}
        </Alert>
      )}

      <div className="kpi-grid kpi-grid--four">
        <KpiCard label="Periodos registrados" value={periodos.length} icon="refresh" tone="guinda" meta="Histórico" />
        <KpiCard label="Periodo abierto" value={abierto?.nombre || '—'} icon="check" tone="verde" meta="Captura activa" />
        <KpiCard
          label="Cuestionarios"
          value={totalCuestionarios}
          icon="clipboard"
          tone="dorado"
          meta="Todos los ciclos"
        />
        <KpiCard
          label="Cerrados"
          value={periodos.reduce((suma, periodo) => suma + Number(periodo.cerrados || 0), 0)}
          icon="lock"
          tone="azul"
          meta="Inmutables"
        />
      </div>

      <Card
        title="Ciclos de evaluación"
        subtitle="El estado abierto habilita la captura institucional; el cerrado protege los cuestionarios."
        icon="refresh"
        actions={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cargar}>
              <Icon name="refresh" size={16} />
              Actualizar
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setCrearOpen(true)}>
              <Icon name="clipboard" size={16} />
              Nuevo periodo
            </button>
          </>
        }
      >
        {periodos.length === 0 ? (
          <EmptyState icon="refresh" title="Aún no hay periodos">
            Cree el primer periodo de evaluación para habilitar la captura.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Periodo</th>
                  <th>Año</th>
                  <th>Estado</th>
                  <th>Apertura</th>
                  <th>Cierre</th>
                  <th>Cuestionarios</th>
                  <th className="table__actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {periodos.map((periodo) => {
                  const estado = ESTADOS_PERIODO[periodo.estado];
                  return (
                    <tr key={periodo.id}>
                      <td>
                        <strong>{periodo.nombre}</strong>
                        <small className="table__sub">N.º {periodo.numero} del año</small>
                      </td>
                      <td>{periodo.anio}</td>
                      <td>
                        <Badge variant={estado?.variante || 'neutral'} dot>
                          {estado?.etiqueta || periodo.estado}
                        </Badge>
                      </td>
                      <td>{formatearFecha(periodo.fecha_apertura)}</td>
                      <td>{formatearFecha(periodo.fecha_cierre)}</td>
                      <td>
                        <strong>{periodo.cerrados}</strong> cerrados
                        <small className="table__sub">{periodo.cuestionarios} iniciados</small>
                      </td>
                      <td className="table__actions">
                        <div className="row-actions">
                          {periodo.estado !== 'ABIERTO' && (
                            <button
                              type="button"
                              className="btn btn--primary btn--sm"
                              onClick={() => setAccion({ tipo: 'abrir', periodo })}
                              disabled={periodo.estado === 'ABIERTO'}
                            >
                              <Icon name="check" size={15} />
                              Abrir
                            </button>
                          )}
                          {periodo.estado === 'ABIERTO' && (
                            <button
                              type="button"
                              className="btn btn--danger-ghost btn--sm"
                              onClick={() => setAccion({ tipo: 'cerrar', periodo })}
                            >
                              <Icon name="lock" size={15} />
                              Cerrar
                            </button>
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
          Abrir un periodo cierra el que estuviera activo. Los cuestionarios cerrados solo pueden
          modificarse mediante una reapertura autorizada por la SEV.
        </p>
      </Card>

      <Modal
        open={crearOpen}
        onClose={() => {
          if (!procesando) setCrearOpen(false);
        }}
        title="Nuevo periodo de evaluación"
        subtitle="Se creará en estado planeado; después podrá abrirlo."
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setCrearOpen(false)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button type="submit" form="form-periodo" className="btn btn--primary" disabled={procesando}>
              {procesando ? 'Creando…' : 'Crear periodo'}
            </button>
          </>
        }
      >
        <form id="form-periodo" className="form" onSubmit={crear}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="anio">Año</label>
              <input
                id="anio"
                type="number"
                min="2000"
                max="2100"
                required
                value={form.anio}
                onChange={(e) => setForm((actual) => ({ ...actual, anio: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="numero">Número de periodo</label>
              <select
                id="numero"
                value={form.numero}
                onChange={(e) => setForm((actual) => ({ ...actual, numero: e.target.value }))}
              >
                <option value={1}>1 (enero – junio)</option>
                <option value={2}>2 (agosto – diciembre)</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="nombre">Nombre visible (opcional)</label>
            <input
              id="nombre"
              type="text"
              maxLength={20}
              placeholder={`${form.anio}-${form.numero}`}
              value={form.nombre}
              onChange={(e) => setForm((actual) => ({ ...actual, nombre: e.target.value }))}
            />
            <span className="field__hint">Si se deja vacío se usará el formato año-número.</span>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(accion)}
        onClose={() => {
          if (!procesando) setAccion(null);
        }}
        title={accion?.tipo === 'abrir' ? 'Abrir periodo de evaluación' : 'Cerrar periodo de evaluación'}
        subtitle={accion?.periodo?.nombre}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setAccion(null)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={`btn ${accion?.tipo === 'abrir' ? 'btn--primary' : 'btn--danger'}`}
              onClick={confirmarAccion}
              disabled={procesando}
            >
              {procesando
                ? 'Procesando…'
                : accion?.tipo === 'abrir'
                  ? 'Abrir periodo'
                  : 'Cerrar periodo'}
            </button>
          </>
        }
      >
        <p>
          {accion?.tipo === 'abrir'
            ? 'Las instituciones podrán crear o continuar sus cuestionarios. Si hay otro periodo abierto, se cerrará automáticamente.'
            : 'El periodo quedará cerrado. Los cuestionarios en captura deberán concluirse o requerirán reapertura.'}
        </p>
      </Modal>
    </div>
  );
};

export default PeriodosPage;
