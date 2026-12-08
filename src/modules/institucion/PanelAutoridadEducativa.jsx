/** Panel de la autoridad educativa. */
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
import { formatearFecha, formatearPromedio } from '../../utils/format';
import { calificarPromedio, metaModulo } from '../../models/evaluacionModel';
import { ESTADOS_CUESTIONARIO } from '../../utils/constantes';

export const PanelAutoridadEducativa = () => {
  const { usuario } = useAuth();
  const [cuestionario, setCuestionario] = useState(null);
  const [resultados, setResultados] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const [cuestionarioData, resultadosData] = await Promise.all([
        evaluacionService.obtenerCuestionario(),
        evaluacionService.resultados().catch(() => null)
      ]);
      setCuestionario(cuestionarioData);
      setResultados(resultadosData);
    } catch (err) {
      setError(mensajeDeError(err, 'No fue posible cargar el panel de autoridad educativa.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const estado = cuestionario?.cuestionario?.estado || 'SIN_INICIAR';
  const estadoInfo = ESTADOS_CUESTIONARIO[estado] || ESTADOS_CUESTIONARIO.SIN_INICIAR;

  const promedioActual = useMemo(() => {
    const lista = resultados?.resultados || [];
    if (!lista.length) return null;
    const suma = lista.reduce((total, rubro) => total + Number(rubro.promedio || 0), 0);
    return suma / lista.length;
  }, [resultados]);

  const historico = useMemo(() => {
    const filas = resultados?.historico || [];
    const mapa = new Map();
    filas.forEach((fila) => {
      if (!mapa.has(fila.periodo_id)) {
        mapa.set(fila.periodo_id, {
          periodo: fila.periodo,
          anio: fila.anio,
          suma: 0,
          total: 0
        });
      }
      const actual = mapa.get(fila.periodo_id);
      actual.suma += Number(fila.promedio || 0) * Number(fila.total_respuestas || 0);
      actual.total += Number(fila.total_respuestas || 0);
    });
    return [...mapa.values()]
      .map((fila) => ({
        periodo: fila.periodo,
        anio: fila.anio,
        promedio: fila.total ? fila.suma / fila.total : null
      }))
      .sort((a, b) => Number(b.anio) - Number(a.anio));
  }, [resultados]);

  if (cargando) return <PageLoader label="Preparando el panel de autoridad educativa…" />;

  if (error) {
    return (
      <div className="container page">
        <Alert type="error" title="No fue posible abrir el panel">
          {error}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={cargar}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      </div>
    );
  }

  const institucion = cuestionario?.institucion;
  const periodo = cuestionario?.periodo;
  const progreso = cuestionario?.progreso || { respondidas: 0, total: 35, porcentaje: 0 };
  const nombreResponsable = `${usuario?.titulo || ''} ${usuario?.nombre || usuario?.nombre_completo || ''}`.trim();
  const calificacion = calificarPromedio(promedioActual);

  const accionPrincipal = cuestionario?.cerrado
    ? { to: '/institucion/resultados', label: 'Consultar resultados', icon: 'chart' }
    : cuestionario?.aviso_aceptado
      ? { to: '/institucion/evaluacion', label: 'Continuar autoevaluación', icon: 'clipboard' }
      : { to: '/institucion/evaluacion', label: 'Iniciar autoevaluación', icon: 'arrowRight' };

  return (
    <div className="container page">
      <div className="authority-hero">
        <div className="authority-hero__content">
          <span className="eyebrow eyebrow--light">
            Dirección General de Evaluación · Secretaría de Educación de Veracruz
          </span>
          <h1>PANEL DE AUTORIDAD EDUCATIVA</h1>
          <p>
            Indicadores globales de evaluación · Dirección General de Evaluación SEP, consulte el
            desempeño institucional por estado, región, municipio, universidad y facultad.
          </p>
          <div className="authority-hero__welcome">
            <Icon name="user" size={20} />
            <div>
              <strong>Bienvenido(a), {nombreResponsable || 'responsable institucional'}</strong>
              <span>
                {usuario?.cargo ? `${usuario.cargo} · ` : ''}
                {institucion?.nombre || usuario?.institucion_nombre}
                {institucion?.subsistema_nombre ? ` · ${institucion.subsistema_nombre}` : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="authority-hero__seal">
          <Icon name="shield" size={54} />
          <span>{periodo?.nombre || 'Sin periodo'}</span>
          <small>{periodo?.estado || 'Sin periodo abierto'}</small>
        </div>
      </div>

      <div className="kpi-grid kpi-grid--four">
        <KpiCard
          label="Avance de la autoevaluación"
          value={`${progreso.porcentaje}%`}
          hint={`${progreso.respondidas} de ${progreso.total} reactivos`}
          icon="clipboard"
          tone="guinda"
          meta="Captura"
        />
        <KpiCard
          label="Estado del cuestionario"
          value={estadoInfo.etiqueta}
          hint={cuestionario?.cuestionario?.fecha_cierre ? `Cerrado ${formatearFecha(cuestionario.cuestionario.fecha_cierre)}` : 'Periodo vigente'}
          icon="lock"
          tone="dorado"
          meta="Estatus"
        />
        <KpiCard
          label="Índice institucional"
          value={formatearPromedio(promedioActual)}
          suffix="/ 5.00"
          hint={calificacion.etiqueta}
          icon="award"
          tone="azul"
          meta="Resultado"
        />
        <KpiCard
          label="Rubros evaluados"
          value={resultados?.resultados?.length || 7}
          hint="Escala de madurez de 1 a 5"
          icon="chart"
          tone="verde"
          meta="Instrumento"
        />
      </div>

      <div className="grid-2">
        <Card
          title="Datos de la institución"
          subtitle="Información registrada para el periodo de evaluación vigente."
          icon="building"
        >
          <dl className="info-list">
            <div>
              <dt>Institución</dt>
              <dd>{institucion?.nombre || usuario?.institucion_nombre}</dd>
            </div>
            <div>
              <dt>Universidad / Subsistema</dt>
              <dd>{institucion?.subsistema_nombre || usuario?.subsistema_nombre}</dd>
            </div>
            <div>
              <dt>Clave CCT</dt>
              <dd>{institucion?.clave_cct || '—'}</dd>
            </div>
            <div>
              <dt>Ubicación</dt>
              <dd>
                {institucion?.municipio}, {institucion?.estado}
              </dd>
            </div>
            <div>
              <dt>Región</dt>
              <dd>Región {institucion?.region || '—'}</dd>
            </div>
            <div>
              <dt>Tipo de control</dt>
              <dd>{institucion?.control_detalle || '—'}</dd>
            </div>
            <div>
              <dt>Periodo de evaluación</dt>
              <dd>
                {periodo?.nombre}{' '}
                <Badge variant={periodo?.estado === 'ABIERTO' ? 'excelente' : 'neutral'}>
                  {periodo?.estado || '—'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt>Responsable</dt>
              <dd>
                {cuestionario?.cuestionario?.persona_responsable || nombreResponsable || '—'}
              </dd>
            </div>
          </dl>
        </Card>

        <Card
          title="Siguiente paso"
          subtitle="Complete el instrumento para generar su resultado institucional."
          icon="clipboard"
        >
          <div className="next-step">
            <div className="next-step__status">
              <Badge variant={estadoInfo.variante} dot>
                {estadoInfo.etiqueta}
              </Badge>
              {cuestionario?.cuestionario?.veces_reaperturado > 0 && (
                <Badge variant="dorado">
                  {cuestionario.cuestionario.veces_reaperturado} reapertura(s)
                </Badge>
              )}
            </div>

            <ProgressBar
              value={progreso.porcentaje}
              label={`Avance: ${progreso.respondidas} de ${progreso.total} reactivos`}
            />

            <p className="next-step__text">
              {cuestionario?.cerrado
                ? 'Su cuestionario está cerrado y es inmutable. Puede consultar sus resultados o solicitar una reapertura si requiere corregir información.'
                : cuestionario?.aviso_aceptado
                  ? 'Puede continuar la captura de los siete rubros. El avance se guarda de forma segura y puede retomarlo cuando lo necesite.'
                  : 'Antes de responder deberá leer y aceptar el aviso de privacidad vigente.'}
            </p>

            <div className="next-step__actions">
              <Link to={accionPrincipal.to} className="btn btn--primary">
                <Icon name={accionPrincipal.icon} size={17} />
                {accionPrincipal.label}
              </Link>
              <Link to="/institucion/resultados" className="btn btn--secondary">
                <Icon name="chart" size={17} />
                Resultados y comparativo
              </Link>
            </div>

            {cuestionario?.cuestionario?.reapertura_solicitada_en && (
              <Alert type="info" title="Reapertura en revisión">
                Solicitada el {formatearFecha(cuestionario.cuestionario.reapertura_solicitada_en)}. La
                SEV notificará la resolución por correo.
              </Alert>
            )}
          </div>
        </Card>
      </div>

      <Card
        title="Resultados por rubro del periodo vigente"
        subtitle="Escala de madurez: 1 inexistente, 5 evaluado y en mejora continua."
        icon="chart"
        actions={
          <Link to="/institucion/resultados" className="btn btn--ghost btn--sm">
            Ver análisis completo
            <Icon name="arrowRight" size={16} />
          </Link>
        }
      >
        {resultados?.resultados?.length ? (
          <div className="mini-bars">
            {resultados.resultados.map((rubro) => {
              const meta = metaModulo(rubro.numero);
              const valor = rubro.promedio === null ? 0 : Number(rubro.promedio);
              return (
                <div className="mini-bars__row" key={rubro.rubro_id}>
                  <div className="mini-bars__label">
                    <span className="mini-bars__dot" style={{ background: meta.color }} />
                    <span>{rubro.nombre}</span>
                    <strong>{rubro.promedio === null ? '—' : formatearPromedio(rubro.promedio)}</strong>
                  </div>
                  <div className="mini-bars__track">
                    <span
                      className="mini-bars__fill"
                      style={{ width: `${(valor / 5) * 100}%`, background: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState icon="chart" title="Aún no hay resultados">
            Los resultados se habilitan cuando la institución registra respuestas en el cuestionario.
          </EmptyState>
        )}
      </Card>

      <Card
        title="Comparativo histórico"
        subtitle="Evolución del índice institucional en los periodos evaluados."
        icon="refresh"
      >
        {historico.length ? (
          <div className="history-list">
            {historico.map((fila) => (
              <div className="history-list__row" key={fila.periodo}>
                <div>
                  <strong>{fila.periodo}</strong>
                  <small>Año {fila.anio}</small>
                </div>
                <div className="history-list__bar">
                  <span style={{ width: `${((fila.promedio || 0) / 5) * 100}%` }} />
                </div>
                <ScoreBadge
                  valor={fila.promedio}
                  etiqueta={
                    fila.promedio === null
                      ? 'Sin datos'
                      : `${formatearPromedio(fila.promedio)} / 5`
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="refresh" title="Sin historial disponible">
            Cuando participe en más de un periodo podrá comparar su evolución.
          </EmptyState>
        )}
      </Card>
    </div>
  );
};

export default PanelAutoridadEducativa;
