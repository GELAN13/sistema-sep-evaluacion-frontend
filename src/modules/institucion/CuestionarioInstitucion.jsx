import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  PageLoader,
  ProgressBar,
  ScoreBadge
} from '../../components/ui/Ui';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { ESCALA, calificarPromedio, metaModulo, nombreCortoModulo } from '../../models/evaluacionModel';
import { evaluacionService } from '../../services/evaluacionService';
import { mensajeDeError } from '../../api/axiosClient';
import { formatearFecha, formatearPromedio } from '../../utils/format';
import { ESTADOS_CUESTIONARIO } from '../../utils/constantes';

const ETIQUETAS_ESCALA = Object.fromEntries(ESCALA.map((item) => [item.valor, item.etiqueta]));
const EXTERNA_INDEX = 7;

const EXTERNA_INICIAL = {
  participacion_previa: false,
  anio_participacion: '',
  acreditaciones: false,
  especificacion_acreditacion: '',
  comentarios: ''
};

export const CuestionarioInstitucion = () => {
  const { usuario } = useAuth();
  const [datos, setDatos] = useState(null);
  const [periodoId, setPeriodoId] = useState('');
  const [moduloActivo, setModuloActivo] = useState(0);
  const [respuestas, setRespuestas] = useState({});
  const [respuestasGuardadas, setRespuestasGuardadas] = useState({});
  const [externa, setExterna] = useState(EXTERNA_INICIAL);
  const [externaGuardada, setExternaGuardada] = useState(false);
  const [aceptaAviso, setAceptaAviso] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [errorGuardado, setErrorGuardado] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [modalCierre, setModalCierre] = useState(false);
  const [modalReapertura, setModalReapertura] = useState(false);
  const [motivoReapertura, setMotivoReapertura] = useState('');
  const [procesando, setProcesando] = useState(false);
  const contenedorRef = useRef(null);

  const cargar = async (periodoSeleccionado = periodoId) => {
    setCargando(true);
    setErrorCarga('');
    try {
      const data = await evaluacionService.obtenerCuestionario(periodoSeleccionado || undefined);
      const valores = {};
      data.rubros.forEach((rubro) => {
        rubro.preguntas.forEach((pregunta) => {
          if (pregunta.valor) valores[pregunta.id] = Number(pregunta.valor);
        });
      });
      setDatos(data);
      setPeriodoId(String(data.periodo.id));
      setRespuestas(valores);
      setRespuestasGuardadas({ ...valores });
      setAceptaAviso(false);
      const externaData = data.evaluacion_externa;
      setExterna(
        externaData
          ? {
              participacion_previa: Boolean(externaData.participacion_previa),
              anio_participacion: externaData.anio_participacion || '',
              acreditaciones: Boolean(externaData.acreditaciones),
              especificacion_acreditacion: externaData.especificacion_acreditacion || '',
              comentarios: externaData.comentarios || ''
            }
          : EXTERNA_INICIAL
      );
      setExternaGuardada(Boolean(externaData));
      if (moduloActivo > data.rubros.length) setModuloActivo(0);
    } catch (err) {
      setErrorCarga(mensajeDeError(err, 'No fue posible cargar el cuestionario.'));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mensaje) return undefined;
    const temporizador = setTimeout(() => setMensaje(''), 6000);
    return () => clearTimeout(temporizador);
  }, [mensaje]);

  const hayCambios = useMemo(
    () =>
      Object.keys(respuestas).some(
        (id) => Number(respuestas[id]) !== Number(respuestasGuardadas[id])
      ),
    [respuestas, respuestasGuardadas]
  );

  useEffect(() => {
    if (!hayCambios) return undefined;
    const advertir = (evento) => {
      evento.preventDefault();
      evento.returnValue = '';
    };
    window.addEventListener('beforeunload', advertir);
    return () => window.removeEventListener('beforeunload', advertir);
  }, [hayCambios]);

  const rubros = datos?.rubros || [];
  const total = datos?.progreso?.total || 35;
  const respondidas = Object.keys(respuestas).filter(
    (id) => Number(respuestas[id]) >= 1 && Number(respuestas[id]) <= 5
  ).length;

  const respondidasPorRubro = useMemo(() => {
    const mapa = {};
    rubros.forEach((rubro) => {
      mapa[rubro.id] = rubro.preguntas.filter((pregunta) =>
        Object.prototype.hasOwnProperty.call(respuestas, pregunta.id)
      ).length;
    });
    return mapa;
  }, [rubros, respuestas]);

  const seleccionarValor = (preguntaId, valor) => {
    setRespuestas((anteriores) => ({ ...anteriores, [preguntaId]: valor }));
    setMensaje('');
    setErrorGuardado('');
  };

  const guardarTodo = async (silencioso = false) => {
    const payload = Object.entries(respuestas)
      .filter(([, valor]) => Number(valor) >= 1 && Number(valor) <= 5)
      .map(([pregunta_id, valor]) => ({
        pregunta_id: Number(pregunta_id),
        valor: Number(valor)
      }));

    if (payload.length === 0) {
      setErrorGuardado('Responda al menos un reactivo antes de guardar.');
      return;
    }

    setGuardando(true);
    setErrorGuardado('');
    try {
      const resultado = await evaluacionService.guardarRespuestas(payload);
      setRespuestasGuardadas({ ...respuestas });
      if (!silencioso) {
        setMensaje(
          `Avance guardado: ${resultado.progreso.respondidas} de ${resultado.progreso.total} reactivos (${resultado.progreso.porcentaje}%).`
        );
      }
      await cargar(periodoId);
      if (!silencioso) setMensaje('Avance guardado correctamente.');
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible guardar la evaluación.'));
    } finally {
      setGuardando(false);
    }
  };

  const aceptarAviso = async () => {
    if (!aceptaAviso) {
      setErrorGuardado('Marque la casilla para confirmar que leyó y acepta el aviso de privacidad.');
      return;
    }
    setProcesando(true);
    setErrorGuardado('');
    try {
      const resultado = await evaluacionService.aceptarAviso(datos.aviso?.id);
      setMensaje(resultado.mensaje);
      await cargar(periodoId);
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible registrar la aceptación del aviso.'));
    } finally {
      setProcesando(false);
    }
  };

  const guardarExterna = async (evento) => {
    evento?.preventDefault?.();
    setProcesando(true);
    setErrorGuardado('');
    try {
      await evaluacionService.guardarExterna({
        periodo_id: Number(periodoId) || undefined,
        participacion_previa: externa.participacion_previa,
        anio_participacion: externa.participacion_previa ? Number(externa.anio_participacion) : null,
        acreditaciones: externa.acreditaciones,
        especificacion_acreditacion: externa.acreditaciones
          ? externa.especificacion_acreditacion.trim()
          : '',
        comentarios: externa.comentarios.trim() || undefined
      });
      setMensaje('Información de evaluación externa guardada correctamente.');
      await cargar(periodoId);
      setModuloActivo(EXTERNA_INDEX);
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible guardar la evaluación externa.'));
    } finally {
      setProcesando(false);
    }
  };

  const cerrarEvaluacion = async () => {
    setProcesando(true);
    setErrorGuardado('');
    try {
      const resultado = await evaluacionService.cerrar(Number(periodoId) || undefined);
      setMensaje(resultado.mensaje);
      setModalCierre(false);
      await cargar(periodoId);
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible cerrar la evaluación.'));
      setModalCierre(false);
    } finally {
      setProcesando(false);
    }
  };

  const solicitarReapertura = async () => {
    if (motivoReapertura.trim().length < 15) {
      setErrorGuardado('Explique el motivo de la reapertura con al menos 15 caracteres.');
      return;
    }
    setProcesando(true);
    setErrorGuardado('');
    try {
      const resultado = await evaluacionService.solicitarReapertura(
        motivoReapertura.trim(),
        Number(periodoId) || undefined
      );
      setMensaje(resultado.mensaje);
      setModalReapertura(false);
      setMotivoReapertura('');
      await cargar(periodoId);
    } catch (err) {
      setErrorGuardado(mensajeDeError(err, 'No fue posible solicitar la reapertura.'));
    } finally {
      setProcesando(false);
    }
  };

  const cambiarModulo = (indice) => {
    setModuloActivo(indice);
    contenedorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const cambiarPeriodo = async (evento) => {
    const valor = evento.target.value;
    setPeriodoId(valor);
    setModuloActivo(0);
    await cargar(valor);
  };

  if (cargando && !datos) return <PageLoader label="Cargando cuestionario de autoevaluación…" />;

  if (errorCarga) {
    return (
      <div className="container page">
        <Alert type="error" title="No fue posible abrir la autoevaluación">
          {errorCarga}
          <div className="mt-2">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => cargar()}>
              <Icon name="refresh" size={16} />
              Reintentar
            </button>
          </div>
        </Alert>
      </div>
    );
  }

  if (!datos) return null;

  if (!rubros.length) {
    return (
      <div className="container page">
        <EmptyState icon="clipboard" title="Instrumento no disponible">
          La SEV aún no ha configurado rubros y reactivos para el periodo seleccionado.
        </EmptyState>
      </div>
    );
  }

  const sinAviso = !datos.aviso_aceptado;
  const cerrado = datos.cerrado;
  const puedeEditar = datos.puede_editar;
  const estadoInfo =
    ESTADOS_CUESTIONARIO[datos.cuestionario?.estado || 'SIN_INICIAR'] ||
    ESTADOS_CUESTIONARIO.SIN_INICIAR;
  const avisoVigente = datos.aviso;

  // ------------------------------------------------------------------ Aviso
  if (sinAviso) {
    return (
      <div className="container page">
        <div className="page-header">
          <div>
            <span className="eyebrow">Autoevaluación institucional · Paso 1 de 2</span>
            <h1>{datos.institucion.nombre}</h1>
            <p>
              Antes de iniciar la captura del instrumento de siete rubros, lea y acepte el aviso de
              privacidad vigente para el periodo {datos.periodo.nombre}.
            </p>
          </div>
          <div className="page-header__meta">
            <Badge variant="guinda" dot>
              {datos.institucion.subsistema_nombre}
            </Badge>
            <span>{datos.institucion.municipio}, Veracruz</span>
          </div>
        </div>

        {mensaje && (
          <Alert type="success" onClose={() => setMensaje('')}>
            {mensaje}
          </Alert>
        )}
        {errorGuardado && (
          <Alert type="error" onClose={() => setErrorGuardado('')}>
            {errorGuardado}
          </Alert>
        )}

        <Card
          title={avisoVigente?.titulo || 'Aviso de privacidad'}
          subtitle={
            avisoVigente
              ? `Versión ${avisoVigente.version} · publicada ${formatearFecha(avisoVigente.actualizado_en)}`
              : 'Documento de tratamiento de datos personales'
          }
          icon="shield"
        >
          {avisoVigente ? (
            <>
              <div className="aviso-content aviso-content--gate">{avisoVigente.contenido}</div>
              <label className="checkbox-field checkbox-field--highlight">
                <input
                  type="checkbox"
                  checked={aceptaAviso}
                  onChange={(evento) => setAceptaAviso(evento.target.checked)}
                />
                <span>
                  He leído y comprendido el aviso de privacidad. Otorgan mi consentimiento para el
                  tratamiento de mis datos personales conforme a sus finalidades.
                </span>
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={aceptarAviso}
                  disabled={procesando || !aceptaAviso}
                >
                  {procesando ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      Registrando aceptación…
                    </>
                  ) : (
                    <>
                      <Icon name="check" size={18} />
                      Aceptar e iniciar captura
                    </>
                  )}
                </button>
                <Link to="/institucion/panel" className="btn btn--ghost">
                  Volver al panel
                </Link>
              </div>
            </>
          ) : (
            <Alert type="error" title="Aviso no disponible">
              La SEV no ha publicado un aviso de privacidad vigente. No es posible iniciar la captura
              hasta que se publique.
            </Alert>
          )}
        </Card>
      </div>
    );
  }

  const actual = rubros[moduloActivo];
  const esExterna = moduloActivo === EXTERNA_INDEX || !actual;
  const meta = !esExterna ? metaModulo(actual.numero) : metaModulo(EXTERNA_INDEX);
  const respondidasActual = !esExterna ? respondidasPorRubro[actual.id] || 0 : 0;
  const totalActual = !esExterna ? actual.preguntas.length : 5;
  const completa = respondidas >= total;
  const sinGuardar = Object.keys(respuestas).filter(
    (id) => Number(respuestas[id]) !== Number(respuestasGuardadas[id])
  ).length;
  const progresoPorcentaje = total > 0 ? Math.round((respondidas / total) * 100) : 0;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Autoevaluación institucional</span>
          <h1>{datos.institucion.nombre}</h1>
          <p>
            {datos.institucion.subsistema_nombre} · {datos.institucion.municipio},{' '}
            {datos.institucion.estado}. Instrumento de siete rubros y evaluación externa con escala
            de madurez de 1 a 5.
          </p>
        </div>
        <div className="page-header__meta">
          <Badge variant={estadoInfo.variante} dot>
            {estadoInfo.etiqueta}
          </Badge>
          <span>Periodo {datos.periodo.nombre}</span>
        </div>
      </div>

      {mensaje && (
        <Alert type="success" onClose={() => setMensaje('')}>
          {mensaje}
        </Alert>
      )}
      {errorGuardado && (
        <Alert type="error" title="Revisar la operación" onClose={() => setErrorGuardado('')}>
          {errorGuardado}
        </Alert>
      )}

      {datos.periodos.length > 1 && (
        <Card title="Periodo de evaluación" icon="filter" className="period-filter">
          <div className="filters filters--compact">
            <div className="field">
              <label htmlFor="periodo-cuestionario">Consultar periodo</label>
              <select id="periodo-cuestionario" value={periodoId} onChange={cambiarPeriodo}>
                {datos.periodos.map((periodo) => (
                  <option key={periodo.id} value={periodo.id}>
                    {periodo.nombre} — {periodo.cuestionario_estado || 'sin iniciar'} ({periodo.estado})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>
      )}

      {cerrado && (
        <Alert type="success" title="Cuestionario cerrado e inmutable">
          La evaluación se cerró el {formatearFecha(datos.cuestionario?.fecha_cierre)}. Si necesita
          corregir información, solicite una reapertura a la SEV.
          <div className="mt-2 row-actions">
            <Link to="/institucion/resultados" className="btn btn--primary btn--sm">
              <Icon name="chart" size={16} />
              Ver resultados
            </Link>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => {
                setMotivoReapertura('');
                setModalReapertura(true);
              }}
              disabled={Boolean(datos.cuestionario?.reapertura_solicitada_en)}
            >
              <Icon name="refresh" size={16} />
              {datos.cuestionario?.reapertura_solicitada_en
                ? 'Reapertura ya solicitada'
                : 'Solicitar reapertura'}
            </button>
          </div>
        </Alert>
      )}

      {!puedeEditar && !cerrado && (
        <Alert type="info" title="Captura temporalmente deshabilitada">
          El periodo de evaluación no está abierto. Puede consultar la información, pero no modificar
          respuestas hasta que la SEV habilite un nuevo periodo.
        </Alert>
      )}

      <div className="cuestionario-layout">
        <div className="cuestionario-main" ref={contenedorRef}>
          <Card bodyClassName="card__body--flush" className="module-card">
            <div className="module-tabs" role="tablist" aria-label="Rubros de evaluación">
              {rubros.map((rubro, indice) => {
                const respondidasRubro = respondidasPorRubro[rubro.id] || 0;
                const completo = respondidasRubro === rubro.preguntas.length;
                return (
                  <button
                    type="button"
                    key={rubro.id}
                    role="tab"
                    aria-selected={moduloActivo === indice}
                    className={`module-tab ${moduloActivo === indice ? 'module-tab--activo' : ''}`}
                    onClick={() => cambiarModulo(indice)}
                  >
                    <span
                      className="module-tab__num"
                      style={{ backgroundColor: metaModulo(rubro.numero).color }}
                    >
                      {rubro.numero}
                    </span>
                    <span className="module-tab__label" title={rubro.nombre}>
                      {nombreCortoModulo(rubro.numero, rubro.nombre)}
                    </span>
                    <span className={`module-tab__status ${completo ? 'module-tab__status--ok' : ''}`}>
                      {completo ? <Icon name="check" size={14} /> : `${respondidasRubro}/${rubro.preguntas.length}`}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                role="tab"
                aria-selected={esExterna}
                className={`module-tab module-tab--externa ${esExterna ? 'module-tab--activo' : ''}`}
                onClick={() => cambiarModulo(EXTERNA_INDEX)}
              >
                <span className="module-tab__num" style={{ backgroundColor: metaModulo(EXTERNA_INDEX).color }}>
                  8
                </span>
                <span className="module-tab__label" title="Evaluación externa">
                  Evaluación externa
                </span>
                <span className={`module-tab__status ${externaGuardada ? 'module-tab__status--ok' : ''}`}>
                  {externaGuardada ? <Icon name="check" size={14} /> : '—'}
                </span>
              </button>
            </div>

            <div className="module-content">
              {esExterna ? (
                <>
                  <header className="module-content__head">
                    <div>
                      <span className="eyebrow">Apartado 8 de 8</span>
                      <h2>
                        <span className="module-dot" style={{ background: meta.color }} />
                        Evaluación externa
                      </h2>
                      <p>
                        Registre si la institución ha participado en ejercicios de evaluación externa
                        y si cuenta con acreditaciones vigentes. Esta información complementa los
                        siete rubros.
                      </p>
                    </div>
                    <div className="module-content__score">
                      <span>Estado</span>
                      <strong>{externaGuardada ? 'Registrada' : 'Pendiente'}</strong>
                      <small>Apartado 8</small>
                    </div>
                  </header>

                  <form className="form externa-form" onSubmit={guardarExterna}>
                    <div className="form-section">
                      <label className="section-label">1. Participación en evaluaciones externas</label>
                      <div className="radio-row">
                        <label className="radio-card">
                          <input
                            type="radio"
                            name="participacion"
                            checked={externa.participacion_previa === true}
                            onChange={() =>
                              setExterna((actualState) => ({
                                ...actualState,
                                participacion_previa: true
                              }))
                            }
                          />
                          <span>Sí ha participado</span>
                        </label>
                        <label className="radio-card">
                          <input
                            type="radio"
                            name="participacion"
                            checked={externa.participacion_previa === false}
                            onChange={() =>
                              setExterna((actualState) => ({
                                ...actualState,
                                participacion_previa: false,
                                anio_participacion: ''
                              }))
                            }
                          />
                          <span>No ha participado</span>
                        </label>
                      </div>
                      {externa.participacion_previa && (
                        <div className="field">
                          <label htmlFor="anio-participacion">Año de la última participación</label>
                          <input
                            id="anio-participacion"
                            type="number"
                            min="1950"
                            max={new Date().getFullYear()}
                            required
                            value={externa.anio_participacion}
                            onChange={(evento) =>
                              setExterna((actualState) => ({
                                ...actualState,
                                anio_participacion: evento.target.value
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>

                    <div className="form-section">
                      <label className="section-label">2. Acreditaciones de programas</label>
                      <div className="radio-row">
                        <label className="radio-card">
                          <input
                            type="radio"
                            name="acreditaciones"
                            checked={externa.acreditaciones === true}
                            onChange={() =>
                              setExterna((actualState) => ({ ...actualState, acreditaciones: true }))
                            }
                          />
                          <span>Sí cuenta con acreditaciones</span>
                        </label>
                        <label className="radio-card">
                          <input
                            type="radio"
                            name="acreditaciones"
                            checked={externa.acreditaciones === false}
                            onChange={() =>
                              setExterna((actualState) => ({
                                ...actualState,
                                acreditaciones: false,
                                especificacion_acreditacion: ''
                              }))
                            }
                          />
                          <span>No cuenta con acreditaciones</span>
                        </label>
                      </div>
                      {externa.acreditaciones && (
                        <div className="field">
                          <label htmlFor="especificacion-acreditacion">
                            Especifique las acreditaciones vigentes
                          </label>
                          <textarea
                            id="especificacion-acreditacion"
                            rows={3}
                            minLength={10}
                            maxLength={1000}
                            required
                            value={externa.especificacion_acreditacion}
                            onChange={(evento) =>
                              setExterna((actualState) => ({
                                ...actualState,
                                especificacion_acreditacion: evento.target.value
                              }))
                            }
                            placeholder="Organismo acreditador, programas y vigencia."
                          />
                        </div>
                      )}
                    </div>

                    <div className="form-section">
                      <label className="section-label">3. Comentarios adicionales (opcional)</label>
                      <div className="field">
                        <textarea
                          rows={4}
                          minLength={5}
                          maxLength={2000}
                          value={externa.comentarios}
                          onChange={(evento) =>
                            setExterna((actualState) => ({
                              ...actualState,
                              comentarios: evento.target.value
                            }))
                          }
                          placeholder="Información complementaria sobre evaluación externa."
                        />
                      </div>
                    </div>

                    <div className="form-actions">
                      <button
                        type="submit"
                        className="btn btn--primary"
                        disabled={procesando || !puedeEditar}
                      >
                        {procesando ? 'Guardando…' : 'Guardar evaluación externa'}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <header className="module-content__head">
                    <div>
                      <span className="eyebrow">
                        Rubro {actual.numero} de {rubros.length}
                      </span>
                      <h2>
                        <span className="module-dot" style={{ background: meta.color }} />
                        {actual.nombre}
                      </h2>
                      <p>{actual.descripcion}</p>
                    </div>
                    <div className="module-content__score">
                      <span>Avance del rubro</span>
                      <strong>{respondidasActual}</strong>
                      <small>de {totalActual} reactivos</small>
                    </div>
                  </header>

                  <div className="module-progress">
                    <ProgressBar
                      value={Math.round((respondidasActual / totalActual) * 100)}
                      label={`Reactivos respondidos: ${respondidasActual} de ${totalActual}`}
                    />
                  </div>

                  <div className="questions">
                    {actual.preguntas.map((pregunta) => {
                      const valorSeleccionado = respuestas[pregunta.id] ?? null;
                      return (
                        <article
                          className={`question ${valorSeleccionado ? 'question--respondida' : ''}`}
                          key={pregunta.id}
                        >
                          <div className="question__head">
                            <span className="question__num">{pregunta.numero}</span>
                            <p>{pregunta.texto}</p>
                            {valorSeleccionado && (
                              <span className="question__check" title="Reactivo respondido">
                                <Icon name="check" size={15} />
                              </span>
                            )}
                          </div>

                          <div
                            className="question__scale"
                            role="radiogroup"
                            aria-label={`Valoración del reactivo ${pregunta.numero}`}
                          >
                            {ESCALA.map((opcion) => (
                              <button
                                type="button"
                                key={opcion.valor}
                                role="radio"
                                aria-checked={valorSeleccionado === opcion.valor}
                                aria-label={`${opcion.valor}, ${opcion.etiqueta}`}
                                title={opcion.etiqueta}
                                className={`scale-btn ${
                                  valorSeleccionado === opcion.valor ? 'scale-btn--activo' : ''
                                }`}
                                onClick={() => seleccionarValor(pregunta.id, opcion.valor)}
                                disabled={!puedeEditar}
                              >
                                {opcion.valor}
                              </button>
                            ))}
                            <span className="question__selected-label">
                              {valorSeleccionado
                                ? `${valorSeleccionado} · ${ETIQUETAS_ESCALA[valorSeleccionado]}`
                                : 'Sin respuesta'}
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="module-nav">
                    <button
                      type="button"
                      className="btn btn--secondary"
                      disabled={moduloActivo === 0}
                      onClick={() => cambiarModulo(moduloActivo - 1)}
                    >
                      <Icon name="arrowLeft" size={17} />
                      Rubro anterior
                    </button>

                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => guardarTodo()}
                      disabled={guardando || !puedeEditar}
                    >
                      {guardando ? (
                        <>
                          <span className="btn-spinner" aria-hidden="true" />
                          Guardando…
                        </>
                      ) : (
                        <>
                          <Icon name="check" size={17} />
                          Guardar avance
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="btn btn--secondary"
                      onClick={() => cambiarModulo(moduloActivo + 1)}
                    >
                      Siguiente: {moduloActivo === rubros.length - 1 ? 'Evaluación externa' : 'rubro'}
                      <Icon name="arrowRight" size={17} />
                    </button>
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>

        <aside className="cuestionario-side">
          <Card title="Avance de la autoevaluación" icon="clipboard" className="side-card">
            <div className="progress-hero">
              <div className="progress-hero__value">{progresoPorcentaje}%</div>
              <ProgressBar value={progresoPorcentaje} />
              <p>
                {respondidas} de {total} reactivos respondidos
              </p>
            </div>

            {hayCambios && (
              <div className="unsaved-note">
                <Icon name="alert" size={16} />
                <span>{sinGuardar} respuesta(s) sin guardar. Use “Guardar avance”.</span>
              </div>
            )}

            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={() => guardarTodo()}
              disabled={guardando || !puedeEditar}
            >
              {guardando ? 'Guardando…' : 'Guardar respuestas'}
            </button>

            {puedeEditar && (
              <button
                type="button"
                className={`btn btn--block ${completa ? 'btn--secondary' : 'btn--ghost'}`}
                onClick={() => setModalCierre(true)}
                disabled={!completa}
                title={!completa ? `Faltan ${total - respondidas} reactivos por responder` : ''}
              >
                <Icon name="lock" size={16} />
                Cerrar evaluación
              </button>
            )}

            <dl className="side-meta">
              <div>
                <dt>Periodo</dt>
                <dd>{datos.periodo.nombre}</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd>
                  <Badge variant={estadoInfo.variante} dot>
                    {estadoInfo.etiqueta}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt>Último cierre</dt>
                <dd>{formatearFecha(datos.cuestionario?.fecha_cierre)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Avance por rubro" icon="chart" className="side-card">
            <div className="side-results">
              {rubros.map((rubro, indice) => {
                const respondidasRubro = respondidasPorRubro[rubro.id] || 0;
                return (
                  <button
                    type="button"
                    key={rubro.id}
                    className="side-result"
                    onClick={() => cambiarModulo(indice)}
                  >
                    <span>{rubro.nombre}</span>
                    <strong>
                      {respondidasRubro}/{rubro.preguntas.length}
                    </strong>
                  </button>
                );
              })}
              <button
                type="button"
                className="side-result"
                onClick={() => cambiarModulo(EXTERNA_INDEX)}
              >
                <span>Evaluación externa</span>
                <strong>{externaGuardada ? 'Lista' : 'Pendiente'}</strong>
              </button>
            </div>
          </Card>

          <Card title="Escala de madurez" icon="info" className="side-card">
            <ol className="scale-legend">
              {ESCALA.map((opcion) => (
                <li key={opcion.valor}>
                  <span>{opcion.valor}</span>
                  {opcion.etiqueta}
                </li>
              ))}
            </ol>
            <p className="scale-legend__note">
              1 representa una condición inexistente o no documentada; 5 una práctica evaluada y en
              mejora continua.
            </p>
          </Card>

          {datos.cuestionario && (
            <Card title="Trazabilidad" icon="document" className="side-card">
              <dl className="side-meta">
                <div>
                  <dt>Responsable</dt>
                  <dd>{datos.cuestionario.persona_responsable}</dd>
                </div>
                <div>
                  <dt>Cargo</dt>
                  <dd>{datos.cuestionario.cargo_responsable}</dd>
                </div>
                <div>
                  <dt>Reaperturas</dt>
                  <dd>{datos.cuestionario.veces_reaperturado}</dd>
                </div>
                {datos.cuestionario.motivo_reapertura && (
                  <div>
                    <dt>Motivo de reapertura</dt>
                    <dd>{datos.cuestionario.motivo_reapertura}</dd>
                  </div>
                )}
              </dl>
            </Card>
          )}
        </aside>
      </div>

      <Modal
        open={modalCierre}
        onClose={() => {
          if (!procesando) setModalCierre(false);
        }}
        title="Cerrar evaluación institucional"
        subtitle={`${datos.institucion.nombre} · ${datos.periodo.nombre}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setModalCierre(false)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={cerrarEvaluacion}
              disabled={procesando}
            >
              {procesando ? 'Cerrando…' : 'Confirmar cierre'}
            </button>
          </>
        }
      >
        <p>
          Al confirmar, el cuestionario quedará <strong>cerrado e inmutable</strong>. No podrá modificar
          sus respuestas hasta que la SEV autorice una reapertura.
        </p>
        <p className="modal__hint">
          Reactivos respondidos: {respondidas} de {total}. Evaluación externa:{' '}
          {externaGuardada ? 'registrada' : 'no registrada'}.
        </p>
      </Modal>

      <Modal
        open={modalReapertura}
        onClose={() => {
          if (!procesando) setModalReapertura(false);
        }}
        title="Solicitar reapertura"
        subtitle={`${datos.institucion.nombre} · ${datos.periodo.nombre}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setModalReapertura(false)}
              disabled={procesando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={solicitarReapertura}
              disabled={procesando}
            >
              {procesando ? 'Enviando…' : 'Enviar solicitud'}
            </button>
          </>
        }
      >
        <div className="field">
          <label htmlFor="motivo-reapertura">Motivo de la reapertura</label>
          <textarea
            id="motivo-reapertura"
            rows={4}
            minLength={15}
            maxLength={1000}
            value={motivoReapertura}
            onChange={(evento) => setMotivoReapertura(evento.target.value)}
            placeholder="Explique qué información requiere corregir y por qué."
          />
          <span className="field__hint">
            La SEV revisará la solicitud y notificará la resolución por correo.
          </span>
        </div>
      </Modal>
    </div>
  );
};

export default CuestionarioInstitucion;
