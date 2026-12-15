/** Resultados de la evaluación institucional. */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  KpiCard,
  PageLoader,
  ProgressBar,
  ScoreBadge
} from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { useAuth } from '../../context/AuthContext';
import { evaluacionService } from '../../services/evaluacionService';
import { mensajeDeError } from '../../api/axiosClient';
import { descargarCsv, formatearPromedio } from '../../utils/format';
import { ESCALA, calificarPromedio, metaModulo } from '../../models/evaluacionModel';
import { ESTADOS_CUESTIONARIO } from '../../utils/constantes';

export const ResultadosPage = () => {
  const { usuario } = useAuth();
  const [periodos, setPeriodos] = useState([]);
  const [periodoId, setPeriodoId] = useState('');
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarPeriodos = async () => {
    try {
      const data = await evaluacionService.historico();
      setPeriodos(data.periodos || []);
      return data.periodos || [];
    } catch {
      return [];
    }
  };

  const cargarResultados = async (periodoSeleccionado) => {
    setCargando(true);
    setError('');
    try {
      setDatos(await evaluacionService.resultados(periodoSeleccionado || undefined));
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible obtener los resultados institucionales.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    (async () => {
      const lista = await cargarPeriodos();
      await cargarResultados(lista[0]?.id);
    })();
  }, []);

  const cambiarPeriodo = (evento) => {
    const valor = evento.target.value;
    setPeriodoId(valor);
    cargarResultados(valor);
  };

  const resultados = datos?.resultados || [];
  const externa = datos?.evaluacion_externa;
  const externaReactivos = useMemo(
    () => (datos?.respuestas || []).filter((respuesta) => Number(respuesta.rubro_numero) === 8),
    [datos]
  );

  const promedioGeneral = useMemo(() => {
    if (!resultados.length) return null;
    return resultados.reduce((suma, rubro) => suma + Number(rubro.promedio || 0), 0) / resultados.length;
  }, [resultados]);

  const calificacion = calificarPromedio(promedioGeneral);

  const matriz = useMemo(() => {
    const filas = datos?.historico || [];
    const mapa = new Map();
    const columnas = new Map();
    filas.forEach((fila) => {
      columnas.set(fila.periodo, { periodo: fila.periodo, anio: fila.anio });
      const clave = fila.rubro_numero;
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          numero: fila.rubro_numero,
          nombre: fila.rubro_nombre,
          valores: {}
        });
      }
      mapa.get(clave).valores[fila.periodo] = fila.promedio;
    });
    return {
      rubros: [...mapa.values()].sort((a, b) => a.numero - b.numero),
      periodos: [...columnas.values()].sort((a, b) => Number(a.anio) - Number(b.anio))
    };
  }, [datos]);

  const respuestasPorRubro = useMemo(() => {
    const mapa = new Map();
    (datos?.respuestas || []).forEach((respuesta) => {
      if (!mapa.has(respuesta.rubro_numero)) mapa.set(respuesta.rubro_numero, []);
      mapa.get(respuesta.rubro_numero).push(respuesta);
    });
    return mapa;
  }, [datos]);

  const exportar = () => {
    if (!resultados.length) return;
    descargarCsv(
      `resultados-institucionales-${datos?.periodo?.nombre || 'periodo'}`,
      [
        { clave: 'numero', etiqueta: 'Rubro' },
        { clave: 'nombre', etiqueta: 'Nombre' },
        { clave: 'promedio', etiqueta: 'Promedio' },
        { clave: 'total_respuestas', etiqueta: 'Respuestas' }
      ],
      resultados
    );
  };

  if (cargando && !datos) return <PageLoader label="Calculando resultados institucionales…" />;

  if (error) {
    return (
      <div className="container page">
        <Alert type="error" title="No fue posible consultar los resultados">
          {error}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => cargarResultados(periodoId)}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      </div>
    );
  }

  const estadoInfo =
    ESTADOS_CUESTIONARIO[datos?.cuestionario?.estado || 'SIN_INICIAR'] ||
    ESTADOS_CUESTIONARIO.SIN_INICIAR;
  const totalReactivos = datos?.respuestas?.length || 0;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Resultados institucionales · SEV</span>
          <h1>Resultados y comparativo histórico</h1>
          <p>
            Consulte los resultados individuales de {usuario?.institucion_nombre || 'su institución'},
            el desglose por rubro, la distribución de madurez y la evolución respecto a periodos
            anteriores.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant={estadoInfo.variante} dot>
            {estadoInfo.etiqueta}
          </Badge>
          <span>Periodo {datos?.periodo?.nombre || '—'}</span>
        </div>
      </div>

      {periodos.length > 1 && (
        <Card title="Periodo de consulta" icon="filter" className="period-filter">
          <div className="filters filters--compact">
            <div className="field">
              <label htmlFor="periodo-resultados">Periodo</label>
              <select id="periodo-resultados" value={periodoId || datos?.periodo?.id || ''} onChange={cambiarPeriodo}>
                {periodos.map((periodo) => (
                  <option key={periodo.id} value={periodo.id}>
                    {periodo.nombre} — {periodo.cuestionario_estado || 'sin iniciar'}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>
      )}

      {!datos?.cuestionario ? (
        <EmptyState icon="chart" title="Aún no hay resultados en este periodo">
          La institución no ha iniciado el cuestionario para el periodo seleccionado.
          <div className="mt-2">
            <Link to="/institucion/evaluacion" className="btn btn--primary btn--sm">
              Ir a la autoevaluación
            </Link>
          </div>
        </EmptyState>
      ) : (
        <>
          <div className="kpi-grid kpi-grid--four">
            <KpiCard
              label="Índice institucional"
              value={formatearPromedio(promedioGeneral)}
              suffix="/ 5.00"
              hint={calificacion.etiqueta}
              icon="award"
              tone="guinda"
              meta="General"
            />
            <KpiCard
              label="Rubros evaluados"
              value={resultados.length}
              hint="Siete rubros estratégicos"
              icon="chart"
              tone="dorado"
              meta="Instrumento"
            />
            <KpiCard
              label="Reactivos respondidos"
              value={totalReactivos}
              hint="Sobre el total del instrumento"
              icon="clipboard"
              tone="azul"
              meta="Captura"
            />
            <KpiCard
              label="Evaluación externa"
              value={externaReactivos.length || externa ? 'Registrada' : 'Pendiente'}
              hint={`${externaReactivos.length} reactivo(s) complementarios`}
              icon="external"
              tone="verde"
              meta="Apartado 8"
            />
          </div>

          <Card
            title="Resultados por rubro"
            subtitle="Promedio de los reactivos respondidos en cada rubro."
            icon="chart"
            actions={
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={exportar}
                disabled={!resultados.length}
              >
                <Icon name="download" size={16} />
                Exportar CSV
              </button>
            }
          >
            {resultados.length ? (
              <div className="results-list">
                {resultados.map((rubro) => {
                  const meta = metaModulo(rubro.numero);
                  const valor = rubro.promedio === null ? 0 : Number(rubro.promedio);
                  return (
                    <div className="results-row" key={rubro.rubro_id}>
                      <div className="results-row__head">
                        <span className="results-row__num" style={{ background: meta.color }}>
                          {rubro.numero}
                        </span>
                        <div>
                          <strong>{rubro.nombre}</strong>
                          <small>{rubro.descripcion}</small>
                        </div>
                        <ScoreBadge
                          valor={rubro.promedio}
                          etiqueta={rubro.promedio === null ? 'Sin datos' : formatearPromedio(rubro.promedio)}
                        />
                      </div>
                      <div className="results-row__bar">
                        <span style={{ width: `${(valor / 5) * 100}%`, background: meta.color }} />
                      </div>
                      <div className="distribution">
                        {ESCALA.map((nivel) => {
                          const cantidad = Number(rubro[`nivel_${nivel.valor}`] || 0);
                          const porcentaje = rubro.total_respuestas
                            ? Math.round((cantidad / rubro.total_respuestas) * 100)
                            : 0;
                          return (
                            <div className="distribution__item" key={nivel.valor}>
                              <span className={`distribution__dot distribution__dot--${nivel.valor}`} />
                              <span className="distribution__label">{nivel.valor}. {nivel.corta}</span>
                              <span className="distribution__track">
                                <span style={{ width: `${porcentaje}%` }} />
                              </span>
                              <strong>{cantidad}</strong>
                            </div>
                          );
                        })}
                      </div>
                      {respuestasPorRubro.get(rubro.numero)?.length > 0 && (
                        <details className="results-row__detail">
                          <summary>Ver reactivos y respuestas</summary>
                          <ul>
                            {respuestasPorRubro.get(rubro.numero).map((respuesta) => (
                              <li key={respuesta.pregunta_id}>
                                <span>{respuesta.pregunta_numero}.</span>
                                <p>{respuesta.texto}</p>
                                <strong>{respuesta.valor} / 5</strong>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon="chart" title="Sin resultados por rubro">
                El cuestionario aún no registra respuestas.
              </EmptyState>
            )}
          </Card>

          <Card
            title="Comparativo histórico por rubro"
            subtitle="Evolución de cada rubro en los periodos con cuestionario registrado."
            icon="refresh"
          >
            {matriz.periodos.length ? (
              <div className="table-wrap">
                <table className="table table--matrix">
                  <thead>
                    <tr>
                      <th>Rubro</th>
                      {matriz.periodos.map((periodo) => (
                        <th key={periodo.periodo} className="table__numeric">
                          {periodo.periodo}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matriz.rubros.map((rubro) => (
                      <tr key={rubro.numero}>
                        <td>
                          <strong>{rubro.numero}. {rubro.nombre}</strong>
                        </td>
                        {matriz.periodos.map((periodo) => {
                          const valor = rubro.valores[periodo.periodo];
                          const clase =
                            valor === null || valor === undefined
                              ? 'pendiente'
                              : Number(valor) >= 4.5
                                ? 'excelente'
                                : Number(valor) >= 4
                                  ? 'bueno'
                                  : Number(valor) >= 3
                                    ? 'proceso'
                                    : 'critico';
                          return (
                            <td key={periodo.periodo} className="table__numeric">
                              <span className={`matrix-cell matrix-cell--${clase}`}>
                                {valor === null || valor === undefined ? '—' : formatearPromedio(valor, 1)}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="refresh" title="Sin historial">
                Participe en más periodos para habilitar el comparativo.
              </EmptyState>
            )}
          </Card>

          <div className="grid-2">
            <Card
              title="Historial de evaluación externa"
              subtitle="Datos complementarios capturados en el apartado 8; no forman parte del promedio de madurez."
              icon="external"
            >
              {externaReactivos.length ? (
                <dl className="info-list">
                  {externaReactivos.map((respuesta) => (
                    <div key={respuesta.pregunta_id}>
                      <dt>
                        {respuesta.pregunta_numero}. {respuesta.texto}
                      </dt>
                      <dd>{respuesta.valor_texto || respuesta.valor || '—'}</dd>
                    </div>
                  ))}
                </dl>
              ) : externa ? (
                <dl className="info-list">
                  <div>
                    <dt>Participación previa</dt>
                    <dd>{externa.participacion_previa ? 'Sí' : 'No'}</dd>
                  </div>
                  <div>
                    <dt>Año de participación</dt>
                    <dd>{externa.anio_participacion || '—'}</dd>
                  </div>
                  <div>
                    <dt>Acreditaciones</dt>
                    <dd>{externa.acreditaciones ? 'Sí' : 'No'}</dd>
                  </div>
                  {externa.especificacion_acreditacion && (
                    <div>
                      <dt>Especificación</dt>
                      <dd>{externa.especificacion_acreditacion}</dd>
                    </div>
                  )}
                  {externa.comentarios && (
                    <div>
                      <dt>Comentarios</dt>
                      <dd>{externa.comentarios}</dd>
                    </div>
                  )}
                </dl>
              ) : (
                <EmptyState icon="external" title="Sin información externa">
                  Capture el apartado 8 en el cuestionario para completar este bloque.
                </EmptyState>
              )}
            </Card>

            <Card title="Distribución general de madurez" icon="chart">
              {resultados.length ? (
                <div className="distribution distribution--large">
                  {ESCALA.map((nivel) => {
                    const totalNivel = resultados.reduce(
                      (suma, rubro) => suma + Number(rubro[`nivel_${nivel.valor}`] || 0),
                      0
                    );
                    const totalGeneral = resultados.reduce(
                      (suma, rubro) => suma + Number(rubro.total_respuestas || 0),
                      0
                    );
                    const porcentaje = totalGeneral ? Math.round((totalNivel / totalGeneral) * 100) : 0;
                    return (
                      <div className="distribution__item" key={nivel.valor}>
                        <span className={`distribution__dot distribution__dot--${nivel.valor}`} />
                        <span className="distribution__label">{nivel.etiqueta}</span>
                        <span className="distribution__track">
                          <span style={{ width: `${porcentaje}%` }} />
                        </span>
                        <strong>{porcentaje}%</strong>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon="chart" title="Sin distribución">
                  Aún no hay respuestas para calcular la distribución.
                </EmptyState>
              )}
              {datos?.cuestionario?.fecha_cierre && (
                <p className="table-note">
                  Cuestionario cerrado el {new Date(datos.cuestionario.fecha_cierre).toLocaleString('es-MX')}.
                  Los resultados son inmutables salvo reapertura autorizada.
                </p>
              )}
            </Card>
          </div>

          <div className="form-actions">
            <Link to="/institucion/panel" className="btn btn--secondary">
              <Icon name="arrowLeft" size={17} />
              Volver al panel
            </Link>
            <Link to="/institucion/evaluacion" className="btn btn--primary">
              <Icon name="clipboard" size={17} />
              Ir al cuestionario
            </Link>
          </div>
        </>
      )}
    </div>
  );
};

export default ResultadosPage;
