/** Tablero general de la SEV. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Card, EmptyState, KpiCard, PageLoader, ProgressBar } from '../../components/ui/Ui';
import { WelcomeHero } from '../../components/layout/WelcomeHero';
import { Icon } from '../../components/ui/Icon';
import { BarrasModulos, DistribucionNiveles, RadarModulos } from '../../components/charts/ModuleCharts';
import { DetalleEntidadModal } from '../../components/DetalleEntidadModal';
import { catalogosService } from '../../services/catalogosService';
import { dashboardService } from '../../services/evaluacionService';
import { mensajeDeError } from '../../api/axiosClient';
import {
  clasePromedio,
  descargarBlob,
  formatearEntero,
  formatearPromedio
} from '../../utils/format';
import { calificarPromedio } from '../../models/evaluacionModel';

const FILTROS_INICIALES = {
  periodo_id: '',
  tipo_control: '',      // '' (todas), 'PUBLICA', 'PRIVADA'
  control_detalle: '',   // '', 'Pública Estatal', 'Pública Federal', 'Privada con RVOE Estatal (SEV)', 'Privada con RVOE Federal (SEP)'
  region: '',            // Región de Veracruz (Capital, Sotavento, Las Montañas, etc.)
  municipio: '',         // Municipio de Veracruz
  subsistema_id: '',
  institucion_id: ''
};

/** Visualizador de los reactivos complementarios de evaluación externa. */
const EvaluacionExternaPanel = ({
  evaluacionExterna,
  filtros = {},
  periodo,
  institucionActiva
}) => {
  const [vista, setVista] = useState('global');
  const [regionActiva, setRegionActiva] = useState('');

  const global = evaluacionExterna?.global || [];
  const regiones = evaluacionExterna?.porRegion || [];
  const instituciones = evaluacionExterna?.porInstitucion || [];

  // El backend ya aplica el alcance del tablero. Si el filtro global fija una
  // región, la vista por región se limita a ella y no se ofrece otro selector.
  const regionFijada = filtros.region || (regiones.length === 1 ? regiones[0].region : '');
  const regionSeleccionada = regionFijada || regionActiva || regiones[0]?.region || '';
  const region = regiones.find((fila) => fila.region === regionSeleccionada) || regiones[0];

  const preguntasBase = useMemo(() => {
    if (global.length) return global;
    const mapa = new Map();
    instituciones.forEach((institucion) => {
      institucion.respuestas.forEach((respuesta) => {
        if (!mapa.has(respuesta.numero)) {
          mapa.set(respuesta.numero, {
            numero: respuesta.numero,
            texto: respuesta.texto,
            tipo_respuesta: respuesta.tipo_respuesta
          });
        }
      });
    });
    return [...mapa.values()].sort((a, b) => a.numero - b.numero);
  }, [global, instituciones]);

  const preguntas =
    vista === 'region'
      ? region?.preguntas || []
      : vista === 'institucion'
        ? []
        : global.length
          ? global
          : preguntasBase;

  const VISTAS = [
    { valor: 'global', etiqueta: 'Global' },
    { valor: 'region', etiqueta: 'Por región' },
    { valor: 'institucion', etiqueta: 'Por institución' }
  ];

  return (
    <Card
      title="Historial de evaluación externa (datos complementarios)"
      subtitle="Participación en el SEAES, evaluaciones de otros organismos y comentarios. No forma parte del promedio de madurez."
      icon="external"
      actions={
        <div className="tab-switcher tab-switcher--sm" role="tablist">
          {VISTAS.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              role="tab"
              aria-selected={vista === opcion.valor}
              className={`tab-switcher__btn ${vista === opcion.valor ? 'tab-switcher__btn--active' : ''}`}
              onClick={() => setVista(opcion.valor)}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>
      }
    >
      <div className="externa-scope" aria-label="Alcance aplicado">
        <span className="externa-scope__label">
          <Icon name="filter" size={14} />
          Alcance
        </span>
        <span className="externa-scope__chip">{periodo?.nombre || 'Periodo vigente'}</span>
        <span className="externa-scope__chip">
          {filtros.region ? `Región ${filtros.region}` : 'Todas las regiones'}
        </span>
        {institucionActiva && <span className="externa-scope__chip">{institucionActiva}</span>}
        <span className="externa-scope__chip externa-scope__chip--soft">
          {formatearEntero(instituciones.length)} con datos
        </span>
      </div>

      {!global.length && !instituciones.length ? (
        <EmptyState icon="external" title="Sin información externa">
          Los cuestionarios cerrados aparecerán aquí cuando capturen el apartado complementario.
        </EmptyState>
      ) : vista === 'institucion' ? (
        <>
          {filtros.institucion_id && (
            <p className="externa-note">
              <Icon name="info" size={14} />
              La vista se limita a la institución seleccionada en los filtros del tablero.
            </p>
          )}
          <div className="externa-inst-grid">
            {instituciones.map((institucion) => (
              <article className="externa-inst-card" key={institucion.institucion_id}>
                <header className="externa-inst-card__head">
                  <div>
                    <strong>{institucion.institucion_nombre}</strong>
                    <span className="externa-inst-card__sub">
                      Región {institucion.region || 'sin región'}
                    </span>
                  </div>
                  <span className="externa-inst-card__count">
                    {institucion.respuestas.length}/{preguntasBase.length}
                  </span>
                </header>
                <dl className="externa-inst-card__qa">
                  {preguntasBase.map((pregunta) => {
                    const respuesta = institucion.respuestas.find(
                      (item) => item.numero === pregunta.numero
                    );
                    return (
                      <div key={`${institucion.institucion_id}-${pregunta.numero}`}>
                        <dt>
                          <span className="externa-viz__num">{pregunta.numero}</span>
                          <span>{pregunta.texto}</span>
                        </dt>
                        <dd className={respuesta?.valor ? '' : 'is-empty'}>
                          {respuesta?.valor || 'Sin respuesta'}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          {vista === 'region' && !regionFijada && regiones.length > 1 && (
            <div className="filters filters--compact">
              <div className="field">
                <label htmlFor="externa-region">Región dentro del alcance</label>
                <select
                  id="externa-region"
                  value={region?.region || ''}
                  onChange={(evento) => setRegionActiva(evento.target.value)}
                >
                  {regiones.map((fila) => (
                    <option key={fila.region} value={fila.region}>
                      {fila.region}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          {preguntas.length ? (
            <div className="externa-viz">
              {preguntas.map((pregunta) => {
                const maximo = Math.max(...pregunta.respuestas.map((item) => item.total), 1);
                return (
                  <section className="externa-viz__group" key={pregunta.pregunta_id}>
                    <h4>
                      <span className="externa-viz__num">{pregunta.numero}</span>
                      {pregunta.texto}
                    </h4>
                    {pregunta.tipo_respuesta === 'texto' ? (
                      <ul className="externa-viz__text">
                        {pregunta.respuestas.slice(0, 8).map((item, indice) => (
                          <li key={`${pregunta.pregunta_id}-${indice}`}>
                            <span>{item.valor}</span>
                            {item.total > 1 && <em>{item.total} instituciones</em>}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="externa-viz__bars">
                        {pregunta.respuestas.map((item) => (
                          <div className="externa-viz__row" key={`${pregunta.pregunta_id}-${item.valor}`}>
                            <span className="externa-viz__label">{item.valor}</span>
                            <span className="externa-viz__track">
                              <span style={{ width: `${(item.total / maximo) * 100}%` }} />
                            </span>
                            <strong>{item.total}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="external" title="Sin datos para esta región">
              Seleccione otra región o consulte la vista global.
            </EmptyState>
          )}
        </>
      )}
    </Card>
  );
};

export const DashboardSep = () => {
  const [catalogos, setCatalogos] = useState({
    subsistemas: [],
    instituciones: [],
    regiones: [],
    municipios: [],
    periodos: []
  });
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [entidadDetalle, setEntidadDetalle] = useState(null);
  const [busquedaTabla, setBusquedaTabla] = useState('');
  const solicitudRef = useRef(0);

  const cargarDashboard = async (filtrosSolicitados) => {
    const numeroSolicitud = ++solicitudRef.current;
    setCargando(true);
    setError('');
    try {
      const respuesta = await dashboardService.obtener(filtrosSolicitados);
      if (numeroSolicitud === solicitudRef.current) setDatos(respuesta);
    } catch (err) {
      if (numeroSolicitud === solicitudRef.current) {
        setError(mensajeDeError(err, 'No fue posible obtener los indicadores de la SEV.'));
      }
    } finally {
      if (numeroSolicitud === solicitudRef.current) setCargando(false);
    }
  };

  useEffect(() => {
    cargarDashboard(FILTROS_INICIALES);
    catalogosService
      .obtener()
      .then((data) => {
        setCatalogos(data);
      })
      .catch((err) => setError(mensajeDeError(err, 'No fue posible cargar los catálogos institucionales.')));
  }, []);

  // Opciones filtradas dinámicamente según la selección previa
  const opciones = useMemo(() => {
    const subsistemas = (catalogos.subsistemas || []).filter((subsistema) => {
      const coincideControl = !filtros.tipo_control || subsistema.tipo_control === filtros.tipo_control;
      const coincideDetalle = !filtros.control_detalle || subsistema.control_detalle === filtros.control_detalle;
      const coincideRegion = !filtros.region || subsistema.region === filtros.region;
      return coincideControl && coincideDetalle && coincideRegion;
    });

    const instituciones = (catalogos.instituciones || []).filter((institucion) => {
      const coincideControl = !filtros.tipo_control || institucion.tipo_control === filtros.tipo_control;
      const coincideDetalle = !filtros.control_detalle || institucion.control_detalle === filtros.control_detalle;
      const coincideRegion = !filtros.region || institucion.region === filtros.region;
      const coincideSubsistema = !filtros.subsistema_id || String(institucion.subsistema_id) === String(filtros.subsistema_id);
      const coincideMunicipio = !filtros.municipio || institucion.municipio === filtros.municipio;
      return coincideControl && coincideDetalle && coincideRegion && coincideSubsistema && coincideMunicipio;
    });

    const regiones = [
      ...new Set(
        (catalogos.subsistemas || [])
          .filter((s) => (!filtros.tipo_control || s.tipo_control === filtros.tipo_control) &&
                         (!filtros.control_detalle || s.control_detalle === filtros.control_detalle))
          .map((s) => s.region)
          .filter(Boolean)
      )
    ].sort((a, b) => a.localeCompare(b, 'es'));

    const municipios = [
      ...new Set(
        (catalogos.instituciones || [])
          .filter((i) => (!filtros.tipo_control || i.tipo_control === filtros.tipo_control) &&
                         (!filtros.control_detalle || i.control_detalle === filtros.control_detalle) &&
                         (!filtros.region || i.region === filtros.region))
          .map((i) => i.municipio)
          .filter(Boolean)
      )
    ].sort((a, b) => a.localeCompare(b, 'es'));

    return { subsistemas, instituciones, regiones, municipios };
  }, [catalogos, filtros.tipo_control, filtros.control_detalle, filtros.region, filtros.subsistema_id, filtros.municipio]);

  const aplicarFiltro = (campo, valor) => {
    const siguientes = { ...filtros, [campo]: valor };

    if (campo === 'tipo_control') {
      siguientes.control_detalle = '';
      siguientes.subsistema_id = '';
      siguientes.institucion_id = '';
    }
    if (campo === 'control_detalle') {
      siguientes.subsistema_id = '';
      siguientes.institucion_id = '';
    }
    if (campo === 'region') {
      siguientes.municipio = '';
      siguientes.subsistema_id = '';
      siguientes.institucion_id = '';
    }
    if (campo === 'subsistema_id') {
      siguientes.institucion_id = '';
    }
    if (campo === 'municipio') {
      siguientes.institucion_id = '';
    }

    setFiltros(siguientes);
    cargarDashboard(siguientes);
  };

  const seleccionarTipoGeneral = (tipo) => {
    const siguientes = {
      ...filtros,
      tipo_control: tipo,
      control_detalle: '',
      subsistema_id: '',
      institucion_id: ''
    };
    setFiltros(siguientes);
    cargarDashboard(siguientes);
  };

  const seleccionarSubtipo = (detalle) => {
    const siguientes = {
      ...filtros,
      control_detalle: detalle,
      subsistema_id: '',
      institucion_id: ''
    };
    setFiltros(siguientes);
    cargarDashboard(siguientes);
  };

  const limpiarFiltros = () => {
    setFiltros(FILTROS_INICIALES);
    setBusquedaTabla('');
    cargarDashboard(FILTROS_INICIALES);
  };

  const filtrosActivos = Object.entries(filtros).filter(([, valor]) => valor !== '').length;

  // Filtrado reactivo en tiempo real para búsqueda de texto
  const entidadesFiltradas = useMemo(() => {
    const lista = datos?.desgloseEntidades || [];
    const q = busquedaTabla.trim().toLowerCase();
    if (!q) return lista;
    return lista.filter((entidad) =>
      entidad.universidad.toLowerCase().includes(q) ||
      entidad.facultad_institucion.toLowerCase().includes(q) ||
      (entidad.municipio && entidad.municipio.toLowerCase().includes(q)) ||
      (entidad.region && entidad.region.toLowerCase().includes(q)) ||
      (entidad.control_detalle && entidad.control_detalle.toLowerCase().includes(q)) ||
      (entidad.clave_cct && entidad.clave_cct.toLowerCase().includes(q))
    );
  }, [datos?.desgloseEntidades, busquedaTabla]);

  // Nombre de la institución fijada en los filtros (para el panel externo).
  const institucionActiva = useMemo(
    () =>
      (catalogos.instituciones || []).find(
        (institucion) => String(institucion.id) === String(filtros.institucion_id)
      ),
    [catalogos.instituciones, filtros.institucion_id]
  );

  const [exportando, setExportando] = useState(false);

  const exportar = async () => {
    setExportando(true);
    try {
      const blob = await dashboardService.exportarXlsx(filtros);
      const nombre = `indicadores-sev-${datos?.periodo?.nombre || 'periodo'}-${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`;
      descargarBlob(nombre, blob);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible generar el archivo XLSX.'));
    } finally {
      setExportando(false);
    }
  };

  if (!datos && cargando) return <PageLoader label="Calculando indicadores institucionales de Veracruz…" />;

  const resumen = datos?.resumen;
  const calificacion = calificarPromedio(resumen?.promedio_global);

  return (
    <div className="container page">
      <WelcomeHero
        eyebrow="Secretaría de Educación de Veracruz · SEV"
        title="Indicadores de evaluación institucional"
        description="Supervise el desempeño de las instituciones de educación superior del Estado de Veracruz por tipo de control (público o privado con RVOE), región y municipio."
        sealValue="SEV"
        sealLabel="Panel estatal de indicadores"
      />

      {/* Tarjeta de Filtros de la SEV con agrupación de Públicas y Privadas RVOE */}
      <Card
        title="Filtros para la SEV (Estado de Veracruz)"
        subtitle="Consulte y refine por tipo de control institucional, regiones del estado y búsqueda rápida."
        icon="filter"
        className="filters-card"
        actions={
          filtrosActivos > 0 && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={limpiarFiltros}>
              <Icon name="refresh" size={16} />
              Limpiar filtros ({filtrosActivos})
            </button>
          )
        }
      >
        <div className="filters filters--compact period-filter">
          <div className="field">
            <label htmlFor="filtro-periodo">Periodo de evaluación</label>
            <select
              id="filtro-periodo"
              value={filtros.periodo_id || datos?.periodo?.id || ''}
              onChange={(evento) => aplicarFiltro('periodo_id', evento.target.value)}
            >
              {(datos?.periodos || catalogos.periodos || []).map((periodo) => (
                <option key={periodo.id} value={periodo.id}>
                  {periodo.nombre} — {periodo.estado}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selector de Clasificación: 1. Públicas (Federales/Estatales) vs 2. Privadas con RVOE (SEV/SEP) */}
        <div className="sev-control-filter">
          <div className="sev-control-filter__label">
            <Icon name="shield" size={16} />
            <span>Clasificación institucional:</span>
          </div>
          <div className="sev-control-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={filtros.tipo_control === ''}
              className={`sev-control-tab ${filtros.tipo_control === '' ? 'sev-control-tab--active' : ''}`}
              onClick={() => seleccionarTipoGeneral('')}
            >
              <strong>Todas las instituciones</strong>
              <small>Veracruz (Públicas y Privadas)</small>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filtros.tipo_control === 'PUBLICA'}
              className={`sev-control-tab ${filtros.tipo_control === 'PUBLICA' ? 'sev-control-tab--active' : ''}`}
              onClick={() => seleccionarTipoGeneral('PUBLICA')}
            >
              <strong>1. Instituciones Públicas</strong>
              <small>Federales y Estatales</small>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filtros.tipo_control === 'PRIVADA'}
              className={`sev-control-tab ${filtros.tipo_control === 'PRIVADA' ? 'sev-control-tab--active' : ''}`}
              onClick={() => seleccionarTipoGeneral('PRIVADA')}
            >
              <strong>2. Universidades Privadas con RVOE</strong>
              <small>RVOE SEP / SEV</small>
            </button>
          </div>

          {/* Subfiltros específicos de control según la pestaña activa */}
          {filtros.tipo_control === 'PUBLICA' && (
            <div className="sev-subcontrol-chips">
              <span className="chips-label">Ámbito público:</span>
              <button
                type="button"
                className={`chip-btn ${filtros.control_detalle === '' ? 'chip-btn--active' : ''}`}
                onClick={() => seleccionarSubtipo('')}
              >
                Todas las públicas
              </button>
              <button
                type="button"
                className={`chip-btn ${filtros.control_detalle === 'Pública Estatal' ? 'chip-btn--active' : ''}`}
                onClick={() => seleccionarSubtipo('Pública Estatal')}
              >
                🏛️ Públicas Estatales (ej. UV, ITSX, UTCV)
              </button>
              <button
                type="button"
                className={`chip-btn ${filtros.control_detalle === 'Pública Federal' ? 'chip-btn--active' : ''}`}
                onClick={() => seleccionarSubtipo('Pública Federal')}
              >
                🏛️ Públicas Federales (ej. TecNM Veracruz)
              </button>
            </div>
          )}

          {filtros.tipo_control === 'PRIVADA' && (
            <div className="sev-subcontrol-chips">
              <span className="chips-label">Tipo de RVOE:</span>
              <button
                type="button"
                className={`chip-btn ${filtros.control_detalle === '' ? 'chip-btn--active' : ''}`}
                onClick={() => seleccionarSubtipo('')}
              >
                Todas las privadas con RVOE
              </button>
              <button
                type="button"
                className={`chip-btn ${filtros.control_detalle === 'Privada con RVOE Estatal (SEV)' ? 'chip-btn--active' : ''}`}
                onClick={() => seleccionarSubtipo('Privada con RVOE Estatal (SEV)')}
              >
                🎓 RVOE Estatal (SEV) (ej. UCC, UX)
              </button>
              <button
                type="button"
                className={`chip-btn ${filtros.control_detalle === 'Privada con RVOE Federal (SEP)' ? 'chip-btn--active' : ''}`}
                onClick={() => seleccionarSubtipo('Privada con RVOE Federal (SEP)')}
              >
                🎓 RVOE Federal (SEP) (ej. Anáhuac)
              </button>
            </div>
          )}
        </div>

        {/* Filtros territoriales e institucionales de Veracruz (Sin selector de estados) */}
        <div className="filters">
          <div className="field">
            <label htmlFor="filtro-region">Región de Veracruz</label>
            <select
              id="filtro-region"
              value={filtros.region}
              onChange={(evento) => aplicarFiltro('region', evento.target.value)}
            >
              <option value="">Todas las regiones de Veracruz</option>
              {opciones.regiones.map((region) => (
                <option key={region} value={region}>
                  Región {region}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filtro-municipio">Municipio</label>
            <select
              id="filtro-municipio"
              value={filtros.municipio}
              onChange={(evento) => aplicarFiltro('municipio', evento.target.value)}
            >
              <option value="">Todos los municipios</option>
              {opciones.municipios.map((municipio) => (
                <option key={municipio} value={municipio}>
                  {municipio}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filtro-subsistema">Universidad / Subsistema</label>
            <select
              id="filtro-subsistema"
              value={filtros.subsistema_id}
              onChange={(evento) => aplicarFiltro('subsistema_id', evento.target.value)}
            >
              <option value="">Todas las universidades ({opciones.subsistemas.length})</option>
              {opciones.subsistemas.map((subsistema) => (
                <option key={subsistema.id} value={subsistema.id}>
                  {subsistema.nombre} — {subsistema.control_detalle || 'Pública'}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filtro-institucion">Facultad / Plantel</label>
            <select
              id="filtro-institucion"
              value={filtros.institucion_id}
              onChange={(evento) => aplicarFiltro('institucion_id', evento.target.value)}
            >
              <option value="">Todas las facultades ({opciones.instituciones.length})</option>
              {opciones.instituciones.map((institucion) => (
                <option key={institucion.id} value={institucion.id}>
                  {institucion.nombre} ({institucion.municipio})
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {error && (
        <Alert type="error" title="Error al consultar los indicadores" onClose={() => setError('')}>
          {error}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => cargarDashboard(filtros)}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      )}

      {/* Tarjetas KPI */}
      {resumen && (
        <div className={`kpi-grid ${cargando ? 'is-loading' : ''}`}>
          <KpiCard
            label="Promedio estatal"
            value={formatearPromedio(resumen.promedio_global)}
            suffix="/ 5.00"
            hint={`${calificacion.etiqueta} en el alcance seleccionado`}
            icon="award"
            tone="guinda"
            meta="Índice general"
          />
          <KpiCard
            label="Instituciones evaluadas"
            value={`${formatearEntero(resumen.instituciones_evaluadas)}`}
            suffix={`/ ${formatearEntero(resumen.total_instituciones)}`}
            hint="Entidades con captura en Veracruz"
            icon="building"
            tone="dorado"
            meta="Cobertura"
          />
          <KpiCard
            label="Respuestas registradas"
            value={formatearEntero(resumen.total_respuestas)}
            hint={`${resumen.total_reactivos} reactivos evaluados por entidad`}
            icon="clipboard"
            tone="azul"
            meta="Volumen"
          />
          <KpiCard
            label="Avance global SEV"
            value={`${resumen.avance_global}%`}
            hint="Progreso de captura del cuestionario"
            icon="chart"
            tone="verde"
            meta="Captura"
          />
        </div>
      )}

      {/* Gráficos de desempeño */}
      {datos && (
        <div className="grid-2">
          <Card
            title="Promedio por rubro estratégico en Veracruz"
            subtitle="Escala de 1 a 5; el umbral estatal SEV es 3.0."
            icon="chart"
          >
            <BarrasModulos indicadores={datos.indicadoresModulos} />
          </Card>
          <Card
            title="Perfil de desempeño institucional"
            subtitle="Comportamiento en los siete rubros de evaluación."
            icon="award"
          >
            <RadarModulos indicadores={datos.indicadoresModulos} />
          </Card>
        </div>
      )}

      {datos && (
        <div className="grid-2">
          <Card
            title="Distribución de madurez"
            subtitle="Concentración de respuestas en la escala de 1 a 5."
            icon="chart"
          >
            <DistribucionNiveles niveles={datos.distribucionNiveles} total={datos.resumen?.total_respuestas} />
          </Card>
          <Card
            title="Comparativo histórico"
            subtitle="Promedio general de los periodos con cuestionarios cerrados."
            icon="refresh"
          >
            {datos.historico?.length ? (
              <div className="history-list">
                {datos.historico.map((fila) => (
                  <div className="history-list__row" key={fila.periodo_id}>
                    <div>
                      <strong>{fila.periodo}</strong>
                      <small>
                        {fila.estado} · {fila.total_respuestas} respuestas
                      </small>
                    </div>
                    <div className="history-list__bar">
                      <span style={{ width: `${((fila.promedio || 0) / 5) * 100}%` }} />
                    </div>
                    <strong className="history-list__value">
                      {fila.promedio === null ? '—' : formatearPromedio(fila.promedio)}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon="refresh" title="Sin historial">
                Los periodos cerrados aparecerán aquí para comparar su evolución.
              </EmptyState>
            )}
          </Card>
        </div>
      )}

      {datos && (
        <EvaluacionExternaPanel
          evaluacionExterna={datos.evaluacionExterna}
          filtros={filtros}
          periodo={datos.periodo}
          institucionActiva={institucionActiva?.nombre}
        />
      )}

      {/* Tabla de instituciones con buscador interactivo en tiempo real */}
      <Card
        title="Desglose de instituciones de Veracruz"
        subtitle="Ordenado por índice general; use el buscador para filtrar en tiempo real por nombre, municipio o RVOE."
        icon="building"
        actions={
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={exportar}
            disabled={exportando || !datos}
          >
            <Icon name="download" size={16} />
            {exportando ? 'Generando…' : 'Exportar XLSX'}
          </button>
        }
      >
        {/* Barra de búsqueda interactiva */}
        <div className="table-search-row">
          <div className="search-box">
            <Icon name="search" size={17} />
            <input
              type="search"
              placeholder="Buscar por universidad, facultad, municipio, región o RVOE…"
              value={busquedaTabla}
              onChange={(e) => setBusquedaTabla(e.target.value)}
              aria-label="Buscar en la tabla"
            />
            {busquedaTabla && (
              <button
                type="button"
                className="search-box__clear"
                onClick={() => setBusquedaTabla('')}
                aria-label="Limpiar búsqueda"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
          <div className="table-search-meta">
            <span className="search-count-badge">
              {entidadesFiltradas.length} de {datos?.desgloseEntidades?.length || 0} instituciones
            </span>
          </div>
        </div>

        {entidadesFiltradas.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="table__rank">#</th>
                  <th>Universidad / Subsistema</th>
                  <th>Facultad / Institución</th>
                  <th>Control / RVOE</th>
                  <th>Ubicación (Veracruz)</th>
                  <th className="table__progress">Avance</th>
                  <th>Índice</th>
                  <th className="table__actions">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {entidadesFiltradas.map((entidad, indice) => (
                  <tr key={entidad.institucion_id}>
                    <td className="table__rank">
                      <span className={indice < 3 && entidad.promedio_general ? 'rank rank--top' : 'rank'}>
                        {entidad.promedio_general ? indice + 1 : '—'}
                      </span>
                    </td>
                    <td className="table__universidad">
                      <strong>{entidad.universidad}</strong>
                    </td>
                    <td>
                      <span>{entidad.facultad_institucion}</span>
                      {entidad.clave_cct && <small className="table__cct">CCT: {entidad.clave_cct}</small>}
                    </td>
                    <td>
                      <span className={`pill-badge pill-badge--${entidad.tipo_control === 'PRIVADA' ? 'privada' : 'publica'}`}>
                        {entidad.control_detalle || (entidad.tipo_control === 'PRIVADA' ? 'Privada con RVOE' : 'Pública Estatal')}
                      </span>
                    </td>
                    <td>
                      <span className="table__municipio">{entidad.municipio}</span>
                      <small className="table__sub">
                        Región {entidad.region}
                      </small>
                    </td>
                    <td className="table__progress">
                      <ProgressBar value={entidad.avance} showValue label={`${entidad.total_respuestas}/${entidad.total_reactivos}`} />
                    </td>
                    <td>
                      <span className={`score score--${clasePromedio(entidad.promedio_general)}`}>
                        {entidad.promedio_general ? formatearPromedio(entidad.promedio_general) : '—'}
                      </span>
                    </td>
                    <td className="table__actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setEntidadDetalle(entidad)}
                        aria-label={`Ver detalle de ${entidad.facultad_institucion}`}
                      >
                        <Icon name="search" size={16} />
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Sin instituciones en el criterio seleccionado">
            {busquedaTabla
              ? `No se encontraron instituciones que coincidan con "${busquedaTabla}". Pruebe con otro término.`
              : 'Pruebe con otra región, municipio o tipo de control para consultar los indicadores.'}
          </EmptyState>
        )}

        <p className="table-note">
          Indicadores oficiales de la Secretaría de Educación de Veracruz (SEV). El índice general corresponde
          al promedio simple de las evaluaciones capturadas en escala de 1 a 5.
        </p>
      </Card>

      <DetalleEntidadModal
        entidad={entidadDetalle}
        comparativo={datos?.comparativoEntidades}
        indicadores={datos?.indicadoresModulos}
        onClose={() => setEntidadDetalle(null)}
      />
    </div>
  );
};
